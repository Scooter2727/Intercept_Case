"use strict";
const TrackPreview=(()=>{
  const panel=document.getElementById("preview-dialog");
  const canvas=document.getElementById("scout");
  const range=document.getElementById("seek");
  const play=document.getElementById("flyover");
  const readout=document.getElementById("scout-distance");
  const label=document.getElementById("scout-name");
  const {gate,hill,curtain,drop,water,finish}=RoverSim.course;
  const stops=[
    {name:"Door",at:gate,description:"Security door"},
    {name:"Ramp",at:hill,description:"Steep climb"},
    {name:"Curtain",at:curtain,description:"Strip curtain"},
    {name:"Crate",at:drop,description:"Falling crate"},
    {name:"Water",at:water,description:"Water crossing"},
    {name:"Finish",at:finish,description:"Finish line"}
  ];
  let distance=0,frame=0,lastTime=0,rover;
  range.max=finish;
  for(const stop of stops) {
    const button=document.createElement("button");
    const metres=document.createElement("span");
    button.textContent=stop.name;
    metres.textContent=stop.at+" m";
    button.append(metres);
    button.onclick=()=>seek(stop.at);
    document.getElementById("landmarks").append(button);
    stop.button=button;
  }

  function draw() {
    Factory.preview(canvas,distance,rover);
    const metres=Math.round(distance*2)/2;
    readout.textContent=metres+" / "+finish+" m";
    range.value=metres;
    range.style.setProperty("--progress",100*distance/finish+"%");
    const nearest=stops.reduce((a,b)=>Math.abs(a.at-distance)<=Math.abs(b.at-distance)?a:b);
    const start=distance<gate/2;
    label.textContent=start?"Start":nearest.description;
    for(const stop of stops) stop.button.setAttribute("aria-pressed",!start && stop===nearest);
  }
  function resize() {
    if(!panel.open || !canvas.clientHeight) return;
    canvas.height=Factory.artHeight;
    canvas.width=Math.round(canvas.height*canvas.clientWidth/canvas.clientHeight);
    draw();
  }
  function pause() {
    cancelAnimationFrame(frame);
    frame=0;
    play.textContent=distance>=finish?"Replay":"Play";
  }
  function seek(value) {
    distance=Math.max(0,Math.min(finish,value));
    pause();
    draw();
  }
  function advance(now) {
    distance=Math.min(finish,distance+Math.min(80,now-lastTime)*.013);
    lastTime=now;
    draw();
    if(distance>=finish) pause();
    else frame=requestAnimationFrame(advance);
  }
  play.onclick=()=>{
    if(frame) return pause();
    if(distance>=finish) distance=0;
    play.textContent="Pause";
    lastTime=performance.now();
    frame=requestAnimationFrame(advance);
  };
  range.oninput=()=>seek(range.valueAsNumber);
  range.onpointerdown=pause;
  let drag;
  canvas.onpointerdown=event=>{
    if(!event.isPrimary || event.button!==0) return;
    pause();
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,at:distance};
  };
  canvas.onpointermove=event=>{
    if(!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    const pixelsPerMetre=Math.min(12,canvas.width/35)*canvas.clientWidth/canvas.width;
    seek(drag.at+(drag.x-event.clientX)/pixelsPerMetre);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  panel.onclose=pause;
  new ResizeObserver(resize).observe(canvas);
  return {
    open(build) {
      rover=build;
      distance=0;
      pause();
      panel.showModal();
      resize();
    }
  };
})();
