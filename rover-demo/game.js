"use strict";
const { chips, batteries, tires, boosters, floats, starter, budget, step, cost, createRun, update } = RoverSim;
const get = id => document.getElementById(id);
const canvas = get("track");
const game = get("game");
const build = { ...starter };
const parts = {
  chip: {
    slot:"Chip", title:"Halden H-Series", prompt:"Faster chips scan sooner and drive faster.",
    data:chips,
    items:{
      empty:{name:"Empty socket",short:"Empty"},
      lite:{name:"Halden H1",short:"H1",plus:"6.4 m/s at low power",minus:"Misreads paint"},
      core:{name:"Halden H2",short:"H2",plus:"7.8 m/s, reads paint",minus:"Draws more than H1"},
      pro:{name:"Halden H3",short:"H3",plus:"13 m/s, no braking",minus:"Highest power draw"}
    }
  },
  battery: {
    slot:"Battery", title:"Battery packs", prompt:"More capacity keeps your chip running longer.",
    data:batteries,
    items:{
      standard:{name:"Standard",short:"Stock",plus:"Included with rover",minus:"Shortest range"},
      extended:{name:"Plus pack",short:"Plus",plus:"Almost twice the range",minus:"Can run dry with H2"},
      max:{name:"Max pack",short:"Max",plus:"Longest range",minus:"Fewer gear credits"}
    }
  },
  tires: {
    slot:"Wheels", title:"Wheel sets", prompt:"Climb the slope or launch over it.",
    data:tires,
    items:{
      standard:{name:"Standard tires",short:"Stock",plus:"Fast rocket climb",minus:"Need uphill thrust"},
      grip:{name:"Grip tires",short:"Grip",plus:"Climb without fuel",minus:"Slower uphill"},
      spring:{name:"Spring wheels",short:"Spring",plus:"Jump ramps and paint",minus:"Jumps use power"}
    }
  },
  booster: {
    slot:"Rockets", title:"Rocket boosters", prompt:"Rockets help stock tires climb and dodge at X.",
    data:boosters,
    items:{
      none:{name:"No booster",short:"None",plus:"Saves power",minus:"Needs a shield at X"},
      jet:{name:"Single rocket",short:"Single",plus:"Uses less power",minus:"Needs a fast chip"},
      twin:{name:"Twin rockets",short:"Twin",plus:"Even H1 can dodge",minus:"Highest power burst"}
    }
  },
  float: {
    slot:"Float", title:"Water crossing", prompt:"No float? Springs + twin rockets jump water.",
    data:floats,
    items:{
      none:{name:"No float",short:"None",plus:"Fastest with a jump",minus:"Sinks without one"},
      tube:{name:"Float ring",short:"Ring",plus:"Keeps rover afloat",minus:"Slower crossing"},
      raft:{name:"Speed raft",short:"Raft",plus:"Full speed on water",minus:"Costs an extra credit"}
    }
  },
  tool: {
    slot:"Tool", title:"Optional tools", prompt:"Fit one tool. Tap it again to remove it.",
    data:RoverSim.tools,
    items:{
      none:{name:"No tool",short:"None"},
      shield:{name:"Impact shield",short:"Shield",plus:"Blocks the crate",minus:"Stops for 0.8 s"},
      dynamo:{name:"Dynamo",short:"Regen",plus:"11 units per descent",minus:"No speed boost"},
      turbo:{name:"Turbo drive",short:"Turbo",plus:"40% faster on flats",minus:"60% more power"}
    }
  }
};

let view="run";
let activeSlot="chip";
let opening=true;
let promptShown=false;
let run=createRun(RoverSim.bare);
let best=null;
let records=null;
let playback=1;
let accumulator=0;
let lastTime=0;
let lastPaint=0;
let available=0;
let needsPaint=true;
const lowMotion=window.matchMedia("(prefers-reduced-motion: reduce)");

function element(tag,className="",label="") {
  const node=document.createElement(tag);
  if (className) node.className=className;
  node.textContent=label;
  return node;
}

function icon(field,key,tab=false) {
  const image=element("canvas");
  image.setAttribute("aria-hidden","true");
  Factory.icon(image,field,key,tab);
  return image;
}

function meter(node,amount) {
  if(!node.childElementCount) {
    for(let i=0;i<budget;i++) node.append(element("span"));
  }
  Array.from(node.children).forEach((segment,i)=>segment.classList.toggle("on",i<amount));
}

