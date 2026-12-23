(function (root) {
  "use strict";
  // Detection and classification are features of the processor.
  const chips = {
    empty: { cost:0, scan:Infinity, draw:1.3 },
    lite:  { cost:3, scan:.73, draw:1.8, speed:6.4, accuracy:1 },
    core:  { cost:5, scan:.48, draw:2.7, speed:7.8, accuracy:3 },
    pro:   { cost:6, scan:.25, draw:3.7, speed:13, accuracy:2 }
  };
  const batteries = {
    standard: { cost:0, charge:33 },
    extended: { cost:2, charge:57 },
    max: { cost:3, charge:78 }
  };
  const tires = { standard:{cost:0}, grip:{cost:1}, spring:{cost:3} };
  const boosters = {
    none: {cost:0, speed:0, draw:0},
    jet:  {cost:1, speed:14, draw:5},
    twin: {cost:2, speed:19, draw:8}
  };
  const floats = {
    none: {cost:0, speed:0},
    tube: {cost:1, speed:3.8},
    raft: {cost:2, speed:6.4}
  };
  const slots={chip:chips,battery:batteries,tires,booster:boosters,float:floats};
  const bare = {chip:"empty",battery:null,tires:null,booster:"none",float:"none"};
  const starter = {...bare,battery:"standard",tires:"standard"};
  const course = {
    firstScan:9.5, gate:17, hill:47, crest:54, hillEnd:61,
    curtainScan:65, curtain:71.5, rise:77, riseEnd:82.5,
    dropScan:89, drop:98, water:118, bank:137, finish:150
  };
  const budget=12;
  // A chip that misreads the curtain as a door brakes toward it, then pays
  // extra power to get back up to speed if a later scan corrects the read.
  const restartAccel=6, restartDraw=6;
  const step=1/120;
  const cruise=6.4;

  function cost(b) {
    return chips[b.chip].cost+(batteries[b.battery]?.cost??0)+(tires[b.tires]?.cost??0)
      +boosters[b.booster].cost+floats[b.float].cost;
  }

  // Only the parts currently fitted count toward the build limit.
  function buildCostWith(build,field,key) {
    return cost(build)-slots[field][build[field]].cost+slots[field][key].cost;
  }

  function equip(build,field,key) {
    if(field==="chip" && key==="empty") return false;
    if(buildCostWith(build,field,key)>budget) return false;
    build[field]=key;
    return true;
  }

  function createRun(build) {
    return {
      build:{...build}, distance:0, charge:batteries[build.battery]?.charge??0,
      tick:0, result:null, scan:null, gateOpen:false, curtainRecognized:false,
      jump:null, drop:null, boosting:false, floating:false, brake:null, falseStops:0
    };
  }

  function end(run,code,title,detail) {
    run.result={code,title,detail};
  }

  function detect(run,chip) {
    if(!run.scan) {
      const d=run.distance;
      let target;
      if(d>=course.firstScan && !run.gateOpen) target="gate";
      // The view from the ramp jump gives slower chips an earlier look.
      else if(!run.curtainRecognized && d>=course.curtainScan-(run.jump?6:0)) target="curtain";
      else if(d>=course.dropScan && !run.drop) {
        target="drop";
        // The crate falls on a fixed clock, independent of the vehicle's boost.
        run.drop={start:run.tick, impact:run.tick+Math.round((course.drop-course.dropScan)/cruise/step), landed:false};
      }
      if(target && run.build.chip!=="empty") {
        // Three visual clues distinguish a curtain from a wall. The camera
        // sees one extra clue from above, and each scan adds its accuracy tier.
        const cluesNeeded=run.jump?2:3;
        const passes=target==="curtain"?Math.ceil(cluesNeeded/chip.accuracy):1;
        run.scan={target,passes,start:run.tick,end:run.tick+Math.ceil(passes*chip.scan/step),complete:false};
        // The first pass of a chip that needs more than one reads the curtain as a door.
        if(target==="curtain" && passes>1) run.scan.misreadAt=run.tick+Math.ceil(chip.scan/step);
      }
    }
    const scan=run.scan;
    if(scan && scan.misreadAt && !scan.misread && run.tick>=scan.misreadAt) {
      scan.misread=true;
      run.falseStops++;
      run.brake={v:null,stopAt:course.curtain};
    }
    if(!scan || scan.complete || run.tick<scan.end) return;
    scan.complete=true;
    if(scan.target==="gate") run.gateOpen=true;
    if(scan.target==="curtain") run.curtainRecognized=true;
  }

  function update(run) {
    if(run.result) return;
    const {build,distance:d}=run;
    const chip=chips[build.chip], rocket=boosters[build.booster];
    run.tick++;
    detect(run,chip);

    if(build.tires==="spring" && !run.jump) {
      if(d>=course.hill-4 && d<course.hill) run.jump={start:course.hill-4,end:course.hillEnd+4,height:6.5};
      if(d>=course.water-4 && d<course.water && build.booster==="twin" && build.float==="none") {
        run.jump={start:d,end:course.bank+4,height:7.2,rocket:true};
      }
    }
    if(run.jump && d>=run.jump.end) run.jump=null;
    const climbing=d>=course.hill && d<course.crest;
    const assist=climbing && build.tires==="standard" && build.booster!=="none";
    const dodge=run.scan?.target==="drop" && run.scan.complete &&
      build.booster!=="none";
    run.boosting=assist || !!run.jump?.rocket || dodge;
    run.floating=d>=course.water && d<course.bank && build.float!=="none";
    // Keep the approach to the red X identical for every chip. Only scan
    // latency and the installed rocket determine the margin at impact.
    const slowing=run.gateOpen && d<course.gate+2 && build.chip!=="pro";
    const straight=(run.gateOpen && !slowing && d<course.hill-4) ||
      (d>=course.crest && d<course.curtainScan) ||
      (d>=course.curtain+1 && d<course.dropScan-1) ||
      (run.drop?.landed && d<course.water-4) || d>=course.bank;
    const fast=straight && !run.jump && !run.floating;
    if(build.battery) {
      const draw=chip.draw+(assist?5:0)+(run.boosting?rocket.draw:0)+(run.jump ? .8 : 0);
      run.charge=Math.max(0,run.charge-draw*step);
      // An unpowered rover still carries its momentum to the landing pad.
      if(!run.charge && !run.jump) {
        end(run,"battery","Battery empty","Fit a bigger pack or switch to a chip that uses less power.");
        return;
      }
    }
    let speed=slowing || climbing ? 4.4 : cruise;
    if(build.tires==="grip" && climbing) speed=6;
    if(fast) speed=chip.speed;
    if(run.jump) speed=run.jump.rocket?12:11;
    else if(run.boosting) speed=assist?8:rocket.speed;
    if(run.floating) speed=floats[build.float].speed;
    if(run.brake && !run.jump) {
      const brake=run.brake;
      if(brake.v===null) {
        // Brake evenly so the rover would come to rest at the curtain.
        brake.v=speed;
        brake.decel=speed*speed/(2*Math.max(.05,brake.stopAt-d));
      }
      if(!run.curtainRecognized) brake.v=Math.max(0,brake.v-brake.decel*step);
      else {
        brake.v+=restartAccel*step;
        run.charge=Math.max(0,run.charge-restartDraw*step);
      }
      if(brake.v>=speed) run.brake=null;
      else speed=brake.v;
      if(!run.curtainRecognized && (brake.v<=0 || d>=brake.stopAt)) {
        run.distance=Math.min(d,course.curtain);
        end(run,"curtain","False alarm at the curtain","Your chip read the curtain as a closed door and stopped to wait. A more accurate chip, or a jump for a better view, reads it correctly.");
        return;
      }
    }
    run.distance+=speed*step;
    if(run.distance>=course.gate && !run.gateOpen) {
      run.distance=course.gate;
      end(run,"empty","No chip installed","Fit a processor so the rover can recognize the door.");
      return;
    }
    if(run.distance>=course.gate+2 && run.scan?.target==="gate") run.scan=null;
    if(run.distance>=course.hill && build.tires==="standard" && build.booster==="none") {
      run.distance=course.hill;
      end(run,"grip","Tires lost grip","Use grip tires, spring wheels or a rocket to get uphill.");
      return;
    }
    if(run.distance>=course.curtain && !run.curtainRecognized) {
      run.distance=course.curtain;
      end(run,"curtain","False alarm at the curtain","Your chip read the curtain as a closed door and stopped to wait. A more accurate chip, or a jump for a better view, reads it correctly.");
      return;
    }
    if(run.distance>=course.curtain+8 && run.scan?.target==="curtain") run.scan=null;

    if(run.drop && !run.drop.landed && run.tick>=run.drop.impact) {
      run.drop.landed=true;
      run.scan=null;
      run.boosting=false;
      // The entire chassis needs to clear the crate, including the tail.
      if(run.distance<course.drop+6.4) {
        if(build.booster==="none") {
          run.distance=course.drop;
          end(run,"crate","Crushed at the X","The chip saw the crate. Add a rocket to get past the red X in time.");
        } else {
          end(run,"late","Boosted too late","The crate clipped the back of the rover. Try twin rockets or a faster chip.");
        }
        return;
      }
    }
    if(run.distance>=course.water+2 && run.distance<course.bank && build.float==="none" && !run.jump?.rocket) {
      run.distance=course.water+2;
      end(run,"sunk","Rover sank","Fit a float or pair spring wheels with twin rockets to jump the gap.");
      return;
    }
    if(run.distance>=course.finish) {
      run.distance=course.finish;
      end(run,"finish","Course cleared","Your rover crossed the finish line.");
    }
  }

  const api={chips,batteries,tires,boosters,floats,slots,bare,starter,course,budget,step,cost,buildCostWith,equip,createRun,update};
  if(typeof module!=="undefined") module.exports=api;
  else root.RoverSim=api;
})(globalThis);
