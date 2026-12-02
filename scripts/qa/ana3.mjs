import fs from "fs";
const ev = JSON.parse(fs.readFileSync(process.argv[2], "utf8")).traceEvents;
const names = new Map(); for (const e of ev) { const d = e.args?.data || {}; if (d.nodeId && d.nodeName) names.set(d.nodeId, d.nodeName); }
const inv = ev.filter((e) => /InvalidationTracking/.test(e.name)).map((e) => ({ ts: e.ts, k: (e.args?.data?.nodeName || "?").slice(0, 50) + " " + (e.args?.data?.reason || "").slice(0, 30) })).sort((a, b) => a.ts - b.ts);
const big = ev.filter((e) => e.name === "Paint" && e.ph === "X" && /#document|wk-pin|hr-pin|sv-card|navbar/.test(names.get(e.args?.data?.nodeId) || "")).sort((a, b) => a.ts - b.ts);
const all = inv.reduce((m, x) => m.set(x.k, (m.get(x.k) || 0) + 1), new Map());
const co = new Map(); let n = 0;
for (const p of big) { n++; const seen = new Set(); for (const x of inv) { if (x.ts > p.ts) break; if (x.ts > p.ts - 18000) seen.add(x.k); } for (const k of seen) co.set(k, (co.get(k) || 0) + 1); }
console.log("big paints", n);
console.log([...co].map(([k, c]) => [k, c, c / n, all.get(k)]).filter((r) => r[2] > 0.08).sort((a, b) => b[2] - a[2]).slice(0, 18).map((r) => `${(r[2] * 100).toFixed(0)}% of bigpaints (${r[1]}), total ${r[3]}: ${r[0]}`).join("\n"));
// runs of consecutive frames with a #document paint
const ts = big.filter((e) => names.get(e.args.data.nodeId) === "#document").map((e) => e.ts / 1000);
let run = 1, best = [];
for (let i = 1; i < ts.length; i++) { if (ts[i] - ts[i - 1] < 40) run++; else { if (run > 4) best.push(run + "@" + ((ts[i - 1] - ts[0]) / 1000).toFixed(1) + "s"); run = 1; } }
console.log("doc paint runs (>4 consecutive <40ms apart):", best.join(" ") || "none", "span", ((ts.at(-1) - ts[0]) / 1000).toFixed(1));
