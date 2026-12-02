# Rakesh naming-ceremony invite: natural 3D + Admin parity (paste ONE phase at a time)

## Role
You are a senior real-time 3D artist and creative front-end engineer (Three.js, PBR lighting, mobile WebGL performance, cinematic camera). You are improving the existing site in `rakesh/` of this repo. Work only inside `rakesh/` unless a phase says otherwise. Commit after each phase on `main` (never on another branch); the owner runs `bash scripts/push-all.sh`.

## Non-negotiables (apply to every phase)
- **Content is frozen.** Do not change any wording, name, date, venue or number in `src/invite.config.ts` or the HTML in `src/main.ts`. Sunitha & Srihari, 10 Dec 2026, 4:00 PM, Ibrahimpatnam Village, Marikal Mandal, Narayanpet District. Never invent a phone number, map link or Telugu text; leave `TODO`.
- **Mobile first, 390 px phone is the reference.** Targets: 60 fps on a mid-range Android, never below 30. < 80 draw calls, < 150k triangles in view, instance everything that repeats.
- **3D is procedural code.** No GLTF, no new image files for the scene. (The existing `public/art/flowers.webp` corner flowers and `cradle.webp` bay art are removed from the scene in phase 4/5 if the 3D replaces them; do not add new raster art.)
- Keep working: text reveal, chapter snapping, swipe/drag, auto-advance, nav dots, `?nowebgl` CSS fallback, `prefers-reduced-motion`, `npm run build`, `npm run check`.
- After each phase: run `npm run build && npm run check`, take 390×844 screenshots of every chapter into `qa/`, look at them yourself, and list what still looks wrong. Do not move to the next phase with a failing build.

## What "clean, natural 3D" means here (the visual bar)
Think warm late-afternoon light in a South-Indian courtyard (mandapam). The eye should read **a real place**, not clay toys:
- Light has direction: a low warm sun, soft real shadows, cool blue-ish fill from the sky, bounce light from the floor. Highlights on brass/wood, soft sheen on cloth.
- Materials have micro-detail (procedural roughness/normal variation), not flat colour.
- Shapes have bevels, taper and asymmetry; nothing is a perfect sphere or box. Flowers and leaves are real petal/leaf shapes with jitter.
- Depth cues: atmospheric fog, layered foreground/mid/background, light shafts, drifting petals/dust, gentle depth-of-field feel from fog and bokeh sprites.
- Restraint: 1 hero object (the cradle), 3 supporting motifs (floral arch, diyas, mango-leaf toran), plenty of calm space. Subjects sit in the lower 55% of the frame; the upper 45% stays calm sky/haze for the text.
- Palette (keep from the current site): cream #fff1d9, marigold #f2a72c / #f3a481, sandstone #bc8060, brass #af7438, leaf green #748446, deep brown #34271f. Warm, soft, never neon or grey.

---

## PHASE 0: Read, baseline, write the audit (no feature changes)
1. Read `src/main.ts`, `src/world.ts`, `src/cradle.ts`, `src/garden.ts`, `src/styles.css`, `scripts/check.ts`, `invite.settings.json`, `vite.config.ts`. Also read, as reference for patterns to reuse: `../muskanone/src/settings.ts`, `../muskanone/src/music.ts`, `../muskanone/src/three/*.ts`, `../muskanone/PROMPT-3D-FLOW.md`, `../shared/autotest/index.ts`, `../NEW-INVITE-KIT.md`, `../admin/src/main.ts` (settings schema only).
2. Run `npm install && npm run build && npm run check`; record the baseline (bundle size, draw calls, triangles via `renderer.info`, fps from a 3 s probe at each chapter) in `rakesh/3D-AUDIT.md`.
3. In `3D-AUDIT.md` list, per chapter, what looks artificial and why (lighting, geometry, materials, composition, washed-out veil). Propose the target look in 10 lines. Do not code yet.
Done when: `3D-AUDIT.md` exists, baseline numbers recorded, build is green. STOP and report.

## PHASE 1: Platform parity: settings, music, Admin (do this before any 3D work)
Goal: the Admin site can list Rakesh and change its timings and music, exactly like the other invites.
1. Replace `invite.settings.json` with the full schema used by `../muskanone/invite.settings.json`:
   `autoAdvance, scratchDelayMs, startDelayMs, glideMs, defaultHoldMs, replayHeroHoldMs, pages[{id,label,holdMs}], music{enabled,file,title,volume,fadeInSec,startAtSec,loop}`.
   Pages must be the real ones: `welcome` ("Cover & cradle"), `family` ("Family invitation"), `event` ("Event details"), `closing` ("Closing message"). Keep today's holds (6800, 7800, 10000; closing 6000). `scratchDelayMs` and `replayHeroHoldMs` are unused here: keep them in the file because Admin edits them, and document "unused in Rakesh" in a comment in `settings.ts`.
