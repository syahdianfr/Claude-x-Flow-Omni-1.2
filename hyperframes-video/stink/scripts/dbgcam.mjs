// debug-camera variant of stills.mjs: node dbgcam.mjs <project> <outdir> "t|id|anchor:x,y,z|anchor:x,y,z|fov;..." (camera override)
// exact-frame stills harness (copy of the session tool): the real composition script (compositions/world.html) + the world bundle, at 720x1280,
// without the HyperFrames runtime. Usage: node shots.mjs <project> <outdir> t1,t2,...
import pw from "/opt/node-tools/node_modules/playwright/index.js"; const { chromium } = pw;
import http from "node:http"; import fs from "node:fs"; import path from "node:path";
const root = process.argv[2], outDir = process.argv[3], arg = process.argv[4];
const views = arg.split(";").map((v) => v.split("|")); let times = views.map((v) => +v[0]);
fs.mkdirSync(outDir, { recursive: true });
const comp = fs.readFileSync(path.join(root, "compositions/world.html"), "utf8");
const script = comp.split("<script>")[1].split("</script>")[0].replace("function camOf(id, f) {", "function camOf(id, f) { if (window.CAMO && window.CAMO[id]) return window.CAMO[id];");
const style = comp.split("<style>")[1].split("</style>")[0];
const html = `<html><head><style>body{margin:0;width:720px;height:1280px;overflow:hidden;position:relative}${style}</style></head><body>
<div id="root"><canvas id="world-gl" width="720" height="1280"></canvas><canvas id="world-over" width="720" height="1280"></canvas><div id="world-dim"></div><div id="world-flash"></div></div>
<script src="/assets/lib/gsap.min.js"></script><script src="/assets/js/world.js"></script><script>${script}</script></body></html>`;
fs.writeFileSync(path.join(root, "dbg_cam.html"), html);
const srv = http.createServer((q, r) => { const p = path.join(root, decodeURIComponent(q.url.split("?")[0])); if (!fs.existsSync(p)) { r.writeHead(404); return r.end(); } r.writeHead(200); fs.createReadStream(p).pipe(r); }).listen(8781);
const b = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] });
const pg = await b.newPage({ viewport: { width: 720, height: 1280 } });
pg.on("pageerror", (e) => console.log("ERR", e.message));
pg.on("console", (m) => { const s = m.text(); if (!/toNonIndexed|PCFSoft|GPU stall/.test(s)) console.log("PAGE", s); });
await pg.goto("http://localhost:8781/dbg_cam.html");
await pg.evaluate(() => window.__hf.buildReady.world);
for (const [i, v] of views.entries()) {
  const t = +v[0];
  await pg.evaluate(([t, v]) => { const A = window.NUS.A, P = (q) => { const [k, xyz] = q.split(":"); const o = A[k]; const d = xyz.split(",").map(Number); return [o[0] + d[0], o[1] + d[1], o[2] + d[2]]; };
    window.CAMO = { [+v[1]]: { pos: P(v[2]), look: P(v[3]), fov: +v[4], roll: 0 } };
    window.__timelines.world.seek(t, false); window.dispatchEvent(Object.assign(new Event("hf-seek"), { detail: { time: t } })); }, [t, v]);
  await pg.screenshot({ path: path.join(outDir, `v${i}.png`) });
}
await b.close(); srv.close(); fs.unlinkSync(path.join(root, "dbg_cam.html"));
console.log("done", times.length);