function message(text,error=false) {
  get("feedback").dataset.error=error;
  get("feedback").textContent=text;
}

function describe(field,key) {
  if(field==="chip") return Math.round(chips[key].scan*1000)+" ms";
  if(field==="battery") return batteries[key].charge+" units";
  return "";
}

function fit(key) {
  const removing=build[activeSlot]===key && (activeSlot==="chip" || activeSlot==="tool");
  const next=removing ? (activeSlot==="chip"?"empty":"none") : key;
  const extra=cost({...build,[activeSlot]:next})-budget;
  if(extra>0) {
    message("Free up "+extra+" more credit"+(extra===1?"":"s")+" to fit this part.",true);
    return;
  }
  build[activeSlot]=next;
  updateWorkshop();
}

function setupWorkshop() {
  for(const [field,group] of Object.entries(parts)) {
    const tab=element("button");
    tab.dataset.slot=field;
    tab.setAttribute("aria-controls","choices");
    tab.append(icon(field,build[field],true),element("span","",group.slot),element("small"));
    tab.onclick=()=>{
      activeSlot=field;
      updateWorkshop();
    };
    get("slots").append(tab);

    for (const [key,item] of Object.entries(group.items)) {
      if(key==="empty" || (field==="tool" && key==="none")) continue;
      const card=element("button","part");
      card.dataset.field=field;
      card.dataset.key=key;
      const lines=element("span","lines");
      const heading=element("span");
      const stat=describe(field,key);
      heading.append(element("strong","",item.name));
      if (stat) heading.append(element("span","stat",stat));
      const price=element("span","price");
      const amount=group.data[key].cost;
      price.append(element("b","",String(amount)),element("small","",amount===1?"credit":"credits"));
      lines.append(heading,element("span","trait","+ "+item.plus),element("span","trait","- "+item.minus));
      card.append(icon(field,key),lines,price);
      card.onclick=()=>fit(key);
      get("choices").append(card);
    }
  }
  updateWorkshop();
}

function updateWorkshop() {
  const group=parts[activeSlot];
  const balance=budget-cost(build);
  get("credits").replaceChildren(element("b","",String(balance)),document.createTextNode(" credits left"));
  meter(get("budgetBar"),balance);
  get("part-title").textContent=group.title;
  const chipFitted=activeSlot==="chip" && build.chip!=="empty";
  let hint=chipFitted?"Detection online. Tap the chip to remove it.":group.prompt;
  if(activeSlot==="tool" && build.tool==="shield") hint="Shield replaces the dodge. Tap to remove.";
  if(activeSlot==="tool" && build.tool==="dynamo") hint="Charges on landings too. Tap to remove.";
  if(activeSlot==="booster" && build.tool==="shield") hint="Shield blocks the crate instead of dodging.";
  message(hint);
  for(const tab of get("slots").children) {
    const field=tab.dataset.slot;
    const key=build[field];
    tab.setAttribute("aria-pressed",field===activeSlot);
    tab.querySelector("small").textContent=parts[field].items[key].short;
    Factory.icon(tab.querySelector("canvas"),field,key,true);
  }
  for(const card of get("choices").children) {
    const {field,key}=card.dataset;
    card.hidden=field!==activeSlot;

    card.setAttribute("aria-pressed",build[field]===key);
    card.dataset.over=cost({...build,[field]:key})>budget;
  }
  const callout=get("callout");
  callout.hidden=view!=="workshop" || activeSlot!=="chip" || chipFitted;
  needsPaint=true;
}

function displayDistance(distance) {
  return Math.floor(distance)+" m";
}

function sizeTrack() {
  const rect=canvas.getBoundingClientRect();
  if(!rect.height) return;
  const scale=Factory.artHeight/rect.height;
  canvas.width=Math.round(rect.width*scale);
  canvas.height=Factory.artHeight;
  const panel=get("console").getBoundingClientRect();
  const leftWidth=panel.left>rect.width*.32 && view!=="run"?panel.left-rect.left:rect.width;
  available=leftWidth*scale;
  needsPaint=true;
}

