/* The PCB line: one board, seen from above, going through seven machines.
   The board stays in the middle and the machines slide past it. styles.css does the
   moving. This file draws everything once, then only changes which step it's at. */
{
  const flow = $(".flow");
  const stage = $(".pcb-stage", flow);
  const runButton = $("[data-run-line]", flow);
  const stops = $$(".stops li", flow);
  const LAST = stops.length;
  const GAP = 560; // between machines, same as in styles.css
  const PAUSE = 2700; // milliseconds at each machine

  /* ---------- Drawing ---------- */
  const rect = (x, y, w, h, attributes = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attributes}/>`;
  // 0 at the left edge of the board, 1 at the right, so work can sweep across it
  const across = (x) => ((x + 150) / 300).toFixed(2);

  // Parts in the order they're placed. Pads are [x, y, width, height] from the middle of the board.
  const legs = (x, count, y) => Array.from({ length: count }, (_, i) => x + (i - (count - 1) / 2) * 16)
    .flatMap((px) => [[px - 5, -y, 10, 16], [px - 5, y - 16, 10, 16]]);
  const parts = [
    { x: -10, y: 0, w: 100, h: 60, pads: legs(-10, 6, 46) },
    { x: -95, y: 32, w: 46, h: 36, pads: legs(-95, 3, 34).map(([x, y, w, h]) => [x, y + 32, w, h]) },
    ...[-66, -32, 2, 36].map((y, i) => ({ x: 100, y, w: 26, h: 16, skew: [9, -7, 6, -10][i], pads: [[78, y - 9, 14, 18], [108, y - 9, 14, 18]] })),
  ];
  const pads = parts.flatMap((part) => part.pads);

  // A made-up pattern with the solid left and bottom edges a real 2D code has
  const pattern = ["10101010", "11001101", "10110010", "11010111", "10011010", "11101001", "10100110", "11111111"];
  const code = pattern.flatMap((row, r) => [...row].map((bit, c) => (bit === "1" ? [c, r] : null)).filter(Boolean));

  const machine = (i, inside) => `<g transform="translate(${(i - 1) * GAP} 0)">${inside}</g>`;
  const everyMachine = (draw) => stops.map((_, i) => machine(i + 1, draw(i + 1))).join("");
  const BELT = [-900, GAP * (LAST - 1) + 1800];
  const beltBar = (y) => rect(BELT[0], y, BELT[1], 14, 'class="rail-bar"')
    + Array.from({ length: Math.floor(BELT[1] / 40) }, (_, i) => `<circle cx="${BELT[0] + i * 40}" cy="${y + 7}" r="3" class="dot"/>`).join("");
  const eye = '<g class="eye"><circle cx="162" cy="-124" r="24" class="gold-line"/><circle cx="162" cy="-124" r="5" class="gold"/></g>';
  const coil = (y) => `<path class="gold-line" d="M-160 ${y}${Array.from({ length: 20 }, (_, i) => `l16 ${i % 2 ? -12 : 12}`).join("")}"/>`;
  const tools = {
    1: `<g class="beam"><path class="gold-line" d="M-133 -150V-84"/><circle cx="-133" cy="-84" r="6" class="gold"/></g>${rect(-139, -150, 46, 24, 'class="dark"')}${rect(-122, -128, 12, 8, 'class="gold"')}`,
    2: `<g class="blade">${rect(158, -98, 16, 196, 'class="dark"')}${rect(154, -98, 5, 196, 'class="gold"')}</g>`,
    3: `<g class="scan">${rect(163, -98, 5, 196, 'class="gold"')}</g>`,
    4: `<g class="nozzle">${rect(140, -146, 44, 44, 'rx="4" class="dark"')}<circle cx="162" cy="-124" r="10" class="gold"/></g>`,
    5: eye,
    6: `${coil(-134)}${coil(134)}<g class="heat">${rect(152, -98, 28, 196, 'class="gold"')}</g>`,
    7: eye,
  };

  const board = `
    ${rect(-150, -100, 300, 200, 'rx="6" class="base"')}
    <path class="copper" d="M-66 -38V-58L-80 -72H-86M30 -38V-54L42 -66H78M46 0H60L78 -18V-24M46 12H62L68 18V36H78M-50 38V58L-62 70H-95V58M30 38V62L48 80H100V54M-118 32H-134V-20"/>
    ${[[-138, 88], [138, -88], [-138, -88], [138, 88]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" class="hole"/>`).join("")}
    ${pads.map(([x, y, w, h]) => rect(x, y, w, h, 'class="pad"')).join("")}
    ${code.map(([c, r], i) => rect(-130 + c * 4, -82 + r * 4, 4.2, 4.2, `class="code" style="--i:${i}"`)).join("")}
    ${pads.map(([x, y, w, h]) => rect(x + 1.5, y + 1.5, w - 3, h - 3, `rx="2" class="paste" style="--across:${across(x)}"`)).join("")}
    ${pads.map(([x, y, w, h]) => rect(x - 3, y - 3, w + 6, h + 6, `class="seen on-paste" style="--across:${across(x)}"`)).join("")}
    ${parts.map(({ x, y, w, h, skew = 0 }, i) => `<g class="smd" style="--i:${i};--across:${across(x)};--skew:${skew}deg">${
      skew ? rect(x - w / 2, y - h / 2, w, h, 'class="leg"') + rect(x - w / 2 + 6, y - h / 2, w - 12, h, 'class="dark"')
        : parts[i].pads.map(([px, py]) => rect(px + 3, py < y ? py + 6 : py - 1, 4, 11, 'class="leg"')).join("")
          + rect(x - w / 2, y - h / 2, w, h, 'rx="3" class="dark"') + `<circle cx="${x - w / 2 + 9}" cy="${y + h / 2 - 9}" r="3" class="dot"/>`
    }</g>`).join("")}
    ${parts.map(({ x, y, w, h, skew }, i) => {
      const [a, b] = [w / 2 + 6, h / 2 + (skew ? 6 : 18)];
      const corner = (sx, sy) => `M${x + sx * a} ${y + sy * (b - 9)}V${y + sy * b}H${x + sx * (a - 9)}`;
      return `<path class="seen on-part" style="--i:${i}" d="${corner(-1, -1)}${corner(1, -1)}${corner(1, 1)}${corner(-1, 1)}"/>`;
    }).join("")}
    <g class="badge"><circle cx="102" cy="74" r="17" class="gold"/><path class="tick" d="M94 74l6 7 11 -13"/></g>`;

  stage.innerHTML = `<svg><g class="art">
    <g class="slide">${everyMachine(() => rect(-190, -152, 380, 304, 'class="bed"'))}${beltBar(-112)}${beltBar(98)}</g>
    <g class="pcb-board">${board}</g>
    <g class="slide">${everyMachine((i) => rect(-190, -152, 380, 304, 'rx="8" class="frame"') + tools[i])}</g>
  </g></svg><span class="pcb-stage-name"></span>`;
  stage.hidden = false;
  runButton.hidden = false;

  /* ---------- Moving along ---------- */
  let timer;
  let played = false;
  const go = (step) => {
    stage.dataset.step = step;
    stage.style.setProperty("--at", step);
    stops.forEach((stop, i) => {
      const number = i + 1;
      stage.classList.toggle(`did-${number}`, number <= step);
      stop.classList.toggle("past", number < step);
      stop.classList.toggle("now", number === step);
      const button = $("button", stop);
      if (number === step) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
    $(".pcb-stage-name", stage).textContent = `${step}. ${$(".stop-name", stops[step - 1]).textContent}`;
  };

  const stop = () => {
    clearInterval(timer);
    timer = undefined;
    runButton.textContent = "Run the line";
  };
  const run = () => {
    played = true;
    // With motion off there's nothing to watch, so show the finished board
    if (!motion.on) return go(LAST);
    let step = 1;
    go(step);
    runButton.textContent = "Stop";
    timer = setInterval(() => {
      step += 1;
      go(step);
      if (step === LAST) stop();
    }, PAUSE);
  };

  runButton.addEventListener("click", () => (timer ? stop() : run()));
  stops.forEach((item, i) => $("button", item).addEventListener("click", () => {
    played = true;
    stop();
    go(i + 1);
  }));
  document.addEventListener("motionchange", () => { if (!motion.on && timer) { stop(); go(LAST); } });

  // It runs through once by itself, the first time it's properly on screen
  new IntersectionObserver(([entry], watcher) => {
    if (!entry.isIntersecting) return;
    if (!played && motion.on) run();
    watcher.disconnect();
  }, { threshold: 0.6 }).observe(stage);
  go(1);
}
