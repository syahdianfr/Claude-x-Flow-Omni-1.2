import { useLayoutEffect, useMemo, useRef } from "react";
import { Color, InstancedMesh, MeshBasicMaterial, MeshStandardMaterial, Object3D } from "three";
import { rbox } from "../factory/kit";
import { seeded } from "../lib/anim";

type V3 = [number, number, number];

const LAYER_COLORS = ["#f59e0b", "#5eead4", "#f9a8d4", "#a78bfa", "#60a5fa", "#fcd34d", "#86efac", "#fb923c"];

/**
 * Cross-section block of a chip being built: the first layer is carved into
 * strips (carve 0..1), then layers drop in one after another
 * (layers = how many have landed, fractional = one falling).
 */
export const LayerStack: React.FC<{ carve: number; layers: number; beam: number }> = ({ carve, layers, beam }) => {
  const N = 7;
  const sw = 0.07;
  const gap = 0.045;
  const h0 = 0.07;
  const W = 0.8;
  const top0 = 0.3 + h0;
  const mats = useMemo(
    () => ({
      base: new MeshStandardMaterial({ color: "#7c86a0", roughness: 0.55 }),
      blue: new MeshStandardMaterial({ color: "#60a5fa", roughness: 0.45 }),
      beam: new MeshStandardMaterial({ color: "#e9d5ff", emissive: "#b46cff", emissiveIntensity: 4, roughness: 0.4 }),
      layer: LAYER_COLORS.map((c) => new MeshStandardMaterial({ color: c, roughness: 0.45 })),
    }),
    [],
  );
  const thick = (k: number) => (k % 2 === 0 ? 0.03 : 0.036);
  const restY = (k: number) => {
    let y = top0;
    for (let j = 0; j < k; j++) y += thick(j);
    return y;
  };
  const shown = Math.ceil(layers);
  return (
    <group>
      <mesh geometry={rbox(W, 0.3, W, 0.02)} position={[0, 0.15, 0]} material={mats.base} />
      {/* first device layer, carved into strips */}
      {Array.from({ length: N }, (_, i) => {
        const x = -W / 2 + sw / 2 + i * (sw + gap) + 0.02;
        return <mesh key={`s${i}`} geometry={rbox(sw, h0, W, 0.008)} position={[x, 0.3 + h0 / 2, 0]} material={mats.blue} />;
      })}
      {Array.from({ length: N - 1 }, (_, i) => {
        const x = -W / 2 + sw + gap / 2 + i * (sw + gap) + 0.02;
        const hh = Math.max(0.0005, h0 * (1 - carve));
        return (
          <group key={`g${i}`}>
            <mesh position={[x, 0.3 + hh / 2, 0]} material={mats.blue}>
              <boxGeometry args={[gap, hh, W - 0.016]} />
            </mesh>
            {beam > 0 ? (
              <mesh position={[x, 0.3 + hh + 0.4, 0.25]} material={mats.beam} scale={[1, beam, 1]}>
                <cylinderGeometry args={[0.008, 0.008, 0.8, 8]} />
              </mesh>
            ) : null}
          </group>
        );
      })}
      {/* stacked layers dropping in */}
      {Array.from({ length: shown }, (_, k) => {
        const p = Math.min(1, Math.max(0, layers - k));
        const fall = 1 - p;
        const y = restY(k) + thick(k) / 2 + fall * fall * 0.6;
        const squash = p >= 1 ? 1 : 1;
        const striped = k % 2 === 1;
        const m = mats.layer[k % mats.layer.length];
        if (!striped) {
          return <mesh key={k} geometry={rbox(W, thick(k), W, 0.006)} position={[0, y, 0]} scale={[1, squash, 1]} material={m} />;
        }
        const along = k % 4 === 1;
        return (
          <group key={k} position={[0, y, 0]} rotation={[0, along ? 0 : Math.PI / 2, 0]}>
            {Array.from({ length: 9 }, (_, j) => (
              <mesh key={j} geometry={rbox(0.065, thick(k), W, 0.006)} position={[-W / 2 + 0.045 + j * 0.0888, 0, 0]} material={m} />
            ))}
          </group>
        );
      })}
    </group>
  );
};

/**
 * "Billions of tiny switches stacked like a city": rows of FinFETs (blue
 * fins under gates) at street level whose gates blink as they switch, with
 * copper vias and metal wiring rising in tiers like towers and skybridges.
 */
