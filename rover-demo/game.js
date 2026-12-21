"use strict";
const { chips, batteries, tires, boosters, floats, step, cost, budget, buildCostWith, createRun, update } = RoverSim;
const get = id => document.getElementById(id);
const canvas = get("track");
const game = get("game");
const saveKey="rover-run.progress.v2";
const previousKey="rover-run.progress.v1";
const outcomes={
  finish:"Cleared",battery:"No power",grip:"No grip",curtain:"Curtain",
  crate:"Crushed",late:"Clipped",sunk:"Sank"
};
function loadProgress() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey)??localStorage.getItem(previousKey));
    if(!data) return null;
    // Import previous designs and records that qualify under the new limit.
    const validBuild=b=>b && b.chip!=="empty" && Object.entries(RoverSim.slots)
      .every(([field,options])=>Object.hasOwn(options,b[field])) && cost(b)<=budget;
    const validRun=r=>
      r && validBuild(r.build) && Number.isFinite(r.distance) && r.distance>0 &&
      r.distance<=RoverSim.course.finish && Number.isFinite(r.charge) && Number.isSafeInteger(r.tick);
    const runs=[data.best,...Object.values(data.records??{})].filter(validRun)
      .map(({build,distance,charge,tick})=>({build,distance,charge,tick}));
    const wins=runs.filter(r=>r.distance===RoverSim.course.finish);
    const records={};
    for(const r of wins) {
      if(!records.fastest || r.tick<records.fastest.tick) records.fastest=r;
      if(!records.cheapest || cost(r.build)<cost(records.cheapest.build)) records.cheapest=r;
      if(!records.reserve || batteryPercent(r)>batteryPercent(records.reserve)) records.reserve=r;
    }
    const best=records.fastest??runs.sort((a,b)=>b.distance-a.distance)[0];
    const current=data.build??data.garage?.build;
    const chosen=validBuild(current)?current:best?.build;
    const attempts=Number.isSafeInteger(data.attempts) && data.attempts>0?data.attempts:0;
    // Earlier saves have personal bests but no history of attempts.
    const firstClear=wins.length && attempts && validRun(data.firstClear) &&
      data.firstClear.distance===RoverSim.course.finish ? data.firstClear : null;
    const recent=Array.isArray(data.recent)?data.recent.slice(-2).filter(r=>
      validRun(r) && Object.hasOwn(outcomes,r.code) && r.tick>0 &&
      r.charge>=0 && r.charge<=batteries[r.build.battery].charge):[];
    return chosen?{build:{...chosen},best,records,attempts,firstClear,recent}:null;
  } catch { return null; }
}

const savedGame=loadProgress();
const build=savedGame?.build??{...RoverSim.starter};
function saveProgress() {
  // Offline previews may block storage. In that case the current session still works.
  try { localStorage.setItem(saveKey,JSON.stringify({build,best,records,attempts,firstClear,recent})); } catch {}
}

function points(amount) {
  return amount+(amount===1?" pt":" pts");
}

const parts = {
  chip: {
    slot:"Chip", title:"On-device AI", prompt:"Pick a chip to recognize obstacles.",
    data:chips,
    items:{
      empty:{name:"Empty socket",short:"Empty"},
      lite:{name:"Eco",short:"Eco"},
      core:{name:"Halden H2 Vision",short:"H2 Vision"},
      pro:{name:"Rapid",short:"Rapid"}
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
      raft:{name:"Speed raft",short:"Raft",plus:"Full speed on water",minus:"Costs one more point"}
    }
  }
};

