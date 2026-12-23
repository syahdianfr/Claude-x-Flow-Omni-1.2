// Tests the machine: do the cams really make the writing? Run: node tools/mechtest.mjs
//   pen    - the arm's joints, run forwards, must put the nib on the drawn path
//   wheels - every follower must touch the edge of its turned cam. Off the edge while the nib is
//            on the paper is an error in the writing; during a hop only the way through the air changes.
import { machineAt, camProfiles, solveArm, penOf } from "../assets/scene/mech.js";
import { penAt } from "../assets/scene/path.js";
import { SHAFT, ROLLER } from "../assets/scene/layout.js";

const mm = (v) => `${(v * 1000).toFixed(3)} mm`;
for (const program of ["hello", "ship"]) {
  const cams = camProfiles(program);
  let pen = 0;
  const off = { down: 0, up: 0 };
  for (let deg = 0; deg < 360; deg += 0.5) {
    const p = penAt(program, deg);
    const q = penOf(solveArm(p.x, p.y, p.z));
    const [x, y, z] = Array.isArray(q) ? q : [q.x, q.y, q.z];
    pen = Math.max(pen, Math.hypot(x - p.x, y - p.y, z - p.z));
    const { roller } = machineAt(program, deg);
    const c = Math.cos((deg * Math.PI) / 180);
    const s = Math.sin((deg * Math.PI) / 180);
    const when = p.lift < 0.0005 ? "down" : "up";
    for (const [k, edge] of Object.entries(cams)) {
      // the wheel's centre, seen from the turned cam, and its distance to the edge
      const [rx, ry] = [roller[k][0] - SHAFT.x, roller[k][1] - SHAFT.y];
      const [wx, wy] = [rx * c + ry * s, ry * c - rx * s];
      let near = Infinity;
      edge.forEach(([ax, ay], i) => {
        const [bx, by] = edge[(i + 1) % edge.length];
        const [ux, uy] = [bx - ax, by - ay];
        const t = Math.max(0, Math.min(1, ((wx - ax) * ux + (wy - ay) * uy) / (ux * ux + uy * uy || 1)));
        near = Math.min(near, Math.hypot(wx - ax - t * ux, wy - ay - t * uy));
      });
      off[when] = Math.max(off[when], Math.abs(near - ROLLER));
    }
  }
  const radii = Object.entries(cams).map(([k, e]) => `${k} ${[Math.min, Math.max].map((f) => (f(...e.map((q) => Math.hypot(...q))) * 1000).toFixed(1)).join("-")} mm`);
  console.log(`${program}: pen ${mm(pen)} off the path; wheels off their edges by at most ${mm(off.down)} with the nib down, ${mm(off.up)} in a hop; cam radii ${radii.join(", ")}`);
}
