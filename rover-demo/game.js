"use strict";
const { chips, batteries, tires, boosters, floats, step, cost, price, createRun, update } = RoverSim;
const get = id => document.getElementById(id);
const canvas = get("track");
const game = get("game");
const saveKey="rover-run.progress.v1";
function loadProgress() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey));
    const garage=data?.garage;
    if(!garage || !Number.isSafeInteger(garage.tokens) || garage.tokens<0) return null;
    const validBuild=b=>b && b.chip!=="empty" && Object.entries(RoverSim.slots).every(([field,options])=>
      Object.hasOwn(options,b[field]) && Object.hasOwn(options,garage.unlocked[field]) &&
      options[b[field]].cost<=options[garage.unlocked[field]].cost);
    if(!validBuild(garage.build)) return null;
    const validRun=r=>r && validBuild(r.build) && Number.isFinite(r.distance) &&
      Number.isFinite(r.charge) && Number.isSafeInteger(r.tick) && Number.isSafeInteger(r.tokens);
    if(data.best && !validRun(data.best)) return null;
    if(data.best?.distance===RoverSim.course.finish &&
       !["fastest","cheapest","reserve"].every(key=>validRun(data.records?.[key]))) return null;
    return data;
  } catch { return null; }
}

const savedGame=loadProgress();
const garage=savedGame?.garage??RoverSim.newGarage();
const build=garage.build;
function saveProgress() {
  // Offline previews may block storage. In that case the current session still works.
  try { localStorage.setItem(saveKey,JSON.stringify({garage,best,records})); } catch {}
}

function tokens(amount) {
  return amount+" token"+(amount===1?"":"s");
}


const parts = {
  chip: {
    slot:"Chip", title:"On-device AI", prompt:"Pay only the difference to upgrade.",
    data:chips,
    items:{
      empty:{name:"Empty socket",short:"Empty"},
      lite:{name:"Eco",short:"Eco",specialty:"Battery life"},
      core:{name:"Halden H2 Vision",short:"H2 Vision",specialty:"Classification"},
      pro:{name:"Rapid",short:"Rapid",specialty:"Reaction time"}
    }
  },
  battery: {
    slot:"Battery", title:"Battery packs", prompt:"More capacity keeps your chip running longer.",
    data:batteries,
    items:{
      standard:{name:"Standard",short:"Stock",plus:"Included with rover",minus:"Shortest range"},
      extended:{name:"Plus pack",short:"Plus",plus:"Almost twice the range",minus:"Can run dry with Vision"},
      max:{name:"Max pack",short:"Max",plus:"Longest range",minus:"Highest pack cost"}
    }
  },
  tires: {
    slot:"Wheels", title:"Wheel sets", prompt:"Climb the slope or launch over it.",
    data:tires,
    items:{
      standard:{name:"Standard tires",short:"Stock",plus:"Fast rocket climb",minus:"Need uphill thrust"},
      grip:{name:"Grip tires",short:"Grip",plus:"Climb without fuel",minus:"Slower uphill"},
      spring:{name:"Spring wheels",short:"Spring",plus:"Jump for early scans",minus:"Jumps use power"}
    }
  },
  booster: {
    slot:"Rockets", title:"Rocket boosters", prompt:"Rockets help stock tires climb and dodge at X.",
    data:boosters,
    items:{
      none:{name:"No booster",short:"None",plus:"Saves power",minus:"Cannot dodge crates"},
      jet:{name:"Single rocket",short:"Single",plus:"Uses less power",minus:"Needs a fast chip"},
      twin:{name:"Twin rockets",short:"Twin",plus:"Even Eco can dodge",minus:"Highest power burst"}
    }
  },
  float: {
    slot:"Float", title:"Water crossing", prompt:"No float? Springs + twin rockets jump water.",
    data:floats,
    items:{
      none:{name:"No float",short:"None",plus:"Fastest with a jump",minus:"Sinks without one"},
      tube:{name:"Float ring",short:"Ring",plus:"Keeps rover afloat",minus:"Slower crossing"},
      raft:{name:"Speed raft",short:"Raft",plus:"Full speed on water",minus:"Costs an extra token"}
    }
  }
};