let view="title";
let activeSlot="chip";
let opening=true;
let promptShown=false;
let run=null;
let best=savedGame?.best??null;
let attempts=savedGame?.attempts??0;
let firstClear=savedGame?.firstClear??null;
const records=savedGame?.records??{};
const recent=savedGame?.recent??[];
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
    chip:"Switch chips to balance speed, accuracy and power.",
    battery:"A bigger pack takes you farther. Keep the stock one until you need more power.",
    tires:"Grip tires help on hills. Swap parts freely within your "+budget+"-point budget.",
    booster:"Rockets help stock tires climb and let you dodge falling crates.",
    float:"A float ring gets you across water. A raft gets you there faster."
  };
  const lessons=[
    null,
    ["Scanner",build.chip==="empty"?"Pick any chip. It scans for doors right on the rover.":"Compare the green bars for speed, energy efficiency and accuracy."],
    ["Build budget",hints[activeSlot]],
    ["Test run","Preview the track or hit Run. Each launch counts as one attempt. "+speedTip]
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

function meter(node,amount,segments=powerSegments) {
  if(!node.childElementCount) {
    for(let i=0;i<segments;i++) node.append(element("span"));
  }
  Array.from(node.children).forEach((segment,i)=>segment.classList.toggle("on",i<amount));
}

function message(text,error=false) {
  get("feedback").dataset.error=error;
  get("feedback").textContent=text;
}

function fit(key) {
  if(!RoverSim.equip(build,activeSlot,key)) {
    const over=buildCostWith(build,activeSlot,key)-budget;
    message(points(over)+" over budget. Swap out a pricier part.",true);
    return;
  }
  saveProgress();
  if(lesson && lesson<3) {
    nextLesson();
    return;
  }
  updateWorkshop();
  if(activeSlot==="chip" && key==="core") message("Halden H2 Vision spots curtains in one scan.");
}

const chipLabels=["Processor","Processing speed","Energy efficiency","Recognition accuracy","Cost"];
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
  for(const value of chipRatings(key)) {
    const cell=element("span","rating");
    const bars=element("span","segments");
    for(let i=0;i<3;i++) bars.append(element("span",i<value?"filled":""));
    cell.append(bars);
    card.append(cell);
  }
  card.append(element("b","part-cost",points(chips[key].cost)),element("span","price"));
}

