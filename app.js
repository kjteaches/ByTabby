const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const easeInOut = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t) => Math.min(1, Math.max(0, t));

function initCursor() {
  const dot = document.getElementById("curDot");
  const ring = document.getElementById("curRing");
  if (!dot || !ring) return;

  let x = 0;
  let y = 0;
  let ringX = 0;
  let ringY = 0;

  document.addEventListener("mousemove", (e) => {
    x = e.clientX;
    y = e.clientY;
    updateCursorTone(x, y);
  });

  function frame() {
    ringX += (x - ringX) * 0.16;
    ringY += (y - ringY) * 0.16;
    dot.style.transform = `translate(${x}px, ${y}px)`;
    ring.style.transform = `translate(${ringX}px, ${ringY}px)`;
    requestAnimationFrame(frame);
  }
  frame();

  const interactive = "a, button, .band-item, .plate, .faq-q, .svc-card";
  document.querySelectorAll(interactive).forEach((el) => {
    el.addEventListener("mouseenter", () =>
      document.body.classList.add("hovering"),
    );
    el.addEventListener("mouseleave", () =>
      document.body.classList.remove("hovering"),
    );
  });
}

const lightZones = [
  ".hero-panel",
  ".clients-section",
  ".how-section",
  ".faq-section",
];
function updateCursorTone(x, y) {
  const el = document.elementFromPoint(x, y);
  if (!el) return;
  const overLight = lightZones.some((selector) => el.closest(selector));
  document.body.classList.toggle("cur-dark", overLight);
}

function initHero() {
  const stage = document.getElementById("work");
  const hero = document.getElementById("hero");
  if (!stage || !hero) return;

  const top = hero.querySelector(".hero-panel.top");
  const bottom = hero.querySelector(".hero-panel.bottom");
  const reveal = hero.querySelector(".hero-reveal");
  const cue = document.getElementById("heroCue");
  const title = top.querySelector(".hero-title");
  let topH = 0;
  let bottomH = 0;
  let heroH = 0;
  let queued = false;
  const CROSSBAR_RATIO = 0.1;

  const snap = (v) => {
    const dpr = window.devicePixelRatio || 1;
    return Math.round(v * dpr) / dpr;
  };

  function measure() {
    heroH = hero.getBoundingClientRect().height;
    const vh = heroH;
    const fs = title ? parseFloat(getComputedStyle(title).fontSize) || 0 : 0;
    const seam = snap(vh / 2 + fs * CROSSBAR_RATIO);
    topH = seam + 1;
    bottomH = vh - seam + 1;
    top.style.height = `${topH}px`;
    bottom.style.height = `${bottomH}px`;
  }

  function render() {
    queued = false;
    const vh = heroH;
    const range = stage.offsetHeight - vh;
    const scrolled =
      range > 0 ? clamp01(-stage.getBoundingClientRect().top / range) : 0;

    const split = easeInOut(clamp01(scrolled / 0.45));
    top.style.transform = `translate3d(0, ${-snap(split * topH)}px, 0)`;
    bottom.style.transform = `translate3d(0, ${snap(split * bottomH)}px, 0)`;

    const enterY = 0.66;
    const exitY = 0.0;
    reveal.style.transform = `translateY(${Math.round((enterY + (exitY - enterY) * scrolled) * vh)}px)`;

    if (cue) cue.style.opacity = (1 - clamp01(scrolled * 4)).toFixed(3);
  }

  function onScroll() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(render);
  }

  measure();
  render();
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", () => {
    measure();
    render();
  });
}

