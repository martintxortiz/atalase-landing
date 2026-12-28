function hasScrollableAncestor(target: EventTarget | null, deltaY: number) {
  let node = target instanceof Element ? target : null;
  while (node && node !== document.documentElement && node !== document.body) {
    if (node.scrollHeight > node.clientHeight && /auto|scroll|overlay/.test(getComputedStyle(node).overflowY)) {
      if (deltaY > 0 ? node.scrollTop + node.clientHeight < node.scrollHeight - 1 : node.scrollTop > 1) return true;
    }
    node = node.parentElement;
  }
  return false;
}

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
  let previous = 0;
  let current = 0;
  let target = current;
  let anchor = false;
  const limit = () => Math.max(0, document.documentElement.scrollHeight - innerHeight);

  function stop() {
    cancelAnimationFrame(frame);
    frame = previous = 0;
    anchor = false;
  }

  function tick(time: number) {
    const dt = previous ? Math.min((time - previous) / 1000, .05) : 1 / 60;
    previous = time;
    current += (target - current) * (1 - Math.exp(-8 * dt));
    if (Math.abs(target - current) < .25) {
      window.scrollTo(0, target);
      stop();
    } else {
      window.scrollTo(0, current);
      frame = requestAnimationFrame(tick);
    }
  }

  window.addEventListener("wheel", (event) => {
    if (reduced.matches || event.defaultPrevented || !event.cancelable || event.deltaY === 0) return;
    if (event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (getComputedStyle(document.documentElement).overflowY === "hidden") return;
    if (hasScrollableAncestor(event.target, event.deltaY)) return;

    event.preventDefault();
    if (anchor) stop();
    if (!frame || (target - current) * event.deltaY < 0) current = target = scrollY;
    const unit = event.deltaMode === 1 ? 32 : event.deltaMode === 2 ? innerHeight : 1;
    target = Math.max(0, Math.min(limit(), target + event.deltaY * unit * .9));
    if (!frame) frame = requestAnimationFrame(tick);
  }, { passive: false });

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
    anchor = true;
    const start = scrollY;
    const end = Math.max(0, Math.min(limit(), destination.getBoundingClientRect().top + start));
    const duration = Math.max(840, Math.min(1450, Math.abs(end - start) / 1.25));
    const started = performance.now();
    history.pushState(null, "", link.hash);
    function glide(now: number) {
      const t = Math.min(1, (now - started) / duration);
      window.scrollTo(0, start + (end - start) * easeOut(t));
      if (t < 1) frame = requestAnimationFrame(glide);
      else stop();
    }
    frame = requestAnimationFrame(glide);
  }, true);

  for (const event of ["touchstart", "keydown", "resize"]) window.addEventListener(event, stop, { passive: true });
  reduced.addEventListener("change", stop);
}
