"use strict";
const { chips, batteries, tires, starter, budget, step, cost, createRun, update } = RoverSim;
const get = id => document.getElementById(id);
const canvas = get("track");
const game = get("game");
const build = { ...starter };
const parts = {
  chip: {
    slot: "Processor", title: "Halden H-Series",
    prompt: "Choose a chip to turn on the scanner.",
    items: {
      empty: { name: "Empty socket", short: "Empty" },
      lite: { name: "Halden H1", short: "H1 Lite", plus: "Lowest power draw", minus: "Slow with big models" },
      core: { name: "Halden H2", short: "H2 Core", plus: "Handles larger models", minus: "Draws more than H1" },
      pro: { name: "Halden H3", short: "H3 Pro", plus: "Reacts the quickest", minus: "Highest power draw" }
    },
    data: chips
  },
  battery: {
    slot: "Battery", title: "Battery packs", prompt: "More capacity means more time on the track.",
    items: {
      standard: { name: "Standard pack", short: "Standard", plus: "Included with rover", minus: "Shorter range" },
      extended: { name: "Extended pack", short: "Extended", plus: "Nearly double range", minus: "Fewer credits for gear" }
    },
    data: batteries
  },
  tires: {
    slot: "Tires", title: "Wheel sets", prompt: "Pick a tread for the terrain ahead.",
    items: {
      standard: { name: "Standard tires", short: "Standard", plus: "Good on flat ground", minus: "Slip on steep hills" },
      grip: { name: "Grip tires", short: "Grip", plus: "Climb steep ramps", minus: "Cost two credits" }
    },
    data: tires
  },
  scan: {
    slot: "Scanner", title: "Scan modes", prompt: "Your chip runs this model on the rover.",
    items: {
      quick: { name: "Quick Scan", short: "Quick", plus: "Low processing time", minus: "Can misread markings" },
      detailed: { name: "Detailed Scan", short: "Detailed", plus: "Spots false hazards", minus: "Longer processing time" }
    },
    data: { quick: {cost:0}, detailed: {cost:0} }
  }
};

let view="run";
let activeSlot="chip";
let opening=true;
let promptShown=false;
let run=createRun(RoverSim.bare);
let best=null;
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
  if(field==="chip") return Math.round(RoverSim.scanSeconds(key,build.scan)*1000)+" ms";
  if(field==="battery") return batteries[key].charge+" units";
  return "";
}

function fit(key) {
  const removing=activeSlot==="chip" && build.chip===key;
  const next=removing?"empty":key;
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
      if(key==="empty") continue;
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
  message(chipFitted?"Scanner online. Tap the chip to remove it.":group.prompt);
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
    if(field==="chip") card.querySelector(".stat").textContent=describe(field,key);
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
  const improved=!best || run.distance>best.distance;
  if(improved) best={distance:run.distance,build:{...run.build},charge:run.charge};
  get("report").textContent=improved?"New record":"Run report";
  get("best").textContent="Best "+displayDistance(best.distance);
  get("record").textContent=get("best").textContent;
  get("score").textContent=displayDistance(run.distance);
  get("result-title").textContent=run.result.title;
  get("result-detail").textContent=run.result.detail;
  showBuild(run);
  switchView("result");
  get("result-title").focus({preventScroll:true});
}

function showBuild(entry) {
  const saved=entry.build;
  const batteryLeft=Math.round(100*entry.charge/batteries[saved.battery].charge);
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
    const suggestion={empty:"chip",grip:"tires",battery:"battery",decoy:"scan","late-marking":"chip","late-gate":"chip"};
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
    ?"Fit an H-Series chip to turn on the scanner and detect the door."
    :"Your "+parts.chip.items[best.build.chip].name+" ran "+parts.scan.items[best.build.scan].name+" on the rover.";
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
get("abort").onclick=toWorkshop;
get("return").onclick=toWorkshop;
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
  if(run.gateOpen && run.distance<RoverSim.course.gate+2) status="Braking";
  else if(run.scan && !run.scan.complete && run.build.chip!=="empty") status="Scanning";
  else if(run.distance>=RoverSim.course.crest && run.distance<RoverSim.course.crest+6) status="Checkpoint";
  if(get("status").textContent!==status) get("status").textContent=status;
  if(get("distance").textContent!==distance) get("distance").textContent=distance;
  if(get("charge").textContent!==charge) {
    get("charge").textContent=charge;
    meter(get("powerBar"),Math.ceil(percent/10));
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
      if (!opening) finishRun();
    }
    needsPaint=true;
  }
  if (opening && run.result && !promptShown && now-run.effectStart>=420) {
    promptShown=true;
    get("collision").showModal();
  }
  const effects=run?.result && now-run.effectStart<900;
  if(needsPaint || (!lowMotion.matches && (effects || (view==="workshop" && now-lastPaint>90)))) {
    Factory.render(canvas,available,view==="summary"?best.build:build,activeSlot,
      view==="summary"?null:run,lowMotion.matches?(run?.effectStart??0)+1000:now);
    lastPaint=now;
    needsPaint=false;
  }
  requestAnimationFrame(frame);
}

setupWorkshop();
updateSpeed();
Factory.progressIcons(get("marker"),get("finish-flag"));
Factory.icon(get("scanner-icon"),"scan","detailed");
new ResizeObserver(sizeTrack).observe(canvas);
switchView("run");
document.addEventListener("visibilitychange",()=>{ lastTime=performance.now(); });
document.fonts.ready.then(()=>{
  lastTime=performance.now();
  requestAnimationFrame(frame);
});
