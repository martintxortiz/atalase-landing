import { smoothScroll } from "./scroll";

const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const desktop = matchMedia("(min-width: 64rem)");
smoothScroll(reduced);

// Leave text intact until its entrance. Keep nested links together and preserve line breaks.
function prepareWords(el: HTMLElement) {
  if (reduced.matches || el.style.getPropertyValue("--gap")) return;
  const nodes = [...el.childNodes].flatMap((node) => {
    if (node.nodeType !== Node.TEXT_NODE) return [node];
    return node.textContent!.split(/(\s+)/).filter(Boolean).map((text) => {
      if (!text.trim()) return document.createTextNode(" ");
      const word = document.createElement("span");
      word.textContent = text;
      return word;
    });
  });
  const gap = el.classList.contains("heading") ? 60 : 14;
  el.style.setProperty("--gap", Math.min(gap, 400 / nodes.length) + "ms");
  let index = 0;
  for (const node of nodes) {
    if (node instanceof HTMLSpanElement) node.style.setProperty("--i", String(index++));
  }
  el.replaceChildren(...nodes);
}

document.querySelectorAll<HTMLElement>('.words[data-reveal="immediate"]').forEach(prepareWords);

function reveal(entries: IntersectionObserverEntry[], observer: IntersectionObserver) {
  for (const entry of entries) {
    if (!entry.isIntersecting || entry.intersectionRatio < .12) continue;
    if (entry.target instanceof HTMLElement && entry.target.classList.contains("words")) prepareWords(entry.target);
    entry.target.classList.add("entered");
    observer.unobserve(entry.target);
  }
}

const entrance = new IntersectionObserver(reveal, { threshold: .12, rootMargin: "0px 0px -14% 0px" });
const wordmark = new IntersectionObserver(reveal, { threshold: .12, rootMargin: "0px 0px -4% 0px" });
document.querySelectorAll('[data-reveal="scroll"]').forEach((el) => entrance.observe(el));
document.querySelectorAll('[data-reveal="wordmark"]').forEach((el) => wordmark.observe(el));

function showcase(track: HTMLElement) {
  const slides = [...track.querySelectorAll<HTMLElement>("[data-feature]")];
  const clips = track.querySelectorAll<HTMLElement>("[data-clip]");
  let total = 0;
  const ends = slides.map((slide) => total += Number(slide.dataset.feature));
  let active = 0;
  for (const slide of slides) {
    slide.addEventListener("animationend", (event) => {
      if (event.animationName === "feature-out" && slide.inert) slide.hidden = true;
    });
  }

  return (progress: number) => {
    const next = ends.findIndex((end) => progress * total < end);
    const index = next === -1 ? slides.length - 1 : next;
    if (index === active) return;
    const previous = slides[active];
    previous.inert = true;
    if (reduced.matches || !desktop.matches) previous.hidden = true;
    const current = slides[index];
    current.style.setProperty("--direction", index > active ? "1" : "-1");
    current.inert = false;
    current.hidden = false;
    clips[active].setAttribute("aria-hidden", "true");
    clips[index].setAttribute("aria-hidden", "false");
    active = index;
    document.dispatchEvent(new Event("featurechange"));
  };
}

const clamp = (n: number) => Math.min(1, Math.max(0, n));
const range = (n: number, a: number, b: number) => clamp((n - a) / (b - a));

const lastTransform = new WeakMap<HTMLElement, string>();
const lastOpacity = new WeakMap<HTMLElement, string>();

