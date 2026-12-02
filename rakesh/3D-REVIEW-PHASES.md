# Rakesh 3D review and phase-wise changes

[PROMPT-PLACES.md](PROMPT-PLACES.md) supersedes the camera and set-dressing phases below.

Reviewed as a designer, at 390 × 844, WebGL on, `?q=high`. Screenshots are in `qa/review-designer/`. Frame names are given with each finding. The 360 px and no-WebGL captures did not save, so those are not reviewed here.

Reference: insMind "3D Invitation" page. It gives vocabulary, not specs: layered depth, camera motion, glow, floating details, a cinematic reveal, short high-contrast text with clear space, soft music. Camera paths and timings below are our own decisions.

## Headline problem

**Every page is the same place.** Welcome (`03-welcome.png`), Family (`05-family.png`) and Closing (`09-closing.png`) all frame the same pavilion, the same cradle and the same beam at the same height. The glide frames (`04-glide-welcome-family-*.png`) show the camera barely moving and the scene fading through haze, not travelling to a new place. Event (`07-event.png`) is the only real change of view.

The brief is: each page is a new place on one journey. Right now it is one room, with the camera nudged.

## Page-by-page findings

| Page | Frame | What is wrong |
|---|---|---|
| Cover | `01-cover.png` | The curtain is a flat beige sheet filling about 60 % of the frame, with no fold depth. The valance flowers are tiny and crowd "of our little prince" and the date. The date glow band sits right on the buttons. The floor is a hard brown tile grid with a dark stripe. Nothing in the 3D here reads as a place yet. |
| Cover opened | `02-cover-opened.png` | The scene appears, but the cream beam at y ≈ 310–345 cuts across the frame like a ceiling. The cradle is small and low. The baby has a cartoon face and reads as a toy. |
| Welcome | `03-welcome.png` | Same beam. The mango toran leaves are large, dark and flat next to pale flowers. The cradle sits low and is clipped by the music button. The top half is empty cream haze. |
| Family | `05-family.png` | Same shot as Welcome. The text block is good, but nothing in the scene says "family" or "courtyard". |
| Event | `07-event.png` | Best frame: the whole mandapam, path and kolam are visible. But the kolam is a flat white sticker on the stone. The diyas and kalash are too big for their distance. The floor is a repeating brown tile grid. Side foliage is flat cards. The pillars are plain cylinders. The cradle is small and loses its role as the hero. |
| Closing | `09-closing.png` | Repeats Welcome. A cream glow blob sits behind "With love" and reads as a smudge. No dusk or lantern payoff. |

Global issues across all pages:
- **Grain overlay:** a visible noise texture makes every surface look dirty, not soft.
- **One palette:** peach, cream and brown for every page. There is no time-of-day progression.
- **Haze:** heavy fog mutes depth, so layers don't separate.
- **UI overlap:** the right-edge chapter rail and the bottom-right music button sit on the scene.
- **Clay look:** wood, stone and leaves read as matte clay. There is little specular or sheen.

## Phase A: Four places on one journey (design only, no code)

Write a shot list before touching the scene. One path, the camera always moves forward along it.

1. **Cover, the gate:** closed leaf curtain at a village gate. A wide, low angle.
2. **Welcome, the threshold:** a carved doorway with a mango toran, a kolam at the feet, morning light. The cradle is visible small at the end of the path.
3. **Family, the courtyard:** a tulsi katta, a kalash, brass lamps and an elders' mat. Late morning. The cradle sits at mid-distance.
4. **Event, the mandapam:** a wide arrival shot, golden afternoon. Pillars, the path and the whole stage.
5. **Closing, dusk:** close on the cradle with diyas, drifting petals and the first lanterns.

Floating details per place (insMind vocabulary):
- Morning: petals and soft clouds
- Courtyard: ribbons and toran sway
- Mandapam: golden dust and glow
- Dusk: lanterns and first stars

## Phase B: Transitions between places

- Real dolly between places, about 15–25 m of travel, not an orbit. The camera should not be at the same pose for two pages.
- 1.0–1.2 s ease in and out, the same ease as the page snap.
- One motion cue per leg: foliage parallax, petals passing the lens, or a light shift.
- Cinematic reveal on arrival: the subject unveils as the text blurs in.
- Swipe back reverses the path.
- Verify with the 25 / 50 / 75 % glide frames. Each frame should show a different place, not a haze fade.

## Phase C: Per-place set dressing

- Remove the flat beam across the top of the frame.
- Layered foliage: leaves with depth and veins, not flat cards.
- Varied stone: edge breakup, moss in the joints, slight tone variation, no repeating grid.
- Carved pillars with capitals and bases.
- Kolam painted into the stone with a pressed-powder look, not a white sticker.
- Scale the diyas and kalash to their distance.

## Phase D: Hero cradle and baby

- Faceless swaddled bundle by default (`SHOW_BABY_FACE = false`). Keep a cartoon face only behind that flag.
- Warmer, lighter mango leaves so the toran does not dominate the frame.
- Keep the cradle clear of the chapter rail and the music button.
- Give the wood a light sheen (clearcoat, a subtle grain normal map) so it doesn't read as clay.

## Phase E: Light, colour and glow per page

- Time-of-day progression: morning → noon gold → late afternoon → dusk. Each page gets its own sky and light colour.
- Glow on diya flames and on the title, not on the whole frame.
- Replace the cream glow behind "With love" with a thin, even gradient that keeps contrast.
- Reduce grain to a subtle level, or remove it on the low tier.
- Pastel option for baby-event palettes: cream, peach, soft gold and sky blue.

## Phase F: UI over the 3D

- Move the chapter rail off the subject, or make it narrower and lower-contrast.
- Move the music button so it doesn't cover the cradle.
- Keep the lower 55 % of the frame for the scene and the upper 45 % for text.
- Text zone: a thin gradient only where contrast needs it.

## Phase G: Cover

- Curtain folds with depth and a shadowed valance.
- Move the date and buttons so they don't collide with the valance flowers.
- Replace the hard tile floor with the stone from Phase C.

## Phase H: QA gates

- `scripts/check.ts`: capture the 25 / 50 / 75 % transition frames. Fail if two pages share the same camera pose, or if two page frames are too similar.
- Contrast check on every page with the 3D on.
- Overlap check: the chapter rail and music button must not cover the cradle bounding box.
- Frame rate per tier on a real phone. The software-rendered numbers in `3D-AUDIT.md` are not valid for this.
- Re-run the 360 px and no-WebGL captures, which did not save this time.

## Suggested order

A → B → C → D → E → F → G → H. Phase B depends on A (the shot list defines the poses). Phase E can run in parallel with C and D.
