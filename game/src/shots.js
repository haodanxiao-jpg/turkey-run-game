// The screenshot scenes behind ?shot=title|play|caught|escaped. Each one plays the real
// rules forward from a fresh seeded world, steered by an autopilot that jumps fences,
// ducks knives and flaps over ovens, so every frame is a frame a player could reach —
// and the same seed always stages the same chase.

import { EVENT, KIND, STEP, TURKEY, VIEW } from './config.js';
import { SCREEN } from './render.js';

const TITLE_SECONDS = 3;
const PLAY_SECONDS = 15;
const END_LIMIT_SECONDS = 120;

/**
 * Every dangerous thing ahead of the turkey, with the seconds until it arrives.
 * A knife closes at 1.45x scroll speed; everything else arrives with the scroll.
 */
function dangersByArrival(state) {
  const found = [];
  for (const item of state.items) {
    if (!item.active || item.kind === KIND.corn) continue;
    const dist = item.x - (TURKEY.x + TURKEY.width);
    if (item.x + item.w <= TURKEY.x) continue;
    const closing = item.kind === KIND.knife ? state.speed * 1.45 : state.speed;
    found.push({ item, dist, arrival: dist / closing });
  }
  found.sort((a, b) => a.arrival - b.arrival);
  return found;
}

/**
 * One step of autopilot controls, flown by arrival time: a knife due within 0.62 s
 * means duck (or fast-fall to land and duck). A ground obstacle due within 0.42 s
 * means jump — one jump clears a trailing knife as well, since the knife flies at
 * standing-head height, far below a jumping turkey. An oven still in the way on the
 * way down earns the mid-air flap.
 */
function pilotControls(state, wasJumping) {
  const dangers = dangersByArrival(state);
  const t = state.turkey;
  let jumpPressed = false;
  let ducking = false;
  const first = dangers[0];
  if (first !== undefined) {
    if (first.item.kind === KIND.knife) {
      // Duck a knife due within 0.62 s — in the air this fast-falls into the duck.
      ducking = first.arrival < 0.62;
    } else if (t.grounded) {
      // Jump a ground obstacle due within 0.42 s. A knife trailing it is no reason to
      // wait: the jump carries the turkey clean over the knife's line too, and after
      // landing the knife — now first — is ducked on its own step.
      if (first.arrival < 0.42) jumpPressed = true;
    } else if (!t.flapped && first.item.kind === KIND.oven && first.arrival < 0.38 && t.vy > -260) {
      jumpPressed = true;
    }
  }
  if (jumpPressed && wasJumping) jumpPressed = false;
  return { controls: { jumpPressed, ducking }, jumping: jumpPressed };
}

function runPilot(world, seconds) {
  let jumping = false;
  const steps = Math.floor(seconds / STEP);
  for (let i = 0; i < steps; i += 1) {
    const piloted = pilotControls(world.state, jumping);
    jumping = piloted.jumping;
    if (world.step(STEP, piloted.controls) & (EVENT.caught | EVENT.escaped)) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and the best
 * score to show. Unknown names stage the title.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    runPilot(world, PLAY_SECONDS);
    const s = world.state;
    if (!s.over) {
      // Make sure the cover frame shows the whole chase: farmer close, oven and knife on stage.
      s.farmerGap = Math.min(s.farmerGap, 175);
      const kinds = new Set(s.items.filter((item) => item.active).map((item) => item.kind));
      if (!kinds.has(KIND.oven)) world.spawnItem(KIND.oven, VIEW.width - 190);
      if (!kinds.has(KIND.knife)) world.spawnItem(KIND.knife, VIEW.width - 430);
      if (!kinds.has(KIND.corn)) world.spawnItem(KIND.corn, VIEW.width - 320);
    }
    return { screen: s.over ? SCREEN.over : SCREEN.play, best: 0 };
  }
  if (name === 'caught') {
    // A pilot that never jumps and never ducks is dinner within the minute.
    for (let i = 0; i < END_LIMIT_SECONDS / STEP && !world.state.over; i += 1) {
      world.step(STEP, { jumpPressed: false, ducking: false });
    }
    return { screen: SCREEN.over, best: 0 };
  }
  if (name === 'escaped') {
    // Start the staged run a short dash from the woods line and pilot it home.
    world.state.distancePx = 1120 * 9;
    world.state.metres = 1120;
    world.state.items = [];
    runPilot(world, 30);
    return { screen: SCREEN.over, best: 0 };
  }
  runPilot(world, TITLE_SECONDS);
  return { screen: SCREEN.title, best: 0 };
}
