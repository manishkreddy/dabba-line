# Runaway Rickshaw

A fast 3D downhill arcade game. Steer an auto-rickshaw from the Himalayas to Goa, jump ramps, flip, smash fruit carts, and spend coins on upgrades and new vehicles.

Plain HTML, CSS and JavaScript with no build step: serve `site/` from any static host.

- `site/sim.js`: the rules and physics, with no drawing
- `site/models.js`, `site/view.js`: low-poly models and the 3D world
- `site/app.js`: screens, controls, saving, missions and sound
- `site/vendor/three.js`: three.js 0.170.0 (MIT licence, included)
- `sh tools/test.sh`: bots that play the rules, plus tests in a real browser

This repository first held Dabba Line, a tiffin sorting puzzle. It is still in the git history.
