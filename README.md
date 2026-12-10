# Primary Bath — Before & After (Three.js)

    npm install
    npm run dev      # http://localhost:5173

- **Existing / Compare / Remodel** buttons (Compare = draggable before/after slider)
- **Layout**: v1 keeps the shower in its recess and the vanity on the window wall; v2 is the contractor's swap (toilet into today's shower recess, vanity on the west wall, new 60x36 shower along the closet wall, closet door moved to the bedroom side). v2 (the default) has no tub or bench, greys out the shower/toilet/tub options and has its own cost lines and camera presets. Link to v1 with `?layout=` + the v1 option text.
- Remodel options are live dropdowns, kept to budget materials: shower (one-piece vinyl pan with ceramic-tiled walls and a framed sliding glass door, in today's 46" opening or a bigger walk-in that moves walls; no bench), storage above the toilet (cabinet or open shelves), wall color, floor (vinyl plank/tile or basic porcelain/ceramic), shower tile (ceramic subway or herringbone), tub (freestanding oval, built-in soaker, corner soaker, or no tub with a freestanding bench under the window), vanity (the ARIEL Hamlet 66" white double vanity with quartz top from Lowe's, $1,739), hardware
- **Cost estimate** panel is dev-only (`npm run dev`): the production build (GitHub Pages) ships no pricing. Numbers live in `src/cost.js`, the panel in `src/costPanel.js`
- Camera presets along the bottom; the "cutaway" hides walls facing away from you when orbiting outside

## Editing
- Room size: `DIM` in `src/helpers.js` (feet; ESTIMATED from photos — measure and adjust)
- Door/window positions, shower recess (`SHOWER`, measured 46" opening) and the measured back wall (67") / 27" switch wall: top of `src/shell.js`
- Half wall + toilet placement: `HALF_WALL`, `TOILET_X` in `src/existing.js` (shared by the remodel)
- Match a reference photo: `?mode=existing&cam=x,y,z&tgt=x,y,z&fov=deg`
- Existing room: `src/existing.js` · Remodel design: `src/remodel.js` · Finish options: top of `src/remodel.js`