let view="title";
let activeSlot="chip";
let opening=true;
let promptShown=false;
let run=null;
let best=savedGame?.best??null;
const records=savedGame?.records??{};
let selectedRun=null;
let playback=1;
let accumulator=0;
let lastTime=0;
let lastPaint=0;
let available=0;
let needsPaint=true;
const lowMotion=window.matchMedia("(prefers-reduced-motion: reduce)");
let lesson=0;
let lastPortrait=0;
const powerSegments=12;

function drawPip(time) {
  const t=lowMotion.matches?0:time;
  if(get("collision").open) Intro.avatar(get("pip-intro"),t,"alert");
  if(lesson) Intro.avatar(get("pip"),t,lesson===3?"cheer":"happy");
  lastPortrait=time;
}

function guideText() {
  const speedTip=playback===4?"You’re at top speed.":"Tap "+playback+"× to speed up.";
  const hints={
    chip:"Each upgrade costs only the difference. You can switch back for free.",
    battery:"A bigger pack takes you farther. Keep the stock one until you need more power.",
    tires:"Grip tires cost 1 token. Every part you unlock is yours to keep.",
    booster:"Rockets help stock tires climb and let you dodge falling crates.",
    float:"A float ring gets you across water. A raft gets you there faster."
  };
  const lessons=[
    null,
    ["Scanner",build.chip==="empty"?"Tap Eco to spend 3 tokens. It scans for doors right on the rover.":"Eco saves power. Halden H2 Vision spots subtle details. Rapid reacts fastest."],
    ["Upgrades",hints[activeSlot]],
    ["Collect tokens","Hit Run to collect gold tokens. You keep them even if you crash. "+speedTip]
  ];
  const [title,body]=lessons[lesson];
  get("lesson").textContent=title;
  get("instruction").textContent=body;
  get("step-count").textContent=lesson+" / 3";
  get("next-step").hidden=lesson===1 && build.chip==="empty";
  get("next-step").textContent=lesson===3?"Got it":"Next";
  get("skip-tour").hidden=lesson===3;
}

function setLesson(stepNumber,slot) {
  lesson=stepNumber;
  if(lesson) {
    game.dataset.guide=lesson;
    activeSlot=slot || [null,"chip","tires",activeSlot][lesson];
    guideText();
    drawPip(performance.now());
  } else {
    delete game.dataset.guide;
  }
  get("guide").hidden=!lesson;
  get("help").hidden=!!lesson || view!=="workshop";
  updateWorkshop();
  const focus=lesson===3?get("run"):get("slots").querySelector('[aria-pressed="true"]');
  focus.focus({preventScroll:true});
  sizeTrack();
}

function nextLesson() {
  setLesson(lesson===3?0:lesson+1);
}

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
    for(let i=0;i<powerSegments;i++) node.append(element("span"));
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
  const needed=price(garage,activeSlot,key);
  if(!RoverSim.equip(garage,activeSlot,key)) {
    if(build.chip==="empty") {
      message("Fit Eco to unlock the scanner first.",true);
    } else {
      message("Collect "+(needed-garage.tokens)+" more token"+(needed-garage.tokens===1?"":"s")+" on the track.",true);
    }
    return;
  }
  saveProgress();
  if(lesson && lesson<3) {
    nextLesson();
    return;
  }
  updateWorkshop();
  if(activeSlot==="chip" && key==="core") message("Halden H2 Vision spots curtains in one scan.");
  else if(needed>0) message(parts[activeSlot].items[key].name+" unlocked and fitted.");
}

// The cost row stays fixed even when a previous purchase discounts an upgrade.
function tokenPrice(amount) {
  const coin=element("canvas","coin");
  coin.setAttribute("aria-hidden","true");
  Factory.tokenIcon(coin);
  const row=element("b","token-count");
  row.append(coin,document.createTextNode(String(amount)));
  return row;
}

