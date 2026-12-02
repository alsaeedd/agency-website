# 9. Deploy

## Cloudflare Pages
| Project | Branch | URL | Notes |
|---|---|---|---|
| `raltech-prod` | `main` (production) | https://raltech.dev | custom domains serve the production branch only, so prod and staging are separate projects |
| `raltech-staging` | `staging` (UAT) and branch previews | `<hash>.raltech-staging.pages.dev`, `<branch>.raltech-staging.pages.dev` (for example `v2-integrate`) | behind Cloudflare Access; previews are noindex |
Both are Git-connected: a push builds and deploys. Cloudflare builds with bun (`--frozen-lockfile`). Account: RAL Cloudflare (see the global CLAUDE.md). `netlify.toml` is dead config. Rollback: Pages dashboard, Deployments, previous, Rollback. `wrangler` cannot manage Pages custom domains or Git links (dashboard only).

## Local build
1. `git fetch` and compare with `origin` (a local branch once lagged 6 commits).
2. `npm install` (missing `@types/three` fails `tsc`), then `npm run build`.
3. `git checkout -- public/3d/basis/ktx2-worker.js` after the build.
4. Test real headers with `npx wrangler pages dev dist` (vite preview ignores `_headers`). In Git Bash set `MSYS_NO_PATHCONV=1` before passing `/insights/` style paths.

## Dependencies changed?
Run `bun install --lockfile-only` and commit `bun.lock`, or Cloudflare builds fail on the frozen lockfile (c51796b, 2026-12-01).

## UAT
`git fetch`; `git merge-base --is-ancestor origin/staging redesign-2027` must pass; `git push origin redesign-2027:staging` (never force). Find the deployment with `npx wrangler pages deployment list --project-name raltech-staging`. Open it in Edge, then send the owner the "WEBSITE UAT IS LIVE PLS CHECK" email (PLAN-v2).

## Prod (owner sign-off only)
`git fetch`; check out `main`; `git merge --no-ff redesign-2027` (main carries merge commits, so `--ff-only` fails); push `main`; watch the build to the end.
History: v2 4bd233c (deploy d86fd1ef), fix round 26eee40, phone round 5756d80, work swipe e27d8d1.

## Verify the live site
| Check | How |
|---|---|
| Right tree | built Vite asset hashes match what the live site serves |
| Pages | `/`, `/ar/`, `/ral-hr/`, `/ar/ral-hr/`: 0 console errors, no horizontal overflow (`scripts/qa/qqp.mjs`); key routes 200, unknown route 404 |
| 3D | canvas + GLBs + manifest load (UAT manifest fetch sends credentials because of Access) |
| Headers / CSP | in a real browser on the live edge: Cloudflare injects scripts that repo greps and curl never see |
| Third parties | AdSense and the mkcyber verify token present |
| Search | `node scripts/indexnow.mjs` after prod lands |