2. Add `src/settings.ts` (copy the pattern: `InviteSettings` type, `SETTINGS`, `holdOf`). Make `main.ts` read every timing from it instead of hard-coded numbers or the raw JSON import.
3. Add `src/music.ts` from `../muskanone/src/music.ts` (keep the iOS silent-switch handling, fade-in via Web Audio gain, visibility pause/resume). Add the `.music` button styles from `../muskanone/src/styles.css`, restyled to this invite's palette (brass/cream), bottom-right, above the chapter nav, not overlapping "Event details". Add `ui.musicPlay/musicPause` strings to `invite.config.ts` ("Play music"/"Pause music"; these are aria-labels only). Start it inside the "Tap to open" click.
4. Music file: copy `../muskanone/public/music.mp3` to `public/music.mp3` as a **temporary placeholder** and set `music.title` to "Placeholder song (replace from Admin)". The owner will upload the real song from Admin. `audio.src` must use `import.meta.env.BASE_URL`, not a hard-coded `/`.
5. Register the invite in `../invites.json`: `{"folder":"rakesh","branch":"Rakesh","name":"Sunitha & Srihari · Naming ceremony (3D garden)","audience":"Family & friends","site":null}` and remove `"Rakesh"` from `extraBranches`. (`site:null` shows "No Netlify site yet" in Admin until the owner creates one.)
6. Add the phone tester hook the same way `../muskanone/src/main.ts` does (`TEST_MODE` constant in `invite.config.ts`, loaded only with `?test`). Add `rakesh` to `../scripts/pull-autotest.mjs` (commented out until a site exists). Update `../README.md` row for Rakesh. Keep `../netlify.toml` and `../scripts/netlify-ignore.sh` as they are (already mapped); change the toml comment from "local preview" to "naming ceremony (site name TODO)".
7. Extend `scripts/check.ts`: settings schema valid; every page id exists as a section; music file exists and is < 4 MB (Admin upload limit); `invites.json` contains `rakesh`.
Done when: build + check green; in a preview with `?test` the tester loads; music starts on tap with fade-in, pauses on tab hide, button toggles; Admin schema validated by a script that loads `invite.settings.json` and asserts every field Admin reads (`grep` `../admin/src/main.ts` for `settings.`/`music.` to build the list). Commit "Rakesh: settings, music and Admin parity". STOP and report.

## PHASE 2: 3D foundation: structure, quality tiers, clocks, fallback
1. Split `src/world.ts` into `src/three/`: `world.ts` (renderer, loop, `goTo`/`follow`/`open` API kept identical so `main.ts` keeps working), `quality.ts`, `stations.ts` (camera + palette per station), `sky.ts`, `materials.ts`, `cradle.ts`, `garden.ts`, `flowers.ts`, `particles.ts`, `lights.ts`. Move `texture()` into `materials.ts`.
2. Quality tiers `low | mid | high`, chosen by a 1 s frame-time probe after the tap plus `?q=low|mid|high`: DPR cap (1 / 1.5 / 2), antialias (high only), shadow map size (off / 1024 / 2048), particle counts (×0.5 / ×1 / ×1.5), post pass (high only). Log the chosen tier in `?test`.
3. `?video` support: all animation reads one injectable clock (`world.setClock(fn)`), no `performance.now()` inside the scene.
4. Pause the loop when the tab is hidden or the page isn't visible; handle context lost/restored; keep `?nowebgl` and a WebGL-failure fallback to the existing CSS background.
5. Renderer: `powerPreference:'high-performance'`, `SRGBColorSpace`, `ACESFilmicToneMapping`, `renderer.info` exposed on `window.__world` only when `?test`.
Done when: visuals are unchanged (this is a refactor), build/check green, tiers switch via `?q=`. STOP and report.