function switchView(next) {
  view=next;
  game.dataset.view=next;
  const driving=view==="run";
  get("progress").hidden=!(driving || view==="result");
  get("telemetry").hidden=!driving || opening;
  get("workshop").hidden=view!=="workshop";
  get("callout").hidden=view!=="workshop" || activeSlot!=="chip" || build.chip!=="empty";
  get("result").hidden=view==="workshop" || driving;
  get("finish").hidden=view==="summary";
  get("edit").textContent=view==="summary"?"Back to workshop":"Try again";
  get("speed").hidden=opening || !(view==="workshop" || driving);
  get("abort").hidden=opening || !driving;
  get("hud").hidden=opening || !driving;
  get("status").hidden=opening || !driving;
  get("record").hidden=!best || (view!=="workshop" && !driving);
  sizeTrack();
}

function finishRun() {
  const cleared=run.result.code==="finish";
  const faster=cleared && records && run.tick<records.tick;
  const improved=!best || run.distance>best.distance || faster;
  if(improved) best={distance:run.distance,build:{...run.build},charge:run.charge,tick:run.tick};
  if(cleared) {
    records={
      tick:Math.min(records?.tick??Infinity,run.tick),
      spent:Math.min(records?.spent??Infinity,cost(run.build)),
      battery:Math.max(records?.battery??0,batteryPercent(run))
    };
  }
  get("report").textContent=faster?"Fastest run":improved?"New record":"Run report";
  get("best").textContent="Best "+displayDistance(best.distance);
  get("record").textContent=get("best").textContent;
  get("score").textContent=displayDistance(run.distance);
  get("result-title").textContent=run.result.title;
  get("result-detail").textContent=run.result.detail;
  showBuild(run);
  switchView("result");
  get("result-title").focus({preventScroll:true});
}

function batteryPercent(entry) {
  return Math.round(100*entry.charge/batteries[entry.build.battery].charge);
}

function showBuild(entry) {
  const saved=entry.build;
  const batteryLeft=batteryPercent(entry);
  const cleared=entry.distance>=RoverSim.course.finish;
  get("run-time").textContent=(entry.tick*step).toFixed(2)+" s";
  get("result-detail").hidden=cleared;
  get("records").hidden=!cleared;
  if(cleared) {
    get("fastest").textContent=(records.tick*step).toFixed(2)+" s";
    get("cheapest").textContent=records.spent+" cr";
    get("reserve").textContent=records.battery+"%";
  }
  get("run-stats").textContent=cost(saved)+" / "+budget+" credits spent · "+batteryLeft+"% battery left";
  showParts(saved,get("loadout"));
}

function showParts(saved,container) {
  container.replaceChildren();
  for(const [field,group] of Object.entries(parts)) {
    const item=element("div");
    const key=saved[field];
    item.append(icon(field,key),element("span","",group.items[key].name));
    container.append(item);
  }
}

function launch() {
  accumulator=0;
  lastTime=performance.now();
  run=createRun(build);
  run.previousBest=best?.distance;
  switchView("run");
  get("abort").textContent="Workshop";
  get("return").textContent="Back to workshop";
  updateHud();
  showParts(build,get("live-parts"));
  get("track-total").textContent="Goal "+displayDistance(RoverSim.course.finish);
  get(get("abort").offsetWidth?"abort":"return").focus({preventScroll:true});
  window.scrollTo(0,0);
}

function enterWorkshop() {
  opening=false;
  game.removeAttribute("data-opening");
  toWorkshop();
}

