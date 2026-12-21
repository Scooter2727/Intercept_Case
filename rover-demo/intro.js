// Native pixel artwork for the title and Pip's workshop radio.
const Intro = (() => {
  const ink="#0b0a20", snap=Math.round;
  let g;
  function rect(x,y,w,h,color) {
    g.fillStyle=color;
    g.fillRect(snap(x),snap(y),snap(w),snap(h));
  }
  function panel(x,y,w,h,r,color) {
    rect(x,y+r,w,h-2*r,color);
    for(let n=0;n<r;n++) {
      rect(x+r-n,y+n,w-2*r+2*n,1,color);
      rect(x+r-n,y+h-1-n,w-2*r+2*n,1,color);
    }
  }
  function glow(x,y,r,color) {
    const halo=g.createRadialGradient(x,y,0,x,y,r);
    halo.addColorStop(0,color);
    halo.addColorStop(1,"transparent");
    rect(x-r,y-r,2*r,2*r,halo);
  }
  function wire(x,y,w,sag,color) {
    for(let i=0;i<w;i++) rect(x+i,y+4*sag*i*(w-i)/(w*w),1,2,color);
  }

  // Each number is one seven-pixel row. Draw the outline behind both faces.
  function logo(canvas) {
    canvas.width=133;
    canvas.height=72;
    g=canvas.getContext("2d");
    const letters={
      R:[126,127,99,99,127,126,110,103,99],
      O:[62,127,99,99,99,99,99,127,62],
      V:[99,99,99,99,99,99,54,62,28],
      E:[127,127,96,96,126,96,96,127,127],
      U:[99,99,99,99,99,99,99,127,62],
      N:[99,115,115,123,123,111,103,103,99]
    };
    const blocks=[];
    for(const [row,word] of ["ROVER","RUN"].entries()) {
      [...word].forEach((c,index)=>letters[c].forEach((bits,j)=>{
        for(let i=0;i<7;i++) if(bits&(64>>i)) {
          blocks.push([5+index*24+i*3+Math.floor((8-j)*.65),4+row*34+3*j,row,j]);
        }
      }));
    }
    for(let k=0;k<3;k++) for(let j=0;j<9;j++) {
      blocks.push([81+k*14+Math.min(j,8-j)*2+Math.floor((8-j)*.65),38+j*3,1,j]);
    }
    for(const [x,y] of blocks) rect(x-3,y-3,10,13,ink);
    for(const [x,y,row] of blocks) rect(x+1,y+3,4,4,row?"#9d3718":"#594472");
    for(const [x,y,row,j] of blocks) {
      const colors=row?Factory.runPalette:["#ffffff","#fffbea","#ffdf92","#ffbd55"];
      rect(x,y,4,3,colors[j===0?0:j<5?1:j<8?2:3]);
    }
  }

  function avatar(canvas,time,pose="happy") {
    g=canvas.getContext("2d");
    g.clearRect(0,0,52,48);
    const blink=time%3900>3730;
    const cyan="#56ffff";
    // Jacket, collar, and shoulder fasteners.
    panel(7,35,38,19,6,ink);
    panel(10,37,32,16,5,"#d36926");
    rect(14,39,24,9,"#ffc040");
    rect(19,39,14,9,"#263652");
    for(const x of [15,34]) rect(x,43,3,3,"#fff2ad");
    rect(24,43,5,2,cyan);
    g.save();
    g.translate(0,snap(Math.sin(time/370)));
    // Enamel shell and headset.
    panel(7,11,38,30,6,ink);
    panel(9,13,34,26,5,"#8396ad");
    panel(9,13,34,23,4,"#fff4cb");
    for(const x of [3,40]) {
      panel(x,19,9,15,2,ink);
      rect(x+2,21,5,11,"#dd6921");
      rect(x+3,22,3,7,"#ffcc58");
    }
    panel(12,16,28,19,4,ink);
    panel(14,18,24,15,3,"#0b293c");
    rect(16,19,19,1,"#204662");
    for(const x of [18,30]) {
      if(blink) rect(x,26,5,1,cyan);
      else if(pose==="cheer") {
        rect(x,24,2,3,cyan);rect(x+2,22,2,3,cyan);rect(x+4,24,2,3,cyan);
      } else {
        rect(x+(pose==="alert"?0:1),22,4,pose==="alert"?7:6,cyan);
        rect(x+1,22,2,2,"#eeffff");
      }
      glow(x+2,25,6,"#20d8ff55");
    }
    if(pose==="alert") rect(25,29,3,3,cyan);
    else {
      rect(24,30,5,1,cyan);
      rect(23,29,1,1,cyan);rect(29,29,1,1,cyan);
    }
    // A riveted safety helmet with a small Halden badge.
    panel(7,2,38,17,8,ink);
    panel(9,4,34,14,6,"#d85e1e");
    panel(11,4,29,12,5,"#ffb023");
    rect(14,7,22,2,"#ffe773");
    rect(12,9,3,5,"#fff2aa");
    panel(20,1,12,16,2,ink);
    rect(22,3,8,12,"#f88b16");
    rect(23,4,2,10,"#ffe476");
    panel(4,13,44,7,2,ink);
    rect(6,15,40,3,"#ef781a");
    rect(7,15,37,1,"#ffec84");
    panel(20,7,12,12,2,ink);
    for(const x of [23,27]) {
      rect(x,10,2,6,Factory.runPalette[1]);
      rect(x,10,2,1,Factory.runPalette[0]);
      rect(x,15,2,1,Factory.runPalette[3]);
    }
    rect(25,12,2,2,Factory.runPalette[1]);
    rect(40,30,3,7,ink);rect(35,35,7,2,ink);
    panel(32,34,6,4,1,ink);rect(33,35,3,1,cyan);
    g.restore();
  }

  let backdrop=null;
  function hangar(w,h,floor,portrait) {
    const image=document.createElement("canvas");
    image.width=w; image.height=h;
    g=image.getContext("2d");
    let seed=724;
    const rand=n=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n);};
    const sky=g.createLinearGradient(0,0,0,floor);
    for(const [n,c] of [[0,"#111734"],[.24,"#3c3877"],[.46,"#bb527e"],[.64,"#ff8654"],[.81,"#ffca67"],[1,"#e47043"]]) sky.addColorStop(n,c);
    rect(0,0,w,floor,sky);
    for(let i=0;i<w*.24;i++) rect(rand(w),rand(floor*.46),1,1,"#ffebbf99");
    const sunX=snap(w*(portrait ? .72 : .785)),sunY=snap(floor*(portrait ? .65 : .42)),radius=snap(Math.min(w*.15,floor*.18));
    glow(sunX,sunY,radius*2.4,"#ffb04d");
    for(let dy=-radius;dy<=radius;dy++) {
      const half=snap(Math.sqrt(radius*radius-dy*dy));
      if(dy>4 && dy%5===0) continue;
      rect(sunX-half,sunY+dy,2*half,1,dy>radius*.5?"#ffda74":"#fff5b2");
    }
    for(let i=0;i<w/8;i++) {
      const x=rand(w),y=rand(floor*.5)+floor*.18;
      rect(x,y,9+rand(49),1+rand(2),i%2?"#ffb18170":"#cc5c7359");
    }
    // Three layers of factory roofs, ducts and signal lights.
    for(let k=0;k<3;k++) {
      const color=["#a04969","#543966","#262746"][k];
      for(let x=-2;x<w;) {
        const width=10+rand(26);
        const y=floor-snap((.31-.072*k)*floor)-rand(22);
        rect(x,y,width,floor-y,color);
        rect(x+4,y-4,width*.55,4,color);
        if(rand(3)===1) {
          const chimney=rand(31)+13;
          rect(x+2,y-chimney,6,chimney,color);
          rect(x+1,y-chimney,8,2,color);
          rect(x+3,y-chimney-2,2,2,"#ff6550");
          for(let j=0;j<3;j++) rect(x+2,y-chimney+4+j*6,6,2,"#fd956055");
        }
        for(let j=4;j<width-2;j+=5) for(let a=y+4;a<floor-7;a+=7) {
          if(rand(4)) rect(x+j,a,3,2,rand(3)?"#ffb85099":"#f76150bb");
        }
        x+=width+rand(5);
      }
    }
    // Steel crossbeam, hanging cables and the gantry on the far side.
    rect(0,0,w,9,ink);rect(0,8,w,2,"#434060");
    for(let x=0;x<w;x+=52) {
      rect(x,4,23,2,"#35304c");
      rect(x+3,10,12,2,"#827584");
      rect(x+4,11,10,1,"#ffc883");
    }
    wire(w-97,8,97,22,ink);wire(w-87,8,84,27,"#14142f");
    wire(w-46,8,50,13,ink);wire(0,8,snap(w*.56),23,ink);
    const post=w-15;
    rect(post,0,15,floor,ink);rect(post+2,13,3,floor-13,"#343250");
    for(let y=20;y<floor;y+=34) {
      rect(post-3,y,18,8,ink);rect(post-1,y+1,13,1,"#6b5672");
      rect(post+3,y+4,7,2,"#ff9557");glow(post+6,y+4,9,"#ff773c6a");
    }
    for(let x=0;x<w;x+=23) rect(x,floor-21,2,21,ink);
    for(let y of [floor-21,floor-12]) {rect(0,y,w,3,ink);rect(0,y,w,1,"#db7970");}
    rect(0,floor-3,w,h-floor+3,"#111429");
    rect(0,floor-3,w,3,"#ffc983");rect(0,floor,w,7,"#665576");
    rect(0,floor+7,w,2,"#b86b62");rect(0,floor+10,w,2,"#0b0c21");
    for(let x=-12;x<w;x+=40) {
      rect(x,floor,36,2,"#fc9790");
      rect(x,floor+3,33,2,"#473958");
      panel(x,floor+14,37,18,2,"#343451");
      rect(x+2,floor+15,33,1,"#64536a");
      for(let j=0;j<3;j++) rect(x+5,floor+19+j*3,26,2,ink);
    }
    for(let x=0;x<w;x+=86) {
      rect(x,floor+9,27,5,ink);rect(x+2,floor+10,23,2,"#46f7ff");
      glow(x+12,floor+11,18,"#16dfff4d");
    }
    for(let x=-12;x<w;x+=16) for(let j=0;j<7;j++) rect(x-j,floor+35+j,8,1,j?"#ae5627":"#ffba3a");
    const veil=portrait?g.createLinearGradient(0,0,0,h):g.createLinearGradient(0,0,w,0);
    for(const [n,c] of (portrait?[[0,"#0b0a20ad"],[.3,"#110f2e99"],[.5,"#110f2e00"],[.7,"#110f2e00"],[.77,"#0e1028f2"],[1,"#080a20"]]:
      [[0,"#0b0b21fa"],[.32,"#14122cef"],[.51,"#161334b0"],[.68,"#17143700"]])) veil.addColorStop(n,c);
    rect(0,0,w,h,veil);
    return image;
  }

  function scene(canvas,time) {
    const w=canvas.width,h=canvas.height;
    const portrait=w<=h;
    const floor=snap(h*(portrait ? .69 : .77));
    const center=snap(w*(portrait ? .535 : .742));
    const zoom=Math.min(w*(portrait ? .0055 : .00285),h*(portrait ? .0031 : .0052));
    if(!backdrop || backdrop.width!==w || backdrop.height!==h) backdrop=hangar(w,h,floor,portrait);
    g=canvas.getContext("2d");
    g.drawImage(backdrop,0,0);
    // The rollers turn at the same linear speed as the rover's tires.
    const belt=snap(zoom*74);
    const pitch=snap(zoom*20);
    const offset=snap(time*.005*16*zoom)%pitch;
    g.save();
    g.beginPath();
    g.rect(center-belt,floor-1,belt*2,6);
    g.clip();
    rect(center-belt,floor-1,belt*2,6,ink);
    for(let x=center-belt-offset;x<center+belt;x+=pitch) {
      rect(x,floor,pitch-2,4,"#4b4964");
      rect(x,floor,pitch-2,1,"#e29c7a");
      rect(x+1,floor+1,2,2,"#8584a0");
    }
    g.restore();
    glow(center,floor-41*zoom,89*zoom,"#ff832640");
    for(let i=0;i<22;i++) {
      const t=(i*.47+time/1150)%1;
      const x=center-zoom*(48+70*t);
      const y=floor-zoom*(2+Math.sin(t*Math.PI)*(4+i*7%19));
      rect(x,y,i%4+1,1,i%2?"#ffe080":"#eb6428");
    }
    Factory.showcase(canvas,center,floor,zoom,time);
  }
  return {scene,avatar,logo};
})();
