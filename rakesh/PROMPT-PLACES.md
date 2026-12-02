# Rakesh: move place by place (like Muskanone) - paste ONE phase at a time

## Role
You are a senior creative front-end engineer and 3D set designer (Three.js, mobile WebGL). Work only in `rakesh/` (plus `../muskanone/src/three/` as read-only reference). Commit each phase on `main`; the owner runs `bash scripts/push-all.sh`.

## Problem
Every page of Rakesh is the same pavilion: Welcome, Family and Closing frame the same cradle from nearly the same spot (stations in `src/three/stations.ts` are within ~3 units of `CRADLE_Z`). The camera orbits one room. **Each page must be a different place, reached by travelling forward along one path**, exactly like `../muskanone` (read `../muskanone/src/three/stations.ts` and `world.ts` first, especially `beginZone`, the zone visibility line `z.group.visible = cp >= z.from && cp <= z.to`, `paletteAt`, `camPath`/`lookPath`, and the horizon layer).

## Non-negotiables
- Content frozen: no text, name, date, venue changes (`src/invite.config.ts`, HTML in `src/main.ts`).
- Keep the public API used by `main.ts`: `follow(progress, jump, hold)`, `open(animate)`, `close()`, `setClock`, `info()`. Progress `0` = cover, `1..4` = welcome, family, event, closing (same as today).
- Keep: settings/music/Admin parity, tiers (`?q=`), `?video`, `?og`, `?nowebgl`, reduced motion, `npm run build && npm run check`.
- Procedural only (no GLTF, no new image files). Budget per page: < 80 draw calls, < 150k triangles, 60 fps mid-range Android. Subjects in the lower 55 % of the frame; the upper 45 % stays calm sky for text.
- Faceless swaddled baby (keep `SHOW_BABY_FACE=false`).
- After each phase: build + check, 390x844 screenshots into `qa/places/`, self-review, list what is still wrong. Stop and report.

## The journey (one path along −z, ~45–60 units between places)
| Station | Page | Place | Hero | Light / sky | Floating details |
|---|---|---|---|---|---|
| 0 | Cover | Closed leaf-curtain / gate door at the village edge | curtain + valance of marigold and mango leaves | soft pre-dawn cream | few drifting petals |
| 1 | Welcome | **Village gate (kamaan)** at the start of a mango-grove lane: carved stone gate, mango toran, kolam, lane of banana plants and coconut palms leading away; the mandapam and cradle are only a faint warm glow far down the lane in mist (horizon layer) | gate + toran | morning, low pink-gold sun, mist | petals, soft clouds, birds |
| 2 | Family | **House courtyard (angan)**: whitewashed verandah with carved wooden pillars, tulsi katta (tulsi planter), brass kalash with mango leaves, big kolam, elders' mat and brass lamps, hanging swing lamp | tulsi katta + verandah | late morning, bright, warm shadows | ribbons/toran sway, dust motes in sun shafts |
| 3 | Event | **The mandapam**: wide arrival: floral marigold arch, 4 carved pillars, stepped platform, the cradle with the swaddled baby, lit diyas along a petal path | cradle on the platform | golden afternoon, long shadows | golden dust, petals, glow on diyas |
| 4 | Closing | **Banyan tree by the village pond at dusk**: the cradle hangs/rests under a big banyan, lotus pond with floating diyas, a small shrine across the water, strings of lanterns | cradle close, soft glow | dusk: blue top, rose horizon, first stars | floating lanterns, fireflies, stars |

Camera: always moves **forward** along `CatmullRomCurve3` (centripetal, as Muskanone). Never reuse a pose. Reverse when swiping back.

