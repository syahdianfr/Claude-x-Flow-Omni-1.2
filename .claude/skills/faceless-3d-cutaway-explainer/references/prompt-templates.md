# Prompt Templates

## Master image prompt
Photorealistic 3D cutaway render of a [COLOR + STYLE] [OBJECT], side panel removed, [PART 1], [PART 2] and [PART 3] clearly visible inside, sitting on a [SURFACE], soft studio daylight, clean plain background, centered composition, vertical 9:16, ultra detailed, no people, no text

## Negative prompt
no hands, no people, no text, no watermark, no logo, no brand name, no extra objects, no deformed parts, no duplicate parts, no cartoon, no illustration

## Scene video prompt
Same [OBJECT] from the reference image, same color, same position, same background, [ONE MOTION], [CAMERA MOVE], photorealistic 3D animation, smooth mechanical motion, consistent lighting, no morphing, no text

## Camera moves
- Opening: slow camera push-in
- Mechanism close-up: static close-up, very slight push-in
- Working moment: slow orbit to the left, small angle only
- Payoff: slow camera pull-out to the starting frame

## Fixing common AI video problems
- Object changes shape: strengthen the continuity lock, reduce to one motion, shorten the clip
- Parts melt or merge: name each part separately, add "rigid metal parts, no bending"
- Camera moves too much: replace orbit with static close-up
- Motion too fast: add "slow motion, moves slowly and smoothly"
- Extra hands appear: add "no hands, mechanism moves by itself" to prompt and negative prompt