function toWorkshop() {
  if(run?.result) {
    const suggestion={grip:"tires",battery:"battery",crate:"booster",late:"booster",sunk:"float",decoy:"tires"};
    activeSlot=suggestion[run.result.code]||"chip";
  }
  run=null;
  switchView("workshop");
  updateWorkshop();
  get("slots").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function showBest() {
  get("report").textContent="Best distance";
  get("best").textContent="";
  get("score").textContent=displayDistance(best.distance);
  get("result-title").textContent=best.distance>=RoverSim.course.finish?"Course cleared":"Best build";
  get("result-detail").textContent=best.build.chip==="empty"
    ?"Fit a chip to detect the door."
    :"The "+parts.chip.items[best.build.chip].name+" detected hazards in "+describe("chip",best.build.chip)+".";
  showBuild(best);
  switchView("summary");
  get("result-title").focus({preventScroll:true});
}

function updateSpeed() {
  get("rate").textContent=playback+"×";
  const next=playback===4?1:playback*2;
  const label="Playback speed "+playback+"×. Switch to "+next+"×";
  get("speed").setAttribute("aria-label",label);
}
get("speed").onclick=()=>{
  playback=playback===4?1:playback*2;
  updateSpeed();
};
get("run").onclick=launch;
get("choose-chip").onclick=()=>get("collision").close();
get("collision").onclose=enterWorkshop;
function stopOrSkip() {
  if(run?.result) {
    run.effectStart=performance.now()-Factory.settleTime(run.result.code);
    finishRun();
  } else {
    toWorkshop();
  }
}
get("abort").onclick=stopOrSkip;
get("return").onclick=stopOrSkip;
get("edit").onclick=toWorkshop;
get("finish").onclick=showBest;

function updateHud() {
  const progress=get("progress");
  const fraction=Math.min(1,run.distance/RoverSim.course.finish);
  const whole=fraction===1 ? 100 : Math.min(99,Math.round(fraction*100));
  progress.style.setProperty("--position",fraction*100+"%");
  if (progress.getAttribute("aria-valuenow")!==String(whole)) {
    progress.setAttribute("aria-valuenow",whole);
    get("percent").textContent=whole+"%";
  }
  if (opening) return;
  const percent=Math.round(100*run.charge/batteries[run.build.battery].charge);
  const distance=displayDistance(run.distance);
  const charge=percent+"%";
  let status="Driving";
  if(run.shieldHit!==null && (run.tick-run.shieldHit)*step<.8) status="Blocked!";
  else if(run.jump?.rocket) status="Rocket jump!";
  else if(run.boosting) status="Boost!";
  else if(run.recoveredAt!==null && (run.tick-run.recoveredAt)*step<.8) status="Recharged!";
  else if(run.drop && !run.drop.landed) status="Incoming!";
  else if(run.floating) status="Floating";
  else if(run.jump) status="Jump!";
  else if(run.turbo) status="Turbo!";
  else if(run.gateOpen && run.distance<RoverSim.course.gate+2) status="Braking";
  else if(run.scan && !run.scan.complete && run.build.chip!=="empty") status="Scanning";
  else if(run.distance>=RoverSim.course.crest && run.distance<RoverSim.course.crest+6) status="Checkpoint";
  if(get("status").textContent!==status) get("status").textContent=status;
  if(get("distance").textContent!==distance) get("distance").textContent=distance;
  if(get("charge").textContent!==charge) {
    get("charge").textContent=charge;
    meter(get("powerBar"),Math.ceil(percent*budget/100));
  }
}

function frame(now) {
  const elapsed=Math.max(0,Math.min((now-lastTime)/1000,.1));
  lastTime=now;
  if(view==="run" && !run.result && !document.hidden) {
    accumulator+=elapsed*playback;
    while(accumulator>=step && !run.result) {
      update(run);
      accumulator-=step;
    }
    updateHud();
    if(run.result) {
      run.effectStart=now;
      if (!opening && Factory.settleTime(run.result.code)) {
        get("status").textContent=({grip:"Losing grip",sunk:"Splash!",crate:"Crushed!",late:"Clipped!"})[run.result.code]||"Crash!";
        get("abort").textContent=get("return").textContent="Show results";
      }
    }
    needsPaint=true;
  }
  // Keep the camera on the failure in real time, even at 4x simulation speed.
  const duration=run?.result ? Factory.settleTime(run.result.code) : 0;
  const age=run?.result ? now-run.effectStart : 0;
  if (view==="run" && run.result && (lowMotion.matches || age>=duration)) {
    if(!opening) finishRun();
    else if(!promptShown) {
      promptShown=true;
      needsPaint=true;
      get("collision").showModal();
    }
  }
  const effects=run?.result && age<Math.max(duration,900);
  if(needsPaint || (!lowMotion.matches && (effects || (view==="workshop" && now-lastPaint>90)))) {
    Factory.render(canvas,available,view==="summary"?best.build:build,activeSlot,
      view==="summary"?null:run,lowMotion.matches?(run?.effectStart??0)+Math.max(duration,900):now);
    lastPaint=now;
    needsPaint=false;
  }
  requestAnimationFrame(frame);
}

setupWorkshop();
updateSpeed();
Factory.progressIcons(get("marker"),get("finish-marker"));
Factory.icon(get("chip-icon"),"chip","empty");
new ResizeObserver(sizeTrack).observe(canvas);
switchView("run");
document.addEventListener("visibilitychange",()=>{ lastTime=performance.now(); });
document.fonts.load("16px Jersey").catch(()=>document.fonts.ready).then(()=>{
  lastTime=performance.now();
  requestAnimationFrame(frame);
});