const chipLabels=["Processor","Processing speed","Energy efficiency","Recognition accuracy","Cost","Specialty"];
function chipRatings(key) {
  const chip=chips[key];
  const options=Object.values(chips).filter(c=>Number.isFinite(c.scan));
  const rank=field=>options.filter(c=>c[field]>=chip[field]).length;
  return [rank("scan"),rank("draw"),chip.accuracy];
}

function chipColumn(card,key,item) {
  const heading=element("span","processor");
  heading.append(icon("chip",key));
  if(key==="core") heading.append(element("span","maker","Halden"));
  heading.append(element("strong","",item.short));
  card.append(heading);
  chipRatings(key).forEach((value,index)=>{
    const cell=element("span","rating");
    const bars=element("span","segments");
    for(let i=0;i<3;i++) bars.append(element("span",i<value?"filled":""));
    cell.append(bars);
    if(index===0) cell.append(element("small","",describe("chip",key)));
    card.append(cell);
  });
  card.append(tokenPrice(chips[key].cost),element("span","specialty",item.specialty),element("span","price"));
}

function priceTag(card) {
  const {field,key}=card.dataset;
  const amount=price(garage,field,key);
  const fitted=build[field]===key;
  const missingChip=build.chip==="empty" && field!=="chip";
  const locked=amount>garage.tokens || missingChip;
  const tag=card.querySelector(".price");
  card.dataset.over=locked;
  card.setAttribute("aria-pressed",fitted);
  card.setAttribute("aria-disabled",locked);
  if(field==="chip") {
    const shortfall=locked && build.chip!=="empty";
    const action=fitted?"Fitted":!amount?"Fit":shortfall?"Need":locked?"Locked":"Buy";
    tag.replaceChildren(action);
    if(amount && build.chip!=="empty") tag.append(tokenPrice(shortfall?amount-garage.tokens:amount));
    const item=parts.chip.items[key];
    const ratings=chipRatings(key).map((value,i)=>chipLabels[i+1]+" "+value+" of 3");
    card.setAttribute("aria-label",[item.name,describe(field,key),...ratings,
      "Cost "+tokens(chips[key].cost),"Specialty "+item.specialty,
      shortfall?"Need "+tokens(amount-garage.tokens)+" more":action+(amount?" for "+tokens(amount):"")].join(", "));
  } else if(amount===0) {
    tag.replaceChildren(element("small","owned",fitted?"Fitted":"Owned"));
  } else {
    tag.replaceChildren(tokenPrice(amount),element("small","",locked?"Locked":"Buy"));
  }
}

function setupWorkshop() {
  const labels=element("div","chip-labels");
  labels.setAttribute("aria-hidden","true");
  for(const label of chipLabels) labels.append(element("span","",label));
  get("choices").append(labels);
  for(const [field,group] of Object.entries(parts)) {
    const tab=element("button");
    tab.dataset.slot=field;
    tab.setAttribute("aria-controls","choices");
    tab.append(icon(field,build[field],true),element("span","",group.slot),element("small"));
    tab.onclick=()=>{
      if(lesson && lesson<3) {
        if(build.chip==="empty") setLesson(1);
        else setLesson(2,field);
        return;
      }
      activeSlot=field;
      updateWorkshop();
    };
    get("slots").append(tab);

    for (const [key,item] of Object.entries(group.items)) {
      if(key==="empty") continue;
      const card=element("button","part");
      card.dataset.field=field;
      card.dataset.key=key;
      if(field==="chip") chipColumn(card,key,item);
      else {
        const lines=element("span","lines");
        const heading=element("span");
        const stat=describe(field,key);
        heading.append(element("strong","",item.name));
        if (stat) heading.append(element("span","stat",stat));
        const tag=element("span","price");
        lines.append(heading,element("span","trait","+ "+item.plus),element("span","trait","- "+item.minus));
        card.append(icon(field,key),lines,tag);
      }
      card.onclick=()=>fit(key);
      get("choices").append(card);
    }
  }
  updateWorkshop();
}

