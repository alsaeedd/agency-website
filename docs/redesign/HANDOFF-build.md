# Handoff: build track (R2 checkpoint)

## Done in R2 (branch redesign-2027, commit "Redesign R2: rebuild home sections...")
- New home sections in `src/components/home/`: `Sections.tsx` (Work, Services, RalHrBlock, Process, Clients, Closing), `copy.ts` (all EN + AR strings, project data, client logos, booking quarter), `home.css` (one sheet, RTL via `html[lang="ar"]`).
- Work: 3 big cards (Palm & Plate, Knights Gate, Letterlock) with brand-color "browser" panel + logo (no real site screenshots exist in repo, only logos); clip-path inset reveal. Links: live site, /work/letterlock/, "See all work" -> /work/.
- Services: 4-up grid, rule scaleX + rise stagger. RAL HR: copy + phone with real poster (`/assets/ral-hr/ralhr-tour-poster.webp`, AR jpg), mint "Paid. WPS file ready." badge, CTA -> localePath("/ral-hr/").
- Process: 4 steps, line draws with CSS `animation-timeline: view()` (fallback: `.is-in` class + transition), vertical on mobile.
- Clients: logo tiles (light/dark plates per logo, Shfeek kept); marquee only T2/T3 and only while on screen (IO toggles `.is-on`), static wrap grid on T0/T1/static.
- Closing: "Got an idea? Let's build it." + Start a project (contact modal) + WhatsApp + email/phone.
- Optimized logos: `public/assets/opt/*.webp` (were up to 5823px PNGs).
- index.html preloader (style + markup) removed; AdSense `ads-loader.js` untouched. `Preloader.tsx` deleted.
- Navbar links: Work, Services, Process, Clients, RAL HR (+ AR labels).
- Deleted: About, CTA, Clients, Hero, Interlude, Portfolio, RalHrHome, Services (+css), Preloader, ui/HeroStatus, lib/reveal.ts.
- `src/App.css` KEPT: `src/ralhr/main.tsx` (other agent) imports it; home no longer imports it.
- PromptToProduct: `useLayoutEffect` -> `useIsoLayoutEffect` (SSR warning gone). Build green.
- Footer untouched (Guides group, socials, business details still there).

## Not yet verified
- Perf script: scratchpad `pw/perf.mjs` (playwright in scratchpad/pw, uses installed chromium-1255 via executablePath). First run was still going at checkpoint (it may loop: add a frame cap, e.g. stop after 3000 frames). Start preview first: `npx vite preview --port 4173 --strictPort`.
- Numbers, screenshots, overflow, console errors for desk-en/desk-ar (4x) and mob-en/mob-ar (6x) still to collect.

## Next
1. Run perf script, look at the ~7 screenshots small, fix layout issues.
2. EN desktop p95: old EN-only costs (About/Services word reveals) are gone; re-measure first. If still > 20ms, CDP trace; suspects in P2P: `.p2p-frame` clip-path + `container-type: size`, `.p2p-ln` clip-paths, `text-wrap: balance` on captions, Newsreader italic `.p2p-serif` (EN only).
3. Check `?tier=0` static mode and reduced motion for the new sections.
4. Optional: Footer CSS refresh to new tokens.
