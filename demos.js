/* The four project demos. Each one only moves after a button press, and every result is
   also written in words. With motion off they jump straight to the result. */

const REDRAW = (element, name) => {
  // Restart a CSS animation that has already played
  element.classList.remove(name);
  void element.offsetWidth;
  element.classList.add(name);
};

/* ---------- Countersign: slip a burst past the rule ----------
   Same rule as the project: 4th or later payment in an hour, and over 1,000 rupees. */
{
  const demo = $("#burst-demo");
  const status = $("[data-status]", demo);
  const lock = $("[data-lock]", demo);
  const list = $("[data-payments]", demo);
  const SIZE = 6;
  const LIMIT = 4;
  let timers = [];

  const tiles = Array.from({ length: SIZE }, () => {
    const tile = document.createElement("li");
    list.append(tile);
    return tile;
  });
  const write = (tile, middle, bottom) => {
    const strong = document.createElement("strong");
    strong.textContent = "₹1,500";
    const words = [middle, bottom].map((text) => Object.assign(document.createElement("span"), { textContent: text }));
    tile.replaceChildren(strong, ...words);
  };
  const reset = (text) => {
    timers.forEach(clearTimeout);
    timers = [];
    for (const tile of tiles) {
      tile.className = "waiting";
      write(tile, "count ?", "Waiting");
    }
    status.textContent = text;
  };
  const judge = (tile, count) => {
    const flagged = count >= LIMIT;
    tile.className = flagged ? "judged flagged" : "judged";
    write(tile, `count ${count}`, flagged ? "Flagged" : "Passed");
  };
  const locked = () => lock.getAttribute("aria-checked") === "true";

  lock.addEventListener("click", () => {
    lock.setAttribute("aria-checked", String(!locked()));
    reset(locked() ? "The lock is on. Send the six again." : "The lock is off. Send the six and see.");
  });

  $("[data-send]", demo).addEventListener("click", () => {
    reset("Checking.");
    const steps = locked()
      ? tiles.map((tile, i) => ({ at: 300 + i * 420, run: () => judge(tile, i + 1) }))
      : [{ at: 600, run: () => tiles.forEach((tile) => judge(tile, 1)) }];
    steps.push({
      at: steps.at(-1).at + 300,
      run: () => {
        status.textContent = locked()
          ? "Caught. The lock made them wait their turn, so the 4th, 5th and 6th were flagged for review."
          : "The burst got through. All six were checked before any was saved, so each one only counted itself. Turn the lock on and try again.";
      },
    });
    for (const { at, run } of steps) {
      if (motion.on) timers.push(setTimeout(run, at));
      else run();
    }
  });
  reset("The lock is off. Send the six and see.");
}

/* ---------- ReliefLink: try to get charged twice ---------- */
{
  const demo = $("#pay-demo");
  const status = $("[data-status]", demo);
  const track = $("[data-track]", demo);
  const answers = $("[data-answers]", demo);
  let checkout = 1;
  let presses = 0;

  const times = (n) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
  const travel = (kind, done) => {
    if (!motion.on) return done();
    const packet = document.createElement("span");
    packet.className = `packet ${kind}`;
    packet.addEventListener("animationend", () => { packet.remove(); done(); });
    // If motion is switched off mid-flight there's no animationend, so finish the trip anyway
    document.addEventListener("motionchange", () => { if (packet.isConnected) { packet.remove(); done(); } }, { once: true });
    track.append(packet);
  };

  $("[data-pay]", demo).addEventListener("click", () => {
    presses += 1;
    const first = presses === 1;
    const mine = checkout;
    const count = presses;
    status.textContent = `You've pressed Pay ${times(count)} for this checkout. Charged once.`;
    travel(first ? "first" : "", () => travel(first ? "back first" : "back", () => {
      if (mine !== checkout) return;
      const answer = document.createElement("li");
      answer.className = first ? "charged" : "";
      answer.textContent = first ? "Charged $25" : "Same receipt";
      answers.append(answer);
      // Keep the charge, drop the oldest repeats
      while (answers.children.length > 8) answers.children[1].remove();
    }));
  });

  const fresh = () => {
    presses = 0;
    answers.replaceChildren();
    status.textContent = `Checkout ${checkout} has its own key. Nothing's been charged yet.`;
  };
  $("[data-new]", demo).addEventListener("click", () => {
    checkout += 1;
    fresh();
  });
  fresh();
}

