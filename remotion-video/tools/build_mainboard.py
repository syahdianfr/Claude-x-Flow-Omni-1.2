"""Assemble a phone-style mainboard from real KiCad 3D component models.

Usage:
  python3 tools/build_mainboard.py <dir with KiCad GLBs> public/models/phone_mainboard.glb

Inputs are KiCad packages3D STEP files (CC-BY-SA 4.0) converted 1:1 to GLB
with cascadio. Component geometry and colors are kept exactly as KiCad ships
them; only positions are chosen here. The bare board is the one object made
here: a plain L-shaped slab, 0.8 mm thick like a phone PCB, shaped after the
logic board in the exploded-view reference image.

Coordinates below are KiCad style: millimetres, board in the XY plane, Z up.
The output is rotated to glTF's Y-up and stored in metres.
"""

import math
import random
import sys
from pathlib import Path

import numpy as np
import trimesh
from shapely.geometry import Point, box

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])

BOARD_T = 0.8
MM = 0.001

# L-shaped logic board like the user's exploded-view reference: a wide
# section across the top of the phone and a narrower strip running down the
# right side. Coordinates are the phone's own (origin = phone centre, phone
# is 78 x 163.4 mm), so the board drops into the phone without offsets.
TOP = (-30, 33, 29, 76)     # x0, y0, x1, y1 (mm)
STRIP = (0, -20, 29, 33)
BOARD = box(*TOP).union(box(*STRIP)).buffer(-2.5).buffer(2.5).buffer(1.5).buffer(-1.5)
# Plated mounting holes (part of the bare board, like the gold rings in the reference).
HOLES = [(-27, 73), (26, 73), (-27, 36), (26, -17), (3, -17)]
OUTLINE = BOARD

# name, KiCad model, x, y, rotation (deg), z offset (mm, on top of board)
PARTS = [
    # Right strip: the processor with stacked memory (package-on-package),
    # storage and power management below it.
    ("SoC", "FCPBGA-780_23x23mm_Layout28x28_P0.8mm", 14.5, 17, 0, 0),
    ("Memory_A", "BGA-96_9.0x13.0mm_Layout2x3x16_P0.8mm", 9.8, 17, 0, 2.46),
    ("Memory_B", "BGA-96_9.0x13.0mm_Layout2x3x16_P0.8mm", 19.2, 17, 0, 2.46),
    ("Storage", "TFBGA-216_13x13mm_Layout15x15_P0.8mm", 9.5, -8.5, 0, 0),
    ("PMIC", "TFBGA-121_10x10mm_Layout11x11_P0.8mm", 22.5, -8, 0, 0),
    ("Antenna_B", "U.FL_Hirose_U.FL-R-SMT-1_Vertical", 9, -17.5, 0, 0),
    ("Crystal_B", "Crystal_SMD_2016-4Pin_2.0x1.6mm", 13.5, -17.5, 0, 0),
    ("Microphone", "Knowles_SPH0645LM4H-6_3.5x2.65mm", 25.5, 1, 0, 0),
    # Top section: radios, connectors and sensors.
    ("Modem", "ublox_SARA_LGA-96", -18, 53, 0, 0),
    ("RF_Transceiver", "TFBGA-100_8x8mm_Layout10x10_P0.8mm", -1, 56, 0, 0),
    ("RF_FrontEnd", "LFCSP-24-1EP_4x4mm_P0.5mm_EP2.3x2.3mm", 7, 50, 0, 0),
    ("RF_Switch", "LFCSP-16_3x3mm_P0.5mm", 7, 44, 0, 0),
    ("WiFi_BT", "ST-SiP-LGA-86-11x7.3mm", 18, 62, 0, 0),
    ("UWB", "Taiyo-Yuden_EYSGJNZWY", 25.5, 47, 0, 0),
    ("SIM_Tray", "nanoSIM_Hinged_CUI_NSIM-2-C", 14.5, 43, 0, 0),
    ("Display_Connector", "Hirose_FH12-24S-0.5SH_1x24-1MP_P0.50mm_Horizontal", -6, 71.5, 0, 0),
    ("Antenna_A", "U.FL_Hirose_U.FL-R-SMT-1_Vertical", -21, 72.5, 0, 0),
    ("IMU", "Bosch_LGA-14_3x2.5mm_P0.5mm", -4, 41, 0, 0),
    ("Crystal_A", "Crystal_SMD_2016-4Pin_2.0x1.6mm", 0, 41, 0, 0),
]
for i, x in enumerate([5, 8.5, 12]):
    PARTS.append((f"PowerInductor_S{i}", "L_Changjiang_FTC201610S", x, 1, 0, 0))
