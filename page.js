/* Shared helpers, the two switches, and everything that moves with the scroll. */
const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const isOff = (button) => button.getAttribute("aria-disabled") === "true";
const setOff = (button, off) => button.setAttribute("aria-disabled", String(off));
const clamp = (low, value, high) => Math.min(high, Math.max(low, value));
const page = document.documentElement;
const finePointer = matchMedia("(hover: hover) and (pointer: fine)");
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };

// Everything that animates asks this first. "motionchange" fires when it flips.
const motion = { get on() { return page.classList.contains("motion"); } };

/* ---------- Switches ---------- */
const lights = (() => {
  const button = $('[data-switch="lights"]');

  const show = () => {
    const dark = page.dataset.theme === "dark";
    button.setAttribute("aria-checked", String(!dark));
    // The browser's own bar follows the switch, not only the device
    for (const meta of $$('meta[name="theme-color"]')) meta.content = dark ? "#1A171D" : "#141216";
  };

  const flip = (from) => {
    const next = page.dataset.theme === "dark" ? "light" : "dark";
    const change = () => {
      page.dataset.theme = next;
      show();
    };
    const box = from.getBoundingClientRect();
    page.style.setProperty("--px", `${box.left + box.width / 2}px`);
    page.style.setProperty("--py", `${box.top + box.height / 2}px`);
    if (motion.on && document.startViewTransition) document.startViewTransition(change);
    else change();
    save("theme", next);
  };

  button.addEventListener("click", () => flip($(".switch-pad", button)));
  show();
  return { flip };
})();

{
  const button = $('[data-switch="motion"]');
  const show = () => button.setAttribute("aria-checked", String(motion.on));
  button.addEventListener("click", () => {
    page.classList.toggle("motion");
    save("motion", motion.on ? "on" : "off");
    show();
    document.dispatchEvent(new Event("motionchange"));
  });
  show();
}

/* ---------- Letters ---------- */
{
  // The real word stays in the page for reading and copying. The letters are drawn by CSS.
  const split = (element, start = 0) => {
    const text = element.textContent;
    const plain = document.createElement("span");
    plain.className = "visually-hidden";
    plain.textContent = text;
    const letters = document.createElement("span");
    letters.className = "letters";
    letters.setAttribute("aria-hidden", "true");
    [...text].forEach((character, i) => {
      const letter = document.createElement("span");
      letter.className = "letter";
      letter.dataset.letter = character;
      letter.style.setProperty("--i", start + i);
      letters.append(letter);
    });
    element.replaceChildren(plain, letters);
  };

  const name = $("#name");
  let count = 0;
  for (const word of $$(".word", name)) {
    const length = word.textContent.length;
    split(word, count);
    count += length;
  }
  name.classList.add("rise");
  setTimeout(() => name.classList.remove("rise"), 1400);

  // Letters near the pointer lift, like keys
  const letters = $$(".letter", name);
  name.addEventListener("pointermove", (event) => {
    if (!motion.on || event.pointerType === "touch") return;
    const reach = name.clientHeight * 0.8;
    const boxes = letters.map((letter) => letter.getBoundingClientRect());
    letters.forEach((letter, i) => {
      const box = boxes[i];
      const distance = Math.hypot(event.clientX - box.left - box.width / 2, (event.clientY - box.top - box.height / 2) * 0.6);
      letter.style.setProperty("--lift", `${Math.min(0, distance / reach - 1) * 14}px`);
    });
  });
  name.addEventListener("pointerleave", () => letters.forEach((letter) => letter.style.removeProperty("--lift")));
}

/* ---------- Things arriving on scroll ---------- */
{
  const items = $$(".band h2, .section-intro, .project-text > *:not(.decisions), .decisions li, .project-visual > *, .parameters > div, .flow > *, .job > div, .job li, .filters, .skill-groups > div, .roles > div, .contact .wrap > *:not([role])");
  items.forEach((item) => item.classList.add("reveal"));
  const arrive = (item, order = 0) => {
    item.style.setProperty("--d", Math.min(order, 5));
    item.classList.add("in");
    watcher.unobserve(item);
  };
  const watcher = new IntersectionObserver((entries) => {
    entries.filter((entry) => entry.isIntersecting || entry.boundingClientRect.top < 0).forEach((entry, i) => arrive(entry.target, i));
  }, { rootMargin: "0px 0px -8% 0px" });
  items.forEach((item) => watcher.observe(item));
  // Tabbing into something shows it straight away
  document.addEventListener("focusin", (event) => {
    const item = event.target.closest(".reveal:not(.in)");
    if (item) arrive(item);
  });
}

