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

## Final geometry and render profile

The production 3D chunk is 558,378 bytes minified and 144,365 bytes gzipped in `npm run profile`. The single cradle uses 24,732 triangles. The profile used Chromium with SwiftShader, a 390 × 844 viewport at device-pixel ratio 1, and 4× CPU throttling. Each chapter was sampled for three seconds. Draw calls and triangles include the configured shadow and post passes.

| Chapter | Baseline calls / triangles | Low calls / triangles | Mid calls / triangles | High calls / triangles |
|---|---:|---:|---:|---:|
| Welcome | 418 / 442,626 | 46 / 101,994 | 63 / 127,706 | 63 / 127,588 |
| Family | 280 / 387,566 | 47 / 102,786 | 64 / 128,498 | 69 / 128,512 |
| Event | 208 / 368,382 | 51 / 104,106 | 72 / 129,830 | 69 / 129,820 |
| Closing | 138 / 221,310 | 48 / 101,994 | 66 / 128,642 | 66 / 127,708 |

| Tier | Software FPS | Measured JavaScript heap |
|---|---:|---:|
| Low | 5–6 | 7.0–10.3 MiB |
| Mid | 4 | 7.2–10.6 MiB |
| High | 2 | 7.4–10.3 MiB |

The geometry, draw-call, and compressed-bundle limits pass. The software-rendered run fell below the 30–60 FPS target. A mid-range Android run is still needed to establish hardware frame rates. The baseline was measured without CPU throttling, so its FPS is recorded separately from the final profile. The raw report is `qa/performance.json`.

## Phone screenshot review

| Shot | What the 390 × 844 capture shows |
|---|---|
| Cover | Peach cloth folds, a floral entrance, and a clear date line over a localized light gradient. The closed curtain occupies most of the lower frame. |
| Welcome | The cradle is fully visible below the text, with a soft shadow under the rocker and a cream swaddle visible behind the front rail. Petals remain stylized at close range. |
| Family | The camera moves to a second side of the same cradle. The toran and layers of pillars establish depth while the blessings and family names sit above them. |
| Event | The raised view shows the stepped mandapam, stone path, lamps, and kolam. The broader shot deliberately makes the cradle smaller. |
| Closing | The camera returns to the cradle under warmer light. The closing line has its own faint backing so it stays legible over the changing sky. |

The Chrome test captures cover, welcome, family, event, and closing in 3D. It also checks the illustrated fallback at 360, 390, and 430 px, the word reveal, swipe and link navigation, and the reduced-motion flow. The local Admin test lists Rakesh, saves a timing draft, uploads MP3 bytes, and verifies the dry-run change list for the `Rakesh` branch.

The minimum screenshot contrast was 4.93:1 for body text and 5.54:1 for large text. The invitation names, date, time, venue, and closing copy match the baseline. The only new strings in `invite.config.ts` are the accessible music-control labels.

## Release

`public/og-image.png` contains a 1200 × 630 cradle view. The MP4 recorder advances the same camera and word reveal with a fixed clock, then adds the configured song with its start, volume, and fade settings. Local recordings are excluded from Git. Rakesh is registered in Admin with the temporary track and a pending Netlify site URL.

## Cradle visibility follow-up

The faceless swaddle in the original profile read as bedding in the phone view. The cradle now shows a sleeping baby with a modeled face and dark hair by default. The face is angled toward the guest and sits above the front garland. A follow-up Chromium capture at 390 × 844 measured 24,552 cradle triangles, within the original 25,000-triangle limit.

## Place-by-place journey

The camera now advances about 53–62 scene units per leg. It passes through the village gate, the family courtyard, and the mandapam before reaching the banyan pond. The road and distant tree line connect the places. Nearby scenery is drawn in groups with overlapping visibility ranges, and the sky and lighting change continuously along the route. The same cradle model appears at the mandapam and beside the pond. Its sleeping face stays enabled after the earlier visibility correction.

| View | What to check in `qa/places/` |
|---|---|
| Cover | Folded cloth and marigold valance sit below the opening copy and controls. |
| Welcome | A carved arch and mango leaves frame a receding lane. A small warm silhouette marks the ceremony in the distance. |
| Family | A solid plaster façade, paneled double door, shuttered windows and pitched tile roof identify the house. The tulsi planter sits off the entrance beside the courtyard kolam. |
| Event | The wide mandapam shot shows the carved platform, flowers, lamps and cradle. The lake and dusk lighting appear later. |
| Closing | Banyan branches, pond reflections, a distant shrine, floating lights and stars establish dusk. The nearer cradle keeps the baby readable. |

The checker captures the cover and all chapters, verifies that fixed controls stay above the scenery, and compares scene-only crops. It also captures 25%, 50%, and 75% spatial progress along each chapter glide in both directions. These frames check the route and distinct compositions. Live swipe, timing, crossfade, and the illustrated fallback are checked separately.

The chapter crops differed by 45.69–80.63 RGB points against the 15-point threshold. The minimum screenshot contrast was 5.56:1 for body text and 5.17:1 for large text. The sampled glides peaked at 63 draw calls and 89,370 triangles. On a 360 × 640 screen, the house sits beneath the Event Details button with the door, steps, and tulsi still in view.

Across all three quality tiers, the settled scenes peaked at 73 draw calls and 104,904 triangles. The cradle used 24,552 triangles and the scene module was 151,407 bytes compressed. The mid tier ran at 3–5 fps in Chromium with SwiftShader and 4× CPU throttling. The 60 fps target still needs verification on a physical mid-range Android phone.
