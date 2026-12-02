# Grandparents "welcome" clip: Gemini prompts

Photo: grandpa and grandma on the sofa (the one with purple and white drapes).
Idea: they are the elders of the house, welcoming every guest to the naming ceremony, in traditional dress, at a festive house entrance.
Result: one 8-second vertical 9:16 clip, no speech. Use it as the **first clip** of the family video.

## Step 0: edit the photo (Gemini, "Create image" / edit, upload the photo)

Pick ONE framing. Option A is safest for faces. Option B looks most welcoming.

### Option A: keep them seated (safest)
> Edit this photo into a vertical 9:16 portrait. Keep the man and the woman exactly as they are: the same faces, the same ages, skin tone, hair, moustache and the woman's bindi and black bead necklace. Keep them seated side by side as in the photo. Change their clothes: the man wears a crisp white kurta with a cream-and-gold shoulder cloth (angavastram); the woman wears a rich deep maroon silk saree with a gold zari border, gold bangles, and fresh jasmine flowers in her hair. Replace the background with a festive traditional Telugu house entrance in warm evening light: a mango-leaf toran across the top, marigold flower garlands, glowing brass oil lamps, a kolam (rangoli) on the floor, soft bokeh fairy lights. Remove the date and name text at the bottom-left. Do not add any other people. Photorealistic, natural skin, same camera distance, no distortion.

### Option B: standing at the entrance, waist-up (most welcoming)
> Create a vertical 9:16 waist-up portrait using the faces from this photo. The man and the woman stand side by side at the decorated entrance of their home, looking at the camera with warm, welcoming smiles. Keep their faces, ages, skin tone, hair, moustache, the woman's bindi and black bead necklace exactly the same. The man wears a crisp white kurta with a cream-and-gold shoulder cloth; the woman wears a rich deep maroon silk saree with a gold zari border, gold bangles and fresh jasmine flowers in her hair. Background: a festive Telugu house doorway with a mango-leaf toran, marigold garlands, brass oil lamps, a kolam on the threshold and soft bokeh fairy lights, warm evening light. Do not add other people, no text, no watermark. Photorealistic.

Check the result before moving on: the faces must look like the same two people. If they don't, regenerate, or fall back to **"change only the background, keep their original clothes"**, then **"now change only the clothes"** as a second edit.

## Step 1: animate (Gemini, "Create video", attach the edited 9:16 image)

### Welcome clip (8 s, no speech)
> Animate this exact image into an 8-second vertical 9:16 video. The elderly man and woman stay exactly as they are: same faces, same ages, same clothes, same festive Telugu house entrance. They are the senior hosts of the house welcoming every guest to a naming ceremony. They start looking at the camera and smiling. Over the clip, BOTH of them slowly bring their palms together at the chest in a traditional Namaskaram (Namaste) greeting, at the same time, with the same gesture, and bow their heads very slightly, then look up with a happy smile. Both hands stay together in Namaskaram for the whole gesture; the woman's hands are joined in front of her chest exactly like the man's. Their arms and hands remain close to the body. The woman's smile is gentle and motherly; the man's smile is warm and proud. They blink naturally. The brass lamp flames flicker softly, the marigold garlands and mango-leaf toran sway very slightly in a light breeze, the fairy lights twinkle. Camera: a very slow, smooth push-in of about 5 percent, steady, no shake. Lighting: warm golden evening glow. Mood: warm, respectful, joyful, a family welcoming its guests. Audio: soft ambient sound only, faint temple bell, light breeze. No speech, no music, no text, no captions, no logos, no watermark. Do not change faces, do not morph, no extra people, no sudden cuts.

### Negative rules (add to every welcome prompt)
Paste this at the end of the prompt, so neither person does any other gesture:
> No open-palm gesture, no pointing, no beckoning or "please come in" hand movement, no hand raised or held out toward the camera. Both people only use the joined-palms Namaskaram gesture. Their hands otherwise rest in their laps.

Do not use the earlier "come in" gesture. It made the woman look like she was asking the viewer for something.

### Optional: spoken welcome (read the warning first)
Add: `The woman says warmly in Telugu: "<your Telugu line>". The man smiles and nods.`
Warning: AI Telugu pronunciation is often wrong or mumbled. Safer: keep the clip silent and add your own voice, or a caption, in CapCut afterwards. If you do try speech, play it to a Telugu speaker before using it.

## If something looks wrong
- **Faces changed:** start the prompt with "Preserve the exact facial identity of every person from the image", and shorten the motion to "only smiles, blinks and a slow nod".
- **Odd hands during namaste:** remove the namaste line; use "they smile warmly and nod, hands resting in their lap".
- **Clothes or background changed mid-clip:** add "The clothes, jewellery and background stay unchanged throughout".
- **Gemini refuses:** try the same prompts in Kling or Runway.

## Put it in the invitation
1. Join this clip **first**, then the parents-and-baby clip (from `AI-VIDEO-PROMPT.md`), with a 0.5 s crossfade, in CapCut. Export MP4, H.264, 720×1280, under about 6 MB.
2. Send me the MP4 (and a poster JPG) and I will replace `public/family-video.mp4` on the last page. A vertical 9:16 video fills the phone; the current landscape one shows as a small box.
