(function (root) {
  "use strict";
  // Detection and classification are features of the processor.
  const chips = {
    empty: { cost:0, scan:Infinity, draw:1.3, readsPaint:false },
    lite:  { cost:3, scan:.73, draw:1.8, speed:6.4, readsPaint:false },
    core:  { cost:5, scan:.48, draw:2.7, speed:7.8, readsPaint:true },
    pro:   { cost:6, scan:.25, draw:3.7, speed:13, readsPaint:true }
  };
  const batteries = {
    standard: { cost:0, charge:29 },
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
  const tools = {
    none: {cost:0},
    shield: {cost:1},
    dynamo: {cost:1, recovery:11},
    turbo: {cost:1, speed:1.4, draw:1.6}
  };
  const bare = {chip:"empty",battery:null,tires:null,booster:"none",float:"none",tool:"none"};
  const starter = {...bare,battery:"standard",tires:"standard"};
  const course = {
    firstScan:9.5, gate:17, hill:47, crest:54, hillEnd:61,
    markingScan:65, marking:71.5, rise:77, riseEnd:82.5,
    dropScan:89, drop:98, water:118, bank:137, finish:150
  };
  const budget=12;
  const step=1/120;
  const cruise=6.4;

  function cost(b) {
    return chips[b.chip].cost+(batteries[b.battery]?.cost??0)+(tires[b.tires]?.cost??0)
      +boosters[b.booster].cost+floats[b.float].cost+tools[b.tool??"none"].cost;
  }

  function createRun(build) {
    return {
      build:{...build}, distance:0, charge:batteries[build.battery]?.charge??0,
      tick:0, result:null, scan:null, gateOpen:false, readMarking:false,
      jump:null, drop:null, boosting:false, floating:false, turbo:false,
      shieldHit:null, recoveredAt:null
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
      else if(d>=course.markingScan && !run.readMarking) target="marking";
      else if(d>=course.dropScan && !run.drop) {
        target="drop";
        // The crate falls on a fixed clock, independent of the vehicle's boost.
        run.drop={start:run.tick, impact:run.tick+Math.round((course.drop-course.dropScan)/cruise/step), landed:false};
      }
      if(target && run.build.chip!=="empty") {
        run.scan={target,end:run.tick+Math.ceil(chip.scan/step),complete:false};
      }
    }
    const scan=run.scan;
    if(!scan || scan.complete || run.tick<scan.end) return;
    scan.complete=true;
    if(scan.target==="gate") run.gateOpen=true;
    if(scan.target==="marking") run.readMarking=chip.readsPaint || run.build.tires==="spring";
  }

  function recover(run) {
    if(run.build.tool!=="dynamo") return;
    const max=batteries[run.build.battery].charge;
    run.charge=Math.min(max,run.charge+tools.dynamo.recovery);
    run.recoveredAt=run.tick;
  }

  function update(run) {
    if(run.result) return;
    const {build,distance:d}=run;
    const chip=chips[build.chip], rocket=boosters[build.booster];
    run.tick++;
    // The shield shatters the box but the chassis needs a moment to settle.
    if(run.shieldHit!==null && (run.tick-run.shieldHit)*step<.8) return;
    detect(run,chip);

    if(build.tires==="spring" && !run.jump) {
      if(d>=course.hill-4 && d<course.hill) run.jump={start:course.hill-4,end:course.hillEnd+4,height:6.5};
      if(d>=course.marking-2 && d<course.marking && run.readMarking) {
        run.jump={start:d,end:course.riseEnd+3,height:4.3};
      }
      if(d>=course.water-4 && d<course.water && build.booster==="twin" && build.float==="none") {
        run.jump={start:d,end:course.bank+4,height:7.2,rocket:true};
      }
    }
    if(run.jump && d>=run.jump.end) {
      if(!run.jump.rocket) recover(run);
      run.jump=null;
    }
    const climbing=d>=course.hill && d<course.crest;
    const assist=climbing && build.tires==="standard" && build.booster!=="none";
    const dodge=run.scan?.target==="drop" && run.scan.complete &&
      build.booster!=="none" && build.tool!=="shield";
    run.boosting=assist || !!run.jump?.rocket || dodge;
    run.floating=d>=course.water && d<course.bank && build.float!=="none";
    // Keep the approach to the red X identical for every chip. Only scan
    // latency and the installed rocket determine the margin at impact.
    const slowing=run.gateOpen && d<course.gate+2 && build.chip!=="pro";
    const straight=(run.gateOpen && !slowing && d<course.hill-4) ||
      (d>=course.crest && d<course.markingScan) ||
      (d>=course.marking+1 && d<course.dropScan-1) ||
      (run.drop?.landed && d<course.water-4) || d>=course.bank;
    const fast=straight && !run.jump && !run.floating;
    run.turbo=fast && build.tool==="turbo";
    if(build.battery) {
      const motor=chip.draw*(run.turbo ? tools.turbo.draw : 1);
      const draw=motor+(assist?5:0)+(run.boosting?rocket.draw:0)+(run.jump ? .8 : 0);
      run.charge=Math.max(0,run.charge-draw*step);
      // An unpowered rover still carries its momentum to the landing pad.
      if(!run.charge && !run.jump) {
        end(run,"battery","Battery empty","Try a bigger pack, a lower-power chip or a dynamo.");
        return;
      }
    }
    let speed=slowing || climbing ? 4.4 : cruise;
    if(build.tires==="grip" && climbing) speed=6;
    if(fast) speed=chip.speed*(run.turbo ? tools.turbo.speed : 1);
    if(run.jump) speed=run.jump.rocket?12:11;
    else if(run.boosting) speed=assist?8:rocket.speed;
    if(run.floating) speed=floats[build.float].speed;
    run.distance+=speed*step;
    if(!run.jump && ((d<course.hillEnd && run.distance>=course.hillEnd) ||
       (d<course.riseEnd && run.distance>=course.riseEnd))) recover(run);
    if(run.distance>=course.gate && !run.gateOpen) {
      run.distance=course.gate;
      end(run,"empty","No chip installed","Fit an H-Series chip to detect the door and brake in time.");
      return;
    }
    if(run.distance>=course.gate+2 && run.scan?.target==="gate") run.scan=null;
    if(run.distance>=course.hill && build.tires==="standard" && build.booster==="none") {
      run.distance=course.hill;
      end(run,"grip","Tires lost grip","Use grip tires, spring wheels or a rocket to get uphill.");
      return;
    }
    if(run.distance>=course.marking && !run.readMarking) {
      run.distance=course.marking;
      end(run,"decoy","Braked for paint","H1 mistook paint for a wall. Fit a faster chip or jump the stripe with spring wheels.");
      return;
    }
    if(run.readMarking && run.distance>=course.marking+1 && run.scan?.target==="marking") run.scan=null;

    if(run.drop && !run.drop.landed && run.tick>=run.drop.impact) {
      run.drop.landed=true;
      run.scan=null;
      run.boosting=false;
      // The entire chassis needs to clear the crate, including the tail.
      if(run.distance<course.drop+6.4) {
        if(build.tool==="shield") {
          run.shieldHit=run.tick;
        } else if(build.booster==="none") {
          run.distance=course.drop;
          end(run,"crate","Crushed at the X","Dodge with rockets or take the hit with an impact shield.");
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
      end(run,"finish","Course cleared","Your rover reached the finish marker.");
    }
  }

  const api={chips,batteries,tires,boosters,floats,tools,bare,starter,course,budget,step,cost,createRun,update};
  if(typeof module!=="undefined") module.exports=api;
  else root.RoverSim=api;
})(globalThis);
