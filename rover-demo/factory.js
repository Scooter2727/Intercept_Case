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
    const {hill,crest,marking}=RoverSim.course;
    if (d < hill) return 0;
    if (d < crest) return (d-hill)*.55;
    if (d < 61) return (61-d)*.55;
    if (d < marking) return 0;
    if (d < 77) return (d-marking)*.36;
    if (d < 82.5) return (82.5-d)*.36;
    return 0;
  }

  function battery(x,y,extended,charge=1) {
    const size=extended?39:30;
    cut(x-2,y-2,size+4,20,2,ink);
    box(x,y,size,16,"#5f566f");
    box(x+1,y,size-2,2,"#b4a9c2");
    box(x+1,y+3,size-2,12,"#171629");
    for (let i=0;i<(extended?4:3);i++) {
      const lit = i/(extended?4:3)<charge;
      const a=x+3+i*9;
      box(a,y+4,6,10,lit?"#2285a0":"#453853");
      box(a+1,y+5,4,9,lit?"#55e4df":"#624352");
      box(a+1,y+5,2,9,lit?"#b2ffff":"#7c5156");
    }
    if(charge>0) light(x+15,y+9,17,"#42dbff30");
  }

  function wheel(x,y,grip,rotation=0) {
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

  const chipNames={lite:"H1",core:"H2",pro:"H3"};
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
    const color={lite:"#dfe7ce",core:"#d2e4f3",pro:"#e4dafa"}[key];
    box(x+2,y+2,size-4,size-4,"#827f98");
    box(x+2,y+2,size-5,size-5,color);
    box(x+2,y+2,size-5,1,"#fffcef");
    box(x+3,y+3,1,1,"#20182b");
    // Stamp both identifiers with a tiny pixel alphabet.
    const letters = {
      H:["101","101","111","101","101"], A:["010","101","111","101","101"],
      L:["100","100","100","100","111"], D:["110","101","101","101","110"],
      E:["111","100","110","100","111"], N:["101","111","111","111","101"],
      1:["010","110","010","010","111"], 2:["111","001","111","100","111"],
      3:["111","001","011","001","111"]
    };
    function stamp(text,top,zoom) {
      const start=x+Math.floor((size-(text.length*4-1)*zoom)/2);
      [...text].forEach((char,index)=>letters[char].forEach((row,r)=>{
        for(let c=0;c<3;c++) if(row[c]==="1") box(start+(index*4+c)*zoom,y+top+r*zoom,zoom,zoom,"#171429");
      }));
    }
    if(size>=28) stamp("HALDEN",6,1);
    stamp(chipNames[key],size>=28?14:Math.floor((size-10)/2),size<17?1:2);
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
      for (let sx of [-1,1]) for (let sy of [-1,1]) {
        const x=sx*19, y=-48+sy*19;
        line(x,y,x-sx*7,y,2,"#34faff");
        line(x,y,x,y-sy*7,2,"#34faff");
        box(x,y,1,1,"#aaffff");
      }
      light(0,-48,28,"#0ce1ec26");
      if(key==="empty") box(-12,-59+Math.floor(time/100)%24,25,1,"#8ffaff54");
    }
  }

  function rover(config,charge,time,spin,active) {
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
      battery(-32,config.battery==="extended"?-86:-82,config.battery==="extended",charge);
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
    if (config.scan) {
      eye(35,-50,charge>0 && config.chip!=="empty",config.scan==="detailed",time);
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
    wheel(-24,-16,config.tires==="grip",spin);
    wheel(33,-16,config.tires==="grip",spin);
    if (active && active!=="chip") {
      const frames=active==="tires"?[[-24,-16,17],[33,-16,17]]:active==="battery"?[[-16,-74,15]]:[[35,-50,12]];
      for(const [x,y,r] of frames) {
        const rh=active==="battery"?11:r;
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
    if (field==="chip") {
      chip(tab?3:3,tab?3:3,tab?18:30,key);
    } else if (field==="battery") {
      const small=key==="standard";
      const scale=tab?(small?.66:.51):(small?.98:.82);
      ctx.scale(scale,scale);
      const center = canvas.width/scale/2;
      battery(center-(small?15:19),center-8,!small);
    } else if (field==="tires") {
      if(tab) ctx.scale(2/3,2/3);
      wheel(18,18,key==="grip");
    } else {
      if(tab) ctx.scale(2/3,2/3);
      disc(18,18,14,ink);
      disc(18,18,12,"#5c647f");
      eye(18,18,true,key==="detailed",0);
    }
    ctx=prior;
  }

  function progressIcons(marker,flag) {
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
    ctx=flag.getContext("2d");
    box(0,0,3,17,ink);
    box(1,1,1,15,"#ffeea9");
    box(2,1,12,10,ink);
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) {
      if ((i+j)%2===0) box(3+i*2,2+j*2,2,2,"#fff9e5");
    }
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

  function flag(x,y,word,color,pole=75) {
    ctx.font="12px Jersey";
    const labelWidth=Math.ceil(ctx.measureText(word).width)+7;
    box(x-1,y-pole,3,pole,ink);
    box(x,y-pole,1,pole,"#ded3c9");
    box(x-1,y-pole-1,labelWidth+2,14,ink);
    box(x,y-pole,labelWidth,12,color);
    ctx.fillStyle=ink;
    ctx.fillText(word,snap(x+3),snap(y-pole+9));
  }

  // Composite once at native resolution so wheel edges and socket pins stay sharp.
  const sprite=surface(124,96,()=>{});
  const spriteContext=sprite.getContext("2d");
  function drawRover(config,charge,time,spin,active) {
    const scene=ctx;
    ctx=spriteContext;
    ctx.clearRect(0,0,sprite.width,sprite.height);
    ctx.save();
    ctx.translate(59,92);
    rover(config,charge,time,spin,active);
    ctx.restore();
    ctx=scene;
    ctx.drawImage(sprite,-59,-92);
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

  function drawRun(width,state,time,available) {
    const {gate,crest,finish,marking}=RoverSim.course;
    const at = state.distance;
    const opening=!state.build.battery;
    const unit=opening?Math.min(13,available/32):Math.min(11,Math.max(6,available/32));
    const center=snap(available*(opening && available<160 ? .305 : .245));
    const pos=d=>snap(center+(d-at)*unit);
    const ground=d=>snap(road-elevation(d)*unit);
    const floorY=ground(at);
    const scale=opening?Math.min(.88,available/243):Math.min(.77,available/325);
    const nose=snap(59*scale);
    const scroll=snap(at*unit);
    drawWall(width,snap(scroll*.39),wallHeight);
    drawTrack(width,scroll,x=>ground(at+(x-center)/unit)-(road-wallHeight));
    if(pos(gate)>-100) {
      // A late scan must still lift the shutter clear before the bumper arrives.
      let lift=0;
      if(state.gateOpen) {
        const elapsed=state.scan?.target==="gate" ? state.tick-state.scan.end : 22;
        lift=Math.min(1,Math.max(elapsed/22,1-(gate-at)));
      }
      door(pos(gate)+nose, lift, time);
    }
    const stripeX=pos(marking)+nose+14;
    for(let i=0;i<4;i++) {
      const offset=i*4-12;
      const stripeY=ground(marking+(nose+14+offset)/unit);
      box(stripeX+offset,stripeY-5,3,10,"#fc3e33");
      box(stripeX+offset,stripeY-5,3,2,"#fff597");
    }
    flag(pos(crest),ground(crest),"CHECKPOINT","#70f9dc",60);
    flag(pos(finish)+nose,road,"FINISH","#ffcd4e",81);
    if (state.previousBest && state.previousBest!==finish) {
      flag(pos(state.previousBest),ground(state.previousBest),"BEST","#d2bdff",86);
    }
    const code=state.result?.code;
    const age=state.effectStart===undefined?0:Math.max(0,time-state.effectStart);
    const spin=at*1.42+(code==="grip"?Math.min(age,780)/34:0);
    const rollBack = code==="grip" ? Math.min(age/40,8) : 0;
    const braking=state.gateOpen&&at<gate+2;
    const impact=code==="empty"||code==="late-gate";
    const kick=impact?Math.max(0,1-age/430):0;
    if(state.scan && !state.scan.complete && state.build.chip!=="empty" && !code) {
      const lensX=center+snap(35*scale),lensY=floorY-snap(50*scale);
      for(let i=0;i<unit*7;i++) {
        box(lensX+i,lensY-i*.24,1,1+i*.54,"#49f9fb39");
        box(lensX+i,lensY+i*Math.sin(time/95)*.22,1,1,"#5af9fb");
      }
    }
    const pose=wheelPose(center-rollBack,scale,x=>road-elevation(at+(x-center)/unit)*unit);
    ctx.save();
    ctx.translate(snap(pose.x-kick*5),snap(pose.y-1));
    ctx.rotate(pose.slope);
    contactShadow(scale);
    ctx.rotate((braking ? .025 : 0)+kick*.125);
    ctx.scale(scale,scale);
    const charge=opening ? 0 : state.charge/RoverSim.batteries[state.build.battery].charge;
    drawRover(state.build,charge,time,spin,null);
    ctx.restore();
    if(impact && age<760) {
      for(let i=0;i<14;i++) {
        const f=age/760;
        box(center+nose-(i*5%22)*f,floorY-7-((i*9)%27)-f*28+f*f*42,2,2,i%2?"#ffbd23":"#fff9c4");
      }
    }
    if (braking || (age<810 && ["grip","decoy","late-marking"].includes(code))) {
      for(let i=0;i<9;i++) {
        const ageStep=(time/32+i*6)%28;
        box(center-16-ageStep,floorY-3-ageStep*.45-i%3,2+i%3,2,"#e6dcce8f");
      }
    }
  }

  function render(canvas,available,build,slot,state,time) {
    const width=canvas.width;
    ctx=canvas.getContext("2d");
    ctx.imageSmoothingEnabled=false;
    if(state) {
      drawRun(width,state,time,available);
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
  return {icon,render,artHeight,progressIcons};
})();