/* ---------- Dashcam Tester ---------- */
{
  const demo = $("#tester-demo");
  const run = $("[data-run]", demo);
  const status = $("[data-status]", demo);
  const ICT = 150;
  const TOTAL = 240;
  const PER_CHECK = 12; // milliseconds

  // Readings and limits are what the real program reports in simulation
  const units = {
    good: {
      stopAt: TOTAL,
      word: "Pass.",
      text: "All 240 checks passed.",
    },
    resistor: {
      stopAt: ICT,
      fails: 69,
      word: "Fail.",
      text: "ICT-069 failed: resistor R7 read 22,013 ohm, and the limit is 2,222. ICT didn't pass, so FCT never started. 149 passed, 1 failed, 90 not run.",
    },
    camera: {
      stopAt: TOTAL,
      fails: ICT + 76,
      word: "Fail.",
      text: "FCT-076 failed: the front camera's sharpness read 10.46, and it needs at least 60. 239 passed, 1 failed.",
    },
    power: {
      stopAt: 190,
      word: "Interrupted.",
      text: "The power went after check 190. Those 190 results are saved, and the other 50 never ran. The unit isn't marked as a pass or a fail.",
    },
  };

  // What each stretch of checks looks at, in the order the test plan runs them
  const ictGroups = [[18, "power rail shorts"], [38, "signal shorts"], [62, "continuity"], [98, "resistors"], [122, "capacitors"], [130, "inductors"], [150, "diodes and transistors"]];
  const fctGroups = [[1, "current"], [7, "controller"], [27, "power rails"], [29, "current"], [30, "battery"], [31, "clocks"], [40, "LEDs"], [44, "buzzer"], [46, "speaker"], [47, "status"], [50, "network"], [55, "SD card"], [61, "identity"], [62, "network"], [63, "RS485"], [64, "temperature"], [65, "motion sensor"], [67, "GPS"], [68, "clocks"], [71, "inputs"], [79, "front camera"], [87, "cabin camera"], [90, "sleep and wake"]];
  const describe = (number) => {
    const [stage, groups, place] = number <= ICT ? ["ICT", ictGroups, number] : ["FCT", fctGroups, number - ICT];
    return `${stage} check ${place}, ${groups.find(([last]) => place <= last)[1]}`;
  };

  const cells = [];
  const probes = {};
  for (const stage of ["ict", "fct"]) {
    const grid = $(`[data-cells="${stage}"]`, demo);
    const from = stage === "ict" ? 0 : ICT;
    for (let i = from; i < (stage === "ict" ? ICT : TOTAL); i++) {
      const cell = document.createElement("span");
      cell.className = "cell";
      cell.style.setProperty("--i", i);
      grid.append(cell);
      cells.push(cell);
    }
    probes[stage] = Object.assign(document.createElement("span"), { className: "probe" });
    grid.append(probes[stage]);
  }

  const note = Object.assign(document.createElement("p"), { className: "cell-note" });
  note.setAttribute("aria-hidden", "true");
  const hint = "Point at or tap a square to see what it checks.";
  note.textContent = hint;
  $(".note", demo).before(note);
  demo.addEventListener("pointerover", (event) => {
    const number = cells.indexOf(event.target) + 1;
    if (!number) return;
    const state = ["pass", "fail", "not-run"].find((name) => event.target.classList.contains(name));
    note.textContent = `${describe(number)}: ${{ pass: "pass", fail: "fail", "not-run": "not run" }[state] || "waiting"}`;
  });
  for (const grid of $$(".cells", demo)) grid.addEventListener("pointerleave", () => { note.textContent = hint; });

  let timer;
  let shown = 0;
  const chosen = () => units[$("input:checked", demo).value];

  const moveProbe = (count) => {
    for (const stage in probes) probes[stage].classList.toggle("on", count > 0 && count < TOTAL && (stage === "ict") === (count <= ICT));
    const cell = cells[clamp(0, count - 1, TOTAL - 1)];
    const probe = probes[count <= ICT ? "ict" : "fct"];
    probe.style.setProperty("--x", `${cell.offsetLeft}px`);
    probe.style.setProperty("--y", `${cell.offsetTop}px`);
  };

  const showUpTo = (unit, count) => {
    for (; shown < count; shown++) cells[shown].className = `cell ${shown + 1 === unit.fails ? "fail" : "pass"}`;
    $('[data-count="ict"]', demo).textContent = `${Math.min(count, ICT)} of ${ICT} done`;
    $('[data-count="fct"]', demo).textContent = `${Math.max(count - ICT, 0)} of ${TOTAL - ICT} done`;
  };

  const say = (word, text) => {
    const strong = document.createElement("strong");
    strong.textContent = word;
    status.replaceChildren(strong, ` ${text}`);
  };

  const reset = () => {
    clearInterval(timer);
    shown = 0;
    demo.classList.remove("shake", "all-pass");
    for (const cell of cells) cell.className = "cell";
    moveProbe(0);
    showUpTo(units.good, 0);
    say("Ready.", "Press Run test to check this unit.");
    setOff(run, false);
  };

  const finish = (unit) => {
    clearInterval(timer);
    showUpTo(unit, unit.stopAt);
    moveProbe(0);
    for (const cell of cells.slice(unit.stopAt)) cell.className = "cell not-run";
    if (unit.stopAt === ICT) $('[data-count="fct"]', demo).textContent = "Not started";
    say(unit.word, unit.text);
    REDRAW(demo, unit === units.good ? "all-pass" : "shake");
    setOff(run, false);
  };

  run.addEventListener("click", () => {
    if (isOff(run)) return;
    reset();
    const unit = chosen();
    if (!motion.on) return finish(unit);
    setOff(run, true);
    say("Running.", "ICT goes first, with the power off.");
    const began = performance.now();
    timer = setInterval(() => {
      const count = Math.floor((performance.now() - began) / PER_CHECK);
      if (count >= unit.stopAt || !motion.on) return finish(unit);
      showUpTo(unit, count);
      moveProbe(count);
    }, 30);
  });
  $(".units", demo).addEventListener("change", reset);
  $("input", demo).checked = true;
  reset();
}

