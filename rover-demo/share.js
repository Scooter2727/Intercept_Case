"use strict";
const RoverShare=(()=>{
  const panel=document.getElementById("share-dialog");
  const card=document.getElementById("scorecard");
  const message=document.getElementById("challenge");
  const status=document.getElementById("share-status");
  const send=document.getElementById("send-score");
  const copy=document.getElementById("copy-score");
  const finish=RoverSim.course.finish;
  const title="Halden Microsystems’s Rover Run";
  const mission=document.getElementById("mission");
  const defaultMission=mission.textContent;
  let target=0;
  function readTarget() {
    target=Number(/^#beat=([1-9]\d{0,8})$/.exec(location.hash)?.[1]) || 0;
    mission.textContent=!target?defaultMission:target===1?
      "Can you clear "+finish+" m on your first try?":
      "Can you clear "+finish+" m in under "+target+" attempts?";
  }
  readTarget();
  window.addEventListener("hashchange",readTarget);
  let payload;

  // Only include a playable web address. Never forward a local file path,
  // credentials, tracking parameters or a previous player's challenge.
  function gameLink(count) {
    if(!/^https?:$/.test(location.protocol) ||
       /^(localhost|127\..*|0\.0\.0\.0|\[::1\])$/.test(location.hostname)) return "";
    return location.origin+location.pathname+(count?"#beat="+count:"");
  }

  function drawCard(entry,count,battery) {
    const ctx=card.getContext("2d");
    const gold="#ffbf34",ink="#0a0c20",cyan="#53f0f5",paper="#fff4d8";
    function box(x,y,w,h,color) {
      ctx.fillStyle=color;
      ctx.fillRect(x,y,w,h);
    }
    function label(text,x,y,size,color,width) {
      ctx.fillStyle=color;
      ctx.font=size+"px Jersey, monospace";
      ctx.textAlign="center";
      ctx.fillText(text,x,y,width);
    }
    ctx.imageSmoothingEnabled=false;
    box(0,0,900,480,ink);
    box(8,8,884,464,"#626486");
    box(12,12,876,456,"#1b1a30");
    for(const x of [20,832]) {
      for(let i=0;i<4;i++) for(let j=0;j<2;j++) {
        box(x+j*24,24+i*24,24,24,(i+j)%2?ink:paper);
      }
    }
    const art=document.createElement("canvas");
    Factory.brandIcon(art);
    ctx.drawImage(art,235,26,60,54);
    label("HALDEN MICROSYSTEMS’S",483,66,43,gold,362);
    box(84,96,732,4,"#494967");
    Intro.logo(art);
    ctx.drawImage(art,48,137,266,144);
    art.width=52;
    art.height=48;
    Intro.avatar(art,450,"cheer");
    ctx.drawImage(art,704,134,156,144);
    label(count?"FIRST FINISH":"COURSE CLEARED",504,157,44,cyan,345);
    const result=count?count+(count===1?" attempt":" attempts"):finish+" m";
    label(result,504,241,90,gold,360);
    label(count>1?"Can you beat it?":"Can you match it?",504,288,40,paper,340);
    const stats=[
      [count?"Distance":"Time",count?finish+" m":(entry.tick*RoverSim.step).toFixed(2)+" s"],
      ["Build cost",RoverSim.cost(entry.build)+" / "+RoverSim.budget],
      ["Battery left",battery+"%"]
    ];
    stats.forEach(([name,value],i)=>{
      const x=170+i*280;
      box(x-134,316,268,124,ink);
      box(x-134,316,268,4,cyan);
      label(name,x,365,41,"#bcc7e4",244);
      label(value,x,421,60,paper,244);
    });
  }

  function selectText() {
    message.focus();
    message.select();
    status.textContent="Select Copy from your device’s menu to copy the challenge.";
  }
  copy.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(message.value);
      status.textContent="Challenge copied!";
    } catch { selectText(); }
  };
  send.onclick=async()=>{
    try {
      await navigator.share(payload);
    } catch(error) {
      if(error.name!=="AbortError") status.textContent="Sharing unavailable. Copy the challenge or save the card.";
    }
  };
  return {
    get target() { return target; },
    open(entry,count,battery) {
      const link=gameLink(count);
      const score=count===1?"on my first try":count?"in "+count+" attempts":
        "with a "+RoverSim.cost(entry.build)+"-point build";
      const text="I finished "+title+" "+score+". Can you clear "+finish+" m "+
        (count>1?"in fewer attempts?":"and match my score?");
      drawCard(entry,count,battery);
      card.setAttribute("aria-label",text+" Build cost "+RoverSim.cost(entry.build)+
        " of "+RoverSim.budget+". Battery left "+battery+"%.");
      document.getElementById("save-card").href=card.toDataURL("image/png");
      message.value=text+(link?"\n"+link:"");
      payload=link?{title,text,url:link}:{title,text};
      send.hidden=typeof navigator.share!=="function";
      // Attach the artwork where file sharing is supported. Keep the
      // text-only payload available for devices that can't send files.
      if(!send.hidden && navigator.canShare) {
        const current=payload;
        card.toBlob(blob=>{
          if(!blob || current!==payload) return;
          const file=new File([blob],"rover-run-score.png",{type:"image/png"});
          const withImage={...current,files:[file]};
          if(navigator.canShare(withImage)) payload=withImage;
        });
      }
      status.textContent=link?"Your challenge link keeps the winning build secret.":
        "Playing locally? Send rover-run.html along with your score.";
      panel.showModal();
    }
  };
})();
