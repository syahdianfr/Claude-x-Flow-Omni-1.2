"""Assemble a phone-style mainboard from real KiCad 3D component models.

Usage:
  python3 tools/build_mainboard.py <dir with KiCad GLBs> public/models/phone_mainboard.glb

Inputs are KiCad packages3D STEP files (CC-BY-SA 4.0) converted 1:1 to GLB
with cascadio. Component geometry and colors are kept exactly as KiCad ships
them; only positions are chosen here. The bare board is the one object made
here (a plain rounded slab, 0.8 mm thick like a phone PCB).

Coordinates below are KiCad style: millimetres, board in the XY plane, Z up.
The output is rotated to glTF's Y-up and stored in metres.
"""

import math
import random
import sys
from pathlib import Path

import numpy as np
import trimesh
from shapely.geometry import box

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])

BOARD_W, BOARD_H, BOARD_T = 80.0, 46.0, 0.8
MM = 0.001

# name, KiCad model, x, y, rotation (deg), z offset (mm, on top of board)
PARTS = [
    ("SoC", "FCPBGA-780_23x23mm_Layout28x28_P0.8mm", -20, 3, 0, 0),
    ("Memory_A", "BGA-96_9.0x13.0mm_Layout2x3x16_P0.8mm", -25, 3, 0, 2.46),
    ("Memory_B", "BGA-96_9.0x13.0mm_Layout2x3x16_P0.8mm", -15, 3, 0, 2.46),
    ("Storage", "TFBGA-216_13x13mm_Layout15x15_P0.8mm", 2, 9, 0, 0),
    ("PMIC", "TFBGA-121_10x10mm_Layout11x11_P0.8mm", 1, -9.5, 0, 0),
    ("Modem", "TFBGA-100_8x8mm_Layout10x10_P0.8mm", 16, 10, 0, 0),
    ("RF_FrontEnd", "LFCSP-24-1EP_4x4mm_P0.5mm_EP2.3x2.3mm", 16, -2, 0, 0),
    ("RF_Switch", "LFCSP-16_3x3mm_P0.5mm", 22, -3, 0, 0),
    ("SIM_Tray", "nanoSIM_Hinged_CUI_NSIM-2-C", 31, 9, 0, 0),
    ("USB_C", "USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal", 30, -19.3, 0, 0),
    ("Display_Connector", "Hirose_FH12-24S-0.5SH_1x24-1MP_P0.50mm_Horizontal", 2, -18.5, 0, 0),
    ("IMU", "Bosch_LGA-14_3x2.5mm_P0.5mm", -36, -17, 0, 0),
    ("Microphone", "Knowles_SPH0645LM4H-6_3.5x2.65mm", 17, -18, 90, 0),
    ("Crystal_A", "Crystal_SMD_2016-4Pin_2.0x1.6mm", -8, -18, 0, 0),
    ("Crystal_B", "Crystal_SMD_2016-4Pin_2.0x1.6mm", 9, -2, 0, 0),
    ("Antenna_A", "U.FL_Hirose_U.FL-R-SMT-1_Vertical", 37.5, 20.5, 0, 0),
    ("Antenna_B", "U.FL_Hirose_U.FL-R-SMT-1_Vertical", -37.5, 20.5, 0, 0),
]
for i, y in enumerate([-12, -9, -6]):
    PARTS.append((f"PowerInductor_P{i}", "L_Changjiang_FTC201610S", 8.5, y, 90, 0))
for i, y in enumerate([-5, -2, 1, 4, 7]):
    PARTS.append((f"PowerInductor_S{i}", "L_Changjiang_FTC201610S", -36, y, 90, 0))
for i, x in enumerate([-28, -24, -12]):
    PARTS.append((f"Inductor_{i}", "L_0603_1608Metric", x, -11.5, 0, 0))

