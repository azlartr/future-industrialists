# Watercolour look: approved sample and motion test

- `approved-look.webp`: the picture the look was chosen from.
- `courtyard.webp`: the same courtyard without the player.
- `sprites/`: the boy, cut out: `run0-7` (cycle), `kick0-5`, `joy0-2`.
- `motion-test.html`: runs in, shoots, celebrates. Open it through a local web server.
- `tools/`: `pose.py` draws rough pose guides, `gen.py` repaints them as the boy with the prompts in `prompts.json`, `key.py` cuts the figure out, `film.js` records a clip.

Painted locally with FLUX.2 [klein] 4B by Black Forest Labs (Apache 2.0, weights not included).
`sprites/run1` joins the top of `run0` to the legs of `run5`.
