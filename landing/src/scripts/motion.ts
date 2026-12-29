import { smoothScroll } from "./scroll";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width: 64rem)");
smoothScroll(reduced);

function reveal(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    entry.target.classList.add("entered");
    observer.unobserve(entry.target);
  }
}

const entrance = new IntersectionObserver(reveal, { threshold: 0.05, rootMargin: "0px 0px -6% 0px" });
const wordmark = new IntersectionObserver(reveal, { threshold: 0.05, rootMargin: "0px 0px -2% 0px" });
document.querySelectorAll('[data-reveal="scroll"]').forEach((el) => entrance.observe(el));
document.querySelectorAll('[data-reveal="wordmark"], .footer-columns').forEach((el) => wordmark.observe(el));

function showcase(track: HTMLElement) {
  const slides = [...track.querySelectorAll<HTMLElement>("[data-feature]")];
  const clips = [...track.querySelectorAll<HTMLElement>("[data-clip]")];
  let total = 0;
  const ends = slides.map((slide) => (total += Number(slide.dataset.feature)));
  let active = -1;

  return (progress: number) => {
    const next = ends.findIndex((end) => progress * total < end);
    const index = next === -1 ? slides.length - 1 : next;
    if (index === active) return;
    const direction = active === -1 || index > active ? "1" : "-1";
    for (let i = 0; i < slides.length; i++) {
      const isCurrent = i === index;
      slides[i].style.setProperty("--direction", direction);
      slides[i].dataset.active = String(isCurrent);
      slides[i].inert = !isCurrent;
      clips[i]?.setAttribute("aria-hidden", String(!isCurrent));
    }
    active = index;
    document.dispatchEvent(new Event("featurechange"));
  };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const range = (n: number, a: number, b: number) => clamp((n - a) / (b - a));

const lastTransform = new WeakMap<HTMLElement, string>();
const lastOpacity = new WeakMap<HTMLElement, string>();

function move(el: HTMLElement, y: number, scale = 1, opacity = 1, unit = "px") {
  const dpr = window.devicePixelRatio || 1;
  const yVal = unit === "px"
    ? Math.round(y * dpr) / dpr
    : Math.round(y * 1000) / 1000;
  const sVal = Math.round(scale * 10000) / 10000;
  const transform = sVal !== 1
    ? `translate3d(0,${yVal}${unit},0) scale3d(${sVal},${sVal},1)`
    : `translate3d(0,${yVal}${unit},0)`;
  if (lastTransform.get(el) !== transform) {
    lastTransform.set(el, transform);
    el.style.transform = transform;
  }
  const opVal = String(Math.round(opacity * 1000) / 1000);
  if (lastOpacity.get(el) !== opVal) {
    lastOpacity.set(el, opVal);
    el.style.opacity = opVal;
  }
}

function clearLayer(el: HTMLElement) {
  if (lastTransform.has(el) || lastOpacity.has(el)) {
    lastTransform.delete(el);
    lastOpacity.delete(el);
    el.removeAttribute("style");
  }
}

type Offset = "through" | "hero" | "pinned" | "footer";
type Effect = (p: number, layers: HTMLElement[]) => void;
const effects: {
  target: HTMLElement;
  layers: HTMLElement[];
  offset: Offset;
  render: Effect;
  onScroll?: (p: number) => void;
  top: number;
  distance: number;
  progress: number;
}[] = [];

function watch(selector: string, offset: Offset, render: Effect, onScroll?: (p: number) => void) {
  for (const target of document.querySelectorAll<HTMLElement>(selector)) {
    const layers = [...target.querySelectorAll<HTMLElement>(".parallax")];
    effects.push({ target, layers, offset, render, onScroll, top: 0, distance: 0, progress: -1 });
  }
}

watch(".landing", "hero", (p, [background, copy]) => {
  move(background, 12 * p, 1 + .06 * p, 1 - .55 * p, "%");
  move(copy, -36 * p, 1, 1 - .85 * range(p, 0, .85));
});
watch("[data-intro]", "through", (p, layers) => layers.forEach((layer) => move(layer, 24 - 44 * p)));
watch("[data-card]", "through", (p, [video]) => move(video, -4 + 8 * p, 1, 1, "%"));
const audienceTarget = document.querySelector<HTMLElement>("[data-audience]");
let audienceOccluded = false;
watch("[data-audience]", "pinned", (p, [grid]) => {
  const t = range(p, .12, 1);
  move(grid, -28 * t, 1 - .04 * t, 1 - .75 * range(p, .16, .95));
}, (p) => {
  const occluded = p >= .98;
  if (occluded !== audienceOccluded && audienceTarget) {
    audienceOccluded = occluded;
    audienceTarget.dataset.occluded = String(occluded);
    document.dispatchEvent(new Event("featurechange"));
  }
});
watch("[data-overview]", "through", (p, [title, body]) => {
  move(title, 36 - 56 * p);
  move(body, 56 - 68 * p);
});
const track = document.querySelector<HTMLElement>("[data-track]");
if (track) watch("[data-track]", "pinned", (p, [diagram]) => move(diagram, 16 - 32 * p), showcase(track));

watch("#contact", "through", (p, [heading, text, action]) => {
  move(heading, 36 - 56 * p);
  move(text, 48 - 64 * p);
  move(action, 58 - 70 * p);
});
watch("footer", "footer", (p, [video, logo]) => {
  move(video, -7 + 7 * p, 1.08 - .08 * p, .42 + .58 * range(p, 0, .75), "%");
  const t = range(p, .15, 1);
  move(logo, 32 - 32 * t);
});

let frame = 0;
let needsMeasure = true;

// Measure untransformed document positions on layout changes, never during scrolling.
function measure() {
  needsMeasure = false;
  for (const effect of effects) {
    const { target, offset } = effect;
    let top = 0;
    for (let node: HTMLElement | null = target; node; node = node.offsetParent as HTMLElement | null) {
      top += node.offsetTop;
    }
    const startsBelow = offset === "through" || offset === "footer";
    effect.top = top - (startsBelow ? innerHeight : 0);
    effect.distance = target.offsetHeight + (startsBelow ? innerHeight : 0) -
      (offset === "pinned" || offset === "footer" ? innerHeight : 0);
  }
}

function update() {
  frame = 0;
  if (needsMeasure) measure();
  const y = window.scrollY;
  for (const effect of effects) {
    const disabled = effect.offset === "pinned" && !desktop.matches;
    const progress = disabled ? 0 : clamp((y - effect.top) / Math.max(1, effect.distance));
    const changed = effect.progress !== progress;
    if (!changed) continue;
    effect.progress = progress;
    effect.onScroll?.(progress);

    if (reduced.matches || disabled) {
      effect.layers.forEach(clearLayer);
      continue;
    }
    effect.render(progress, effect.layers);
  }
}

function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

function scheduleMeasure() {
  needsMeasure = true;
  schedule();
}

function resetAndMeasure() {
  for (const effect of effects) effect.progress = -1;
  scheduleMeasure();
}

const resize = new ResizeObserver(scheduleMeasure);
resize.observe(document.body);
effects.forEach(({ target }) => resize.observe(target));
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", scheduleMeasure, { passive: true });
desktop.addEventListener("change", resetAndMeasure);
reduced.addEventListener("change", resetAndMeasure);
scheduleMeasure();
