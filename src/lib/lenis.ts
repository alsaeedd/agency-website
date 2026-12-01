// One smooth-scroll feel for every page that runs Lenis (home + RAL HR).
// Lenis damps with value = damp(value, target, lerp * 60, dt): an exponential
// decay in real seconds, so the feel is the same at 60, 100 or 144 Hz.
// lerp 0.28 (decay rate ~17/s) settles a wheel notch in ~320 ms (target < 350)
// and still glides between notches. Touch keeps native momentum.
export const LENIS_OPTIONS = { lerp: 0.28, smoothWheel: true, syncTouch: false, autoRaf: false } as const;
