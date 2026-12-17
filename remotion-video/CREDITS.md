# Credits and licenses

## Caption text (paste into the post description)

> 3D models: KiCad Libraries (CC BY-SA 4.0) · HDRI: Poly Haven (CC0)

## 3D models

`public/models/phone_mainboard.glb` is assembled by `tools/build_mainboard.py`
from these KiCad 3D models (https://gitlab.com/kicad/libraries/kicad-packages3D),
licensed CC BY-SA 4.0 (see `public/models/KICAD_LICENSE.md`). Geometry and colors
are unchanged; only their positions on the board were chosen. The bare board slab
is the only part made in the script.

| Role on the board | KiCad model |
|---|---|
| SoC (flip-chip) | Package_BGA/FCPBGA-780_23x23mm_Layout28x28_P0.8mm |
| Memory (stacked on SoC) | Package_BGA/BGA-96_9.0x13.0mm_Layout2x3x16_P0.8mm |
| Storage | Package_BGA/TFBGA-216_13x13mm_Layout15x15_P0.8mm |
| Power management | Package_BGA/TFBGA-121_10x10mm_Layout11x11_P0.8mm |
| Modem | Package_BGA/TFBGA-100_8x8mm_Layout10x10_P0.8mm |
| RF front end / switch | Package_CSP/LFCSP-24-1EP_4x4mm, Package_CSP/LFCSP-16_3x3mm |
| SIM tray | Connector_Card/nanoSIM_Hinged_CUI_NSIM-2-C |
| USB-C | Connector_USB/USB_C_Receptacle_GCT_USB4105-xx-A_16P_TopMnt_Horizontal |
| Display connector | Connector_FFC-FPC/Hirose_FH12-24S-0.5SH_1x24-1MP_P0.50mm_Horizontal |
| Motion sensor | Package_LGA/Bosch_LGA-14_3x2.5mm_P0.5mm |
| Microphone | Sensor_Audio/Knowles_SPH0645LM4H-6_3.5x2.65mm |
| Crystals | Crystal/Crystal_SMD_2016-4Pin_2.0x1.6mm |
| Antenna connectors | Connector_Coaxial/U.FL_Hirose_U.FL-R-SMT-1_Vertical |
| Inductors | Inductor_SMD/L_Changjiang_FTC201610S, Inductor_SMD/L_0603_1608Metric |
| Capacitors / resistors | Capacitor_SMD/C_0201_0603Metric, C_0402_1005Metric, Resistor_SMD/R_0201_0603Metric |

## Lighting

- `public/hdri/studio_small_08_1k.hdr`: "Studio Small 08" by Sergej Majboroda,
  Poly Haven (https://polyhaven.com/a/studio_small_08), CC0.

## Fonts

- Inter and Space Grotesk, SIL Open Font License 1.1 (via Google Fonts).

## Voiceover

- `public/audio/voiceover.mp3`: supplied by the video owner (ElevenLabs).
