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
    if (p.userData.baseY === undefined) p.userData.baseY = p.position.y;
    const isPcb = p.name.startsWith("PCB");
    const big = /SoC|Memory|Storage|PMIC|Modem|RF_Transceiver|WiFi_BT|UWB/.test(p.name);
    const mem = /Memory/.test(p.name) ? 1.6 : 1;
    p.position.y = p.userData.baseY + (isPcb ? 0 : lift * (big ? 0.012 * mem : 0.004));
    p.visible = !hide.some((h) => p.name.startsWith(h));
  });
  return <primitive object={scene} scale={100 * scale} />;
};