## PHASE 3: Light, sky, atmosphere (the biggest realism jump)
1. Environment lighting: render the procedural sky gradient (+ sun glow) into a `PMREMGenerator` environment once per station palette (or once, then tint) and set `scene.environment` with `environmentIntensity` ~0.6. No HDR files.
2. One `DirectionalLight` sun (warm, low angle from the left-back) with **real soft shadows** (PCFSoft, tight orthographic frustum that follows the camera target, bias tuned, mid/high tiers only). Hemisphere light reduced to a gentle fill (~0.6). Max 2 real lights + emissive diyas.
3. Sky shader: 3-stop gradient + sun disc + soft cloud bands from 2-octave noise + faint warm haze at the horizon; palette lerps along the journey (afternoon cream → golden → warm rose dusk).
4. Fog: `FogExp2`-like falloff tinted by the horizon colour; add 2-3 additive "light shaft" planes (cheap god rays) behind the arch, intensity tied to sun direction.
5. Soften the CSS veil: reduce `#app::before` so the 3D is visible (top ~28% only, max alpha .85), and add a per-chapter text-backing gradient *only if* a contrast check (≥ 4.5:1 for body text, measured in the check script on the screenshot) fails.
6. Optional on high tier: one full-screen pass (vignette + 4% grain + a slight warm grade). No bloom pass; use glow sprites.
Done when: same geometry now reads as lit by a real sun, with soft shadows under the cradle and pillars; fps held per tier (report numbers). STOP and report.

