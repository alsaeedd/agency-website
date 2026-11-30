/**
 * Decode lazy images one at a time in idle time, about two screens before they
 * scroll in, so a section's first raster does not also pay for image decode.
 * Warm-cache feel runs showed every > 50 ms frame was a first-raster stall.
 * No layout reads: an IntersectionObserver with wide margins decides "near".
 */
const queue: HTMLImageElement[] = [];
let busy = false;
let io: IntersectionObserver | null = null;

const idle = (fn: () => void) => {
  if (typeof requestIdleCallback === "function") requestIdleCallback(fn, { timeout: 1000 });
  else setTimeout(fn, 50);
};

function pump() {
  if (busy) return;
  const img = queue.shift();
  if (!img) return;
  busy = true;
  idle(() => {
    const next = () => {
      busy = false;
      pump();
    };
    if (!img.isConnected) return next();
    if (img.loading === "lazy") img.loading = "eager";
    img.decode().then(next, next);
  });
}

/** Callback ref for an <img loading="lazy">. */
export function predecode(img: HTMLImageElement | null) {
  // ?nopd turns it off (A/B feel runs)
  if (!img || typeof IntersectionObserver === "undefined" || /[?&]nopd\b/.test(location.search)) return;
  io ||= new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io!.unobserve(e.target);
        queue.push(e.target as HTMLImageElement);
      }
      pump();
    },
    { rootMargin: "200% 100% 200% 100%" },
  );
  io.observe(img);
}
