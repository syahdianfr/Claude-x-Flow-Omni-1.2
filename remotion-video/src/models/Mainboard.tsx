import { useLoader } from "@react-three/fiber";
import { useMemo } from "react";
import { staticFile } from "remotion";
import { Object3D } from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

export const MAINBOARD_URL = staticFile("models/phone_mainboard.glb");

/**
 * The KiCad-assembled L-shaped logic board (see CREDITS.md).
 * Units: 1 = 1 cm. The board is laid out in the phone's own coordinates
 * (origin = phone centre), lying in the XZ plane with components facing +Y.
 * `lift` raises named parts for an exploded view (0 = assembled).
 */
export const Mainboard: React.FC<{
  scale?: number;
  lift?: number;
  hide?: string[];
}> = ({ scale = 1, lift = 0, hide = [] }) => {
  const gltf = useLoader(GLTFLoader, MAINBOARD_URL);
  const scene = useMemo(() => gltf.scene.clone(true), [gltf]);
  const parts = useMemo(() => {
    const root = scene.getObjectByName("PhoneMainboard");
    return root ? [...root.children] : [];
  }, [scene]);
  // Exploded view: chips rise above the board, bigger chips higher.
  parts.forEach((p: Object3D) => {
    // KiCad space is Z-up: the board's thickness axis is the node's z.
    if (p.userData.baseZ === undefined) p.userData.baseZ = p.position.z;
    const isPcb = p.name.startsWith("PCB");
    const big = /SoC|Memory|Storage|PMIC|Modem|RF_Transceiver|WiFi_BT|UWB/.test(p.name);
    const mem = /Memory/.test(p.name) ? 1.6 : 1;
    p.position.z = p.userData.baseZ + (isPcb ? 0 : lift * (big ? 0.012 * mem : 0.004));
    p.visible = !hide.some((h) => p.name.startsWith(h));
  });
  return <primitive object={scene} scale={100 * scale} />;
};

/**
 * One KiCad part pulled out of the same board file, e.g. the SoC package or
 * a memory chip. Y-up, 1 = 1 cm, origin at the part's footprint centre.
 * `rise` lifts named sub-meshes (cm), `hide` hides them.
 */
export const KicadPart: React.FC<{
  name: string;
  p?: [number, number, number];
  rot?: [number, number, number];
  rise?: Record<string, number>;
  hide?: string[];
}> = ({ name, p, rot, rise = {}, hide = [] }) => {
  const gltf = useLoader(GLTFLoader, MAINBOARD_URL);
  const node = useMemo(() => {
    const n = gltf.scene.getObjectByName(name)!.clone(true);
    n.position.set(0, 0, 0);
    return n;
  }, [gltf, name]);
  node.children.forEach((c) => {
    if (c.userData.baseZ === undefined) c.userData.baseZ = c.position.z;
    const key = c.name.replace(name, "");
    c.position.z = c.userData.baseZ + (rise[key] ?? 0) / 100;
    c.visible = !hide.includes(key);
  });
  return (
    <group position={p} rotation={rot}>
      <primitive object={node} rotation={[-Math.PI / 2, 0, 0]} scale={100} />
    </group>
  );
};