function updateWorkshop() {
  const group=parts[activeSlot];
  get("wallet-balance").textContent=tokens(garage.tokens);
  get("part-title").textContent=group.title;
  const chipFitted=build.chip!=="empty";
  get("choices").dataset.field=activeSlot;
  message(chipFitted?group.prompt:"Choose Eco to start scanning for 3 tokens.");
  for(const tab of get("slots").children) {
    const field=tab.dataset.slot;
    const key=build[field];
    tab.setAttribute("aria-pressed",field===activeSlot);
    tab.querySelector("small").textContent=parts[field].items[key].short;
    Factory.icon(tab.querySelector("canvas"),field,key,true);
  }
  for(const card of get("choices").querySelectorAll(".part")) {
    card.hidden=card.dataset.field!==activeSlot;
    if(!card.hidden) priceTag(card);
  }
  const callout=get("callout");
  callout.hidden=view!=="workshop" || !!lesson || activeSlot!=="chip" || chipFitted;
  needsPaint=true;
}

function displayDistance(distance) {
  return Math.floor(distance)+" m";
}

function sizeTrack() {
  const rect=canvas.getBoundingClientRect();
  if(!rect.height) return;
  const title=view==="title";
  const scale=title ? (rect.width<=rect.height ? 200/rect.width : 216/rect.height) : Factory.artHeight/rect.height;
  canvas.width=Math.round(rect.width*scale);
  canvas.height=title?Math.round(rect.height*scale):Factory.artHeight;
  const panel=get("console").getBoundingClientRect();
  const leftWidth=panel.left>rect.width*.32 && view!=="run"?panel.left-rect.left:rect.width;
  available=leftWidth*scale;
  needsPaint=true;
}

function switchView(next) {
  view=next;
  game.dataset.view=next;
  const driving=view==="run";
  get("title-screen").hidden=view!=="title";
  get("help").hidden=view!=="workshop" || !!lesson;
  get("progress").hidden=!(driving || view==="result");
  get("telemetry").hidden=!driving || opening;
  get("workshop").hidden=view!=="workshop";
  get("callout").hidden=view!=="workshop" || activeSlot!=="chip" || build.chip!=="empty";
  get("result").hidden=view!=="result" && view!=="summary";
  get("finish").hidden=view==="summary";
  get("edit").textContent=view==="summary"?"Use this build":"Try again";
  get("speed").hidden=opening || !(view==="workshop" || driving);
  get("abort").hidden=opening || !driving;
  get("hud").hidden=opening || !driving;
  get("status").hidden=opening || !driving;
  get("record").hidden=!best || (view!=="workshop" && !driving);
  sizeTrack();
}

