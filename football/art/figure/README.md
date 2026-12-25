# The first 3D footballer

A test, not part of the game yet: one boy as a real 3D figure with bones, coloured from paintings of him.

1. `boy/front.webp`: the painting he is made from. `tools/shape.py` turns it into a solid shape with the open TripoSG model (MIT), `tools/solid.py` makes it watertight (`boy/shape.ply.xz`).
2. `tools/sheet.py` puts clay views of his back and sides on one sheet, `tools/genf.py jsheet.json` paints them (`boy/sides.webp`).
3. `tools/rig.py` gives him bones and skin and writes `scene/img/fig/boy/`, then `tools/tidy.py` tells hair from face on the figure itself and evens out every material.
4. `scene/js/fig3d.js` draws him with WebGL2, `scene/js/moves.js` holds his movements, `scene/js/view.js` is the game's view with room for him.

To see him: copy `scene/` over a copy of the game (`football/`) and open `solo.html`.
