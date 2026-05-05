/**
 * Shared utilities: device-tier detection, reduced-motion, lazy renderers.
 */

export const prefersReducedMotion = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Quick heuristic for "low-end device": small screen + low devicePixelRatio +
 * either explicit Save-Data, low core count, or low memory. Used to scale
 * particle counts, segment counts and renderer size.
 */
export function getDeviceTier() {
  const conn = navigator.connection || {};
  const memory = navigator.deviceMemory || 4;
  const cores = navigator.hardwareConcurrency || 4;
  const dpr = window.devicePixelRatio || 1;
  const w = window.innerWidth;

  if (conn.saveData || memory <= 2 || cores <= 2 || (w < 600 && dpr <= 1.5)) {
    return "low";
  }
  if (memory <= 4 || cores <= 4 || w < 900) return "medium";
  return "high";
}

/** Clamp a number between min and max. */
export const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

/**
 * Run a callback when an element first enters the viewport. Cleans up
 * after firing once. Falls back to a synchronous call when
 * IntersectionObserver isn't available.
 */
export function onceVisible(el, cb, rootMargin = "200px") {
  if (!("IntersectionObserver" in window)) {
    cb();
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (e.isIntersecting) {
          cb();
          io.disconnect();
          break;
        }
      }
    },
    { rootMargin }
  );
  io.observe(el);
  return () => io.disconnect();
}

/**
 * Wraps a Three.js renderer + animate loop so it only runs while the
 * canvas is in (or near) the viewport. Big perf win on scroll-heavy
 * pages.
 */
export function makeVisibilityGate(canvas, { rootMargin = "100px" } = {}) {
  let visible = false;
  if (!("IntersectionObserver" in window)) {
    return { isVisible: () => true, dispose: () => {} };
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) visible = e.isIntersecting;
    },
    { rootMargin }
  );
  io.observe(canvas);
  return {
    isVisible: () => visible,
    dispose: () => io.disconnect(),
  };
}

/** Lightweight throttle helper. */
export function throttle(fn, wait = 100) {
  let last = 0;
  let timer = null;
  return function (...args) {
    const now = Date.now();
    const remaining = wait - (now - last);
    if (remaining <= 0) {
      last = now;
      fn.apply(this, args);
    } else if (!timer) {
      timer = setTimeout(() => {
        last = Date.now();
        timer = null;
        fn.apply(this, args);
      }, remaining);
    }
  };
}
