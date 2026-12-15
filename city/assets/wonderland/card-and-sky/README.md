# Hustle in Wonderland • Cards Above the Highway

Transparent 2D textures for placement on billboards in a 3D scene. No meshes, colliders, AI or game changes are included. Keep the existing hovercar, sight lines and road layout.

## Put them in the world
- **Cards:** place on Y-axis billboards with the feet at the pivot. Use idle near the tea market, courier at crossings, spade at the jail and club along the croquet verge. Give each NPC a separate world object for motion, collision and navigation. The art doesn't steer or follow the player.
- **Sky:** layer the eye and other cutouts on distant quads; keep a constant center while swapping frames. For the repeated eye use open → half → shut → half → open. Hold open for several seconds and use a quick soft crossfade for solids that shift between generated poses. Move the pupil/quad subtly only if useful. Keep the grin separate from the star field so it can appear and vanish.
- **Queen:** put the cutout behind the skyline on a fixed plane or yaw-only billboard, anchored at bottom center. Try an initial apparent size of 35–65% of the vertical view from the road and tune the scale against the actual scene. Put buildings in front of her naturally using scene depth. She is a striking skyline landmark, not a HUD element; disable collisions. Use nighttime fog sparingly so the crown reads.

## Import
Use sRGB color textures and straight alpha. With Three.js, set colorSpace to SRGBColorSpace. Prefer a modest alphaTest for world NPCs and transparent sorting/depthWrite=false for translucent sky elements. Test halos against light and dark, near-clip overlap, fog, and camera-facing orientation. Individual frames use consistent canvases for each grid; use the frame rectangles in manifest.json if using the atlases directly. Card poses are starter key poses, not a fully interpolated multi-directional walk cycle. Idle and front stride can be mixed with a tiny transform bob; reserve the profile pose for side views. Use the isolated full Queen art to create motion on the plane, not as multiple animation frames.

## Quick QA in the game
Verify feet stay planted on flat road and ramps; ground props occlude by depth; the Queen's crown remains visible on arrival; sky sprites never cover mission prompts; the game retains its normal nighttime and driving performance. Retain the existing Cheshire police sprite files separately.