function move(el: HTMLElement, y: number, scale = 1, opacity = 1, unit = "px") {
  const transform = `translate3d(0,${y}${unit},0) scale(${scale})`;
  if (lastTransform.get(el) !== transform) {
    lastTransform.set(el, transform);
    el.style.transform = transform;
  }
  const op = String(opacity);
  if (lastOpacity.get(el) !== op) {
    lastOpacity.set(el, op);
    el.style.opacity = op;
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
  initialized: boolean;
  value: number;
  velocity: number;
}[] = [];

function watch(selector: string, offset: Offset, render: Effect, onScroll?: (p: number) => void) {
  for (const target of document.querySelectorAll<HTMLElement>(selector)) {
    const layers = [...target.querySelectorAll<HTMLElement>(".parallax")];
    effects.push({ target, layers, offset, render, onScroll, top: 0, distance: 0, progress: -1, initialized: false, value: 0, velocity: 0 });
  }
}

watch(".landing", "hero", (p, [background, copy]) => {
  move(background, 12 * p, 1 + .06 * p, 1 - .55 * p, "%");
  move(copy, -36 * p, 1, 1 - .85 * range(p, 0, .85));
});
watch("[data-intro]", "through", (p, layers) => layers.forEach((layer) => move(layer, 32 - 52 * p)));
watch("[data-card]", "through", (p, [video]) => move(video, -4 + 8 * p, 1, 1, "%"));
watch("[data-audience]", "pinned", (p, [grid]) => {
  const t = range(p, .12, 1);
  move(grid, -28 * t, 1 - .06 * t, 1 - .72 * range(p, .16, .95));
});
watch("[data-overview]", "through", (p, [title, body]) => {
  move(title, 48 - 72 * p, .95 + .05 * range(p, 0, .45) - .01 * range(p, .45, 1));
  move(body, 76 - 88 * p);
});
const track = document.querySelector<HTMLElement>("[data-track]");
if (track) watch("[data-track]", "pinned", (p, [diagram]) => move(diagram, 16 - 32 * p), showcase(track));

watch("#contact", "through", (p, [heading, text, action]) => {
  move(heading, 44 - 70 * p);
  move(text, 62 - 78 * p);
  move(action, 74 - 84 * p);
});
const columns = document.querySelector(".footer-columns");
watch("footer", "footer", (p, [video, logo]) => {
  move(video, -7 + 7 * p, 1.09 - .09 * p, .42 + .58 * range(p, 0, .75), "%");
  const t = range(p, .15, 1);
  move(logo, 36 - 36 * t, .98 + .02 * t);
}, (p) => columns?.classList.toggle("entered", p >= .55));

// Measure untransformed document positions on layout changes, never during scrolling.
function measure() {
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
    effect.progress = -1;
  }
  schedule();
}

let frame = 0;
let last = 0;
function schedule() {
  if (!frame) frame = requestAnimationFrame(update);
}

function update(now: number) {
  frame = 0;
  const seconds = last ? Math.min((now - last) / 1000, .05) : 1 / 60;
  const y = window.scrollY;
  for (const effect of effects) {
    const disabled = effect.offset === "pinned" && !desktop.matches;
    const progress = disabled ? 0 : clamp((y - effect.top) / Math.max(1, effect.distance));
    const initial = !effect.initialized;
    const changed = effect.progress !== progress;
    if (changed) {
      effect.progress = progress;
      effect.onScroll?.(progress);
    }

    if (reduced.matches || disabled) {
      effect.initialized = true;
      if (changed) {
        effect.value = progress;
        effect.velocity = 0;
        effect.layers.forEach((layer) => {
          lastTransform.delete(layer);
          lastOpacity.delete(layer);
          layer.removeAttribute("style");
        });
      }
      continue;
    }
    if (initial) {
      effect.initialized = true;
      effect.value = progress;
      effect.velocity = 0;
      effect.render(effect.value, effect.layers);
      continue;
    }
    if (!changed && effect.value === progress && !effect.velocity) continue;

    // Integrate the original scroll spring in small steps, stopping when it settles.
    const steps = Math.ceil(seconds * 240);
    const dt = seconds / steps;
    for (let i = 0; i < steps; i++) {
      const force = 80 * (progress - effect.value) - 24 * effect.velocity;
      effect.velocity += force / .5 * dt;
      effect.value += effect.velocity * dt;
    }
    if (Math.abs(progress - effect.value) < .0001 && Math.abs(effect.velocity) < .001) {
      effect.value = progress;
      effect.velocity = 0;
    } else schedule();
    effect.render(effect.value, effect.layers);
  }
  last = frame ? now : 0;
}

const resize = new ResizeObserver(measure);
resize.observe(document.body);
effects.forEach(({ target }) => resize.observe(target));
window.addEventListener("scroll", schedule, { passive: true });
window.addEventListener("resize", measure);
reduced.addEventListener("change", measure);