for i, x in enumerate([17, 20, 23]):
    PARTS.append((f"PowerInductor_P{i}", "L_Changjiang_FTC201610S", x, -16.5, 0, 0))
for i, x in enumerate([16, 19.5]):
    PARTS.append((f"Inductor_{i}", "L_0603_1608Metric", x, 1, 0, 0))

# Decoupling capacitors in rows along the SoC edges, as on real boards.
for i in range(19):
    x = 4 + i * 1.15
    PARTS.append((f"Cap_SoC_N{i}", "C_0201_0603Metric", x, 30, 0, 0))
    PARTS.append((f"Cap_SoC_S{i}", "C_0201_0603Metric", x, 4, 0, 0))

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
while count < 300 and tries < 80000:
    tries += 1
    m = passives[rnd.choice([0, 0, 0, 1, 1, 2])]
    x = rnd.uniform(-30, 29)
    y = rnd.uniform(-20, 76)
    r = rnd.choice([0, 90])
    fp = footprint(m, x, y, r)
    if not OUTLINE.buffer(-1.2).contains(fp) or any(fp.distance(Point(hx, hy)) < 2.2 for hx, hy in HOLES) or any(fp.intersects(o) for o in occupied):
        continue
    occupied.append(fp.buffer(0.25))
    PARTS.append((f"Passive_{count:03d}", m, x, y, r, 0))
    count += 1

scene = trimesh.Scene()
root = "PhoneMainboard"
# glTF is Y-up: rotate KiCad's Z-up board by -90 degrees around X.
scene.graph.update(frame_from=scene.graph.base_frame, frame_to=root,
                   matrix=trimesh.transformations.rotation_matrix(-math.pi / 2, [1, 0, 0]))

# Bare PCB: L-shaped slab with plated mounting holes, top face at z = 0.
drilled = OUTLINE
for h in HOLES:
    drilled = drilled.difference(Point(h).buffer(0.9))
pcb = trimesh.creation.extrude_polygon(drilled, BOARD_T)
pcb.apply_translation([0, 0, -BOARD_T])
pcb.apply_scale(MM)
pcb.visual = trimesh.visual.TextureVisuals(
    material=trimesh.visual.material.PBRMaterial(
        name="pcb_soldermask", baseColorFactor=[3, 4, 4, 255],  # linear, ~#1c2121 in sRGB
        metallicFactor=0.0, roughnessFactor=0.5))
scene.add_geometry(pcb, geom_name="PCB", node_name="PCB", parent_node_name=root)
rings = None
for h in HOLES:
    ring = trimesh.creation.extrude_polygon(Point(h).buffer(1.7).difference(Point(h).buffer(0.9)), BOARD_T + 0.06)
    rings = ring if rings is None else trimesh.util.concatenate([rings, ring])
rings.apply_translation([0, 0, -BOARD_T - 0.03])
rings.apply_scale(MM)
rings.visual = trimesh.visual.TextureVisuals(
    material=trimesh.visual.material.PBRMaterial(
        name="pcb_gold_plating", baseColorFactor=[168, 102, 26, 255],  # linear gold
        metallicFactor=1.0, roughnessFactor=0.3))
scene.add_geometry(rings, geom_name="PCB_Holes", node_name="PCB_Holes", parent_node_name=root)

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
