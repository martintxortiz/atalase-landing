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

const clamp = (n: number) => Math.min(1, Math.max(0, n));

type PinnedWatcher = {
  target: HTMLElement;
  top: number;
  distance: number;
  onProgress: (p: number) => void;
};

const watchers: PinnedWatcher[] = [];

const audience = document.querySelector<HTMLElement>("[data-audience]");
if (audience) {
  let occluded = false;
  watchers.push({
    target: audience,
    top: 0,
    distance: 1,
    onProgress(p) {
      const next = desktop.matches && p >= 0.98;
      if (next !== occluded) {
        occluded = next;
        audience.dataset.occluded = String(next);
        document.dispatchEvent(new Event("featurechange"));
      }
    },
  });
}

const track = document.querySelector<HTMLElement>("[data-track]");
if (track) {
  const slides = [...track.querySelectorAll<HTMLElement>("[data-feature]")];
  const clips = [...track.querySelectorAll<HTMLElement>("[data-clip]")];
  let total = 0;
  const ends = slides.map((slide) => (total += Number(slide.dataset.feature)));
  let active = -1;

  watchers.push({
    target: track,
    top: 0,
    distance: 1,
    onProgress(p) {
      const progress = desktop.matches ? p : 0;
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
    },
  });
}

if (watchers.length > 0) {
  let frame = 0;
  let needsMeasure = true;

  function measure() {
    needsMeasure = false;
    for (const watcher of watchers) {
      let top = 0;
      for (let node: HTMLElement | null = watcher.target; node; node = node.offsetParent as HTMLElement | null) {
        top += node.offsetTop;
      }
      watcher.top = top;
      watcher.distance = Math.max(1, watcher.target.offsetHeight - innerHeight);
    }
  }

  function update() {
    frame = 0;
    if (needsMeasure) measure();
    const y = window.scrollY;
    for (const watcher of watchers) {
      watcher.onProgress(clamp((y - watcher.top) / watcher.distance));
    }
  }

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update);
  }

  function scheduleMeasure() {
    needsMeasure = true;
    schedule();
  }

  const resize = new ResizeObserver(scheduleMeasure);
  resize.observe(document.body);
  watchers.forEach(({ target }) => resize.observe(target));
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", scheduleMeasure, { passive: true });
  desktop.addEventListener("change", scheduleMeasure);
  scheduleMeasure();
}