/* ---------- The shorter half of each project stays in view ---------- */
{
  const halves = $$(".project-text, .project-visual");
  const stick = () => {
    for (const half of halves) half.style.setProperty("--stick", `${Math.min(88, innerHeight - half.offsetHeight - 24)}px`);
  };
  const watcher = new ResizeObserver(stick);
  halves.forEach((half) => watcher.observe(half));
  addEventListener("resize", stick);
}

/* ---------- Scroll: progress bar, copper line ---------- */
{
  const story = $(".story");
  const rail = $(".rail");
  const bar = $(".bar");
  const links = $$(".bar-links a");
  const sections = links.map((link) => $(link.getAttribute("href")));
  const NS = "http://www.w3.org/2000/svg";
  let live, head, length, height, pads = [];

  const add = (name, attributes) => {
    const node = document.createElementNS(NS, name);
    for (const key in attributes) node.setAttribute(key, attributes[key]);
    rail.append(node);
    return node;
  };

  const drawRail = () => {
    rail.replaceChildren();
    pads = [];
    height = story.offsetHeight;
    const top = story.getBoundingClientRect().top;
    const content = $("h2", story).getBoundingClientRect().left;
    if (!rail.clientWidth || content < 40) return;
    const x = Math.round(content - (content > 90 ? 56 : 30));
    const nudge = content > 90 ? 14 : 8;
    let d = `M${x} 0`;
    let at = x;
    const stops = $$(".band h2, .project h3, .job h3, .flow h3", story).map((title) => ({
      y: Math.round(title.getBoundingClientRect().top - top + title.offsetHeight / 2),
      big: title.matches("h2"),
    }));
    // The line steps sideways at 45 degrees before each section heading
    for (const { y, big } of stops) {
      if (big) {
        const next = at === x ? x + nudge : x;
        d += `V${y - 60}L${next} ${y - 60 + nudge}`;
        at = next;
      }
      pads.push({ y, x: at, r: big ? 9 : 6 });
    }
    d += `V${height}`;
    add("path", { d });
    live = add("path", { d, class: "rail-live" });
    length = live.getTotalLength();
    live.style.strokeDasharray = length;
    for (const pad of pads) pad.node = add("circle", { cx: pad.x, cy: pad.y, r: pad.r });
    head = add("circle", { r: 7, class: "rail-head" });
    update();
  };

  const update = () => {
    const y = scrollY;
    bar.style.setProperty("--read", clamp(0, y / (page.scrollHeight - innerHeight), 1));

    const middle = innerHeight * 0.4;
    let here = -1;
    sections.forEach((section, i) => { if (section.getBoundingClientRect().top < middle) here = i; });
    links.forEach((link, i) => link.classList.toggle("here", i === here));

    if (pads.length) {
      const reached = clamp(0, innerHeight * 0.6 - story.getBoundingClientRect().top, height);
      const point = live.getPointAtLength(length * (reached / height));
      live.style.strokeDashoffset = length * (1 - reached / height);
      head.setAttribute("cx", point.x);
      head.setAttribute("cy", point.y);
      for (const pad of pads) pad.node.classList.toggle("on", pad.y <= point.y + 2);
    }
  };

  let waiting = false;
  const soon = () => {
    if (waiting) return;
    waiting = true;
    requestAnimationFrame(() => { waiting = false; update(); });
  };
  addEventListener("scroll", soon, { passive: true });
  addEventListener("resize", soon);
  document.fonts.ready.then(() => new ResizeObserver(drawRail).observe(story));
  update();
}

/* ---------- Main buttons lean towards the pointer ---------- */
for (const button of $$(".button.primary")) {
  button.addEventListener("pointermove", (event) => {
    if (!motion.on || !finePointer.matches) return;
    const box = button.getBoundingClientRect();
    button.style.setProperty("--mx", `${(event.clientX - box.left - box.width / 2) * 0.2}px`);
    button.style.setProperty("--my", `${(event.clientY - box.top - box.height / 2) * 0.3}px`);
  });
  button.addEventListener("pointerleave", () => {
    button.style.removeProperty("--mx");
    button.style.removeProperty("--my");
  });
}

