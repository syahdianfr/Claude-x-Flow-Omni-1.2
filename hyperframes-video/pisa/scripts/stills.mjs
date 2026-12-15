// exact-frame stills harness (copy of the session tool): the real composition script (compositions/world.html) + the world bundle, at 720x1280,
// without the HyperFrames runtime. Usage: node shots.mjs <project> <outdir> t1,t2,...
// #world-stage wraps the canvases so the composition's CSS filter tweens (the optician blur) show in stills too.
import pw from "/opt/node-tools/node_modules/playwright/index.js"; const { chromium } = pw;
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = process.argv[2], outDir = process.argv[3], arg = process.argv[4];
let times = arg === "shots" || arg === "tri" || arg.startsWith("ids:") || arg.startsWith("tri:") ? [] : arg.split(",").map(Number);
fs.mkdirSync(outDir, { recursive: true });
const comp = fs.readFileSync(path.join(root, "compositions/world.html"), "utf8");
const script = comp.split("<script>")[1].split("</script>")[0];
const style = comp.split("<style>")[1].split("</style>")[0];
const html = `<html><head><style>body{margin:0;width:720px;height:1280px;overflow:hidden;position:relative}${style}</style></head><body>
<div id="root"><div id="world-stage" style="position:absolute;inset:0"><canvas id="world-gl" width="720" height="1280"></canvas><canvas id="world-over" width="720" height="1280"></canvas><div id="world-dim"></div><div id="world-flash"></div></div></div>
<script src="/assets/lib/gsap.min.js"></script><script src="/assets/js/world.js"></script><script>${script}</script></body></html>`;
fs.writeFileSync(path.join(root, "dbg_tmp.html"), html);
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200); fs.createReadStream(p).pipe(r); }).listen(8779);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const pg = await b.newPage({ viewport: { width: 720, height: 1280 } });
pg.on("pageerror", (e) => console.log("ERR", e.message));
pg.on("console", (m) => { const s = m.text(); if (!/toNonIndexed|PCFSoft|GPU stall/.test(s)) console.log("PAGE", s); });
await pg.goto("http://localhost:8779/dbg_tmp.html");
await pg.evaluate(() => window.__hf.buildReady.world);
if (!times.length && arg.startsWith("tri")) { const ids = arg.startsWith("tri:") ? arg.slice(4).split(",").map(Number) : null;
  times = await pg.evaluate((ids) => window.NUS.SHOTS.filter((s) => !ids || ids.includes(s.id)).flatMap((s) => [s.a / 30 + 0.35, (s.a + s.b) / 60, s.b / 30 - 0.35].map((x) => +x.toFixed(2))), ids); console.log("times", times.join(",")); }
if (!times.length) { const ids = arg.startsWith("ids:") ? arg.slice(4).split(",").map(Number) : null;
  times = await pg.evaluate((ids) => window.NUS.SHOTS.filter((s) => !ids || ids.includes(s.id)).map((s) => +(((s.a + s.b) / 2 + 3) / 30).toFixed(2)), ids); console.log("times", times.join(",")); }
for (const t of times) {
  await pg.evaluate((t) => { window.__timelines.world.seek(t, false); window.dispatchEvent(Object.assign(new Event("hf-seek"), { detail: { time: t } })); }, t);
  await pg.screenshot({ path: path.join(outDir, `t${t.toFixed(2).padStart(6, "0")}.png`) });
}
await b.close(); srv.close(); fs.unlinkSync(path.join(root, "dbg_tmp.html"));
console.log("done", times.length);