# Decoupling capacitors in rows along the SoC edges, as on real boards.
for i in range(18):
    x = -30 + i * 1.15
    PARTS.append((f"Cap_SoC_N{i}", "C_0201_0603Metric", x, 15.6, 0, 0))
    PARTS.append((f"Cap_SoC_S{i}", "C_0201_0603Metric", x, -9.6, 0, 0))

LIB = {}


def load(model):
    if model not in LIB:
        s = trimesh.load(SRC / f"{model}.glb")
        LIB[model] = [(s.graph[n][0], s.graph[n][1]) for n in s.graph.nodes_geometry], s
    return LIB[model]


def footprint(model, x, y, rot):
    _, s = load(model)
    (x0, y0, _), (x1, y1, _) = s.bounds / MM
    w, h = (x1 - x0, y1 - y0) if rot % 180 == 0 else (y1 - y0, x1 - x0)
    return box(x - w / 2, y - h / 2, x + w / 2, y + h / 2)


# Fill free board space with 0201/0402 passives (deterministic).
occupied = [footprint(m, x, y, r).buffer(0.35) for _, m, x, y, r, _ in PARTS]
rnd = random.Random(42)
passives = ["C_0201_0603Metric", "C_0402_1005Metric", "R_0201_0603Metric"]
count = 0
tries = 0
while count < 260 and tries < 40000:
    tries += 1
    m = passives[rnd.choice([0, 0, 0, 1, 1, 2])]
    x = rnd.uniform(-BOARD_W / 2 + 2, BOARD_W / 2 - 2)
    y = rnd.uniform(-BOARD_H / 2 + 2, BOARD_H / 2 - 2)
    r = rnd.choice([0, 90])
    fp = footprint(m, x, y, r)
    if any(fp.intersects(o) for o in occupied):
        continue
    occupied.append(fp.buffer(0.25))
    PARTS.append((f"Passive_{count:03d}", m, x, y, r, 0))
    count += 1

scene = trimesh.Scene()
root = "PhoneMainboard"
# glTF is Y-up: rotate KiCad's Z-up board by -90 degrees around X.
scene.graph.update(frame_from=scene.graph.base_frame, frame_to=root,
                   matrix=trimesh.transformations.rotation_matrix(-math.pi / 2, [1, 0, 0]))

# Bare PCB: rounded slab, top face at z = 0.
outline = box(-BOARD_W / 2, -BOARD_H / 2, BOARD_W / 2, BOARD_H / 2).buffer(-3).buffer(3)
pcb = trimesh.creation.extrude_polygon(outline, BOARD_T)
pcb.apply_translation([0, 0, -BOARD_T])
pcb.apply_scale(MM)
pcb.visual = trimesh.visual.TextureVisuals(
    material=trimesh.visual.material.PBRMaterial(
        name="pcb_soldermask", baseColorFactor=[10, 22, 26, 255],
        metallicFactor=0.0, roughnessFactor=0.45))
scene.add_geometry(pcb, geom_name="PCB", node_name="PCB", parent_node_name=root)

added = set()
for name, model, x, y, rot, z in PARTS:
    parts, _ = load(model)
    place = trimesh.transformations.translation_matrix([x * MM, y * MM, z * MM]) @ \
        trimesh.transformations.rotation_matrix(math.radians(rot), [0, 0, 1])
    scene.graph.update(frame_from=root, frame_to=name, matrix=place)
    for j, (local, gname) in enumerate(parts):
        key = f"{model}::{gname}"
        if key not in added:
            scene.geometry[key] = load(model)[1].geometry[gname]
            added.add(key)
        scene.graph.update(frame_from=name, frame_to=f"{name}__{j}", matrix=local, geometry=key)

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_bytes(trimesh.exchange.gltf.export_glb(scene))
print(f"parts={len(PARTS)} passives={count} faces={sum(scene.geometry[g].faces.shape[0] for g in scene.geometry)} "
      f"(unique) size={OUT.stat().st_size // 1024} kB extents(mm)={(scene.extents / MM).round(1)}")
