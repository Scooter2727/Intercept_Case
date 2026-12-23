// All coordinates are in game pixels. Snap straight edges before scaling the canvas.
const Factory = (() => {
  const ink = "#080817";
  const brass = "#f7a41d";
  let ctx;
  const artHeight = 196;
  const road = 181;
  const wallHeight = 174;
  const backdropWidth = 320;
  const tau = Math.PI * 2;
  const snap = Math.round;

  function box(x,y,w,h,color) {
    ctx.fillStyle = color;
    ctx.fillRect(snap(x),snap(y),snap(w),snap(h));
  }

  function line(x0,y0,x1,y1,weight,color) {
    const n = Math.ceil(Math.max(Math.abs(x0-x1),Math.abs(y0-y1))) || 1;
    ctx.fillStyle = color;
    for (let i=0; i<=n; i++) {
      ctx.fillRect(snap(x0+(x1-x0)*i/n), snap(y0+(y1-y0)*i/n),weight,weight);
    }
  }

  function cut(x,y,w,h,corner,color) {
    box(x,y+corner,w,h-2*corner,color);
    for (let k=0;k<corner;k++) {
      const inset = corner-k;
      box(x+inset,y+k,w-inset*2,1,color);
      box(x+inset,y+h-1-k,w-inset*2,1,color);
    }
  }

  function disc(x,y,r,color) {
    for (let k=-r; k<=r; k++) {
      const a = snap(Math.sqrt(r*r-k*k));
      box(x-a,y+k,a*2+1,1,color);
    }
  }

  function light(x,y,r,color) {
    const gradient = ctx.createRadialGradient(x,y,0,x,y,r);
    gradient.addColorStop(0,color);
    gradient.addColorStop(1,"transparent");
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = gradient;
    ctx.fillRect(x-r,y-r,2*r,2*r);
    ctx.restore();
  }

  function stripe(x,y,w,h) {
    box(x,y,w,h,"#100f1c");
    for (let j=0;j<h;j++) {
      for(let i=0; i<w; i++) {
        if ((i+j)%(h*2+3)<h) box(x+i,y+j,1,1,j===0?"#ffcf59":j===h-1?"#b74d15":"#ee8c15");
      }
    }
  }

  function bolt(x,y) {
    box(x,y,2,3,"#16162a");
    box(x,y,2,1,"#7d7684");
    box(x,y+1,1,1,"#55566c");
  }

  function shade(top,bottom,...colors) {
    const gradient=ctx.createLinearGradient(0,top,0,bottom);
    colors.forEach((color,i)=>gradient.addColorStop(i/(colors.length-1),color));
    return gradient;
  }

  function rivet(x,y) {
    cut(x-1,y,3,3,1,"#a1bbd346");
    cut(x-1,y-1,3,3,1,"#091831");
    box(x,y,1,1,"#60779a");
  }

  // The recessed maintenance hatch is flush with the wall, behind the drive lane.
  function serviceHatch(x) {
    ctx.save();
    ctx.translate(x,0);
    cut(-31,106,62,72,10,"#142a48");
    cut(-30,107,60,71,10,shade(107,168,"#8da0aa","#485770","#8799ac"));
    cut(-28,109,56,68,8,shade(109,170,"#405776","#778aa1","#415775"));
    cut(-23,110,46,12,4,"#28394e");
    cut(-22,111,44,10,3,"#b59728");
    cut(-21,112,42,7,2,"#ffdd43");
    cut(-20,113,40,5,1,"#fffca3");
    box(-18,113,36,2,"#ffffdd");
    cut(-22,122,44,49,4,"#8b9aa9");
    cut(-22,121,44,49,4,"#12223a");
    cut(-20,123,40,45,3,"#263852");
    for(const side of [-1,1]) {
      const sx=side*25;
      cut(sx-2,124,5,36,1,"#354963");
      box(sx-1,125,3,34,"#c19322");
      box(sx,126,2,32,"#ffef60");
      light(sx,143,20,"#ffde391f");
      for(const y of [125,144]) {
        const px=side<0 ? -19 : 1;
        cut(px,y,18,18,3,"#17243d");
        cut(px+1,y+1,16,16,3,shade(y,y+17,"#425675","#62728b"));
        box(px+4,y+2,10,1,"#78859d");
        box(px+3,y+15,12,1,"#2d415e");
      }
    }
    // A stepped split in the two sliding doors and a striped sill.
    for(const [dx,color] of [[1,"#75829b"],[-1,"#0a1931"]]) {
      line(3+dx,123,3+dx,137,2,color);
      line(3+dx,137,-5+dx,145,2,color);
      line(-5+dx,145,-5+dx,160,2,color);
    }
    box(-20,161,40,10,"#0c1c32");
    for(let y=0;y<6;y++) {
      for(let i=0;i<40;i++) if((i+y)%10<5) box(i-20,162+y,1,1,y===0?"#ffe05b":"#c09e20");
    }
    box(-22,170,44,1,"#9aa6b2");
    light(0,115,36,"#ffcf3d32");
    light(0,115,15,"#ffde434f");
    ctx.restore();
  }

  function wallPanel(center,hatch) {
    ctx.save();
    ctx.translate(center,0);
    const steel=shade(26,162,"#12264b","#162e53","#1b3659","#314969","#61728a");
    // Profile the top and bottom of each plate on the game's pixel grid.
    for(let x=-73;x<73;x++) {
      const dx=Math.abs(x+.5)-.5;
      const bevel=Math.max(0,dx-65);
      const top=26+Math.max(bevel,Math.min(9,16-dx));
      const bottom=162-Math.max(bevel,Math.min(8,16-dx));
      box(x,top-1,1,bottom-top+2,"#879eba66");
      box(x,top,1,bottom-top,"#0c1b39");
      box(x,top+2,1,bottom-top-3,steel);
      box(x,top+2,1,1,"#060f2666");
      box(x,bottom-2,1,1,"#94a9c060");
    }
    for(const edge of [-73,72]) {
      box(edge,34,1,120,"#0a1a33");
      box(edge-Math.sign(edge),34,1,120,"#07172d57");
    }
    // Double yellow line bends around the service hatch.
    for(let i=-72;i<72;i++) {
      const dx=Math.abs(i);
      const y=102-(hatch?Math.min(14,Math.max(0,41-dx)):0);
      box(i,y-1,1,3,"#16274092");
      box(i,y,1,2,"#90802a");
      box(i,y,1,1,"#bfab47");
      if(!hatch || dx<20 || dx>24) {
        box(i,y+4,1,8,"#192b46");
        box(i,y+4,1,7,"#958117");
        box(i,y+4,1,1,"#b79c29");
        box(i,y+10,1,1,"#675b20");
      }
    }
    for(const x of [-40,40]) {
      box(x+1,29,1,132,"#a0c0ea1b");
      box(x,28,1,133,"#04142aa6");
    }
    for(const [x,y,w] of [[-72,71,32],[-40,53,80],[40,71,32],[-40,130,80],[40,141,32]]) {
      box(x,y,w,1,"#061932aa");
      box(x,y+1,w,1,"#9fb9d340");
      for(const ry of [y-3,y+4]) {
        if(x<40) rivet(x+4,ry);
        if(x+w>-40) rivet(x+w-4,ry);
      }
    }
    rivet(-68,148);
    rivet(-44,148);
    if(hatch) serviceHatch(0);
    ctx.restore();
  }

  function corridor() {
    box(0,0,backdropWidth,wallHeight,shade(15,wallHeight,"#142a4e","#3f5677","#516884","#778ba2"));
    wallPanel(80,false);
    wallPanel(240,true);
    // Overhead tile joints taper toward the wall.
    box(0,0,backdropWidth,16,shade(0,16,"#748aa6","#596f90","#304767"));
    for(const y of [7,14]) {
      box(0,y,backdropWidth,1,"#253b59");
      box(0,y+1,backdropWidth,1,"#97adbf69");
    }
    for(let x=10;x<backdropWidth;x+=80) {
      line(x,0,x-6,6,1,"#334a685c");
      line(x+38,8,x+32,14,1,"#293e5eaa");
    }
    box(0,15,backdropWidth,1,"#0a1732");
    box(0,16,backdropWidth,11,shade(16,27,"#050d2cbb","#0a163900"));
    box(0,162,backdropWidth,wallHeight-162,shade(162,wallHeight,"#152b4d00","#263e606b","#102542"));
    box(0,wallHeight-1,backdropWidth,1,"#142745");
    grain(42,backdropWidth,wallHeight);
  }

  function grain(seed,width,height) {
    // Bake a sparse, fixed grain pattern so there is no shimmer while scrolling.
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    for(let i=0;i<width*height*.15;i++) {
      box(random()*width,random()*height,1,1,random()>.5?"#e4f2ff06":"#0814310d");
    }
  }

  function surface(w,h,paint) {
    const previous=ctx;
    const layer=document.createElement("canvas");
    layer.width=w;
    layer.height=h;
    ctx=layer.getContext("2d");
    paint();
    ctx=previous;
    return layer;
  }

  const wall=surface(backdropWidth,wallHeight,corridor);
  const deckWidth=240;
  const deckDepth=artHeight-wallHeight;

  function walkway() {
    const w=deckWidth;
    // Three rows of brushed alloy pavers, with alternating oblique joints.
    for(const [y,h,start,end,offset] of [
      [0,6,"#7c96b1","#aec3d6",9],
      [6,7,"#d6e4ec","#b3c8d9",29],
      [13,9,"#bfd0e0","#91a8bf",11]
    ]) {
      box(0,y,w,h,shade(y,y+h,start,end));
      box(0,y,w,1,"#536d8b");
      box(0,y+1,w,1,"#eefaff91");
      for(let x=offset;x<w;x+=40) {
        line(x,y+1,x+5,y+h-1,1,"#637f9b");
        line(x+1,y+1,x+6,y+h-1,1,"#f1f9ff9e");
        box(x+5,y+2,1,1,"#879aad");
      }
    }
    // The understructure becomes visible as the lane rises into a ramp.
    const lip=deckDepth;
    box(0,lip,w,48,shade(lip,lip+48,"#334965","#162742","#344e70"));
    box(0,lip,w,2,"#677e99");
    box(0,lip+2,w,2,"#132540");
    for(let x=0;x<w;x+=40) {
      cut(x+1,lip+5,38,38,4,"#7288a3");
      cut(x+1,lip+5,38,37,4,"#405978");
      cut(x+3,lip+7,34,33,3,"#102645");
      cut(x+4,lip+9,32,29,3,"#233d5e");
      box(x+9,lip+11,22,2,"#b79a37");
      rivet(x+6,lip+13);
      rivet(x+34,lip+13);
    }
    grain(293,w,deckDepth+48);
    // Flush runway lights sit in the middle row of plates.
    for(let i=0;i<7;i++) {
      const x=w/2-31+i;
      box(x,6+i,58,1,"#647788");
      box(x+1,6+i,56,1,i===0||i===6?"#b7aa5d":"#ffe568");
      if(i>0&&i<6) box(x+3,6+i,52,1,i===1||i===5?"#fff898":"#ffffd6");
    }
    for(let x=w/2-24;x<=w/2+24;x+=12) light(x,9,19,"#ffe7332c");
  }

  const floorTile=surface(deckWidth,deckDepth+48,walkway);
  const reflectedLight=surface(120,64,()=>{
    light(60,56,57,"#ffdd392c");
    light(60,58,34,"#ffdd392a");
  });

  function drawWall(width,shift,base) {
    const first=-((shift%backdropWidth+backdropWidth)%backdropWidth);
    for(let x=first;x<width;x+=backdropWidth) {
      ctx.drawImage(wall,x,0,backdropWidth,base);
    }
  }

  function drawTrack(width,shift,heightAt) {
    // Project each lamp onto the wall, then mask its spill with the ramp.
    for(let x=deckWidth/2-shift%deckWidth;x<width+60;x+=deckWidth) {
      if(x>=-60) ctx.drawImage(reflectedLight,x-60,heightAt(x)-64);
    }
    // Blit a whole flat stretch at once, splitting only on steps or tile seams.
    for(let x=0;x<width;) {
      const u=(x+shift)%deckWidth;
      const top=heightAt(x);
      const limit=Math.min(width-x,deckWidth-u);
      let span=1;
      while(span<limit && heightAt(x+span)===top) span++;
      ctx.drawImage(floorTile,u,0,span,artHeight-top,x,top,span,artHeight-top);
      x+=span;
    }
  }

  function workshopFloor(width,center) {
    const base=146;
    drawWall(width,240-(center+96),base);
    // Two lamps frame the rover on the workshop's wider stretch of floor.
    const span=160;
    for(let x=center%span-span;x<width;x+=span) {
      ctx.drawImage(reflectedLight,x+span/2-60,base-64);
      ctx.drawImage(floorTile,(deckWidth-span)/2,0,span,deckDepth,x,base,span,artHeight-base);
    }
  }

  function contactShadow(scale) {
    const half=snap(52*scale);
    cut(-half+4,-2,2*half,6,3,"#10234340");
    cut(-half+8,-1,2*half-8,4,2,"#0b1c396b");
    for(const axle of [-24,33]) {
      cut((axle-12)*scale,-1,24*scale,3,1,"#091631bc");
    }
  }

  function elevation(d) {
    const {hill,crest,hillEnd,curtain,rise,riseEnd}=RoverSim.course;
    if (d < hill) return 0;
    if (d < crest) return (d-hill)*.55;
    if (d < hillEnd) return (hillEnd-d)*.55;
    if (d < curtain) return 0;
    if (d < rise) return (d-curtain)*.36;
    if (d < riseEnd) return (riseEnd-d)*.36;
    return 0;
  }

  const packCells=key=>({standard:3,extended:4,max:5})[key];
  const packWidth=key=>packCells(key)*9+3;
  function battery(x,y,key,charge=1) {
    const size=packWidth(key);
    const cells=packCells(key);
    cut(x-2,y-2,size+4,20,2,ink);
    box(x,y,size,16,"#5f566f");
    box(x+1,y,size-2,2,"#b4a9c2");
    box(x+1,y+3,size-2,12,"#171629");
    for (let i=0;i<cells;i++) {
      const lit = i/cells<charge;
      const a=x+3+i*9;
      box(a,y+4,6,10,lit?"#2285a0":"#453853");
      box(a+1,y+5,4,9,lit?(key==="max"?"#a3ff61":"#55e4df"):"#624352");
      box(a+1,y+5,2,9,lit?"#b2ffff":"#7c5156");
    }
    if(charge>0) light(x+15,y+9,17,"#42dbff30");
  }

  function wheel(x,y,key,rotation=0) {
    const grip=key==="grip";
    const outer = grip?17:16;
    disc(x,y,outer,ink);
    disc(x,y-1,14,"#252233");
    disc(x,y-2,13,"#4a465b");
    disc(x,y,13,"#202034");
    for(let i=0;i<12;i++) {
      const a=i*tau/12+rotation;
      const top=Math.sin(a)<-.25;
      const radius=grip?15:13;
      const xx=x+snap(Math.cos(a)*radius);
      const yy=y+snap(Math.sin(a)*radius);
      box(xx-1,yy-1,grip?4:3,grip?4:3,top?"#686077":"#151525");
      if(grip) box(xx-1,yy-2,3,1,top?"#a196aa":"#364051");
    }
    box(x-5,y-14,9,2,"#9791aa");
    box(x-9,y-12,5,2,"#736880");
    box(x-5,y-14,4,1,"#ccc1ba");
    box(x-13,y-6,2,5,"#625975");
    disc(x,y,11,"#111121");
    disc(x,y,10,"#5f3025");
    disc(x,y-1,9,"#f29220");
    disc(x,y,8,"#af5317");
    disc(x,y,6,"#6c371c");
    disc(x,y,5,"#d47a14");
    for(let i=0;i<5;i++) {
      const a=i*tau/5+rotation;
      const dx=snap(Math.cos(a)*6);
      const dy=snap(Math.sin(a)*6);
      line(x+dx/2-1,y+dy/2-1,x+dx-1,y+dy-1,3,"#e88b15");
      box(x+dx-1,y+dy-1,2,2,"#87471d");
    }
    box(x-3,y-3,6,6,"#954719");
    box(x-2,y-3,4,5,"#ffd055");
    box(x-2,y,4,2,"#d67818");
    box(x-6,y-8,4,2,"#ffd656");
    box(x+6,y+2,2,4,"#fb9f16");
    if(key==="spring") {
      disc(x,y,10,"#34543c");
      disc(x,y,8,ink);
      for(let k=-6;k<6;k+=4) line(x-4,y+k+2,x+3,y+k,2,"#adff43");
      box(x-5,y-7,11,2,"#eaffb9");
      box(x-5,y+6,11,2,"#eaffb9");
    }
  }

  function eye(x,y,awake,detailed,time) {
    const color=awake?"#44f9fc":"#81595b";
    disc(x,y,10,"#151d2c");
    disc(x,y,8,awake?"#104057":"#402737");
    disc(x,y,6,awake?"#147a96":"#553644");
    cut(x-5,y-5,10,10,2,color);
    cut(x-3,y-4,6,7,1,awake?"#dbffff":"#b07466");
    if(awake) {
      box(x-2,y-3,5,5,"#ffffff");
      light(x,y,17+snap(Math.sin(time/460)),"#13ddff7a");
      light(x,y,9,"#0bf2fc80");
      if(detailed) {
        box(x-11,y-1,23,2,"#80fcffb0");
        box(x-1,y-11,2,23,"#80fcffb0");
      }
    }
  }

  // The RUN lettering and Halden marks share the same four pixel shades.
  const runPalette=["#fff3a9","#ffcc3f","#ffa51c","#ff7619"];
  function haldenMark(x,y) {
    const [shine,gold,amber,orange]=runPalette;
    for(const dx of [0,11]) {
      box(x+dx,y+2,5,12,orange);
      box(x+dx,y+1,5,10,gold);
      box(x+dx,y,5,2,shine);
      box(x+dx,y+8,5,4,amber);
    }
    box(x+4,y+6,8,4,orange);
    box(x+4,y+5,8,3,gold);
    box(x+6,y+4,4,5,shine);
    box(x+7,y+5,2,3,amber);
  }
  function brandIcon(canvas) {
    const prior=ctx;
    canvas.width=20;
    canvas.height=18;
    ctx=canvas.getContext("2d");
    cut(0,0,20,18,2,ink);
    haldenMark(2,2);
    ctx=prior;
  }

  function chip(x,y,size,key) {
    const end=size-1;
    const edge=key==="empty"?"#1daec0":"#e7ac38";
    for(let i=2;i<size-2;i+=3) {
      box(x+i,y-2,1,4,edge);
      box(x+i,y+end-1,1,4,edge);
      box(x-2,y+i,4,1,edge);
      box(x+end-1,y+i,4,1,edge);
    }
    box(x,y,size,size,ink);
    if(key==="empty") {
      box(x+1,y+1,size-2,size-2,"#296273");
      box(x+2,y+2,size-4,size-4,"#112e40");
      for(let j=4;j<size-2;j+=4) {
        for(let i=4;i<size-2;i+=4) {
          box(x+i-1,y+j-1,2,3,"#091521");
          box(x+i-1,y+j-1,2,2,"#be8b48");
        }
      }
      return;
    }
    const [face,edgeLight,tint]={
      lite:["#162f31","#b0f5b0","#89e483"],
      core:["#251528",runPalette[1]],
      pro:["#291b46","#dfbfff","#d2a3ff"]
    }[key];
    box(x+1,y+1,size-2,size-2,edgeLight);
    box(x+2,y+2,size-4,size-4,face);
    const compact=size<24;
    const left=x+Math.floor((size-16)/2);
    const top=y+(compact?2:4);
    if(key==="core") {
      haldenMark(left,top);
    } else if(key==="lite") {
      // Leaf with a stepped vein.
      for(let i=0;i<5;i++) {
        box(left+6-i,top+2+i,9+i,2,tint);
        box(left+2,top+6+i,13-i,2,tint);
      }
      for(let i=0;i<5;i++) box(left+1+i*2,top+11-i*2,3,2,face);
      box(left+1,top+11,2,2,edgeLight);
    } else {
      for(let i=0;i<6;i++) {
        box(left+6-i,top+1+i,7,1,tint);
        box(left+7,top+7+i,7-i,1,tint);
      }
      box(left+1,top+6,13,2,edgeLight);
    }
    if(compact) return;
    const letters = {
      H:["101","101","111","101","101"], 2:["111","001","111","100","111"],
      E:["111","100","110","100","111"], C:["111","100","100","100","111"],
      O:["111","101","101","101","111"], R:["110","101","110","101","101"],
      A:["010","101","111","101","101"], P:["111","101","111","100","100"],
      I:["111","010","010","010","111"], D:["110","101","101","101","110"]
    };
    const name={lite:"ECO",core:"H2",pro:"RAPID"}[key];
    const start=x+Math.floor((size-(name.length*4-1))/2);
    [...name].forEach((char,index)=>letters[char].forEach((row,r)=>{
      for(let c=0;c<3;c++) if(row[c]==="1") box(start+index*4+c,y+size-8+r,1,1,"#fffef5");
    }));
  }

  function socket(key,highlight,time) {
    cut(-21,-69,43,43,3,ink);
    box(-19,-67,39,39,"#3c3f59");
    box(-17,-65,35,35,"#65758a");
    box(-14,-63,29,31,"#142239");
    chip(-13,-61,27,key);
    box(-14,-63,29,1,"#9fb9bb");
    box(-14,-64,29,1,"#44909b");
    box(-14,-33,29,1,"#2f444c");
    if(key==="empty") {
      box(-12,-60,25,25,"#174154");
      for(let i=0;i<5;i++) for(let j=0;j<5;j++) {
        box(-11+i*5,-59+j*5,3,4,"#0f1c2b");
        box(-10+i*5,-58+j*5,2,2,"#9a7541");
        box(-10+i*5,-58+j*5,1,1,"#ead489");
      }
    }
    if(highlight) {
      const frame=key==="core"?runPalette[1]:"#34faff";
      for (let sx of [-1,1]) for (let sy of [-1,1]) {
        const x=sx*19, y=-48+sy*19;
        line(x,y,x-sx*7,y,2,frame);
        line(x,y,x,y-sy*7,2,frame);
        box(x,y,1,1,key==="core"?runPalette[0]:"#aaffff");
      }
      light(0,-48,28,key==="core"?"#ff921822":"#0ce1ec26");
      if(key==="empty") box(-12,-59+Math.floor(time/100)%24,25,1,"#8ffaff54");
    }
  }

  function rocket(x,y,key) {
    const centers=key==="twin"?[-8,8]:[0];
    for(const offset of centers) {
      const cy=y+offset;
      cut(x-16,cy-8,13,16,2,ink);
      box(x-14,cy-6,8,12,"#665672");
      box(x-14,cy-5,8,2,"#aa94a4");
      box(x-14,cy-3,2,7,"#ff5b28");
      cut(x-9,cy-8,25,16,4,ink);
      cut(x-7,cy-6,21,12,3,"#ad2338");
      cut(x-7,cy-5,21,8,2,"#ed4829");
      box(x-5,cy-5,14,2,"#ffad6a");
      box(x-3,cy-6,4,12,"#ffefbe");
      line(x+5,cy-2,x+8,cy,2,"#fff09d");
      line(x+8,cy,x+5,cy+2,2,"#fff09d");
    }
  }

  function floatIcon(x,y,key) {
    if(key==="raft") {
      cut(x-16,y-10,32,21,6,ink);
      cut(x-14,y-8,28,17,5,"#009e83");
      cut(x-12,y-8,24,5,2,"#6fffd4");
      cut(x-9,y-4,18,9,3,"#0d3f54");
      box(x-5,y-2,11,5,"#598e9b");
      for(const dx of [-10,8]) box(x+dx,y+3,3,5,"#ffe980");
    } else {
      disc(x,y,15,ink);
      disc(x,y,13,"#c04d1c");
      disc(x,y-1,12,"#ff891d");
      box(x-3,y-13,6,26,"#fff0c7");
      box(x-13,y-3,26,6,"#fff0c7");
      disc(x,y,7,"#873721");
      disc(x,y,6,ink);
      disc(x,y,4,"#233856");
      box(x-9,y-8,4,2,"#ffe679");
    }
  }

  function pontoon(key,amount) {
    const fast=key==="raft";
    const w=snap(22+amount*(fast?102:90));
    const x=4-snap(w/2);
    const y=-24+snap(amount*8);
    const h=10+snap(amount*8);
    cut(x,y,w,h,4,ink);
    cut(x+2,y+2,w-4,h-4,3,fast?"#056664":"#ad3e1d");
    cut(x+2,y+2,w-4,h-6,2,fast?"#17c79b":"#ff8119");
    box(x+5,y+2,w-10,2,fast?"#74ffcf":"#ffcb55");
    const band=snap(w*.09);
    for(const pos of [.17,.74]) box(x+snap(pos*w),y+2,band,h-4,fast?"#ffe590":"#fff6d3");
    if(fast && amount>.55) box(x+6,y+h-5,w-12,2,"#004d58");
  }

  function nozzleFlame(x,y,scale,tick) {
    const length=scale*(45+9*Math.sin(tick*.54));
    for(let i=0;i<length;i++) {
      const r=snap(scale*(8*(1-i/length)+Math.sin(i+tick*.4)));
      if(r<1) continue;
      box(x-i,y-r,1,2*r,"#f4431d");
      if(r>1) box(x-i,y-r+2,1,2*r-3,"#ffb12b");
      if(r>3) box(x-i,y-r+4,1,2*r-7,"#fffce1");
    }
    light(x-7,y,21*scale,"#ff992c85");
  }

  function rover(config,charge,time,spin,active,inflate) {
    // Axle, leaf springs, engine case, back light and sensor assembly.
    cut(-45,-44,91,36,4,ink);
    box(-36,-37,74,26,"#393749");
    box(-28,-31,56,13,"#161525");
    box(-25,-28,49,2,"#6d677a");
    box(-24,-22,50,2,"#827892");
    box(-19,-18,38,6,"#0f1120");
    box(-14,-17,28,3,"#444458");
    box(-14,-17,28,1,"#746c85");
    if (config.battery) {
      box(-37,-71,36,7,ink);
      battery(-16-Math.floor(packWidth(config.battery)/2),config.battery==="standard"?-82:-86,config.battery,charge);
    }
    cut(-49,-68,102,39,6,ink);
    cut(-46,-66,97,35,5,"#874521");
    cut(-44,-65,94,32,4,"#f7a222");
    box(-41,-65,86,2,"#ffdf5d");
    box(-42,-62,86,3,"#d87a12");
    box(-41,-60,83,19,"#feae16");
    box(-41,-41,81,6,"#c56811");
    box(-42,-39,85,3,"#a34919");
    box(-39,-34,76,1,"#ffcb5b");
    box(-44,-53,7,15,"#f8b81d");
    for(let n=0;n<10;n++) {
      box(-25-n,-59+n,7,2,n<6?"#fff4a2":"#ffdc43");
      box(-25-n,-59+n,3,2,"#fffbe1");
    }
    box(-42,-58,6,2,"#ffde52");
    box(-42,-57,2,4,"#fff386");
    box(-35,-57,2,2,"#bf6316");
    cut(-52,-58,12,22,3,"#210d21");
    cut(-50,-56,10,19,2,"#80152a");
    box(-49,-55,7,12,"#c42129");
    box(-49,-55,6,2,"#fa5144");
    box(-51,-49,2,6,"#f84a2a");
    box(-50,-39,8,2,"#701b22");
    light(-50,-48,8,"#e6192328");
    cut(15,-63,39,31,4,ink);
    cut(17,-62,35,28,3,"#72532c");
    cut(17,-61,33,26,3,"#283440");
    box(17,-61,32,2,"#725937");
    box(17,-59,30,2,"#264654");
    box(18,-57,30,15,"#152e3c");
    box(18,-40,27,3,"#1a2435");
    box(18,-36,30,2,"#70502e");
    box(43,-35,6,2,"#e49017");
    box(50,-57,2,17,"#f8a126");
    if (config.battery) {
      eye(35,-50,charge>0 && config.chip!=="empty",RoverSim.chips[config.chip].scan<.5,time);
    } else {
      // The first chassis has a blank front plate where the scanner will mount.
      cut(18,-60,31,24,3,"#39354a");
      for(let i=0;i<4;i++) {
        box(23,-56+i*5,21,3,ink);
        box(23,-56+i*5,21,1,"#70647a");
      }
    }
    box(48,-33,12,19,ink);
    box(50,-31,8,15,"#aa5c19");
    for(let k=0;k<3;k++) {
      line(50,-28+k*5,54,-31+k*5,3,"#f6aa22");
      line(50,-25+k*5,55,-29+k*5,1,"#322133");
    }
    box(59,-30,1,14,"#e29945");
    if (config.battery) {
      socket(config.chip,active==="chip",time);
    } else {
      box(-15,-61,29,24,"#b36523");
      box(-14,-60,27,22,"#f69a14");
      box(-13,-59,25,1,"#ffda5a");
      for(const x of [-12,9]) for(const y of [-57,-42]) bolt(x,y);
      for(let x=-8;x<8;x+=6) line(x,-46,x+5,-53,3,"#5d3f32");
    }
    if(config.booster!=="none") rocket(-49,-47,config.booster);
    if(config.tires==="spring") {
      for(const x of [-24,33]) {
        box(x-7,-39,14,12,ink);
        for(let y=-37;y<-28;y+=4) line(x-5,y+2,x+4,y,2,"#ccff6c");
      }
    }
    wheel(-24,-16,config.tires,spin);
    wheel(33,-16,config.tires,spin);
    if(config.float!=="none") pontoon(config.float,inflate);
    if (active && active!=="chip") {
      const frames={
        tires:[[-24,-16,18],[33,-16,18]], battery:[[-16,-77,packWidth(config.battery)/2+3]],
        booster:[[-49,-47,18]], float:[[4,-19,13]]
      }[active];
      for(const [x,y,r] of frames) {
        const rh=active==="battery"?11:active==="float"?7:r;
        for(const sx of [-1,1]) for(const sy of [-1,1]) {
          line(x+r*sx,y+rh*sy,x+(r-5)*sx,y+rh*sy,1,"#68f8ff");
          line(x+r*sx,y+rh*sy,x+r*sx,y+(rh-5)*sy,1,"#68f8ff");
        }
      }
    }
  }

  function icon(canvas,field,key,tab=false) {
    const prior=ctx;
    canvas.width=canvas.height=tab?24:36;
    ctx=canvas.getContext("2d");
    if(field==="chip") chip(3,3,tab?18:30,key);
    else if(field==="battery") {
      const width=packWidth(key);
      const scale=canvas.width/(width+5);
      ctx.scale(scale,scale);
      const center=canvas.width/scale/2;
      battery(center-width/2,center-8,key);
    } else {
      if(tab) ctx.scale(2/3,2/3);
      if(field==="tires") wheel(18,18,key);
      if(field==="booster") rocket(18,18,key);
      if(field==="float") floatIcon(18,18,key);
      if(key==="none") {
        box(0,0,36,36,"#202138ac");
        line(3,30,30,3,4,ink);
        line(4,31,31,4,2,"#ff968a");
      }
    }
    ctx=prior;
  }

  function progressIcons(marker,goal) {
    const previous=ctx;
    ctx=marker.getContext("2d");
    cut(0,2,21,9,2,ink);
    box(3,0,7,3,ink);
    box(4,1,5,2,"#70f8ff");
    cut(1,3,18,6,1,brass);
    box(3,3,11,1,"#fff6a9");
    box(12,4,6,4,"#184458");
    box(14,5,3,2,"#82ffff");
    box(1,5,2,3,"#f7442c");
    for(const x of [5,15]) {
      disc(x,10,3,ink);
      disc(x,10,2,"#575770");
      box(x-1,9,2,2,"#f9b631");
    }
    ctx=goal.getContext("2d");
    cut(0,0,17,21,2,ink);
    box(1,1,15,19,"#ffca41");
    checks(2,2,4,5,3);
    box(2,17,12,2,ink);
    ctx=previous;
  }

  function door(x,lift,time) {
    const top=road-104;
    const bottom=road-2-snap(85*lift);
    const signal=lift>0?"#40fbda":"#ff4333";
    // The roller shutter retracts into its lintel as the rover brakes.
    box(x+25,top,8,103,ink);
    box(x+26,top+1,5,101,"#464560");
    box(x+28,top+2,1,98,"#918296");
    for(let i=0;i<7;i++) bolt(x+29,top+14+i*13);
    box(x,top,27,bottom-top,ink);
    box(x+1,top+1,24,bottom-top-2,"#45455f");
    for(let y=bottom-18;y>top;y-=8) {
      box(x+3,y,20,1,"#25233b");
      box(x+3,y+1,20,1,"#898195");
      box(x+3,y+2,20,3,"#585771");
      box(x+4,y+2,2,3,"#737086");
      box(x+21,y+2,2,3,"#39374d");
    }
    box(x+1,bottom-12,24,11,ink);
    stripe(x+1,bottom-11,24,7);
    box(x+2,bottom-3,22,1,"#b96520");
    if (lift===0) {
      cut(x-1,bottom-53,29,19,3,ink);
      box(x+1,bottom-51,25,15,"#432938");
      box(x+3,bottom-49,21,11,"#bf2132");
      box(x+6,bottom-45,15,3,"#fff2ce");
      light(x+13,bottom-43,15,"#fb4d365a");
    }
    cut(x-3,top-4,38,16,3,ink);
    box(x-1,top-2,34,12,"#494961");
    box(x,top-2,32,1,"#968a95");
    box(x+2,top+1,27,7,ink);
    for(let i=0;i<4;i++) {
      box(x+4+6*i,top+2,5,5,signal);
      box(x+4+6*i,top+2,5,1,lift>0?"#b7ffff":"#ffcc90");
    }
    light(x+14,top+4,17+snap(2*Math.cos(time/120)),lift>0?"#40fbda69":"#fb4d3682");
  }

  // Overlapping PVC strips hang from a fixed rail. Draw the rover between
  // the two layers so the near strips brush over it as it passes.
  function stripCurtain(left,top,pitch,unit,center,scale,terrain,state,front) {
    const width=5*pitch;
    if(left>ctx.canvas.width+12 || left+width+90<0) return;
    const signal=state.curtainRecognized?"#55ff9d":state.result?.code==="curtain"||state.scan?.misread?"#ff5542":"#ffbd44";
    const mid=left+snap(width/2);
    if(!front) {
      for(const x of [left+1,left+width-4]) {
        box(x-1,0,6,top-8,ink);
        box(x,0,3,top-8,"#485475");
        box(x,0,1,top-8,"#9398ac");
      }
    }
    for(let i=4;i>=0;i--) {
      if((i%2===0)!==front) continue;
      const x=left+i*pitch;
      const length=terrain(x+pitch/2)-top-4-(i%3);
      // Contact starts at the bumper and ends at the tail. Each strip
      // bends independently and swings back once the rover has cleared it.
      const travel=(center+59*scale-x)/unit;
      const release=travel-115*scale/unit;
      const press=clamp(travel/3.8);
      const sway=release<=0?press:Math.cos(release*.8)*Math.exp(-release*.42);
      const bend=state.curtainRecognized?sway:0;
      const flutter=Math.sin(state.tick*.034+i*1.6)*1.6;
      const rise=snap(Math.abs(bend)*length*(front ? .34 : .5));
      const end=length-rise;
      const push=bend*length*(front ? .55 : .76);
      for(let j=0;j<=end;j++) {
        const f=j/end;
        const px=x+snap(f*f*(push+flutter));
        const py=top+j;
        const span=pitch+1+Math.ceil(Math.abs(push)*2*f/end);
        box(px,py,span,1,front?"#34e6e278":"#5392ef96");
        box(px,py,1,1,"#194977");
        box(px+1,py,1,1,"#c2ffffdc");
        box(px+span-2,py,2,1,"#286ca38c");
        if((j+i*4)%34<4) box(px+2,py,pitch-3,1,"#ccfff68c");
        if(j===end-2 || j===end) box(px,py,span,1,j===end?"#145381":"#b6fffb");
      }
      box(x+1,top,Math.max(2,pitch-2),4,ink);
      box(x+2,top,Math.max(1,pitch-4),3,"#afb6cd");
    }
    if(!front) return;
    cut(left-6,top-14,width+12,15,3,ink);
    cut(left-4,top-12,width+8,11,2,"#49587a");
    box(left-2,top-12,width+4,2,"#9aaac4");
    for(const x of [left-3,left+width-3]) stripe(x,top-8,6,6);
    cut(mid-10,top-10,21,8,2,ink);
    for(let i=-1;i<=1;i++) box(mid+i*6-2,top-8,5,4,signal);
    light(mid,top-6,18,signal+"68");
  }

  // Composite once at native resolution so wheel edges and socket pins stay sharp.
  const sprite=surface(146,102,()=>{});
  const spriteContext=sprite.getContext("2d");
  function drawRover(config,charge,time,spin,active,inflate=0) {
    const scene=ctx;
    ctx=spriteContext;
    ctx.clearRect(0,0,sprite.width,sprite.height);
    ctx.save();
    ctx.translate(76,96);
    rover(config,charge,time,spin,active,inflate);
    ctx.restore();
    ctx=scene;
    ctx.drawImage(sprite,-76,-96);
  }

  // Each axle rides the highest point beneath the circular tire's contact patch.
  function wheelPose(center,scale,groundAtX) {
    const radius=16*scale;
    function axleY(x) {
      let y=groundAtX(x)-radius;
      for(let offset=1;offset<radius;offset++) {
        const bottom=Math.sqrt(radius*radius-offset*offset);
        y=Math.min(y,groundAtX(x+offset)-bottom,groundAtX(x-offset)-bottom);
      }
      return y;
    }
    let slope=0;
    let rear,front;
    for(let i=0;i<3;i++) {
      const projection=scale*Math.cos(slope);
      rear=axleY(center-24*projection);
      front=axleY(center+33*projection);
      slope=Math.atan2(front-rear,57*projection);
    }
    return {slope, y:rear+scale*(24*Math.sin(slope)+16*Math.cos(slope)),x:center-radius*Math.sin(slope)};
  }

  const crashMs=800;
  const slipMs=1500;
  const isCrash=code=>code==="empty";
  const settleTime=code=>({empty:crashMs,grip:slipMs,battery:850,crate:950,late:950,sunk:1150,finish:1200})[code]??0;

  function batteryShock(pack,age) {
    if(age>=750) return;
    ctx.save();
    ctx.translate(-16,pack==="standard"?-82:-86);
    const terminal=packWidth(pack)/2-3;
    const frame=Math.floor(age/65);
    ctx.globalAlpha=1-clamp((age-350)/400);
    light(0,0,34,"#4edaffac");
    for(const side of [-1,1]) {
      const x=side*terminal;
      if(age<450) {
        const bend=side*(frame%3-1)*4;
        const points=[[x,0],[x+side*9+bend,-14],[x+side*2,-12],[x+side*15-bend,-26-frame%2*6]];
        for(const [width,color] of [[5,"#154698"],[3,"#41faff"],[1,"#ffffff"]]) {
          const d=(width-1)/2;
          for(let i=1;i<points.length;i++) {
            const [a,b]=points[i-1], [c,e]=points[i];
            line(a-d,b-d,c-d,e-d,width,color);
          }
        }
      }
      for(let i=0;i<5;i++) {
        const t=(age-i*52)/540;
        if(t<0 || t>1) continue;
        const dx=side*(i*14-22),dy=32+i%3*23;
        const prev=Math.max(0,t-.08);
        line(x+dx*prev,70*prev*prev-dy*prev,x+dx*t,70*t*t-dy*t,2,i%2?"#fff9bc":"#ffb62b");
      }
    }
    ctx.restore();
  }
  const clamp=t=>Math.max(0,Math.min(1,t));

  function puff(x,y,r,opacity,soot) {
    ctx.save();
    ctx.globalAlpha=opacity;
    disc(x,y,r,soot?"#352c42":"#617691");
    disc(x,y-1,r-1,soot?"#695469":"#bacadb");
    disc(x-1,y-r*.4,Math.floor(r*.58),soot?"#a48883":"#edf4fb");
    ctx.restore();
  }

  function explosion(x,y,scale,age) {
    if(age>=crashMs) return;
    const size=Math.max(.44,scale);
    // Stagger the billows so the flash gives way to a short trail of smoke.
    for(let i=0;i<7;i++) {
      const t=clamp((age-90-37*i)/480);
      if(!t || t===1) continue;
      const drift=(i%2 ? 1 : -1)*(5+i*2)*(t+.25);
      puff(x+drift*size,y-(8+39*t+i)*size,Math.max(2,snap(size*(4+8*t))),.85*(1-t*t),true);
    }
    if(age<380) {
      const t=age/380;
      const radius=size*(.35+.65*clamp(age/90))*(1-clamp((age-130)/250));
      const cy=y-13*t*size;
      light(x,cy,53*radius,"#ff812995");
      // Paint the outline of the entire burst before filling its hot core.
      const lobes=[[0,0,17],[-14,-3,8],[-7,-13,9],[9,-11,10],[15,1,8],[5,10,9],[-10,9,7]];
      for(const [inset,color] of [[0,"#701c29"],[2,"#e53d17"],[4,"#ff9117"],[6,"#ffda32"]]) {
        for(const [dx,dy,r] of lobes) {
          disc(x+dx*radius,cy+dy*radius,Math.floor((r-inset)*radius),color);
        }
      }
      disc(x-2*radius,cy,Math.floor(8*radius),"#fffcc9");
      if(age<100) {
        const ray=snap(26*size*(1-age/100));
        line(x-ray,y,x+ray,y,2,"#fffadd");
        line(x,y-ray,x,y+ray,2,"#fffadd");
      }
    }
    // Embers travel in repeatable arcs, with shorter tails as they cool.
    for(let i=0;i<15;i++) {
      const t=age/(410+i%5*72);
      if(t>=1) continue;
      const vx=Math.cos(i*2.4)*(30+i%4*11);
      const vy=-(30+i*29%90);
      const sx=x+vx*t*size;
      const sy=y+(vy*t+116*t*t)*size;
      if(sy>road) continue;
      const tail=Math.min(t,.12*(1-t));
      line(sx,sy,sx-vx*tail*size,sy-(vy+232*t)*tail*size,1,"#ff7220");
      box(sx,sy,t<.45?2:1,t<.45?2:1,t<.55?"#fffab4":"#ffb32e");
    }
  }

  // Only the artwork moves after a failed climb. The score stays at the ramp.
  function skid(age) {
    const climb=clamp(age/360);
    const slip=clamp((age-720)/660);
    const strain=clamp(age/160)*(1-clamp((age-630)/170));
    const slide=slip*slip*(3-2*slip);
    return {
      offset:18*climb*(2-climb)+1.4*strain*Math.sin(age/36)-56*slide,
      spin:Math.min(age,770)*.019-3.5*slide,
      pitch:-strain*(.035+.025*Math.sin(age/33))+.045*Math.sin(Math.PI*clamp((age-1200)/260))
    };
  }

  function tireSmoke(center,terrain,scale,age) {
    // Keep each puff at its takeoff point as the rover slides back through it.
    for(let i=0;i<10;i++) {
      const born=70+i*73;
      const t=(age-born)/510;
      if(t<0 || t>=1) continue;
      const origin=center+skid(born).offset*scale;
      const dx=(6+t*(30+6*(i%4)))*scale;
      const dy=(2+t*t*(17+5*(i%3)))*scale;
      const r=Math.max(2,snap((3+t*9)*scale));
      for(const axle of [-24,33]) {
        const x=origin+axle*scale;
        const y=terrain(x);
        puff(x-dx,y-dy,r,.92*(1-t*t),false);
        box(x-1.25*dx,y-12*scale*Math.sin(Math.PI*t),2,1,"#ffda74");
      }
    }
  }

  // Draw the warning on the deck in perspective, under the suspended load.
  function dropZone(x,state,scale,age) {
    const drop=state.drop;
    const hit=["crate","late"].includes(state.result?.code);
    const r=snap(24*scale);
    if(x<-r-15 || x>ctx.canvas.width+r+15) return;
    const blink=Math.floor(state.tick/12)%2;
    const color=drop?.landed?"#af423a":blink?"#ff3e2d":"#ff8156";
    for(const sign of [-1,1]) {
      line(x-12*sign-3,road-9,x+12*sign-3,road+3,6,"#5b1e32");
      line(x-12*sign-2,road-8,x+12*sign-2,road+4,4,color);
    }
    if(!drop?.landed) light(x,road,22,"#ff32164a");
    // The collision check happens when the crate first reaches roof height.
    const fall=drop ? clamp((state.tick-drop.start)/(drop.impact-drop.start)) : 0;
    const after=drop?.landed ? clamp((state.tick-drop.impact)*RoverSim.step/.24) : 0;
    const roof=road-(state.result?.code==="late"?54:75)*scale;
      // Leave the warning and the progress rail clear, including the stacked phone HUD.
      const y0=2*r+(ctx.canvas.width<235?82:44);
    const bottom=snap(y0+(roof-y0)*fall*fall+(hit ? 5*clamp(age/120) : (road-roof)*after));
    const y=bottom-r*2;
    if(fall<.1) {
      box(x-2,0,4,y,ink);
      box(x-1,0,1,y,"#a5bbce");
      cut(x-6,y-4,12,8,2,ink);
      box(x-4,y-3,8,3,"#f38729");
    } else if(fall<1) {
      for(let i=-1;i<=1;i++) box(x+i*(r-3),y-12+i*3,1,9-i*3,"#a3d7ffac");
    }
    if(!drop?.landed) {
      for(let i=0;i<2;i++) {
        const cy=bottom+7+i*6;
        line(x-6,cy,x,cy+3,2,color);
        line(x,cy+3,x+6,cy,2,color);
      }
    }
    cut(x-r,y,2*r,2*r,2,ink);
    box(x-r+2,y+2,2*r-4,2*r-4,"#934129");
    box(x-r+2,y+2,2*r-4,2,"#ffbf57");
    box(x-r+4,y+5,2*r-8,2*r-9,"#481f32");
    for(const sign of [-1,1]) {
      line(x-(r-6)*sign-1,y+5,x+(r-6)*sign-1,bottom-8,3,"#d96332");
    }
    stripe(x-r+2,bottom-6,2*r-4,4);
    cut(x-5,y+r-6,11,11,2,ink);
    box(x-1,y+r-5,3,5,"#ffce40");
    box(x-1,y+r+1,3,2,"#ffce40");
    return {x:x-r,y,w:r*2,h:r*2};
  }

  function channel(left,right,tick,front) {
    if(right<0 || left>ctx.canvas.width) return;
    if(!front) {
      box(left,road-7,right-left,artHeight-road+7,"#13527b");
      for(const edge of [left-7,right]) {
        box(edge,road-8,7,23,ink);
        stripe(edge+1,road-7,5,20);
      }
    }
    const seconds=tick*RoverSim.step;
    for(let x=Math.max(0,left);x<Math.min(ctx.canvas.width,right);x++) {
      const u=x-left;
      const wave=Math.sin(u*.15+seconds*4)+Math.sin(u*.28-seconds*3)*.65;
      const y=road+snap(wave)+(front?1:-7);
      box(x,y,1,artHeight-y,front?"#116db1":"#1db6da");
      box(x,y,1,2,front?"#57ecff":"#b7fcff");
      if(front) {
        box(x,y+6,1,12,"#174784");
        if((u+snap(seconds*12))%23<9) box(x,y+5,1,1,"#3bbbd6");
        if((u+snap(seconds*9))%37<10) box(x,y+10,1,2,"#2378b8");
        if(wave<-1) box(x,y-1,1,2,"#e8ffff");
      }
    }
  }

  function spray(x,y,scale,age) {
    for(let i=0;i<22;i++) {
      const t=age/(560+(i%6)*78);
      if(t>=1) continue;
      const dx=(i%2?1:-1)*(12+t*(24+i%5*8));
      const dy=(33+i*19%47)*4*t*(1-t);
      const size=snap(2+scale*(i%4));
      box(x+dx*scale,y-dy*scale,size,size,i%3?"#66e6ff":"#f2ffff");
    }
  }

  // A single finish plane lines up the track stripe, banner and timing lights.
  function checks(x,y,cols,rows,size) {
    for(let row=0;row<rows;row++) for(let col=0;col<cols;col++) {
      box(x+col*size,y+row*size,size,size,(row+col)%2?ink:"#fff9e8");
    }
  }

  // Pixel lettering stays sharp at every camera scale, including offline.
  const finishLetters=[
    [31,16,16,30,16,16,16], [31,4,4,4,4,4,31],
    [17,25,25,21,19,19,17], [31,4,4,4,4,4,31],
    [15,16,16,14,1,1,30], [17,17,17,31,17,17,17]
  ];
  function finishGate(x,available,cleared) {
    const half=Math.max(54,Math.min(86,Math.floor(available*.43)));
    if(x>available+half+12) return;
    const top=64, foot=road-5;
    const lamp=cleared?"#4affac":"#ffc04d";
    const post=half-10;
    for(const side of [-1,1]) {
      const cx=x+side*post;
      // Steel uprights with inset light strips, chequers and floor anchors.
      cut(cx-9,top+14,18,foot-top-14,3,ink);
      box(cx-7,top+17,14,foot-top-19,"#515d7c");
      box(cx-7,top+17,2,foot-top-19,"#a6b6cf");
      box(cx+5,top+17,2,foot-top-19,"#313852");
      box(cx-5,top+18,10,foot-top-21,"#151830");
      checks(cx-4,top+30,2,6,4);
      for(let i=0;i<3;i++) {
        box(cx-3,top+59+i*11,6,8,lamp);
        box(cx-2,top+59+i*11,4,2,"#fffdec");
        light(cx,top+62+i*11,10,lamp+"50");
      }
      cut(cx-11,foot-15,22,18,3,ink);
      box(cx-8,foot-13,16,12,"#504e65");
      box(cx-8,foot-13,16,2,"#8693aa");
      box(cx-8,foot-9,16,5,"#171828");
      for(const dx of [-6,2]) line(cx+dx-1,foot-6,cx+dx+2,foot-9,2,brass);
      box(cx-11,foot,22,2,"#a6b6cf");
      cut(cx-6,top-8,12,10,3,ink);
      box(cx-4,top-6,8,5,lamp);
      box(cx-3,top-6,5,2,"#fffde2");
      light(cx,top-5,16,lamp+"60");
    }
    cut(x-half,top,2*half,31,5,ink);
    cut(x-half+2,top+2,2*half-4,26,4,"#596785");
    box(x-half+6,top+2,2*half-12,2,"#a8b8d3");
    cut(x-half+4,top+5,2*half-8,20,2,"#101124");
    const cols=Math.floor((half-44)/4);
    checks(x-half+5,top+7,cols,4,4);
    checks(x+half-5-cols*4,top+7,cols,4,4);
    box(x-35,top+26,70,2,lamp);
    light(x,top+29,36,lamp+"37");
    for(const [i,glyph] of finishLetters.entries()) {
      glyph.forEach((row,j)=>{
        for(let k=0;k<5;k++) if(row&(16>>k)) {
          const px=x-35+i*12+k*2, py=top+7+j*2;
          box(px,py+2,2,2,"#96441b");
          box(px,py,2,2,j<2?"#fff7ca":j<5?"#ffdd60":"#ffae20");
        }
      });
    }
    box(x-15,wallHeight,30,artHeight-wallHeight,ink);
    checks(x-12,wallHeight+1,6,6,4);
    for(const edge of [-14,13]) box(x+edge,wallHeight,2,artHeight-wallHeight,lamp);
  }

  function finishCelebration(x,available,age) {
    if(age>=1200) return;
    const colors=["#ffcc42","#5effe5","#fffadb","#ff795a","#ac92ff"];
    const offset=Math.max(54,Math.min(86,Math.floor(available*.43)))-10;
    // Launch from both beacons. Each piece follows a short ballistic arc.
    for(let i=0;i<46;i++) {
      const t=age/1000-(i%7)*.028;
      if(t<0) continue;
      const side=i%2?1:-1;
      const px=x+side*(offset-(i*47%155-25)*t);
      const py=59-(24+i*19%91)*t+250*t*t;
      if(py>road || py<37) continue;
      const thin=Math.sin(i+17*t)>0;
      box(px,py,thin?1:3,thin?4:2,colors[i%colors.length]);
    }
  }

  // A camera pass over the same scenery, independent of the live simulation.
  function preview(canvas,distance,build) {
    const previous=ctx;
    ctx=canvas.getContext("2d");
    ctx.imageSmoothingEnabled=false;
    const {gate,finish,curtain,drop,water,bank}=RoverSim.course;
    const width=canvas.width;
    const unit=Math.min(12,width/35);
    const lead=Math.min(width*.24,gate*unit*.7);
    const center=width*.5-lead*(1-clamp(distance/gate));
    const shift=snap(distance*unit-lead*clamp(distance/gate));
    const pos=d=>snap(center+(d-distance)*unit);
    const terrain=x=>road-elevation(distance+(x-center)/unit)*unit;
    const scene={tick:0};
    drawWall(width,snap(shift*.39),wallHeight);
    drawTrack(width,shift,x=>snap(terrain(x))-(road-wallHeight));
    channel(pos(water),pos(bank),scene.tick,false);
    if(pos(0)>-60) {
      ctx.save();
      ctx.translate(pos(0),road);
      contactShadow(.74);
      ctx.scale(.74,.74);
      drawRover(build,1,0,0,null);
      ctx.restore();
    }
    if(pos(gate)>-40 && pos(gate)<width+12) door(pos(gate),0,0);
    for(const front of [false,true]) {
      stripCurtain(pos(curtain),road-114,8,unit,-200,.75,terrain,scene,front);
    }
    dropZone(pos(drop),scene,.75,0);
    channel(pos(water),pos(bank),scene.tick,true);
    finishGate(pos(finish),width,false);
    ctx=previous;
  }

  const scanColors={lite:"#8fff95",core:"#3cf6ff",pro:"#d49bff"};

  // Use the simulation clock so every sweep is one actual recognition pass.
  function scanFrame(state) {
    const scan=state.scan;
    if(!scan || scan.complete || state.result) return null;
    const progress=(state.tick-scan.start)*scan.passes/(scan.end-scan.start);
    const pass=Math.floor(progress);
    const phase=progress-pass;
    const chip=state.build.chip;
    return {chip,pass:pass+1,phase,color:scanColors[chip]};
  }

  function scanBeam(scan,bounds,pose,scale,reduced) {
    const {chip,color,phase,pass}=scan;
    const {x,y,h}=bounds;
    const angle=pose.slope;
    const lensX=snap(pose.x+(35*Math.cos(angle)+50*Math.sin(angle))*scale);
    const lensY=snap(pose.y+(35*Math.sin(angle)-50*Math.cos(angle))*scale);
    const sweep=chip==="lite"?Math.floor(phase*12)/12:phase;
    const amount=reduced ? .5 : pass%2 ? sweep : 1-sweep;
    const beamY=snap(y+h*amount);
    const length=Math.max(1,x-lensX,Math.abs(beamY-lensY));
    // Eco samples in steps, Vision focuses to a point, Rapid leaves paired trails.
    const spread=chip==="lite"?13:chip==="core"?5:8;
    for(let i=0;i<length;i++) {
      const t=i/length;
      const mid=lensY+(beamY-lensY)*t;
      const half=spread*t;
      const px=lensX+(x-lensX)*t;
      box(px,mid-half,1,1+2*half,color+"32");
      if(chip!=="lite" || i%6<4) box(px,mid,1,1,color);
      if(chip==="pro") for(const side of [-1,1]) box(px,mid+side*half*.7,1,1,color+"d0");
      if(chip==="core" && i%12<3) box(px,mid-1,1,3,"#efffff");
    }
    return beamY;
  }

  function scanOverlay(scan,bounds,beamY,reduced) {
    const {chip,color,phase,pass}=scan;
    const {x,y,w,h}=bounds;
    const pad=chip==="core" && !reduced ? 2+snap((1-phase)*7):3;
    const corners=chip==="core"?"#ffcd4b":color;
    for(const dx of [-1,1]) for(const dy of [-1,1]) {
      const a=dx===1?x+w+pad:x-pad,b=dy===1?y+h+pad:y-pad;
      box(a-(dx===1?6:0),b,8,2,corners);
      box(a,b-(dy===1?6:0),2,8,corners);
    }
    box(x-2,beamY-3,w+4,7,color+"63");
    box(x-2,beamY-1,w+4,3,color);
    box(x-2,beamY,w+4,1,"#ffffff");
    if(chip==="lite") {
      for(let i=0;i<w;i+=6) box(x+i,beamY-1,2,3,"#236440");
    } else if(chip==="pro") {
      for(const trail of [5,9]) box(x,beamY+(pass%2?-trail:trail),w,1,color);
    } else {
      box(x+w/2-1,beamY-5,3,11,"#ffffff");
      light(x+w/2,beamY,14,color+"80");
    }
  }

  function drawRun(width,state,time,available,reduced) {
    const {gate,finish,curtain,drop,water,bank}=RoverSim.course;
    const at=state.distance;
    const opening=!state.build.battery;
    const unit=opening?Math.min(13,available/32):Math.min(11,Math.max(6,available/32));
    const scale=opening?Math.min(.88,available/243):Math.min(.77,available/325);
    const code=state.result?.code;
    const age=state.effectStart===undefined?0:Math.max(0,time-state.effectStart);
    const slip=code==="grip" ? skid(age) : null;
    const sunk=code==="sunk";
    const sink=sunk?clamp(age/750):0;
    const struck=code==="crate" || code==="late";
    const shift=(slip?.offset??0)*scale;
    const anchor=snap(available*(opening && available<160 ? .305 : .245));
    const nose=snap(59*scale);
    const cleared=code==="finish";
    // Ease the camera toward the line on approach. Once the nose crosses,
    // the chassis rolls to a stop without adding time or scoring distance.
    const approach=clamp((at-(finish-11))/11);
    const pan=approach*approach*(3-2*approach)*(available*.48-nose-anchor);
    const center=slip ? Math.max(anchor,snap(70*scale-shift)) : snap(anchor+pan);
    const coast=cleared?snap(nose*1.32*(1-Math.pow(1-clamp(age/820),2))):0;
    const pos=d=>snap(center+(d-at)*unit);
    const ground=d=>snap(road-elevation(d)*unit);
    const floorY=ground(at);
    const scroll=snap(at*unit)-(center-anchor);
    drawWall(width,snap(scroll*.39),wallHeight);
    drawTrack(width,scroll,x=>ground(at+(x-center)/unit)-(road-wallHeight));
    channel(pos(water),pos(bank),state.tick,false);
    if(pos(gate)>-100) {
      let lift=0;
      if(state.gateOpen) {
        const elapsed=state.scan?.target==="gate" ? state.tick-state.scan.end : 22;
        lift=Math.min(1,Math.max(elapsed/22,1-(gate-at)));
      }
      door(pos(gate)+nose,lift,time);
    }
    const terrain=x=>road-elevation(at+(x-center)/unit)*unit;
    const curtainX=pos(curtain)+nose+3;
    const curtainTop=road-snap(152*scale);
    const pitch=Math.max(5,snap(scale*11));
    const curtainWidth=pitch*5;
    stripCurtain(curtainX,curtainTop,pitch,unit,center,scale,terrain,state,false);
    const finishX=pos(finish)+nose;
    finishGate(finishX,available,cleared);
    const crate=dropZone(pos(drop),state,scale,age);
    const spin=at*1.42+(slip?.spin??0)+coast/(16*scale);
    // The rover also brakes when its chip misreads the curtain as a door.
    const braking=(state.gateOpen && state.build.chip!=="pro" && at<gate+2) ||
      (!!state.brake && !state.curtainRecognized && !code);
    const impact=isCrash(code);
    const kick=impact ? Math.sin(Math.PI*clamp(age/340)) : 0;
    const pose=wheelPose(center+shift+coast,scale,terrain);
    // A spring launch follows a parabola between the two flat landing pads.
    if(state.jump) {
      const {start,end,height}=state.jump;
      const f=clamp((at-start)/(end-start));
      pose.x=center;
      pose.y=road-4*f*(1-f)*height*unit;
      pose.slope=-.23*Math.sin(2*Math.PI*f);
      const dustTime=Math.min(f,1-f)*2600;
      if(dustTime<510) tireSmoke(center,terrain,scale,dustTime+80);
    }
    const inflate=state.build.float!=="none"?clamp(Math.min(at-water+4,bank+4-at)/4):0;
    if(inflate>0) {
      pose.y-=inflate*(5+Math.sin(state.tick*.045)*2);
      pose.slope=.035*inflate*Math.sin(state.tick*.038);
    }
    if(sunk) {
      pose.x+=snap(4*unit*sink);
      pose.y+=snap(50*scale*sink);
      pose.slope=.45*Math.sin(sink*Math.PI*.7);
    }
    if(slip) tireSmoke(center,terrain,scale,age);
    if(!inflate && !sunk && !state.jump?.rocket) {
      ctx.save();
      ctx.translate(snap(pose.x),state.jump?floorY:snap(pose.y-1));
      ctx.rotate(state.jump?0:pose.slope);
      if(state.jump) ctx.globalAlpha=.40;
      contactShadow(scale);
      ctx.restore();
    }
    const scan=scanFrame(state);
    let bounds,beamY;
    if(scan) {
      bounds=state.scan.target==="gate"?{x:pos(gate)+nose,y:road-95,w:27,h:88}:
        state.scan.target==="drop"?crate:
        {x:curtainX,y:curtainTop+5,w:curtainWidth,h:terrain(curtainX+curtainWidth/2)-curtainTop-12};
      if(bounds) beamY=scanBeam(scan,bounds,pose,scale,reduced);
    }
    ctx.save();
    ctx.translate(snap(pose.x-kick*10*scale),snap(pose.y-1));
    const shock=code==="battery" && !reduced && age<750;
    if(shock) ctx.translate(snap(3*scale*Math.sin(age/18)*(1-clamp(age/470))),0);
    ctx.rotate(pose.slope);
    const pivot=(impact ? 33 : -24)*scale;
    ctx.translate(pivot,0);
    ctx.rotate((braking ? .025 : 0)+kick*.15+(slip?.pitch??0));
    ctx.translate(-pivot,0);
    if(state.boosting && !code) {
      for(const offset of state.build.booster==="twin"?[-8,8]:[0]) {
        nozzleFlame(-63*scale,(-47+offset)*scale,scale,state.tick);
      }
    }
    ctx.scale(scale,scale);
    const charge=opening ? 0 : state.charge/RoverSim.batteries[state.build.battery].charge;
    drawRover(state.build,charge,time,spin,null,inflate);
    if(shock) batteryShock(state.build.battery,age);
    if(scan) {
      const pulse=reduced?0:Math.sin(Math.PI*scan.phase);
      const pack=packWidth(state.build.battery);
      const top=state.build.battery==="standard"?-82:-86;
      const x=-16-Math.floor(pack/2);
      box(x,top,pack,2,scan.color);
      light(-16,top+8,18+snap(pulse*10),scan.color+"66");
      light(35,-50,16+snap(pulse*9),scan.color+"94");
    }
    ctx.restore();
    stripCurtain(curtainX,curtainTop,pitch,unit,center,scale,terrain,state,true);
    if(bounds) scanOverlay(scan,bounds,beamY,reduced);
    if(struck) {
      dropZone(pos(drop),state,scale,age);
      explosion(pos(drop),road-59*scale,scale,age);
    }
    channel(pos(water),pos(bank),state.tick,true);
    if(sunk) spray(pose.x,road,scale,age);
    if(state.floating && !code) {
      for(let i=0;i<10;i++) {
        const t=(state.tick+i*7)%65/65;
        box(center-(40+27*t)*scale,road-3-32*t*(1-t),3,2,"#d8ffff");
      }
    }
    if(cleared) finishCelebration(finishX,available,age);
    if(impact) explosion(center+nose,floorY-24*scale,scale,age);
    if(braking || (age<810 && code==="curtain")) {
      for(let i=0;i<9;i++) {
        const ageStep=(time/32+i*6)%28;
        box(center-16-ageStep,floorY-3-ageStep*.45-i%3,2+i%3,2,"#e6dcce8f");
      }
    }
  }

  function render(canvas,available,build,slot,state,time,reduced=false) {
    const width=canvas.width;
    ctx=canvas.getContext("2d");
    ctx.imageSmoothingEnabled=false;
    if(state) {
      drawRun(width,state,time,available,reduced);
      return;
    }
    const center=snap(available*.465);
    workshopFloor(width,center);
    const scale=Math.min(1.04,available/201);
    const workshopRoad=155;
    ctx.save();
    ctx.translate(center,workshopRoad);
    contactShadow(scale);
    ctx.scale(scale,scale);
    drawRover(build,1,time,0,slot);
    ctx.restore();
    light(center-6,workshopRoad-56,34,"#00cbd710");
  }
  const displayRover={chip:"core",battery:"extended",tires:"grip",booster:"twin",float:"none"};
  function showcase(canvas,x,y,zoom,time) {
    const previous=ctx;
    ctx=canvas.getContext("2d");
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.translate(x,y);
    contactShadow(zoom);
    ctx.scale(zoom,zoom);
    for(const offset of [-8,8]) nozzleFlame(-62,-47+offset,.88,time/10);
    drawRover(displayRover,1,time,time*.005,null,0);
    light(36,-50,27,"#03faff4d");
    ctx.restore();
    ctx=previous;
  }
  return {icon,brandIcon,runPalette,render,preview,scanFrame,artHeight,progressIcons,settleTime,showcase};
})();