function finishRun() {
  const cleared=run.result.code==="finish";
  const faster=cleared && records.fastest && run.tick<records.fastest.tick;
  const improved=!best || run.distance>best.distance || faster;
  const entry={distance:run.distance,build:{...run.build},charge:run.charge,tick:run.tick,tokens:run.tokens};
  if(improved) best=entry;
  if(cleared) {
    records.fastest=best;
    if(!records.cheapest || cost(entry.build)<cost(records.cheapest.build)) records.cheapest=entry;
    if(!records.reserve || batteryPercent(entry)>batteryPercent(records.reserve)) records.reserve=entry;
  }
  saveProgress();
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

function showBuild(entry,category) {
  const saved=entry.build;
  const batteryLeft=batteryPercent(entry);
  const cleared=entry.distance>=RoverSim.course.finish;
  get("run-time").textContent=(entry.tick*step).toFixed(2)+" s";
  get("result-detail").hidden=cleared;
  get("records").hidden=!cleared;
  if(cleared) {
    get("fastest").textContent=(records.fastest.tick*step).toFixed(2)+" s";
    get("cheapest").textContent=tokens(cost(records.cheapest.build));
    get("reserve").textContent=batteryPercent(records.reserve)+"%";
    for(const button of get("records").children) {
      button.setAttribute("aria-pressed",button.dataset.record===category);
    }
  }
  get("run-stats").textContent=cost(saved)+"-token build  ·  "+batteryLeft+"% battery left";
  showParts(saved,get("loadout"),entry.tokens);
}

function showParts(saved,container,earned) {
  container.replaceChildren();
  for(const [field,group] of Object.entries(parts)) {
    const item=element("div");
    const key=saved[field];
    item.append(icon(field,key),element("span","",group.items[key].name));
    container.append(item);
  }
  const reward=element("div","earnings");
  const coin=element("canvas","coin");
  Factory.tokenIcon(coin);
  const label=element("span");
  if(earned===undefined) label.id="collected";
  else label.textContent="+"+tokens(earned);
  reward.append(coin,label);
  container.append(reward);
}

function launch() {
  if(build.chip==="empty") {
    if(lesson) setLesson(1);
    else { activeSlot="chip"; updateWorkshop(); }
    message("Fit Eco before running.",true);
    get("choices").querySelector('[data-key="lite"]').focus({preventScroll:true});
    return;
  }
  if(lesson) setLesson(0);
  accumulator=0;
  lastTime=performance.now();
  run=createRun(build);
  run.previousBest=best?.distance;
  switchView("run");
  get("abort").textContent="Workshop";
  get("return").textContent="Back to workshop";
  showParts(build,get("live-parts"));
  updateHud();
  get("track-total").textContent="Goal "+displayDistance(RoverSim.course.finish);
  get(get("abort").offsetWidth?"abort":"return").focus({preventScroll:true});
  window.scrollTo(0,0);
}

function enterWorkshop(tour=false) {
  opening=false;
  game.removeAttribute("data-opening");
  if(best) get("record").textContent="Best "+displayDistance(best.distance);
  toWorkshop();
  if(tour) setLesson(1);
}

function toWorkshop() {
  if(run?.result) {
    const suggestion={grip:"tires",battery:"battery",crate:"booster",late:"booster",sunk:"float",curtain:"chip"};
    activeSlot=suggestion[run.result.code]||"chip";
  }
  run=null;
  switchView("workshop");
  updateWorkshop();
  get("slots").querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  window.scrollTo(0,0);
}

function showBest(category) {
  selectedRun=records[category]||best;
  const labels={fastest:"Fastest build",cheapest:"Lowest cost",reserve:"Most charge left"};
  get("report").textContent=labels[category]||"Best distance";
  get("best").textContent="";
  get("score").textContent=displayDistance(selectedRun.distance);
  get("result-title").textContent=selectedRun.distance>=RoverSim.course.finish?"Course cleared":"Best build";
  get("result-detail").textContent=selectedRun.build.chip==="empty"
    ?"Fit a chip to detect the door."
    :"The "+parts.chip.items[selectedRun.build.chip].name+" detected hazards in "+describe("chip",selectedRun.build.chip)+".";
  showBuild(selectedRun,category);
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
  if(lesson===3) guideText();
};
get("run").onclick=launch;
function firstRun() {
  run=createRun(RoverSim.bare);
  lastTime=performance.now();
  accumulator=0;
  switchView("run");
  updateHud();
}
get("start").onclick=()=>build.chip==="empty"?firstRun():enterWorkshop();
get("quick-build").onclick=()=>enterWorkshop();
get("new-game").onclick=()=>get("reset-game").showModal();
get("reset-game").onclose=()=>{
  if(get("reset-game").returnValue!=="reset") return;
  try { localStorage.removeItem(saveKey); } catch {}
  const fresh=RoverSim.newGarage();
  garage.tokens=fresh.tokens;
  garage.unlocked=fresh.unlocked;
  Object.assign(build,fresh.build);
  best=null;
  for(const key of Object.keys(records)) delete records[key];
  firstRun();
};
get("choose-chip").onclick=()=>get("collision").close("tour");
get("skip-intro").onclick=()=>get("collision").close("skip");
get("collision").onclose=()=>enterWorkshop(get("collision").returnValue==="tour");
get("next-step").onclick=nextLesson;
get("help").onclick=()=>setLesson(1);
get("skip-tour").onclick=()=>setLesson(0);
document.addEventListener("keydown",event=>{
  if(event.repeat) return;
  if(event.key==="Escape" && lesson) setLesson(0);
  if(view==="title" && event.key==="Enter" && !event.target.closest("button")) {
    event.preventDefault();
    get("start").click();
  }
});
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
get("edit").onclick=()=>{
  if(view==="summary") {
    Object.assign(build,selectedRun.build);
    saveProgress();
  }
  toWorkshop();
};
get("finish").onclick=()=>showBest(records.fastest?"fastest":undefined);
for(const button of get("records").children) {
  button.onclick=()=>showBest(button.dataset.record);
}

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
  if(run.jump?.rocket) status="Rocket jump!";
  else if(run.boosting) status="Boost!";
  else if(run.scan?.target==="curtain") {
    const count=run.scan.passes;
    status=run.curtainRecognized
      ?parts.chip.items[run.build.chip].short+" · "+count+(count===1?" scan":" scans")
      :"Scanning";
  }
  else if(run.drop && !run.drop.landed) status="Incoming!";
  else if(run.floating) status="Floating";
  else if(run.jump) status="Jump!";
  else if(run.gateOpen && run.build.chip!=="pro" && run.distance<RoverSim.course.gate+2) status="Braking";
  else if(run.scan && !run.scan.complete && run.build.chip!=="empty") status="Scanning";
  else if(run.distance>=RoverSim.course.crest && run.distance<RoverSim.course.crest+6) status="Checkpoint";
  if(get("bank").textContent!==String(garage.tokens)) {
    get("bank").textContent=garage.tokens;
    get("bank").parentElement.setAttribute("aria-label",tokens(garage.tokens)+" available");
  }
  const collected=run.tokens+" / "+RoverSim.tokenMarks.length+" tokens";
  if(get("collected").textContent!==collected) get("collected").textContent=collected;
  if(get("status").textContent!==status) get("status").textContent=status;
  if(get("distance").textContent!==distance) get("distance").textContent=distance;
  if(get("charge").textContent!==charge) {
    get("charge").textContent=charge;
    meter(get("powerBar"),Math.ceil(percent*powerSegments/100));
  }
}

