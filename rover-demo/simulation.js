(function (root) {
  "use strict";
  const chips = {
    empty: { name: "Empty slot", cost: 0, scan: Infinity, draw: 1.3, pitch: "No automatic obstacle response" },
    lite: { name: "H-Series Lite", cost: 3, scan: 0.73, draw: 1.8, pitch: "Low draw · slower scans" },
    core: { name: "H-Series Core", cost: 5, scan: 0.48, draw: 2.7, pitch: "Moderate draw · quick scans" },
    pro: { name: "H-Series Pro", cost: 7, scan: 0.25, draw: 5.2, pitch: "High draw · fastest scans" }
  };
  const batteries = {
    standard: { name: "Standard pack", cost: 0, charge: 29, pitch: "29 energy units" },
    extended: { name: "Extended pack", cost: 3, charge: 57, pitch: "57 energy units" }
  };
  const tires = {
    standard: { name: "Standard tires", cost: 0, pitch: "For level ground" },
    grip: { name: "Grip tires", cost: 2, pitch: "Climb steep ramps" }
  };
  // The bare chassis coasts into the first door before the workshop opens.
  const bare = { chip: "empty", battery: null, tires: null, scan: null };
  const starter = { chip: "empty", battery: "standard", tires: "standard", scan: "quick" };
  const course = { firstScan: 9.5, gate: 17, hill: 47, crest: 54, markingScan: 66, marking: 71.5, finish: 93 };
  const budget = 10;
  const step = 1 / 120;

  function scanSeconds(chip, mode) {
    return chips[chip].scan * (mode === "detailed" ? 1.55 : 1);
  }

  function cost(build) {
    return chips[build.chip].cost + (batteries[build.battery]?.cost ?? 0) + (tires[build.tires]?.cost ?? 0);
  }

  function createRun(build) {
    return {
      build: { ...build }, distance: 0, charge: batteries[build.battery]?.charge ?? 0,
      tick: 0, result: null, scan: null, gateOpen: false, readMarking: false
    };
  }

  function end(run, code, title, detail) {
    run.result = { code, title, detail };
  }

  function update(run) {
    if (run.result) return;
    const { build } = run;
    const chip = chips[build.chip];
    const detailed = build.scan === "detailed";
    run.tick += 1;
    const approachingGate = run.distance >= course.firstScan && !run.gateOpen;
    const approachingMarking = run.distance >= course.markingScan && !run.readMarking;
    if (build.chip !== "empty" && !run.scan && (approachingGate || approachingMarking)) {
      const ticks = Math.ceil(scanSeconds(build.chip, build.scan) / step);
      run.scan = { target: approachingGate ? "gate" : "marking", end: run.tick + ticks, complete: false };
    }
    if (run.scan && run.tick >= run.scan.end && !run.scan.complete) {
      run.scan.complete = true;
      if (run.scan.target === "gate") run.gateOpen = true;
      else if (detailed) run.readMarking = true;
    }
    if (build.battery) {
      const scanning = run.scan && !run.scan.complete;
      run.charge = Math.max(0, run.charge - (chip.draw + (scanning && detailed ? 0.45 : 0)) * step);
      if (run.charge === 0) {
        end(run, "battery", "Battery empty", "A bigger pack or a lower-power chip can keep the rover moving.");
        return;
      }
    }

    const slowing = run.gateOpen && run.distance >= course.firstScan && run.distance < course.gate + 2;
    const climbing = run.distance >= course.hill && run.distance < course.crest;
    const speed = slowing || climbing ? 4.4 : 6.4;
    run.distance += speed * step;
    if (run.distance >= course.gate && !run.gateOpen) {
      run.distance = course.gate;
      if (build.chip === "empty") {
        end(run, "empty", "Scanner offline", "Fit an H-Series chip so your scanner can detect the door in time to brake.");
      } else {
        end(run, "late-gate", "Scan took too long", "A faster chip or Quick Scan can detect the door sooner.");
      }
      return;
    }
    if (run.distance >= course.gate + 2 && run.scan?.target === "gate") run.scan = null;
    if (run.distance >= course.hill && build.tires === "standard") {
      run.distance = course.hill;
      end(run, "grip", "Tires lost grip", "Grip tires can climb the ramp. A cheaper chip may free up the credits.");
      return;
    }
    if (run.distance >= course.marking && !run.readMarking) {
      run.distance = course.marking;
      if (run.scan?.complete) {
        end(run, "decoy", "Braked for a painted stripe", "Quick Scan mistook a marking for a barrier. Try Detailed Scan.");
      } else {
        end(run, "late-marking", "Scan took too long", "The rover braked before the marking was identified. A faster chip can finish Detailed Scan in time.");
      }
      return;
    }
    if (run.readMarking && run.distance >= course.marking + 1) run.scan = null;
    if (run.distance >= course.finish) {
      run.distance = course.finish;
      end(run, "finish", "Course cleared", "Your rover reached the flag.");
    }
  }

  const api = { chips, batteries, tires, bare, starter, course, budget, step, cost, scanSeconds, createRun, update };
  if (typeof module !== "undefined") module.exports = api;
  else root.RoverSim = api;
})(globalThis);
