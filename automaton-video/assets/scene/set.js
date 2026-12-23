// What stands round the machine: a round table, candles, old books and a
// pocket watch (all Poly Haven, CC0), in the hall of the HDRI.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { TABLE_Y } from "./layout.js";

export async function buildSet(scene, lib) {
  const group = new THREE.Group();
  group.name = "set";
  scene.add(group);
  const loader = new GLTFLoader();
  const load = (id) => loader.loadAsync(`assets/models/${id}/${id}_1k.gltf`).then((g) => g.scene);
  const [table, candles, books, watch] = await Promise.all(["round_wooden_table_01", "brass_candleholders", "book_encyclopedia_set_01", "vintage_pocket_watch"].map(load));
  let n = 0;
  const flames = [];
  const dress = (root, env = 0.8) => {
    root.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.receiveShadow = true;
      const src = o.material;
      const flame = /flame/i.test(src.name);
      const key = `set:${src.name || n++}`;
      if (flame) {
        o.castShadow = false;
        o.material = new THREE.MeshBasicMaterial({ map: src.map, color: new THREE.Color(3.2, 2.1, 1.1), toneMapped: true });
        o.visible = lib.pbr;
        flames.push(o);
        return;
      }
      o.material = lib.make(key, { flat: "#8a6a48", color: "#ffffff", rough: 1, metal: src.metalnessMap ? 1 : 0, env, ...(lib.usesMaps ? { map: src.map, normalMap: src.normalMap, roughnessMap: src.roughnessMap } : {}) });
      if (lib.pbr && src.metalnessMap) o.material.metalnessMap = src.metalnessMap;
      if (/glass/i.test(src.name)) Object.assign(o.material, { transparent: true, opacity: 0.18, depthWrite: false, roughness: 0.03 });
    });
    return root;
  };
  // the table's top is 1.004 m high: put it under the case
  dress(table);
  table.position.set(0.02, TABLE_Y - 1.004, -0.06);
  group.add(table);

  const pick = (root, name) => {
    const o = root.getObjectByName(name);
    const g = new THREE.Group();
    const c = o.clone();
    c.position.set(0, 0, 0);
    g.add(c);
    return g;
  };
  dress(candles, 1);
  const put = (o, x, z, turn, s = 1) => {
    o.position.set(x, TABLE_Y, z);
    o.rotation.y = turn;
    o.scale.setScalar(s);
    group.add(o);
    return o;
  };
  put(pick(candles, "brass_candleholder_02"), 0.12, -0.36, 0.3, 1.25);
  put(pick(candles, "brass_candleholder_01"), -0.36, -0.2, 0, 1.0);

  dress(books, 0.6);
  // a small stack, spines to the viewer
  const stack = [["book01", 0.05], ["book05", -0.12], ["book09", 0.09]];
  let y = TABLE_Y;
  for (const [id, turn] of stack) {
    const b = pick(books, `book_encyclopedia_set_01_${id}`);
    const box = new THREE.Box3().setFromObject(b);
    const thick = box.max.x - box.min.x;
    const g = new THREE.Group();
    b.rotation.z = Math.PI / 2; // lie it on its side
    b.position.set(0.118, thick / 2, 0.08);
    g.add(b);
    g.position.set(0.44, y, -0.14);
    g.rotation.y = turn - 0.25;
    group.add(g);
    y += thick + 0.0006;
  }
  dress(watch, 1);
  watch.rotation.set(-Math.PI / 2, 0, 0.5);
  watch.position.set(-0.3, TABLE_Y + 0.0069, 0.19);
  group.add(watch);
  return { group, flames, floor: TABLE_Y - 1.004, watch };
}
