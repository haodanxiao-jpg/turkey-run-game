// The chase itself, with no drawing and no DOM: a turkey that runs, jumps, flaps and
// ducks; a farmer whose net is always one stumble away; fences, hay bales, ovens and
// thrown carving knives scrolling in from the right; corn to grab; and two ways for a
// run to end — caught by the farmer, or 1,200 metres out, free in the Wild Woods.

import { EVENT, FARMER, FREEDOM_METRES, GROUND_Y, KIND, PIXELS_PER_METRE, SPEED, STAGES, TURKEY, VIEW } from './config.js';

/** Collision boxes per obstacle kind, in logical pixels. */
const BOXES = {
  [KIND.fence]: { w: 56, h: 66 },
  [KIND.hay]: { w: 66, h: 54 },
  [KIND.oven]: { w: 88, h: 118 },
  [KIND.knife]: { w: 58, h: 16 },
  [KIND.corn]: { w: 30, h: 40 },
};

/** How high a flying knife rides: straight at a standing turkey's head, clear of a ducking one. */
const KNIFE_Y = GROUND_Y - 72;

export function createWorld(random) {
  const state = {
    time: 0,
    distancePx: 0,
    metres: 0,
    score: 0,
    lives: TURKEY.startLives,
    speed: SPEED.start,
    over: false,
    escaped: false,
    turkey: { y: GROUND_Y - TURKEY.height, vy: 0, grounded: true, flapped: false, ducking: false, mercy: 0, runPhase: 0 },
    farmerGap: FARMER.startGap,
    lungeClock: 0,
    lunging: false,
    items: [],
    spawnIn: 1.1,
    cornStreak: 0,
    nearMisses: 0,
    popup: null,
  };

  function reset() {
    state.time = 0;
    state.distancePx = 0;
    state.metres = 0;
    state.score = 0;
    state.lives = TURKEY.startLives;
    state.speed = SPEED.start;
    state.over = false;
    state.escaped = false;
    state.turkey.y = GROUND_Y - TURKEY.height;
    state.turkey.vy = 0;
    state.turkey.grounded = true;
    state.turkey.flapped = false;
    state.turkey.ducking = false;
    state.turkey.mercy = 0;
    state.turkey.runPhase = 0;
    state.farmerGap = FARMER.startGap;
    state.lungeClock = 0;
    state.lunging = false;
    state.items = [];
    state.spawnIn = 1.1;
    state.cornStreak = 0;
    state.nearMisses = 0;
    state.popup = null;
  }

  function spawnItem(kind, x) {
    const box = BOXES[kind];
    let y = GROUND_Y - box.h;
    if (kind === KIND.knife) y = KNIFE_Y;
    if (kind === KIND.corn) y = GROUND_Y - box.h - random.int(6, 118);
    const item = { kind, x, y, w: box.w, h: box.h, active: true, passed: false, spin: random.range(0, Math.PI * 2) };
    state.items.push(item);
    return item;
  }

  /** Pick the next thing to scroll in: dangers weighted by stage, corn between them. */
  function chooseKind() {
    const roll = random.next();
    const kitchen = state.metres >= STAGES[0].until;
    if (roll < 0.16) return KIND.corn;
    if (kitchen && roll < 0.40) return KIND.oven;
    if (roll < 0.58) return KIND.knife;
    if (roll < 0.79) return KIND.fence;
    return KIND.hay;
  }

  function spawnAhead() {
    const kind = chooseKind();
    spawnItem(kind, VIEW.width + random.range(30, 150));
    // Later legs throw patterns: a knife right behind a fence, corn over an oven.
    if (state.metres > 500 && random.chance(0.3)) {
      const follow = kind === KIND.corn ? KIND.knife : KIND.corn;
      spawnItem(follow, VIEW.width + random.range(230, 330));
    }
  }

  function overlaps(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function currentBox() {
    const t = state.turkey;
    const h = t.ducking && t.grounded ? TURKEY.duckHeight : TURKEY.height;
    const y = t.grounded && t.ducking ? GROUND_Y - h : t.y;
    return { x: TURKEY.x + 9, y: y + 4, w: TURKEY.width - 18, h: h - 6 };
  }

  /**
   * Advance the chase by dt. `controls` is { jumpPressed, ducking } for this step.
   * Returns EVENT flags for everything that happened, for sounds and announcements.
   */
  function step(dt, controls) {
    if (state.over) return 0;
    let events = 0;
    const t = state.turkey;
    state.time += dt;

    // Speed and distance: the road gets faster the further the turkey gets.
    state.speed = Math.min(SPEED.max, SPEED.start + state.metres * SPEED.perMetre);
    state.distancePx += state.speed * dt;
    state.metres = state.distancePx / PIXELS_PER_METRE;
    state.score += state.speed * dt * 0.06;
    t.runPhase += dt * (6 + state.speed * 0.03);

    // Vertical motion: jump, one mid-air flap, duck to fast-fall and slide.
    t.ducking = controls.ducking;
    if (controls.jumpPressed) {
      if (t.grounded) {
        t.vy = TURKEY.jumpVelocity;
        t.grounded = false;
        t.flapped = false;
        events |= EVENT.jump;
      } else if (!t.flapped) {
        t.vy = TURKEY.flapVelocity;
        t.flapped = true;
        events |= EVENT.flap;
      }
    }
    if (!t.grounded) {
      t.vy += TURKEY.gravity * dt;
      if (controls.ducking) t.vy = Math.max(t.vy, TURKEY.fastFallVelocity);
      t.y += t.vy * dt;
      const floor = GROUND_Y - TURKEY.height;
      if (t.y >= floor) {
        t.y = floor;
        t.vy = 0;
        t.grounded = true;
      }
    }
    if (t.mercy > 0) t.mercy -= dt;

    // The farmer: he fades back on a clean run, surges on his lunge clock, and a
    // stumble (below) is what really feeds him. Corn slows him down.
    state.lungeClock += dt;
    const cycle = FARMER.lungeEverySeconds + FARMER.lungeSeconds;
    state.lunging = state.lungeClock % cycle >= FARMER.lungeEverySeconds;
    state.farmerGap += FARMER.recoverPerSecond * dt;
    if (state.lunging) state.farmerGap -= FARMER.lungeLossPerSecond * dt;
    state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap);
    if (state.farmerGap <= FARMER.catchGap) {
      state.over = true;
      state.escaped = false;
      return events | EVENT.caught;
    }

    // Spawning: gaps shrink as speed grows, but never below a fair reaction window.
    state.spawnIn -= dt;
    if (state.spawnIn <= 0) {
      spawnAhead();
      const base = random.range(0.85, 1.5);
      state.spawnIn = Math.max(0.55, base * (SPEED.start / state.speed));
    }

    // Items scroll, collide, and score.
    const box = currentBox();
    for (const item of state.items) {
      if (!item.active) continue;
      item.x -= state.speed * dt * (item.kind === KIND.knife ? 1.45 : 1);
      if (item.kind === KIND.knife) item.spin += dt * 9;
      if (item.x + item.w < -80) {
        item.active = false;
        continue;
      }
      if (item.kind === KIND.corn) {
        if (overlaps(box, item)) {
          item.active = false;
          state.score += 25;
          state.cornStreak += 1;
          state.farmerGap = Math.min(FARMER.maxGap, state.farmerGap + FARMER.cornGain);
          state.popup = { text: '+25 CORN!', x: TURKEY.x + 20, y: t.y - 26, ttl: 0.8 };
          events |= EVENT.corn;
        }
        continue;
      }
      if (!item.passed && item.x + item.w < TURKEY.x) {
        item.passed = true;
        state.score += 5;
        // Clearing something by a whisker is worth a shout, not just points.
        const grazed = t.grounded && !t.ducking ? item.kind === KIND.knife : Math.abs((item.y) - (t.y + TURKEY.height)) < 90;
        if (grazed || item.kind === KIND.knife) {
          state.nearMisses += 1;
          state.popup = { text: 'CLOSE ONE! +5', x: TURKEY.x + 6, y: t.y - 30, ttl: 0.7 };
          events |= EVENT.nearMiss;
        }
      }
      if (t.mercy <= 0 && overlaps(box, item)) {
        item.active = false;
        state.lives -= 1;
        t.mercy = TURKEY.mercySeconds;
        state.farmerGap -= FARMER.stumbleLoss;
        state.cornStreak = 0;
        state.popup = { text: 'OUCH!', x: TURKEY.x + 16, y: t.y - 30, ttl: 0.9 };
        events |= EVENT.hit;
        if (state.lives <= 0 || state.farmerGap <= FARMER.catchGap) {
          state.over = true;
          state.escaped = false;
          return events | EVENT.caught;
        }
      }
    }
    state.items = state.items.filter((item) => item.active || item.x + item.w >= -80);

    if (state.popup !== null) {
      state.popup.ttl -= dt;
      state.popup.y -= 34 * dt;
      if (state.popup.ttl <= 0) state.popup = null;
    }

    if (state.metres >= FREEDOM_METRES) {
      state.over = true;
      state.escaped = true;
      state.score += 500;
      return events | EVENT.escaped;
    }
    return events;
  }

  return { state, reset, step, spawnItem, turkeyBox: currentBox };
}
