"use strict";
// Full-screen look-ahead: the track fills the screen with only a slider and a Back button.
const TrackPreview=(()=>{
  const panel=document.getElementById("preview-dialog");
  const canvas=document.getElementById("scout");
  const range=document.getElementById("seek");
  const {finish}=RoverSim.course;
  let distance=0,rover;
  range.max=finish;

  function draw() {
    Factory.preview(canvas,distance,rover);
    const metres=Math.round(distance*2)/2;
    range.value=metres;
    range.setAttribute("aria-valuetext",metres+" of "+finish+" metres");
    range.style.setProperty("--progress",100*distance/finish+"%");
  }
  function resize() {
    if(!panel.open || !canvas.clientHeight) return;
    canvas.height=Factory.artHeight;
    canvas.width=Math.round(canvas.height*canvas.clientWidth/canvas.clientHeight);
    draw();
  }
  function seek(value) {
    distance=Math.max(0,Math.min(finish,value));
    draw();
  }
  range.oninput=()=>seek(range.valueAsNumber);
  // Dragging the track itself also scrolls the view.
  let drag;
  canvas.onpointerdown=event=>{
    if(!event.isPrimary || event.button!==0) return;
    canvas.setPointerCapture(event.pointerId);
    drag={x:event.clientX,at:distance};
  };
  canvas.onpointermove=event=>{
    if(!drag || !canvas.hasPointerCapture(event.pointerId)) return;
    const pixelsPerMetre=Math.min(12,canvas.width/35)*canvas.clientWidth/canvas.width;
    seek(drag.at+(drag.x-event.clientX)/pixelsPerMetre);
  };
  canvas.onlostpointercapture=()=>{drag=null;};
  new ResizeObserver(resize).observe(canvas);
  return {
    open(build) {
      rover=build;
      distance=0;
      panel.showModal();
      resize();
    }
  };
})();