function initMarquees() {
  const tracks = [
    { el: document.getElementById("band1"), dir: 1, x: 0, loop: 0 },
    { el: document.getElementById("band2"), dir: -1, x: 0, loop: 0 },
  ].filter((t) => t.el);
  if (!tracks.length) return;

  const coupling = 0.06;
  const decay = 0.85;

  let scrollVel = 0;
  let lastScroll = window.scrollY;

  function measure(track) {
    const items = track.el.children;
    if (items.length < 2) return 0;
    return items[items.length / 2].offsetLeft - items[0].offsetLeft;
  }

  tracks.forEach((track) => {
    track.el.innerHTML += track.el.innerHTML;
    track.loop = measure(track);
    track.x = -track.loop * 0.38;
  });

  window.addEventListener(
    "scroll",
    () => {
      scrollVel += window.scrollY - lastScroll;
      lastScroll = window.scrollY;
    },
    { passive: true },
  );
  window.addEventListener("resize", () =>
    tracks.forEach((t) => (t.loop = measure(t))),
  );

  function frame() {
    const move = scrollVel * coupling;
    scrollVel *= decay;
    tracks.forEach((track) => {
      if (!track.loop) {
        track.loop = measure(track);
        return;
      }
      track.x += move * track.dir;
      while (track.x > 0) track.x -= track.loop;
      while (track.x <= -track.loop) track.x += track.loop;
      track.el.style.transform = `translateX(${track.x}px)`;
    });
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

function toggleFaq(button) {
  const item = button.closest(".faq-item");
  const isOpen = item.classList.contains("open");
  document
    .querySelectorAll(".faq-item")
    .forEach((el) => el.classList.remove("open"));
  if (!isOpen) item.classList.add("open");
}

function initServiceStack() {
  const section = document.getElementById("services");
  const stage = document.getElementById("stackStage");
  const intro = section.querySelector(".svc-intro");
  const heading = intro.querySelector(".svc-intro-heading");
  const driver = document.getElementById("svcScrollDriver");
  const pile = document.getElementById("cardsPile");
  const cards = Array.from(document.querySelectorAll(".svc-card"));
  const peek = 4;

  let baseHeadingSize = null;

  const scrollPerCard = () => window.innerHeight * 0.7;
  const isMobile = () => window.innerWidth <= 900;

  function pileSize() {
    if (isMobile()) {
      return {
        w: window.innerWidth - 48,
        h: Math.min(window.innerHeight * 0.72, 520),
      };
    }
    return { w: 880, h: 400 };
  }

  function setup() {
    const { w, h } = pileSize();
    pile.style.width = `${w}px`;
    pile.style.height = `${h}px`;
    cards.forEach((card, i) => {
      card.style.zIndex = i + 1;
    });
    driver.style.height = `${scrollPerCard() * cards.length}px`;
    baseHeadingSize = null;
  }

  function update() {
    const step = scrollPerCard();
    const scrolled = -section.getBoundingClientRect().top - intro.offsetHeight;
    const total = step * cards.length;

    if (baseHeadingSize === null) {
      heading.style.whiteSpace = "normal";
      baseHeadingSize = parseFloat(getComputedStyle(heading).fontSize);
    }

    const collapse = clamp01((scrolled + step * 0.2) / (step * 0.45));
    heading.style.whiteSpace = collapse > 0.01 ? "nowrap" : "normal";
    heading.style.fontSize = `${baseHeadingSize + (41.6 - baseHeadingSize) * collapse}px`;
    heading.style.lineHeight = collapse < 0.15 ? "1.0" : "1.1";
    intro.style.paddingTop = `${3 - 1.6 * collapse}rem`;
    intro.style.paddingBottom = `${2.2 - 1 * collapse}rem`;

    const exit = clamp01((scrolled - (total + step * 0.05)) / (step * 0.4));
    intro.style.transform = `translateY(${exit * -100}px)`;
    intro.style.opacity = `${1 - exit}`;

    cards.forEach((card, i) => {
      const progress = clamp01((scrolled - i * step) / step);
      const restY = -((cards.length - 1 - i) * peek);
      const startY = window.innerHeight * 1.1;
      card.style.transform = `translateY(${startY + (restY - startY) * easeOut(progress)}px)`;
    });
  }

  setup();
  update();
  window.addEventListener("scroll", update, { passive: true });
  window.addEventListener("resize", () => {
    setup();
    update();
  });
}

function initReveals() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("up");
      });
    },
    { threshold: 0.08 },
  );
  document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
}

initCursor();
initHero();
initMarquees();
initServiceStack();
initReveals();
