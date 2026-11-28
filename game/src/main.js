// Boot and the one loop for Gobble Run. Input is read every frame, the world advances
// in fixed 1/60 s steps, and the renderer paints what is there. The game moves between
// title, play, paused and the end screen (caught or escaped), with sounds and a spoken
// status line on every turn.
//
// ?seed=N fixes the obstacle pattern. ?shot=title|play|caught|escaped (with &seed=N)
// stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.

import { BEST_KEY, EVENT, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld } from './world.js';
import { ACTION, createInput } from './input.js';
import { createAudio } from './audio.js';
import { buttonFor, createRenderer, SCREEN } from './render.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const audio = createAudio();

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  let painted = 0;
  function paint() {
    renderer.draw(world.state, scene.screen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  let screen = SCREEN.title;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let pendingJump = false;

  const input = createInput(canvas, () => {
    const button = buttonFor(screen);
    return button === null ? [] : [button];
  });

  function announce(message) {
    status.textContent = message;
  }

  function startRun() {
    world.reset();
    accumulator = 0;
    pendingJump = false;
    screen = SCREEN.play;
    audio.unlock();
    audio.gobble();
    announce('Running! Jump the fences and ovens, duck the knives, grab the corn.');
  }

  function finishRun() {
    screen = SCREEN.over;
    const score = Math.floor(world.state.score);
    if (score > best) {
      best = score;
      saveBest(best);
    }
    if (world.state.escaped) {
      audio.escaped();
      announce(`You escaped! Score ${score}.`);
    } else {
      audio.caught();
      announce(`Caught at ${Math.floor(world.state.metres)} metres. Score ${score}. Best ${best}.`);
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION.pause) {
      if (screen === SCREEN.play) {
        screen = SCREEN.paused;
        announce('Paused.');
        return;
      }
      if (screen === SCREEN.paused) {
        screen = SCREEN.play;
        announce('Running again.');
        return;
      }
    }
    if (screen === SCREEN.title || screen === SCREEN.over) {
      if (actions & ACTION.confirm) startRun();
      return;
    }
    if (screen === SCREEN.paused) {
      if (actions & ACTION.confirm) screen = SCREEN.play;
      return;
    }
    if (actions & ACTION.jump) pendingJump = true;
  }

  function stepOnce() {
    if (screen === SCREEN.title) {
      // The chase idles behind the title: the pilot in shots.js is not needed here,
      // the world simply scrolls its scenery with the turkey trotting in place.
      world.state.distancePx += 2.2;
      world.state.time += STEP;
      world.state.turkey.runPhase += STEP * 8;
      return;
    }
    if (screen !== SCREEN.play) return;
    const controls = { jumpPressed: pendingJump, ducking: input.ducking() };
    pendingJump = false;
    const events = world.step(STEP, controls);
    if (events & EVENT.jump) audio.jump();
    if (events & EVENT.flap) audio.flap();
    if (events & EVENT.corn) audio.corn();
    if (events & EVENT.nearMiss) audio.nearMiss();
    if (events & EVENT.hit) {
      audio.hit();
      announce(world.state.lives === 1 ? 'Hit! One life left.' : `Hit! ${world.state.lives} lives left.`);
    }
    if (events & (EVENT.caught | EVENT.escaped)) finishRun();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN.play || screen === SCREEN.title) {
      while (accumulator >= STEP && (screen === SCREEN.play || screen === SCREEN.title)) {
        stepOnce();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, screen, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN.play) {
      screen = SCREEN.paused;
      announce('Paused.');
    }
  });

  announce('Gobble Run. Press Space or tap Start to run.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
