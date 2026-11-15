/** Shared animation helpers for visual blocks. All motion is time-based (dt), never per-frame steps. */
export const reducedMotion = () =>
  typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Run `step(dt seconds, t seconds)` every frame while visible; returns a stop function. */
export function loop(step: (dt: number, t: number) => void | false, el?: Element) {
  let raf = 0, last = 0, t = 0, visible = true, stopped = false;
  const io = el && typeof IntersectionObserver !== 'undefined'
    ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) kick(); })
    : undefined;
  if (io && el) io.observe(el);
  function frame(now: number) {
    if (stopped) return;
    const dt = last ? Math.min((now - last) / 1000, 0.1) : 0;
    last = now; t += dt;
    if (step(dt, t) === false) { stopped = true; return; }
    if (visible) raf = requestAnimationFrame(frame); else { last = 0; raf = 0; }
  }
  function kick() { if (!raf && !stopped) raf = requestAnimationFrame(frame); }
  kick();
  return () => { stopped = true; cancelAnimationFrame(raf); io?.disconnect(); };
}

export const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
export const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