/* ---------- Zero-Downtime Migration ----------
   Every button press plays a short list of steps and then stops. */
{
  const demo = $("#migration-demo");
  const status = $("[data-status]", demo);
  const tables = $(".tables", demo);
  const buttons = Object.fromEntries($$("[data-step]", demo).map((button) => [button.dataset.step, button]));
  const sides = Object.fromEntries($$("[data-side]", demo).map((side) => [side.dataset.side, side]));
  const OLD_ROWS = 24;
  const BATCH = 4;
  const BEAT = 450; // milliseconds between steps

  let phase, position, arrived, share, inUse, timer;
  const breaker = $("[data-broken]", demo);
  const isBroken = () => breaker.getAttribute("aria-checked") === "true";

  const say = (text) => { status.textContent = text; };

  const allowed = {
    comparing: ["shift"],
    shifting: ["rollback"],
    shifted: ["copy", "rollback"],
    copying: ["rollback"],
    copied: ["switch", "rollback"],
    switching: [],
    switched: ["rollback"],
  };

  // Keep each row's element between draws, so only rows that changed move
  const drawRows = (name, copied) => {
    const list = $("[data-rows]", sides[name]);
    const total = OLD_ROWS + arrived;
    while (list.children.length > total) list.lastChild.remove();
    for (let i = 1; i <= total; i++) {
      let row = list.children[i - 1];
      const isNew = i > OLD_ROWS;
      if (!row) {
        row = document.createElement("li");
        row.textContent = isNew ? `+${i}` : i;
        row.style.setProperty("--i", i);
        if (isNew) row.className = "new land";
        list.append(row);
      }
      if (isNew) continue;
      const empty = i > copied;
      if (name === "new" && !empty && row.classList.contains("empty")) {
        // This row was just copied, so it flies over from the old database
        const from = $("[data-rows]", sides.old).children[i - 1].getBoundingClientRect();
        const to = row.getBoundingClientRect();
        row.style.setProperty("--fx", `${from.left - to.left}px`);
        row.style.setProperty("--fy", `${from.top - to.top}px`);
        row.className = "fly";
      } else if (empty) {
        row.className = "empty";
      }
    }
  };

  const draw = () => {
    for (const name of ["old", "new"]) {
      const copied = name === "old" ? OLD_ROWS : position;
      const side = sides[name];
      drawRows(name, copied);
      $("[data-count]", side).textContent = `${copied + arrived} orders${inUse === name ? ", in use" : ""}`;
      side.classList.toggle("reading", inUse === name);
      $("[data-reads]", side).textContent = `Answers ${name === "new" ? share : 100 - share}% of requests`;
    }
    tables.classList.toggle("on-new", inUse === "new");
    for (const name in buttons) setOff(buttons[name], !allowed[phase].includes(name));
  };

  const reset = () => {
    phase = "comparing";
    position = 0;
    arrived = 0;
    share = 0;
    inUse = "old";
    for (const row of $$(".checked", demo)) row.classList.remove("checked");
  };

  const play = (steps) => {
    clearInterval(timer);
    const next = () => {
      steps.shift()();
      draw();
      if (!steps.length) clearInterval(timer);
      else if (!motion.on) next();
    };
    next();
    if (steps.length) timer = setInterval(next, BEAT);
  };

  const batch = () => { position = Math.min(position + BATCH, OLD_ROWS); };
  const order = () => { arrived += 1; };
  const shiftTo = (percent) => () => {
    share = percent;
    say(`The new service answers ${percent}% of requests. Both versions still use the old database.`);
  };
  const goBackAlone = () => {
    phase = "comparing";
    share = 0;
    say("Writes failed in the new version, so Ferry went back to the old one by itself. A few users can see an error before it does.");
    REDRAW(demo, "shake");
  };
  const check = () => {
    phase = "copied";
    say(`Copied and checked. All ${OLD_ROWS + arrived} orders match, so the database is ready to switch.`);
    // The checker runs down both databases, row by row
    for (const row of $$("[data-rows] li", demo)) {
      row.classList.remove("fly", "land");
      REDRAW(row, "checked");
    }
  };

  const actions = {
    shift() {
      reset();
      const start = () => { phase = "shifting"; shiftTo(1)(); };
      if (isBroken()) return play([start, shiftTo(5), goBackAlone]);
      play([start, shiftTo(5), shiftTo(25), shiftTo(50), () => { phase = "shifted"; shiftTo(100)(); }]);
    },
    copy() {
      const steps = [];
      for (let at = 0; at < OLD_ROWS; at += BATCH) {
        steps.push(batch);
        if ((at / BATCH) % 2) steps.push(order);
      }
      play([() => { phase = "copying"; say("Copying the orders. New ones still go to the old database, and replication brings them over."); }, ...steps, check]);
    },
    switch() {
      play([
        () => { phase = "switching"; say("One person asks for the switch, and a second person has to approve it."); },
        () => say("Approved. Requests wait for a moment while the last changes arrive."),
        () => { phase = "switched"; inUse = "new"; say("The new database is in use. Changes now flow back to the old one, which keeps the way back open."); },
        order,
        order,
      ]);
    },
    rollback() {
      const late = inUse === "new";
      const total = OLD_ROWS + arrived;
      play([() => {
        phase = "comparing";
        share = 0;
        inUse = "old";
        say(late
          ? `Back on the old service and the old database. It has all ${total} orders, even the ones made after the switch.`
          : "Back on the old service. It never stopped using its own database, so there's nothing to undo.");
      }]);
    },
  };

  for (const name in buttons) {
    buttons[name].addEventListener("click", () => {
      if (!isOff(buttons[name])) actions[name]();
    });
  }
  breaker.addEventListener("click", () => {
    breaker.setAttribute("aria-checked", String(!isBroken()));
    clearInterval(timer);
    reset();
    say(isBroken()
      ? "Writes will now fail in the new version. Shift traffic to see what Ferry does."
      : "The new version works again. Shift traffic to start over.");
    draw();
  });
  reset();
  say("Everyone still uses the old service. The new one gets copies of reads, and Ferry compares the answers.");
  draw();
}