function frame(now) {
  const elapsed=Math.max(0,Math.min((now-lastTime)/1000,.1));
  lastTime=now;
  if(view==="title") {
    if(needsPaint || (!lowMotion.matches && now-lastPaint>40)) {
      Intro.scene(canvas,lowMotion.matches?0:now);
      needsPaint=false;
      lastPaint=now;
    }
    requestAnimationFrame(frame);
    return;
  }
  if(view==="run" && !run.result && !document.hidden) {
    const before=run.tokens;
    accumulator+=elapsed*playback;
    while(accumulator>=step && !run.result) {
      update(run);
      accumulator-=step;
    }
    if(run.tokens>before) {
      garage.tokens+=run.tokens-before;
      saveProgress();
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
      drawPip(now);
    }
  }
  if(!lowMotion.matches && (lesson || get("collision").open) && now-lastPortrait>90) drawPip(now);
  const effects=run?.result && age<Math.max(duration,900);
  if(needsPaint || (!lowMotion.matches && (effects || (view==="workshop" && now-lastPaint>90)))) {
    Factory.render(canvas,available,view==="summary"?selectedRun.build:build,view==="summary"?null:activeSlot,
      view==="summary"?null:run,lowMotion.matches?(run?.effectStart??0)+Math.max(duration,900):now);
    lastPaint=now;
    needsPaint=false;
  }
  requestAnimationFrame(frame);
}

if(savedGame) {
  get("start-label").textContent="Continue";
  get("quick-build").hidden=true;
  get("new-game").hidden=false;
}
for(const canvas of document.querySelectorAll(".coin")) Factory.tokenIcon(canvas);
setupWorkshop();
updateSpeed();
Factory.progressIcons(get("marker"),get("finish-marker"));
for(const badge of document.querySelectorAll(".brand canvas")) Factory.brandIcon(badge);
Intro.avatar(get("help").querySelector("canvas"),0);
Intro.logo(get("wordmark"));
new ResizeObserver(sizeTrack).observe(canvas);
switchView("title");
document.addEventListener("visibilitychange",()=>{ lastTime=performance.now(); });
document.fonts.load("16px Jersey").catch(()=>document.fonts.ready).then(()=>{
  lastTime=performance.now();
  requestAnimationFrame(frame);
});
