# Handoff: build track (R1 done)

## Done (branch redesign-2027)
- `docs/redesign/SPEC.md`: storyboard, type scale, tokens, motion rules, tiers, budgets, lag-fix map.
- `src/lib/deviceProfile.ts`: T0..T3 tiers (GPU string, cores, RAM, network, reduced motion) + FPS sampler (downgrade only), `?tier=` override, `data-ptier`, legacy `data-tier`, `data-motion="static"` at boot for T0.
- `src/components/p2p/PromptToProduct.{tsx,css}`: hero + 7-stage sticky sequence, one ScrollTrigger, EN + AR copy inline.
- `src/components/Navbar.{tsx,css}`: thin solid bar, CSS scroll progress line, EN/AR, CTA, mobile sheet. RAL HR tab keeps `/ral-hr/` and `/ar/ral-hr/` (verified).
- `src/App.tsx`: old Hero, Interludes, bg blobs removed; Lenis only T2+ desktop; cursor only T3.
- backdrop-filter removed from all used CSS; Preloader min hold 1200 to 200ms.
- Tokens appended to `src/index.css` `:root`.

## Measured (vite preview, Playwright, 4x CPU, desktop 1440x900, 72 Hz panel so 13.9ms = 1 frame)
| Run | p50 | p95 | >20ms frames | long tasks |
|---|---|---|---|---|
| EN wheel scroll (Lenis) | 13.9 | 27.8 | 50/537 | 1 (78ms, first wheel) |
| EN scrollTo steps | 13.9 | 27.7 | 64/1026 | 0 |
| AR wheel scroll | 13.9 | 14.0 | 21/594 | 0 |
| AR scrollTo steps | 13.9 | 20.9 | 64/1159 | 0 |
No console errors, no horizontal overflow, 0 backdrop-filter elements, h1 at 203 to 380px, CTAs end 565px, device peeks at 748px.

## Gotchas
- The saved Playwright profile ignores `setViewportSize`/`browser_resize` (stayed 1440x900). Mobile 390x844 was NOT verified: use a fresh `browser.newContext({ viewport })` or Chrome device emulation via CDP `Emulation.setDeviceMetricsOverride`.
- `index.html` preloader (other agent owns it) still covers the hero ~2s on load. Ask SEO branch to drop it so the h1 paints first.
- Bash heredocs containing Arabic or `'` fail in this harness: write files with the Write tool.
- p95 misses the 20ms target on EN by about one dropped vsync per 15 frames. Suspects: clip-path tween on `.p2p-frame` (container-type: size, repaints whole frame), `.p2p-ln` clip-path, scrub 0.5 lerp work. Profile with a CDP trace before changing.
- Old sections below still carry infinite animations (Services icons, Portfolio, About stars). R2 replaces them.

## Next (R2)
1. Verify mobile 390x844 (layout of hero vs device peek, flow column, captions), and AR mobile.
2. Get EN desktop p95 under 20ms at 4x (trace, then maybe swap frame clip-path for a scaleX mask element).
3. Rebuild Work, Services, RAL HR block, Process, Clients, Contact in the new system (SPEC rows 8 to 13), footer too.
4. Static mode check with `?tier=0` and emulated reduced motion.