export const ChipCity: React.FC<{ t: number; n?: number }> = ({ t, n = 16 }) => {
  const P = 0.5; // block pitch
  const fins = useRef<InstancedMesh>(null);
  const gates = useRef<InstancedMesh>(null);
  const towers = useRef<InstancedMesh>(null);
  const bridges = useRef<InstancedMesh>(null);
  const plan = useMemo(() => {
    const rnd = seeded(77);
    const fin: { p: V3; s: V3 }[] = [];
    const gate: { p: V3; s: V3; ph: number }[] = [];
    const tower: { p: V3; s: V3; c: string }[] = [];
    const bridge: { p: V3; s: V3 }[] = [];
    const towerCols = ["#d98a52", "#c9824e", "#e2a06b", "#b9774a"];
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const cx = (i - n / 2 + 0.5) * P;
        const cz = (j - n / 2 + 0.5) * P;
        // street level transistor: three fins, two gates across them
        for (let k = -1; k <= 1; k++) fin.push({ p: [cx + k * 0.09, 0.05, cz], s: [0.035, 0.1, 0.36] });
        for (const gz of [-0.08, 0.08]) gate.push({ p: [cx, 0.08, cz + gz], s: [0.32, 0.12, 0.05], ph: rnd() });
        // copper vias and metal tiers rising on some blocks
        if (rnd() < 0.6) {
          const tiers = 1 + Math.floor(rnd() * rnd() * 8);
          let y = 0.14;
          for (let k = 0; k < tiers; k++) {
            const w = 0.2 - k * 0.012;
            const hh = 0.12 + rnd() * 0.12;
            // a thin via, then a wider metal pad on top: reads as a tiered tower
            tower.push({ p: [cx, y + hh / 2, cz], s: [w * 0.45, hh, w * 0.45], c: towerCols[0] });
            tower.push({ p: [cx, y + hh - 0.015, cz], s: [w, 0.03, w], c: towerCols[1 + Math.floor(rnd() * 3)] });
            y += hh;
          }
        }
        // metal lines (skybridges) along X and along Z
        if (rnd() < 0.3) bridge.push({ p: [cx + P / 2, 0.2 + Math.floor(rnd() * 4) * 0.1, cz + (rnd() - 0.5) * 0.2], s: [P * (1 + Math.floor(rnd() * 3)), 0.03, 0.04] });
        if (rnd() < 0.3) bridge.push({ p: [cx + (rnd() - 0.5) * 0.2, 0.25 + Math.floor(rnd() * 3) * 0.1, cz + P / 2], s: [0.04, 0.03, P * (1 + Math.floor(rnd() * 3))] });
      }
    }
    return { fin, gate, tower, bridge };
  }, [n]);

  useLayoutEffect(() => {
    const o = new Object3D();
    const col = new Color();
    const fill = (ref: React.RefObject<InstancedMesh | null>, list: { p: V3; s: V3; c?: string }[]) => {
      const m = ref.current;
      if (!m) return;
      list.forEach((it, i) => {
        o.position.set(...it.p);
        o.scale.set(...it.s);
        o.updateMatrix();
        m.setMatrixAt(i, o.matrix);
        if (it.c) m.setColorAt(i, col.set(it.c));
      });
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    };
    fill(fins, plan.fin);
    fill(gates, plan.gate);
    fill(towers, plan.tower);
    fill(bridges, plan.bridge);
  }, [plan]);

  // the switches: each gate flips on (glowing) and off on its own rhythm
  useLayoutEffect(() => {
    const m = gates.current;
    if (!m) return;
    const col = new Color();
    plan.gate.forEach((g, i) => {
      const on = Math.sin(t * 7 + g.ph * 60) > 0.2;
      m.setColorAt(i, on ? col.set("#ffc27a").multiplyScalar(1.45) : col.set("#b4532a"));
    });
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  });

  const mats = useMemo(
    () => ({
      fin: new MeshStandardMaterial({ color: "#7cc4ff", roughness: 0.4 }),
      gate: new MeshBasicMaterial(),
      tower: new MeshStandardMaterial({ roughness: 0.4, metalness: 0.45 }),
      bridge: new MeshStandardMaterial({ color: "#e2a06b", roughness: 0.35, metalness: 0.5 }),
    }),
    [],
  );
  return (
    <group>
      <mesh position={[0, -0.02, 0]}>
        <boxGeometry args={[n * P + 0.4, 0.04, n * P + 0.4]} />
        <meshStandardMaterial color="#56607a" roughness={0.7} />
      </mesh>
      <instancedMesh ref={fins} args={[rbox(1, 1, 1, 0.12), mats.fin, plan.fin.length]} />
      <instancedMesh ref={gates} args={[rbox(1, 1, 1, 0.12), mats.gate, plan.gate.length]} />
      <instancedMesh ref={towers} args={[rbox(1, 1, 1, 0.08), mats.tower, plan.tower.length]} />
      <instancedMesh ref={bridges} args={[rbox(1, 1, 1, 0.2), mats.bridge, plan.bridge.length]} />
    </group>
  );
};
