# Rakesh 3D audit

## Phase 0 baseline

Commit `e87bd01`, Vite production build and phone browser checks passed. The 3D chunk was 522.69 kB minified and 133.81 kB gzipped. Measurements used 390 × 844 Chromium with SwiftShader at DPR 1. Each FPS measurement used a three-second animation-frame probe after opening the chapter. Calls and triangles are peak values during the probe. Software WebGL numbers describe this QA environment. Android frame rates require a real device.

| Chapter | FPS | Draw calls | Triangles | Visual finding |
|---|---:|---:|---:|---|
| Welcome | 3 | 418 | 442,626 | Flat lighting and identical flower forms flatten the wood relief. The baby is a single image plane. |
| Family | 3 | 280 | 387,566 | Identical round foliage, repetitive paving and a broad cream wash obscure the garden's depth. |
| Event | 3 | 208 | 368,382 | The stage looks empty and ungrounded. Repeated lamp and arch shapes do little to identify the space. |
| Closing | 4 | 138 | 221,310 | A second cradle duplicates the welcome composition. The background reads as a flat hillside. |

The baseline screenshots are in `qa/baseline-*.png`.

## Visual direction

1. Establish one courtyard with stone, warm sandstone and leaf-green planting.
2. Give the light a clear direction and use blue sky fill.
3. Ground objects with soft shadows and warm bounce.
4. Model one carved cradle and use it in three shots.
5. Fold the swaddle around a sleeping bundle and reserve a face for the optional setting.
6. Use thin marigold petals and veined leaves at close range.
7. Put a kolam and low brass lamps on the approach.
8. Layer the portico, arch and a distant roofline in mist.
9. Keep the upper frame readable with a small sky veil.
10. Reserve drifting petals, dust and glints for the chapters that need them.