## PHASE 1: Layout, palettes and camera path (no new art yet)
1. Rewrite `src/three/stations.ts` in Muskanone's shape: `Palette` (top, mid, horizon, sun, sunY, hemiSky, hemiGround, hemi, light, lightI, fogNear, fogFar, stars, clouds), `STATIONS` with `name`, `cam`, `look`, `palette`, `camPath`, `lookPath`, `paletteAt()`, `newPalette()`. Keep Rakesh's `drop` (view offset) as an extra per-station field.
2. Place stations at z ≈ 0, −45, −100, −155, −215 (cover, gate, courtyard, mandapam, banyan). Keep the camera at eye height ~1.6–2.6 m, looking slightly up, subjects low in frame.
3. Palettes: pre-dawn cream → morning pink-gold → bright late-morning → golden afternoon → dusk blue/rose with stars (use Muskanone's `valima`/`closing` palettes as a starting point, warmer).
4. `world.ts`: drive sky, fog, hemisphere and sun from `paletteAt(position)` instead of the single sky/mist/sun triple.
5. Temporary placeholder box + label per place so the travel can be checked. Screenshot the four stations and the 25/50/75 % glide frames: each must show a different box/place.
Done when: forward travel is smooth, palette changes per place, build/check green. STOP and report.

## PHASE 2: Zones (only build what's near)
1. Copy Muskanone's zone pattern: `beginZone(from,to)`, one `Group` per place, visibility `cp >= from && cp <= to` with ±1 station margin, so a later place never shows through the fog of an earlier one and draw calls stay low.
2. Shared always-on parts: sky dome, ground (a long strip with the stone lane), the **horizon layer** that follows the camera (distant coconut palms/trees line, low hills, a faint temple gopuram silhouette, soft clouds). Reuse `src/three/sky.ts`; add the horizon layer in a new `src/three/horizon.ts` modelled on Muskanone's.
3. Move `createGarden` into per-place builders: `places/gate.ts`, `places/courtyard.ts`, `places/mandapam.ts`, `places/banyan.ts` (+ `places/curtain.ts` for the cover). Keep shared helpers in `materials.ts` / `flowers.ts`.
Done when: each place builds only its own group; `renderer.info` per station is < 80 calls; no pop-in visible in glide frames. STOP and report.

## PHASE 3: Build the places, one at a time (screenshot after each)
- **3a Gate (Welcome):** carved sandstone gate with a pointed arch and a mango + marigold toran across the top; kolam on the threshold; the lane receding between banana plants and coconut palms; a faint glowing mandapam on the horizon. Morning mist and sun shafts.
- **3b Courtyard (Family):** whitewashed verandah with 4 carved wooden pillars and a tiled roof edge; tulsi katta with a tulsi plant; brass kalash; kolam; mat with a brass lamp; hanging swing lamp; clay pots; a jasmine creeper. Warm, bright, dust motes.
- **3c Mandapam (Event):** reuse the current mandapam, arch, path, diyas, kolam and the existing cradle, but scaled and composed as a wide arrival shot; remove the flat roof beam; carved pillars with capitals; marigold arch built from real flower instances (see `flowers.ts`).
- **3d Banyan (Closing):** a big banyan (twisted trunk tube, aerial roots, layered leaf cards), the cradle moved under it (reuse the cradle code: do not duplicate geometry, instance or clone sparingly), a lotus pond (simple water shader, floating diyas), small shrine across the water, strings of lanterns. Dusk light, stars on.
- **3e Cover:** leaf-curtain / door with real folds and a shadowed valance, clear space for text; opens into the Gate on tap (keep the existing 1.45 s open).
Rules for every place: 3–4 depth layers (foreground petals/leaves, subject, mid set, distant sky); nothing built from plain spheres or boxes; materials with roughness maps; no repeating tile grid; stone with edge breakup and moss.
Done when: each place reads clearly in its own screenshot and no two pages look alike. STOP after each sub-step.

## PHASE 4: Travel feel (the "moving to the next place" moment)
1. Each leg is a real dolly of 40–60 units over `SETTINGS.glideMs` (use the same ease as the page snap), with parallax from foreground foliage.
2. One motion cue per leg: petals streaming past the lens (Gate→Courtyard), a light shift to gold (Courtyard→Mandapam), lanterns rising and stars fading in (Mandapam→Banyan).
3. Cinematic reveal on arrival: the place's hero rises/unveils (toran unfurls, tulsi glows, cradle lights up) as the text blur-fades in.
4. Hold drift: ~3 % dolly-in + ±1.5° orbit while a page is held. Reduced motion: crossfade between places, no travel.
5. Auto-advance timings still come from `invite.settings.json`; make sure the glide never outlasts a page hold.
Done when: 25/50/75 % frames of each leg show the place changing, not a haze fade. STOP and report.

## PHASE 5: Light, glow and floating details
Per-place palette from the table; glow sprites on diyas and lanterns (no bloom pass); fireflies/stars at dusk; light shafts at the gate and courtyard; soft clouds; tone down grain (low tier: off). Floating details per place as in the table, counts halved on the low tier.

## PHASE 6: UI over the 3D
Move or lighten the right-edge chapter rail and the music button so they never cover the hero object; keep a thin text-backing gradient only where contrast fails; remove the cream glow blob behind "With love".

## PHASE 7: QA gates and release
1. `scripts/check.ts`: capture the 25/50/75 % frames of every leg; fail if two page frames are near-identical or two stations share a camera pose; contrast ≥ 4.5:1; hero not overlapped by the rail/music button; draw calls < 80 per page.
2. Re-run 360x640 and `?nowebgl` shots (not captured last time).
3. Update `3D-AUDIT.md`, `README.md`, the Rakesh row in `../README.md`; refresh `public/og-image.png` from the Mandapam shot; re-record the MP4.
4. Commit "Rakesh: place-wise journey". Do not push; the owner pushes.

## Final checklist
- [ ] Welcome, Family, Event, Closing are four clearly different places
- [ ] Camera travels forward between them; swipe back reverses
- [ ] Each place has its own light/sky palette, dusk with stars at the end
- [ ] Cradle is the hero at Event and Closing; Welcome shows only a far glow
- [ ] 60 fps mid tier; < 80 draw calls per page; fallback and reduced motion work
- [ ] No text, date or venue changed
