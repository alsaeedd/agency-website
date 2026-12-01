# Merge handoff (2026-12-01)
- redesign-2027: merge df8aa9d (v2-ralhr-3d c0d7d86, no conflicts) + fix 5417d6c (HR payslips rest fov 40 to 48; fan clears the right edge and rail at 1440, EN+AR, 1440+1920 checked; phones keep their fit framing).
- Build OK, ktx2-worker.js restored. Home layout audit (390/768/1440, EN+AR): 0 issues. Console: 0 errors on /, /ar/, /ral-hr/, /ar/ral-hr/.
- Page audit (ral-hr, article, guide, 404; EN+AR; 390/768/1440), non-clean rows then summary:
    pages /ral-hr/ /insights/wps-payroll-bahrain-guide/ /bahrain-hr-compliance/wps/ /no-such-page/ /ar/ral-hr/ /ar/insights/wps-payroll-bahrain-guide/ /ar/bahrain-h
    ISSUES 0
    clients moving true matrix(1, 0, 0, 1, -80.169, 0) matrix(1, 0, 0, 1, -141.206, 0)
    work {"items":10,"top":8280,"hh":6068}
    work imgs 18 total, broken 0, not loaded 0
    clean rows: 24
- feel.mjs (desktop, mid; / and /ral-hr/):
    url                    prof      hz   tier    pat    drop%  d60%   p50   p95   p99   max/>1s  stall% jump  loaf n/max  lt n/max  cls    lcp   settle
    summary: cold / warm as drop% / d60% / worst frame after 1 s (ms)
      S localhost:4850/ desk@0 3>3 cold 2.5/1.9/90 warm - settle 319 cls 0.000 ev 
      S localhost:4850/ mid 2>2 cold 13.5/2.8/111 warm - settle - cls 0.000 ev 
      S localhost:4850/ral-hr/ desk@0 3>3 cold 2.9/2.2/125 warm - settle 319 cls 0.000 ev 
      S localhost:4850/ral-hr/ mid 2>2 cold 8.6/2.9/160 warm - settle - cls 0.000 ev 
- Next: eye check C:/Users/Suhaib/AppData/Local/Temp/claude/c8d034b527f266b3/611b3ed3-b4e6-466d-b419-67c552b4efbd/scratchpad/qa/spot.jpg (home + HR phone 3D, clients, work past 09); add the End state line to PLAN-v2.md with the feel numbers; then push to UAT.
