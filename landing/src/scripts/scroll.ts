// Invert x to sample the same cubic-bezier(.22, 1, .36, 1) used in CSS.
function easeOut(progress: number) {
  let low = 0, high = 1;
  for (let i = 0; i < 16; i++) {
    const t = (high + low) / 2;
    const x = 3 * t * (1 - t) * (.22 * (1 - t) + .36 * t) + t ** 3;
    if (x < progress) low = t;
    else high = t;
  }
  return 1 - (1 - high) ** 3;
}

export function smoothScroll(reduced: MediaQueryList) {
  let frame = 0;
  const limit = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);

  function stop() {
    if (!frame) return;
    cancelAnimationFrame(frame);
    frame = 0;
  }

  document.addEventListener("click", (event) => {
    if (reduced.matches || event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element && event.target.closest("a[href]");
    if (!(link instanceof HTMLAnchorElement) || link.origin !== location.origin ||
        link.pathname !== location.pathname || !link.hash) return;
    const destination = document.getElementById(decodeURIComponent(link.hash.slice(1)));
    if (!destination) return;

    event.preventDefault();
    stop();
    const start = scrollY;
    const end = Math.max(0, Math.min(limit(), destination.getBoundingClientRect().top + start));
    const distance = Math.abs(end - start);
    if (distance < 1) return;
    const duration = Math.max(500, Math.min(1100, distance / 1.6));
    const started = performance.now();
    history.pushState(null, "", link.hash);
    function glide(now: number) {
      const t = Math.min(1, (now - started) / duration);
      window.scrollTo(0, Math.round(start + (end - start) * easeOut(t)));
      if (t < 1) frame = requestAnimationFrame(glide);
      else frame = 0;
    }
    frame = requestAnimationFrame(glide);
  }, true);

  for (const event of ["wheel", "pointerdown", "touchstart", "keydown", "resize"]) {
    window.addEventListener(event, stop, { passive: true });
  }
  reduced.addEventListener("change", stop);
}
