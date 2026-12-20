// Coil fins: hundreds of thin plates standing one behind the other. Cut with a
// clipping plane like the other parts, every plate in the stack would be shaded
// for every pixel (a clipped material discards pixels, so the depth test cannot
// skip hidden ones), which made a single 2K frame take ~15 s in software.
// Instead each frame: plates wholly past the cut are left out, plates a
// horizontal cut crosses are shortened to the kept side, and the rest are drawn
// nearest first so the depth test drops what is hidden behind them.
import * as THREE from "three";

const tmpS = new THREE.Matrix4();
const tmpT = new THREE.Matrix4();

export class FinStack {
  // mesh: an InstancedMesh whose material has no clipping planes
  // matrices: one world matrix per plate (the mesh's parents sit at the origin)
  // plane: the clipping plane the rest of the unit is cut with
  constructor(mesh, matrices, plane) {
    this.mesh = mesh;
    this.plane = plane;
    mesh.geometry.computeBoundingBox();
    const bb = mesh.geometry.boundingBox;
    this.items = matrices.map((m) => {
      const corners = [];
      for (const x of [bb.min.x, bb.max.x]) for (const y of [bb.min.y, bb.max.y]) for (const z of [bb.min.z, bb.max.z]) corners.push(new THREE.Vector3(x, y, z).applyMatrix4(m));
      const centre = bb.getCenter(new THREE.Vector3()).applyMatrix4(m);
      const ys = corners.map((c) => c.y);
      return { m: m.clone(), corners, centre, ymin: Math.min(...ys), ymax: Math.max(...ys) };
    });
    this.kept = this.items.map(() => ({ m: new THREE.Matrix4(), d: 0 }));
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.count = matrices.length;
    mesh.computeBoundingSphere(); // over every plate, so it still holds when fewer are drawn
    mesh.computeBoundingBox();
  }

  update(camPos) {
    const p = this.plane;
    let n = 0;
    for (const it of this.items) {
      let lo = Infinity;
      let hi = -Infinity;
      for (const c of it.corners) {
        const d = p.distanceToPoint(c);
        if (d < lo) lo = d;
        if (d > hi) hi = d;
      }
      if (hi < 0) continue; // wholly past the cut
      const k = this.kept[n++];
      k.m.copy(it.m);
      if (lo < 0 && Math.abs(p.normal.y) > 0.99) {
        // a horizontal cut crosses the plate: scale it in y to end at the cut
        const yCut = -p.constant / p.normal.y;
        const below = p.normal.y < 0; // the kept side is below the cut
        const y0 = below ? it.ymin : Math.max(it.ymin, yCut);
        const y1 = below ? Math.min(it.ymax, yCut) : it.ymax;
        const s = Math.max(1e-4, (y1 - y0) / (it.ymax - it.ymin));
        k.m.premultiply(tmpT.makeTranslation(0, -it.ymin, 0));
        k.m.premultiply(tmpS.makeScale(1, s, 1));
        k.m.premultiply(tmpT.makeTranslation(0, y0, 0));
      }
      k.d = it.centre.distanceToSquared(camPos);
    }
    const order = this.kept.slice(0, n).sort((a, b) => a.d - b.d);
    order.forEach((k, i) => this.mesh.setMatrixAt(i, k.m));
    this.mesh.count = n;
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