## PHASE 4: Hero object: the cradle (uyyala) and the baby bundle
1. Rebuild the cradle with believable craft, no sphere-blobs: bevelled `ExtrudeGeometry` frame, `LatheGeometry` turned posts and spindles with 24+ radial segments, a smoothly curved rocker with a proper cross-section, brass finials and caps (`MeshPhysicalMaterial`, metalness .85, roughness .35, clearcoat 0), polished wood using `MeshPhysicalMaterial` (clearcoat .25, roughness .5) with a procedural wood-grain **normal + roughness** map generated on a canvas.
2. Fabric: a subdivided, slightly puffy mattress and a soft cloth (cream, gold border embroidery drawn on a canvas texture) using `MeshPhysicalMaterial` with `sheen`. Gentle vertex wobble when the cradle rocks.
3. The baby: a **swaddled bundle** built from smooth geometry (soft rounded body, a small cap), cloth folds from a displacement noise; **no face and no 2D photo plane**. Behind a `SHOW_BABY_FACE = false` flag in `invite.config.ts` that, if true, adds a simple closed-eye sleeping face from geometry (not an image). Delete the use of `baby.webp`.
4. Garlands: real marigold flowers: each a ring of 10-14 curved petal quads (instanced) in 2 sizes + a green sepal; jitter, droop and a sagging catenary curve; strung on a thin twine tube. Mango leaves (long leaf shape with a centre vein, instanced) tied at the top rail. Replace the flat feather plane with a real peacock feather: a curved shaft (tube) + barbs as instanced thin quads + an eye drawn on a small canvas texture.
5. Gentle rocking: ±1.9° at ~0.55 Hz with damping, plus a soft hanging-cloth sway. Contact shadow under the rockers.
6. One cradle only: the closing scene reuses the same object (move the camera, don't clone) so the story is one place.
Done when: a 390 px close-up of the cradle looks crafted, not toy-like (self-review against the visual bar); triangles for the cradle < 25k. STOP and report.

## PHASE 5: The courtyard: arch, path, plants, diyas, details
1. Floral arch: replace sphere-clusters with an arch of real marigold/rose/jasmine flowers + leaves (instanced), built on a pointed-round arch frame (`ExtrudeGeometry`), with hanging strands that sway.
2. Mandapam: 4 carved pillars (lathe + extruded capitals), a low platform with a stepped base, a banana-plant pair and a mango-leaf toran across the top.
3. Floor: a stone path with irregular bevelled slabs (instanced, per-instance colour/scale jitter, procedural roughness map), grout lines, soft moss at the edges; rangoli (kolam) painted on a canvas texture on a decal plane in front of the cradle.
4. Plants: banana leaves (curved, vein-shaded), tulsi, hibiscus and jasmine shrubs as layered instanced leaf cards, wind sway in the vertex shader. Replace the sphere bushes entirely.
5. Diyas and brass kalash: 8-12 lit diyas (lathe, warm emissive flame + additive glow sprite + flicker), one brass kalash with mango leaves and a coconut at the side of the arch.
6. Background: layered soft silhouettes (distant trees, a small temple gopuram or house roofline) in 2-3 fog-faded layers so the horizon isn't empty.
7. Remove the corner-flower `img` overlays if the 3D now carries that role; otherwise keep them but make them lighter (lower opacity).
Done when: every chapter's backdrop reads as a real garden court with clear depth layers, within the draw-call/triangle budget (report `renderer.info`). STOP and report.

## PHASE 6: Camera choreography and chapter composition
Chapters are `welcome`, `family`, `event`, `closing`, plus the pre-tap cover. Give each a deliberate shot (rule of thirds, subject in the lower half, upper 45% calm):
- Cover (before tap): close, slightly low angle on the closed floral arch with the cradle small in the distance; curtains/leaf-curtain gather open on tap (1.45 s, cubic-bezier(.65,0,.35,1)).
- Welcome: slow dolly toward the cradle, shallow depth feel (fog), sun flare from the upper left.
- Family: 3/4 orbit +12° around the cradle, diyas lit, petals begin to drift.
- Event: pull back and rise to see the whole mandapam, arch and path, warm sunset.
- Closing: soft descent back to the cradle at golden hour; sparkles; the cradle rocks.
Use a `CatmullRomCurve3` for eye and look-at; ease between stations over `SETTINGS.glideMs` (same ease as the page snap); a ~3% dolly-in plus ±1.5° orbit while a page is held; reversible when swiping back. Keep `follow(progress)` driven by scroll position as now so manual drags still scrub the camera smoothly.
Done when: forward/back transitions are smooth at 60 fps with no pops, and text stays readable on every chapter. STOP and report.

## PHASE 7: Life and motion (subtle, never busy)
1. Petals: ≤ 60 marigold/rose petals as `Points` or instanced quads with a custom shader (tumble, sine drift), wrapped around the camera.
2. Dust motes in the light shafts (≤ 40), gold sparkles near the cradle at the closing (≤ 60).
3. Diya flicker, banana-leaf and toran sway, a soft bird silhouette crossing the sky once per ~25 s on mid/high.
4. Everything off or static in `prefers-reduced-motion`; halve counts on the low tier.
Done when: motion feels calm, fps unchanged within 5%. STOP and report.

## PHASE 8: Performance, fallbacks, accessibility
1. Measure per tier (low/mid/high) on a 4× CPU-throttled Chromium and, if the owner has a phone, via `?test`: fps, draw calls, triangles, JS heap, bundle size. Target: gzipped 3D JS < 250 KB (import only used Three.js modules, lazy-load after first paint as now).
2. Dispose geometries/materials/textures of anything not in use; reuse materials; share textures across instances.
3. Fallback with `?nowebgl`: CSS gradient sky per chapter, all text/CTAs usable.
4. Contrast ≥ 4.5:1 for body text, ≥ 3:1 for large text, verified on screenshots in `check.ts`.
5. Extend `check.ts`: no horizontal/vertical overflow at 360/390/430; WebGL canvas painted (non-blank, sampled pixels); tier switching works; music button present when enabled; Admin schema validation from phase 1 still passes.
Done when: all gates pass and the numbers are in `3D-AUDIT.md` ("after" next to the baseline). STOP and report.

## PHASE 9: Release assets
1. `?og` mode (or `scripts/og.ts`) that frames the cradle at 1200×630 with no UI and writes `public/og-image.png`; add `og:image` to `index.html` via the existing `%…%` placeholder mechanism (use a relative URL resolved at build).
2. `scripts/record.ts` for a 9:16 MP4 of the auto-play using the `?video` clock (copy the approach from `../muskanone/scripts`).
3. Update `../README.md` (Rakesh row, site name TODO) and write `rakesh/README.md` (how to run, `?test`, `?q=`, `?video`, `?og`, `?nowebgl`, how Admin changes music/timings).
4. `npm run build && npm run check` green. Commit "Rakesh: natural 3D, music and Admin parity". Do NOT push; the owner runs `bash scripts/push-all.sh`, creates the Netlify site on branch `Rakesh` (Base directory empty), and then tells you the site URL so you can fill `invites.json` `site`, `pull-autotest.mjs` and the README.
Done when: everything above exists and a final self-review of the 4 chapter screenshots is written in `3D-AUDIT.md`. STOP and report.

## Final checklist (the owner will verify)
- [ ] Chapters look like a real lit garden court, not clay/toy shapes
- [ ] Baby is a faceless swaddled bundle in 3D (no pasted photo)
- [ ] 60 fps mid tier on a mid-range Android; low tier never below 30
- [ ] Music plays on tap with a fade-in; Admin can replace the song and change timings, then deploy
- [ ] `?nowebgl`, reduced motion, `?q=`, `?test`, `?video`, `?og` all work
- [ ] No text/date/venue changed
