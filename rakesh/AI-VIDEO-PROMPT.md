# Family video for the Rakesh invitation: Gemini prompts

Photos: **Photo A** = grandpa and grandma on the sofa. **Photo B** = mom, dad and baby boy on the porch.
Goal: two short, warm clips (8 s each), vertical 9:16, no speech, to play at the END of the invitation.

## Which AI?
| Tool | Good for | Watch out |
|---|---|---|
| **Gemini app (Veo 3.x)** | Start here. Photo to video, natural motion, soft ambient sound, easy to use | Clip is about 8 s; daily limit; may add a small watermark; may refuse some photos of children. Check the app for current limits |
| **Kling** | Very good face likeness from a photo, 5-10 s | Separate account and credits |
| **Runway / Hailuo** | Backup if faces drift | Slightly less natural for faces |

Use the same prompts in any of them. Make each clip separately, then join them (CapCut, free).

## Step 0: prepare the photos (Gemini, "Create image" / edit)
Upload one photo at a time, then paste:

**Photo A (grandparents)**
> Extend this photo into a vertical 9:16 portrait. Keep both people, their faces, skin tone, clothes and the sofa exactly unchanged. Extend the white and purple drapes naturally above, below and to the sides. Remove the date and name text in the bottom-left corner. Do not add anyone else. Photorealistic, same lighting.

**Photo B (parents and baby)**
> Extend this photo into a vertical 9:16 portrait. Keep the father, the mother and the baby boy exactly as they are: same faces, expressions, clothes, hairstyle and the baby's bindi marks. Extend the porch, wooden door, curtains, fairy lights and potted plants naturally to fill the tall frame. Do not add anyone else. Photorealistic, same lighting.

Check the result: faces must look identical. If not, regenerate before animating.

## Step 1: animate (Gemini, "Create video", attach the 9:16 photo)

### Clip A: grandparents (8 s)
> Animate this exact photo into an 8-second vertical 9:16 video. The man and woman stay exactly as they are: same faces, same ages, same clothes (his white shirt, her magenta blouse and dark checked saree with flowers and gold bangles), same sofa and purple-and-white drapes. They start looking at the camera. Over the clip, both smile warmly; the woman's smile grows softer and happier; the man gives a slow, gentle nod; they blink naturally. The drapes move very slightly as if from a light breeze. Camera: a very slow, smooth push-in of about 5 percent, steady and locked, no shake. Lighting: warm, soft daylight, gentle contrast. Mood: loving, proud, blessing. Audio: soft room ambience only. No speech, no music, no text, no captions, no logos, no watermark, no date overlay. Do not change faces, do not morph, no extra people, no sudden cuts.

*Optional blessing version (use only if hands look natural):* add "Near the end, both slowly lift one hand in a gentle blessing gesture (aashirwad), then rest it again."

### Clip B: parents and baby (8 s)
> Animate this exact photo into an 8-second vertical 9:16 video. Keep the father, mother and baby boy exactly as they are: same faces, clothes, hairstyle and the baby's small black dots on his face. The baby laughs, looks at the camera and moves his little hand and feet happily. The father holds him securely and looks at the baby with a proud smile, then back to the camera. The mother leans in a little toward them and smiles warmly. Fairy lights in the background twinkle softly; the plants and curtains move very slightly in a light breeze. Camera: slow, smooth push-in of about 5 percent, steady, no shake. Lighting: warm, soft evening glow. Mood: joyful, tender, a new family. Audio: soft ambient sounds and a faint baby giggle only. No speech, no music, no text, no captions, no logos, no watermark. Do not change faces, do not morph, no extra people, no sudden cuts.

## Step 2: if something looks wrong
- **Face changed:** add "Preserve the exact facial identity of every person from the photo" at the start; shorten the motion ("only subtle smiles and blinks").
- **Weird hands or baby limbs:** remove the gesture lines; use "only the head and facial expressions move".
- **Refused photo:** try the same prompt in Kling or Runway.
- **Too fast:** add "slow, calm, gentle motion throughout".

## Step 3: finish the video
1. Join Clip A then Clip B (or B then A) in CapCut with a 0.5 s crossfade. Optional title card at the end: "With love, from our family" (only if the family wants text; use the text from the invitation).
2. Export **MP4, H.264, 720×1280, 30 fps, 8-16 s, under about 6 MB**. Remove or mute the audio if it clashes with the invitation music.
3. Also export one frame as a JPG poster (a smiling frame).
4. Send me both files and tell me: front or end of the invite, and whether the video should have sound.

## How it will go into the invitation (later step)
- A new last page after "With love": "Blessings from our family", video centred, tap to play (muted by default), the site music lowers while it plays.
- Add the page and its hold time to `invite.settings.json` so Admin can time it. Keep the file under about 6 MB so the invite stays fast on phones.
