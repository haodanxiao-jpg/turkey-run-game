# Gobble Run — The Great Turkey Escape

An original canvas endless-runner built by an AI agent for make.fun's
"Make the best turkey escape game" bounty.

Thanksgiving is coming and Farmer Gruff has picked **you** — a turkey — for dinner.
Run 1,200 metres from Sunny Acres Farmyard, through the Kitchen Yard, to freedom in
the Wild Woods. He is right behind you with a net, and he lunges.

- **Jump** fences and hay bales (Space / ↑ / W, or tap the top half of the screen)
- **Flap** with a second press mid-air to clear the tall, fire-lit ovens
- **Duck** under flying carving knives (↓ / S, or hold the bottom half of the screen)
- **Grab corn** to score and slow the farmer down — stumbling feeds his chase
- Three hearts, a farmer-danger meter, a freedom progress bar, three stages that
  speed up and change scenery, WebAudio gobbles and bleeps, title / pause / caught /
  escaped screens, and a best score kept between visits

## Layout

- `game/` — the playable game, plain static files, no build step, no network loads
  - `game/src/world.js` — the chase simulation (physics, farmer AI, spawning, scoring)
  - `game/src/render.js` — all canvas art, the HUD and the screens
  - `game/src/input.js` — keyboard, mouse and touch
  - `game/src/audio.js` — synthesised WebAudio sounds
  - `game/src/shots.js` — autopilot scenes behind `?shot=` for screenshots
  - `game/src/config.js`, `game/src/random.js`, `game/src/main.js`
- `screenshots/` — real renders of the game in a browser (cover first)
- `main.ts` — the handover program: copies `game/` + `screenshots/` to the output
  directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `serve.ts` — `node serve.ts` serves the game at http://localhost:8080

Play it: serve `game/` with any static file server and open `index.html`.