function priceTag(card) {
  const {field,key}=card.dataset;
  const amount=RoverSim.slots[field][key].cost;
  const fitted=build[field]===key;
  const excess=buildCostWith(build,field,key)-budget;
  const tag=card.querySelector(".price");
  const action=fitted?"Fitted":excess>0?excess+" over":"Fit";
  card.dataset.over=excess>0;
  card.setAttribute("aria-pressed",fitted);
  card.setAttribute("aria-disabled",excess>0);
  if(field==="chip") {
    tag.textContent=action;
    const item=parts.chip.items[key];
    const ratings=chipRatings(key).map((value,i)=>chipLabels[i+1]+" "+value+" of 3");
    card.setAttribute("aria-label",[item.name,...ratings,"Cost "+points(amount),action].join(", "));
  } else {
    tag.replaceChildren(element("b","part-cost",amount?points(amount):"Free"),element("small","",action));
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
        heading.append(element("strong","",item.name));
        if(field==="battery") heading.append(element("span","stat",batteries[key].charge+" units"));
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
  const used=cost(build);
  get("budget-value").textContent=used+" / "+points(budget);
  meter(get("budget-bar"),used,budget);
  get("part-title").textContent=group.title;
  get("choices").dataset.field=activeSlot;
  message(group.prompt);
  for(const tab of get("slots").children) {
    const field=tab.dataset.slot;
    const key=build[field];
    tab.dataset.equipped=key;
    tab.setAttribute("aria-pressed",field===activeSlot);
    tab.querySelector("small").textContent=parts[field].items[key].short;
    Factory.icon(tab.querySelector("canvas"),field,key,true);
  }
  for(const card of get("choices").querySelectorAll(".part")) {
    card.hidden=card.dataset.field!==activeSlot;
    if(!card.hidden) priceTag(card);
  }
  const callout=get("callout");
  callout.hidden=view!=="workshop" || !!lesson || activeSlot!=="chip" || build.chip!=="empty";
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
  get("preview-track").hidden=view!=="workshop";
  get("recent").hidden=view!=="workshop" || recent.length<2;
  get("share-best").hidden=view!=="workshop" || !records.fastest;
  const canShare=view==="summary"?!!records.fastest:view==="result" && run.result.code==="finish";
  get("finish").hidden=view==="summary" || canShare;
  get("share-score").hidden=!canShare;
  get("edit").textContent=view==="summary"?"Use this build":"Try again";
  get("speed").hidden=opening || !(view==="workshop" || driving);
  get("abort").hidden=opening || !driving;
  get("hud").hidden=opening || !driving;
  get("status").hidden=opening || !driving;
  get("scan-readout").hidden=true;
  get("hud").removeAttribute("data-scan");
  get("record").hidden=!best || (!driving && (view!=="workshop" || !!records.fastest));
  sizeTrack();
}

function finishRun() {
  const cleared=run.result.code==="finish";
  const faster=cleared && records.fastest && run.tick<records.fastest.tick;
  const improved=!best || run.distance>best.distance || faster;
  const entry={distance:run.distance,build:{...run.build},charge:run.charge,tick:run.tick};
  // Compare consecutive tests, even if neither was a personal best.
  recent.push({...entry,code:run.result.code});
  if(recent.length>2) recent.shift();
  if(improved) best=entry;
  if(cleared) {
    if(!records.fastest) firstClear=entry;
    records.fastest=best;
    if(!records.cheapest || cost(entry.build)<cost(records.cheapest.build)) records.cheapest=entry;
    if(!records.reserve || batteryPercent(entry)>batteryPercent(records.reserve)) records.reserve=entry;
  }
  saveProgress();
  get("report").textContent=faster?"Fastest run":improved?"New record":"Run report";
  get("best").textContent="Best "+displayDistance(best.distance);
  get("record").textContent=get("best").textContent;
  const target=RoverShare.target;
  if(target && (!records.fastest || firstClear===entry)) {
    get("report").textContent=!cleared?"Attempt "+attempts:
      attempts<target?"Challenge won!":attempts===target?"Score matched!":"Course cleared";
    get("best").textContent="Target "+target+(target===1?" try":" tries");
  }
  get("score").textContent=reportDistance(entry);
  get("result-title").textContent=run.result.title;
  get("result-detail").textContent=run.result.detail;
  showBuild(entry,null,recent.length===2);
  switchView("result");
  get("result-title").focus({preventScroll:true});
}

function batteryPercent(entry) {
  return Math.round(100*entry.charge/batteries[entry.build.battery].charge);
}

function reportDistance(entry) {
  return Number(entry.distance.toFixed(1))+" m";
}

function compareRuns(showParts=false) {
  const button=get("compare-mode");
  button.textContent=showParts?"Stats":"Parts";
  button.setAttribute("aria-label",showParts?"Compare results":"Compare installed parts");
  const body=get("compare-rows");
  body.replaceChildren();
  function row(label,value,field) {
    const tr=element("tr");
    const heading=element("th","",label);
    heading.scope="row";
    tr.append(heading);
    for(const entry of recent) {
      const cell=element("td");
      if(field) cell.append(icon(field,entry.build[field],true));
      cell.append(value(entry));
      if(label==="Result") cell.dataset.cleared=entry.code==="finish";
      tr.append(cell);
    }
    body.append(tr);
  }
  for(const [field,group] of Object.entries(parts)) {
    if(field==="chip" || showParts) row(group.slot,r=>group.items[r.build[field]].short,field);
  }
  if(!showParts) {
    row("Distance",reportDistance);
    row("Run time",r=>(r.tick*step).toFixed(2)+" s");
    row("Charge left",r=>batteryPercent(r)+"%");
  }
  row("Build cost",r=>points(cost(r.build)));
  if(!showParts) row("Result",r=>outcomes[r.code]);
  button.onclick=()=>compareRuns(!showParts);
}

function showBuild(entry,category,compare=false) {
  const saved=entry.build;
  const batteryLeft=batteryPercent(entry);
  const cleared=entry.distance>=RoverSim.course.finish;
  get("run-time").textContent=(entry.tick*step).toFixed(2)+" s";
  get("result-detail").hidden=cleared && !firstClear;
  get("result-detail").classList.toggle("first-finish",cleared);
  if(cleared && firstClear) {
    get("result-detail").textContent=attempts===1?"First try!":"First finish in "+attempts+" attempts";
  }
  get("records").hidden=!cleared;
  if(cleared) {
    get("fastest").textContent=(records.fastest.tick*step).toFixed(2)+" s";
    get("cheapest").textContent=points(cost(records.cheapest.build));
    get("reserve").textContent=batteryPercent(records.reserve)+"%";
    for(const button of get("records").children) {
      button.setAttribute("aria-pressed",button.dataset.record===category);
    }
  }
  get("compare-slot").hidden=!compare;
  get("loadout").hidden=get("run-stats").hidden=compare;
  if(compare) {
    get("compare-latest").textContent="This run";
    compareRuns();
  } else {
    get("run-stats").textContent=batteryLeft+"% battery left";
    showParts(saved,get("loadout"));
  }
}

function showParts(saved,container) {
  container.replaceChildren();
  for(const [field,group] of Object.entries(parts)) {
    const item=element("div");
    const key=saved[field];
    item.append(icon(field,key),element("span","",group.items[key].name));
    container.append(item);
  }
  const total=element("div","build-total");
  total.append(element("span","","Build cost "+cost(saved)+" / "+budget));
  container.append(total);
}

function launch() {
  if(build.chip==="empty") {
    if(lesson) setLesson(1);
    else { activeSlot="chip"; updateWorkshop(); }
    message("Fit a processor before running.",true);
    get("choices").querySelector('.part[aria-disabled="false"]:not([hidden])')?.focus({preventScroll:true});
    return;
  }
  if(lesson) setLesson(0);
  // Count a valid launch even if the player returns to the workshop mid-run.
  // The scripted opening crash uses firstRun() and never passes through here.
  if(!records.fastest) {
    attempts++;
    saveProgress();
  }
  accumulator=0;
  lastTime=performance.now();
  run=createRun(build);
  run.previousBest=best?.distance;
  switchView("run");
  Factory.icon(get("scan-chip"),"chip",build.chip,true);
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
  get("score").textContent=reportDistance(selectedRun);
  get("result-title").textContent=selectedRun.distance>=RoverSim.course.finish?"Course cleared":"Best build";
  get("result-detail").textContent="Use this build to try another combination in the workshop.";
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
get("preview-track").onclick=()=>TrackPreview.open(build);
get("recent").onclick=()=>{
  get("history-table").append(get("comparison"));
  get("compare-latest").textContent="Latest";
  compareRuns();
  get("history-dialog").showModal();
};
get("history-dialog").onclose=()=>get("compare-slot").append(get("comparison"));
get("share-score").onclick=get("share-best").onclick=()=>{
  const entry=firstClear??records.fastest;
  RoverShare.open(entry,firstClear?attempts:null,batteryPercent(entry));
};
get("new-game").onclick=()=>get("reset-game").showModal();
get("reset-game").onclose=()=>{
  if(get("reset-game").returnValue!=="reset") return;
  try { localStorage.removeItem(saveKey); localStorage.removeItem(previousKey); } catch {}
  Object.assign(build,RoverSim.starter);
  best=null;
  attempts=0;
  firstClear=null;
  recent.length=0;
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

function updateScanner() {
  const scan=Factory.scanFrame(run);
  const readout=get("scan-readout");
  const hud=get("hud");
  // Keep the pass count visible until the rover drives through the obstacle.
  const confirmed=!run.result && run.scan?.complete && run.scan.target!=="drop";
  readout.hidden=!scan && !confirmed;
  get("status").hidden=!readout.hidden;
  if(scan) {
    get("course").style.setProperty("--beam",scan.color);
    hud.dataset.scan=scan.chip;
    const pulse=lowMotion.matches ? .6 : Math.sin(scan.phase*Math.PI);
    hud.style.setProperty("--pulse",pulse.toFixed(2));
  } else if(hud.hasAttribute("data-scan")) {
    hud.removeAttribute("data-scan");
  }
  if(readout.hidden) return;
  const chip=parts.chip.items[run.build.chip].short;
  const count=run.scan.passes;
  const phase=scan?"Scan "+scan.pass+(count>1?" of "+count:""):count+(count===1?" scan":" scans");
  const label=chip+" · "+phase;
  readout.classList.toggle("confirmed",!!confirmed);
  if(get("scan-text").textContent!==label) get("scan-text").textContent=label;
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
  updateScanner();
  const percent=Math.round(100*run.charge/batteries[run.build.battery].charge);
  const distance=displayDistance(run.distance);
  const charge=percent+"%";
  let status="Driving";
  if(run.jump?.rocket) status="Rocket jump!";
  else if(run.boosting) status="Boost!";
  else if(run.drop && !run.drop.landed) status="Incoming!";
  else if(run.floating) status="Floating";
  else if(run.jump) status="Jump!";
  else if(run.distance>=RoverSim.course.crest && run.distance<RoverSim.course.crest+6) status="Checkpoint";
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
    accumulator+=elapsed*playback;
    while(accumulator>=step && !run.result) {
      update(run);
      accumulator-=step;
    }
    updateHud();
    if(run.result) {
      run.effectStart=now;
      if (!opening && Factory.settleTime(run.result.code)) {
        get("status").textContent=({grip:"Losing grip",sunk:"Splash!",crate:"Crushed!",late:"Clipped!",finish:"Course cleared!"})[run.result.code]||"Crash!";
        if(run.result.code==="finish") get("speed").hidden=true;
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
      view==="summary"?null:run,lowMotion.matches?(run?.effectStart??0)+Math.max(duration,900):now,lowMotion.matches);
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