/* ---------- Loupe over screenshots ---------- */
for (const shot of $$(".shot")) {
  const image = $("img", shot);
  const loupe = document.createElement("span");
  loupe.className = "loupe";
  loupe.setAttribute("aria-hidden", "true");
  shot.append(loupe);
  const ZOOM = 2.2;
  const RADIUS = 102; // half the loupe, inside its 8px rim
  shot.addEventListener("pointermove", (event) => {
    if (!finePointer.matches || event.pointerType === "touch") return;
    const box = image.getBoundingClientRect();
    const x = event.clientX - box.left;
    const y = event.clientY - box.top;
    shot.classList.add("looking");
    loupe.style.setProperty("--x", `${x}px`);
    loupe.style.setProperty("--y", `${y}px`);
    loupe.style.backgroundImage = `url("${image.currentSrc}")`;
    loupe.style.backgroundSize = `${box.width * ZOOM}px ${box.height * ZOOM}px`;
    loupe.style.backgroundPosition = `${RADIUS - x * ZOOM}px ${RADIUS - y * ZOOM}px`;
  });
  shot.addEventListener("pointerleave", () => shot.classList.remove("looking"));
}

/* ---------- Viewer for certificates and screenshots ---------- */
{
  const viewer = $(".viewer");
  const image = $("img", viewer);
  const note = $("[data-note]", viewer);
  let opener;
  const open = (from, { title, src, alt, text = "", wide = false }) => {
    opener = from;
    $("#viewer-title").textContent = title;
    note.textContent = text;
    note.hidden = !text;
    image.src = src;
    image.alt = alt;
    viewer.classList.toggle("wide", wide);
    viewer.showModal();
    viewer.scrollTop = 0;
  };
  for (const button of $$("[data-certificate]")) {
    button.addEventListener("click", () => open(button, { title: button.dataset.title, src: button.dataset.certificate, alt: button.dataset.alt, text: button.dataset.note }));
  }
  for (const shot of $$(".shot")) {
    shot.addEventListener("click", (event) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey) return;
      event.preventDefault();
      open(shot, {
        title: `${$("h3", shot.closest(".project")).textContent} screenshot`,
        src: shot.getAttribute("href"),
        alt: $("img", shot).alt,
        wide: true,
      });
    });
  }
  $("[data-close]", viewer).addEventListener("click", () => viewer.close());
  viewer.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });
  viewer.addEventListener("close", () => opener?.focus());
}

/* ---------- Skill filter ---------- */
{
  const buttons = $$("[data-filter]");
  const groups = $$(".skill-groups > div");
  const rows = $$(".skill-groups dl > div");
  const place = (element) => element.getBoundingClientRect();
  for (const button of buttons) {
    button.addEventListener("click", () => {
      const moving = [...groups, ...rows].filter((element) => element.offsetParent);
      const before = new Map(moving.map((element) => [element, place(element)]));
      const wanted = button.dataset.filter;
      for (const other of buttons) other.setAttribute("aria-pressed", String(other === button));
      for (const row of rows) row.hidden = Boolean(wanted) && !$(`a[href="${wanted}"]`, row);
      for (const group of groups) group.hidden = $$("dl > div", group).every((row) => row.hidden);
      if (!motion.on) return;
      // Groups slide from where they were; rows that weren't there pop in
      for (const element of [...groups, ...rows].filter((item) => item.offsetParent)) {
        const old = before.get(element);
        const now = place(element);
        if (!old) element.animate([{ opacity: 0, transform: "translateY(24px)" }, {}], { duration: 450, easing: "cubic-bezier(0.3, 1.5, 0.5, 1)" });
        else if (groups.includes(element) && (old.left !== now.left || old.top !== now.top)) {
          element.animate([{ transform: `translate(${old.left - now.left}px, ${old.top - now.top}px)` }, {}], { duration: 700, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" });
        }
      }
    });
  }
}

/* ---------- Copy email ---------- */
{
  const button = $("[data-copy]");
  const status = $("[data-copy-status]");
  const label = button.textContent;
  let timer;
  button.addEventListener("click", async () => {
    let done = "Copied";
    try {
      await navigator.clipboard.writeText(button.dataset.copy);
    } catch {
      done = "Couldn't copy";
    }
    button.textContent = done;
    status.textContent = done === "Copied" ? "Email address copied" : "Couldn't copy. The address is written above the button.";
    if (motion.on && done === "Copied") {
      $(".email a").animate([{}, { transform: "translateY(-14px)" }, {}], { duration: 420, easing: "ease-out" });
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      button.textContent = label;
      status.textContent = "";
    }, 2000);
  });
}
