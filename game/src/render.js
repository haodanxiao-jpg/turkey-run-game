// Every pixel of Gobble Run: the autumn farm, the turkey, Farmer Gruff, the ovens and
// knives, the HUD, and the title / caught / escaped screens. Pure canvas drawing from
// the world state — the same code paints live play and the staged screenshot scenes.

import { FARMER, FREEDOM_METRES, GROUND_Y, KIND, TURKEY, VIEW, stageAt } from './config.js';

export const SCREEN = { title: 'title', play: 'play', paused: 'paused', over: 'over' };

/** The one button each menu screen offers, shared by the painter and the input hit-test. */
export function buttonFor(screen) {
  if (screen === SCREEN.title) return { id: 'start', label: '▶  START THE RUN', x: 360, y: 396, w: 240, h: 58 };
  if (screen === SCREEN.over) return { id: 'again', label: '↻  RUN AGAIN', x: 360, y: 420, w: 240, h: 58 };
  return null;
}

/** Where the farmer stands on screen: his gap is compressed so he is always in frame, closing in. */
export function farmerScreenX(state) {
  return TURKEY.x - 26 - state.farmerGap * 0.52;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, value, x, y, size, colour, align = 'center', weight = 700) {
  ctx.fillStyle = colour;
  ctx.font = `${weight} ${size}px "Trebuchet MS", "Segoe UI", sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(value, x, y);
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');

  function fitCanvas() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(VIEW.width * dpr);
    canvas.height = Math.round(VIEW.height * dpr);
  }
  fitCanvas();
  window.addEventListener('resize', fitCanvas);

  // ---- scenery ------------------------------------------------------------

  function drawSky(state) {
    const stage = stageAt(state.metres);
    const grad = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
    grad.addColorStop(0, stage.sky[0]);
    grad.addColorStop(1, stage.sky[1]);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, GROUND_Y + 2);
    // Sun, low and golden.
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(852, 74, 34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,217,77,0.35)';
    ctx.beginPath();
    ctx.arc(852, 74, 50, 0, Math.PI * 2);
    ctx.fill();
    // Clouds drift at a fifth of run speed.
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 4; i += 1) {
      const cx = ((i * 293 - state.distancePx * 0.18) % 1120 + 1120) % 1120 - 80;
      const cy = 44 + (i % 3) * 34;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 44, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 30, cy + 4, 32, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Rolling hills at half speed.
    ctx.fillStyle = stage === stageAt(0) ? '#7fae56' : '#6f9e52';
    ctx.beginPath();
    ctx.moveTo(0, GROUND_Y);
    for (let x = 0; x <= VIEW.width; x += 16) {
      const off = (x + state.distancePx * 0.45) * 0.012;
      ctx.lineTo(x, GROUND_Y - 66 - Math.sin(off) * 22 - Math.cos(off * 0.6) * 10);
    }
    ctx.lineTo(VIEW.width, GROUND_Y);
    ctx.closePath();
    ctx.fill();
  }

  function drawLandmarks(state) {
    // A barn, then the farmhouse kitchen, then pine trees scroll by as the stages change.
    const spacing = 1150;
    for (let i = 0; i < 2; i += 1) {
      const base = Math.floor(state.distancePx / spacing) + i;
      const x = base * spacing - state.distancePx + 620;
      if (x < -260 || x > VIEW.width + 60) continue;
      if (base % 3 === 0) drawBarn(x);
      else if (base % 3 === 1) drawFarmhouse(x, state);
      else drawPines(x);
    }
  }

  function drawBarn(x) {
    ctx.fillStyle = '#a63d2e';
    ctx.fillRect(x, GROUND_Y - 150, 150, 104);
    ctx.fillStyle = '#7e2d21';
    ctx.beginPath();
    ctx.moveTo(x - 10, GROUND_Y - 150);
    ctx.lineTo(x + 75, GROUND_Y - 196);
    ctx.lineTo(x + 160, GROUND_Y - 150);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#f3e2c7';
    ctx.fillRect(x + 52, GROUND_Y - 108, 46, 62);
    ctx.strokeStyle = '#7e2d21';
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 52, GROUND_Y - 108, 46, 62);
    ctx.beginPath();
    ctx.moveTo(x + 52, GROUND_Y - 108);
    ctx.lineTo(x + 98, GROUND_Y - 46);
    ctx.moveTo(x + 98, GROUND_Y - 108);
    ctx.lineTo(x + 52, GROUND_Y - 46);
    ctx.stroke();
  }

  function drawFarmhouse(x, state) {
    ctx.fillStyle = '#e8dcc0';
    ctx.fillRect(x, GROUND_Y - 132, 170, 86);
    ctx.fillStyle = '#5d4632';
    ctx.beginPath();
    ctx.moveTo(x - 8, GROUND_Y - 132);
    ctx.lineTo(x + 85, GROUND_Y - 172);
    ctx.lineTo(x + 178, GROUND_Y - 132);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a6a4a';
    ctx.fillRect(x + 128, GROUND_Y - 196, 20, 44);
    // Smoke curls from the kitchen chimney — dinner is being planned in there.
    ctx.fillStyle = 'rgba(240,240,240,0.7)';
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(x + 138 + Math.sin(state.time * 1.4 + i) * 5, GROUND_Y - 204 - i * 17, 7 + i * 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#ffd94d';
    ctx.fillRect(x + 24, GROUND_Y - 112, 30, 30);
    ctx.fillRect(x + 104, GROUND_Y - 112, 30, 30);
    ctx.strokeStyle = '#5d4632';
    ctx.lineWidth = 3;
    ctx.strokeRect(x + 24, GROUND_Y - 112, 30, 30);
    ctx.strokeRect(x + 104, GROUND_Y - 112, 30, 30);
  }

  function drawPines(x) {
    for (let i = 0; i < 3; i += 1) {
      const px = x + i * 62;
      const h = 118 + (i % 2) * 26;
      ctx.fillStyle = '#5d4632';
      ctx.fillRect(px + 12, GROUND_Y - 26, 9, 26);
      ctx.fillStyle = '#2e6b3e';
      ctx.beginPath();
      ctx.moveTo(px - 8, GROUND_Y - 20);
      ctx.lineTo(px + 16, GROUND_Y - h);
      ctx.lineTo(px + 42, GROUND_Y - 20);
      ctx.closePath();
      ctx.fill();
    }
    text(ctx, 'WILD WOODS →', x + 66, GROUND_Y - 178, 17, '#20402a');
  }

  function drawGround(state) {
    const stage = stageAt(state.metres);
    ctx.fillStyle = stage.ground;
    ctx.fillRect(0, GROUND_Y, VIEW.width, VIEW.height - GROUND_Y);
    ctx.fillStyle = '#c8a165';
    ctx.fillRect(0, GROUND_Y, VIEW.width, 7);
    // Dirt dashes rushing past sell the speed.
    ctx.fillStyle = 'rgba(60,38,18,0.35)';
    const dash = 46;
    const off = -(state.distancePx % dash);
    for (let x = off; x < VIEW.width; x += dash) ctx.fillRect(x, GROUND_Y + 34, 26, 5);
    for (let x = off - 20; x < VIEW.width; x += dash * 1.7) ctx.fillRect(x, GROUND_Y + 64, 18, 4);
    // Autumn leaves tumbling in the wind of the chase.
    for (let i = 0; i < 7; i += 1) {
      const lx = ((i * 173 - state.distancePx * (1 + i * 0.06) + state.time * 30) % 1040 + 1040) % 1040 - 40;
      const ly = 120 + ((i * 67 + state.time * (26 + i * 5)) % 300);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(state.time * 2 + i);
      ctx.fillStyle = ['#d97b2f', '#c24b2e', '#e0a83c'][i % 3];
      ctx.beginPath();
      ctx.ellipse(0, 0, 8, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // ---- characters ---------------------------------------------------------

  function drawTurkey(state) {
    const t = state.turkey;
    if (t.mercy > 0 && Math.floor(state.time * 14) % 2 === 0 && !state.over) ctx.globalAlpha = 0.35;
    const ducking = t.ducking && t.grounded;
    const bodyY = ducking ? GROUND_Y - 30 : t.y + TURKEY.height - 24;
    const cx = TURKEY.x + TURKEY.width / 2;
    ctx.save();
    ctx.translate(cx, bodyY);
    // Tail fan: five autumn feathers fanned behind.
    const fan = ducking ? 0.5 : 1;
    for (let i = -2; i <= 2; i += 1) {
      ctx.save();
      ctx.rotate(i * 0.34 * fan - 0.25);
      ctx.fillStyle = ['#8a4b21', '#a85f27', '#c47a35'][Math.abs(i) % 3];
      ctx.beginPath();
      ctx.ellipse(-34, -16, 10, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8b04b';
      ctx.beginPath();
      ctx.ellipse(-34, -34, 6, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Legs: scissoring while grounded, tucked in the air.
    ctx.strokeStyle = '#e08a2e';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    const hipY = 14;
    if (t.grounded) {
      const swing = Math.sin(t.runPhase) * (ducking ? 6 : 13);
      ctx.beginPath();
      ctx.moveTo(-4, hipY);
      ctx.lineTo(-4 + swing, GROUND_Y - bodyY - 2);
      ctx.moveTo(8, hipY);
      ctx.lineTo(8 - swing, GROUND_Y - bodyY - 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(-4, hipY);
      ctx.lineTo(-10, hipY + 12);
      ctx.moveTo(8, hipY);
      ctx.lineTo(4, hipY + 13);
      ctx.stroke();
    }
    // Body.
    ctx.fillStyle = '#9c5a24';
    ctx.beginPath();
    ctx.ellipse(0, 0, ducking ? 40 : 34, ducking ? 20 : 26, ducking ? -0.12 : 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#b06c2e';
    ctx.beginPath();
    ctx.ellipse(4, -4, 24, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    // Wing: flaps hard in the air, folds on the ground.
    const flap = t.grounded ? 0.25 : Math.sin(state.time * 26) * 0.7;
    ctx.save();
    ctx.translate(2, -2);
    ctx.rotate(flap);
    ctx.fillStyle = '#7e451b';
    ctx.beginPath();
    ctx.ellipse(-4, 6, 20, 10, 0.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Neck and head, stretched forward when ducking.
    const headX = ducking ? 44 : 30;
    const headY = ducking ? -12 : -30;
    ctx.strokeStyle = '#9c5a24';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(18, -10);
    ctx.lineTo(headX - 4, headY + 6);
    ctx.stroke();
    ctx.fillStyle = '#c98d4b';
    ctx.beginPath();
    ctx.arc(headX, headY, 13, 0, Math.PI * 2);
    ctx.fill();
    // Wattle and beak.
    ctx.fillStyle = '#d23b2e';
    ctx.beginPath();
    ctx.ellipse(headX + 6, headY + 9, 4.6, 8, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f2a71b';
    ctx.beginPath();
    ctx.moveTo(headX + 10, headY - 2);
    ctx.lineTo(headX + 24, headY + 2);
    ctx.lineTo(headX + 10, headY + 6);
    ctx.closePath();
    ctx.fill();
    // Determined eye.
    ctx.fillStyle = '#1d130a';
    ctx.beginPath();
    ctx.arc(headX + 4, headY - 4, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = 1;
  }

  function drawFarmer(state) {
    const x = farmerScreenX(state);
    const base = GROUND_Y;
    const bob = Math.abs(Math.sin(state.time * 9)) * 5;
    ctx.save();
    ctx.translate(x, base - bob);
    // Legs in boots, pumping.
    ctx.strokeStyle = '#3c3a55';
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    const swing = Math.sin(state.time * 9) * 16;
    ctx.beginPath();
    ctx.moveTo(16, -44);
    ctx.lineTo(16 + swing, -2);
    ctx.moveTo(34, -44);
    ctx.lineTo(34 - swing, -2);
    ctx.stroke();
    // Overalls and checked shirt.
    ctx.fillStyle = '#31578f';
    roundRect(ctx, 2, -96, 46, 56, 7);
    ctx.fill();
    ctx.fillStyle = '#c23b2e';
    roundRect(ctx, -2, -118, 54, 30, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.moveTo(6 + i * 15, -118);
      ctx.lineTo(6 + i * 15, -88);
      ctx.stroke();
    }
    // Head with straw hat and a very cross face.
    ctx.fillStyle = '#e8b48a';
    ctx.beginPath();
    ctx.arc(25, -132, 16, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e6c34d';
    ctx.fillRect(-2, -146, 56, 7);
    ctx.beginPath();
    ctx.ellipse(25, -148, 15, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#4a2f14';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(28, -136);
    ctx.lineTo(38, -133);
    ctx.moveTo(44, -136);
    ctx.lineTo(36, -133);
    ctx.stroke();
    ctx.fillStyle = '#1d130a';
    ctx.beginPath();
    ctx.arc(36, -130, 2.2, 0, Math.PI * 2);
    ctx.arc(42, -130, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Reaching arm and the dreaded net, stretched toward the turkey.
    const reach = 44 + Math.sin(state.time * 9) * 5 + (FARMER.maxGap - state.farmerGap) * 0.06;
    ctx.strokeStyle = '#e8b48a';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(44, -106);
    ctx.lineTo(44 + reach * 0.6, -96);
    ctx.stroke();
    ctx.strokeStyle = '#7a5230';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(44 + reach * 0.6, -96);
    ctx.lineTo(52 + reach, -88);
    ctx.stroke();
    ctx.strokeStyle = '#e8e4da';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(58 + reach, -84, 21, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(232,228,218,0.55)';
    ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i += 1) {
      ctx.beginPath();
      ctx.moveTo(58 + reach + i * 10, -105);
      ctx.lineTo(58 + reach + i * 10, -63);
      ctx.moveTo(37 + reach, -84 + i * 10);
      ctx.lineTo(79 + reach, -84 + i * 10);
      ctx.stroke();
    }
    ctx.restore();
    if (state.lunging && !state.over) text(ctx, 'HE\'S LUNGING!', x + 28, GROUND_Y - 196 - bob, 16, '#c22e1f');
  }

  // ---- obstacles and pickups ----------------------------------------------

  function drawFence(item) {
    ctx.fillStyle = '#8a5f36';
    for (const px of [4, 26, 46]) {
      ctx.fillRect(item.x + px, item.y + 4, 8, item.h);
    }
    ctx.fillStyle = '#a5713f';
    ctx.fillRect(item.x, item.y + 12, item.w, 10);
    ctx.fillRect(item.x, item.y + 38, item.w, 10);
    ctx.fillStyle = '#6f4a26';
    for (const px of [4, 26, 46]) {
      ctx.beginPath();
      ctx.moveTo(item.x + px, item.y + 4);
      ctx.lineTo(item.x + px + 4, item.y - 4);
      ctx.lineTo(item.x + px + 8, item.y + 4);
      ctx.closePath();
      ctx.fill();
    }
  }

  function drawHay(item) {
    ctx.fillStyle = '#e3b83c';
    roundRect(ctx, item.x, item.y, item.w, item.h, 16);
    ctx.fill();
    ctx.strokeStyle = '#b98f22';
    ctx.lineWidth = 3;
    for (let i = 0; i < 3; i += 1) {
      ctx.beginPath();
      ctx.arc(item.x + 16 + i * 17, item.y + item.h / 2, 8 - i, 0.4, Math.PI * 1.7);
      ctx.stroke();
    }
    ctx.strokeStyle = '#8a6a18';
    ctx.beginPath();
    ctx.moveTo(item.x + 8, item.y + 6);
    ctx.lineTo(item.x + 8, item.y + item.h - 6);
    ctx.moveTo(item.x + item.w - 8, item.y + 6);
    ctx.lineTo(item.x + item.w - 8, item.y + item.h - 6);
    ctx.stroke();
  }

  function drawOven(item, state) {
    const flicker = Math.sin(state.time * 11 + item.x) * 0.5 + 0.5;
    // Body and chimney.
    ctx.fillStyle = '#4c4f57';
    roundRect(ctx, item.x, item.y, item.w, item.h, 8);
    ctx.fill();
    ctx.fillStyle = '#33363d';
    ctx.fillRect(item.x + item.w - 26, item.y - 20, 14, 22);
    ctx.fillStyle = 'rgba(230,230,230,0.65)';
    ctx.beginPath();
    ctx.arc(item.x + item.w - 19, item.y - 30 - flicker * 4, 6 + flicker * 2, 0, Math.PI * 2);
    ctx.fill();
    // Door with a fire glowing inside — this is the one to avoid.
    ctx.fillStyle = '#26282e';
    roundRect(ctx, item.x + 12, item.y + 30, item.w - 24, 56, 6);
    ctx.fill();
    const fire = ctx.createLinearGradient(0, item.y + 86, 0, item.y + 30);
    fire.addColorStop(0, '#ff7b24');
    fire.addColorStop(1, '#ffc93c');
    ctx.fillStyle = fire;
    roundRect(ctx, item.x + 18, item.y + 38 + flicker * 3, item.w - 36, 42 - flicker * 3, 5);
    ctx.fill();
    // Hob rings and a warning stripe.
    ctx.fillStyle = '#26282e';
    for (const dx of [16, 48]) {
      ctx.beginPath();
      ctx.arc(item.x + dx, item.y + 14, 8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#e0a83c';
    ctx.fillRect(item.x, item.y + item.h - 14, item.w, 7);
    text(ctx, 'HOT!', item.x + item.w / 2, item.y + item.h - 22, 13, '#ffb03a');
  }

  function drawKnife(item) {
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
    ctx.rotate(Math.sin(item.spin) * 0.45 - 0.2);
    // Blade.
    ctx.fillStyle = '#d9dee6';
    ctx.beginPath();
    ctx.moveTo(-28, -3);
    ctx.lineTo(10, -8);
    ctx.lineTo(16, 0);
    ctx.lineTo(10, 7);
    ctx.lineTo(-28, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#aeb6c2';
    ctx.fillRect(-28, 0, 40, 2.4);
    // Handle.
    ctx.fillStyle = '#7a4a26';
    roundRect(ctx, 14, -5, 20, 10, 4);
    ctx.fill();
    ctx.restore();
  }

  function drawCorn(item, state) {
    ctx.save();
    ctx.translate(item.x + item.w / 2, item.y + item.h / 2);
    ctx.rotate(Math.sin(state.time * 3 + item.x * 0.05) * 0.16);
    ctx.fillStyle = '#3f7d33';
    ctx.beginPath();
    ctx.ellipse(-6, 12, 12, 6, -0.7, 0, Math.PI * 2);
    ctx.ellipse(7, 12, 12, 6, 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#f6c93c';
    ctx.beginPath();
    ctx.ellipse(0, -2, 10, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9a521';
    for (let row = -3; row <= 3; row += 1) {
      for (let col = -1; col <= 1; col += 1) {
        ctx.beginPath();
        ctx.arc(col * 6, row * 4.6 - 2, 1.7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawItems(state) {
    for (const item of state.items) {
      if (!item.active) continue;
      if (item.kind === KIND.fence) drawFence(item);
      else if (item.kind === KIND.hay) drawHay(item);
      else if (item.kind === KIND.oven) drawOven(item, state);
      else if (item.kind === KIND.knife) drawKnife(item);
      else if (item.kind === KIND.corn) drawCorn(item, state);
    }
  }

  // ---- HUD and screens ------------------------------------------------------

  function drawHeart(x, y, filled) {
    ctx.fillStyle = filled ? '#d23b2e' : 'rgba(30,20,16,0.35)';
    ctx.beginPath();
    ctx.moveTo(x, y + 7);
    ctx.bezierCurveTo(x - 13, y - 6, x - 5, y - 16, x, y - 7);
    ctx.bezierCurveTo(x + 5, y - 16, x + 13, y - 6, x, y + 7);
    ctx.fill();
  }

  function drawHud(state, best) {
    // Score and distance, top left.
    ctx.fillStyle = 'rgba(24,16,10,0.55)';
    roundRect(ctx, 14, 12, 218, 58, 10);
    ctx.fill();
    text(ctx, `SCORE ${Math.floor(state.score)}`, 26, 34, 21, '#ffe9b0', 'left');
    text(ctx, `${Math.floor(state.metres)} m  ·  BEST ${Math.max(best, Math.floor(state.score))}`, 26, 58, 14, '#f3e2c7', 'left');
    // Freedom progress, top centre: a road with a woods flag at the end.
    ctx.fillStyle = 'rgba(24,16,10,0.55)';
    roundRect(ctx, 300, 12, 360, 58, 10);
    ctx.fill();
    text(ctx, stageAt(state.metres).name.toUpperCase(), 480, 29, 13.5, '#ffd94d');
    ctx.fillStyle = '#5d4632';
    roundRect(ctx, 318, 46, 324, 11, 5);
    ctx.fill();
    const progress = Math.min(1, state.metres / FREEDOM_METRES);
    ctx.fillStyle = '#7fae56';
    roundRect(ctx, 318, 46, Math.max(11, 324 * progress), 11, 5);
    ctx.fill();
    text(ctx, '🌲', 318 + 324 * progress, 40, 15, '#ffffff');
    text(ctx, `${FREEDOM_METRES} m TO FREEDOM`, 480, 66, 10.5, 'rgba(255,233,176,0.85)');
    // Lives, top right.
    ctx.fillStyle = 'rgba(24,16,10,0.55)';
    roundRect(ctx, 806, 12, 140, 58, 10);
    ctx.fill();
    for (let i = 0; i < 3; i += 1) drawHeart(838 + i * 38, 46, i < state.lives);
    text(ctx, 'LIVES', 876, 24, 11, '#f3e2c7');
    // Farmer danger meter, bottom left: green while he lags, red when his net is close.
    const danger = 1 - (state.farmerGap - FARMER.catchGap) / (FARMER.maxGap - FARMER.catchGap);
    ctx.fillStyle = 'rgba(24,16,10,0.55)';
    roundRect(ctx, 14, VIEW.height - 44, 252, 32, 9);
    ctx.fill();
    text(ctx, 'FARMER', 26, VIEW.height - 28, 13, '#f3e2c7', 'left');
    ctx.fillStyle = '#5d4632';
    roundRect(ctx, 96, VIEW.height - 36, 158, 15, 7);
    ctx.fill();
    ctx.fillStyle = danger > 0.66 ? '#d23b2e' : danger > 0.4 ? '#e08a2e' : '#7fae56';
    roundRect(ctx, 96, VIEW.height - 36, Math.max(15, 158 * Math.min(1, Math.max(0, danger))), 15, 7);
    ctx.fill();
    if (state.popup !== null) text(ctx, state.popup.text, state.popup.x + 40, state.popup.y, 19, '#ffe9b0');
  }

  function drawButton(button, pulse) {
    ctx.fillStyle = '#c2571f';
    roundRect(ctx, button.x, button.y, button.w, button.h, 14);
    ctx.fill();
    ctx.strokeStyle = '#ffe9b0';
    ctx.lineWidth = 3;
    roundRect(ctx, button.x + 3, button.y + 3, button.w - 6, button.h - 6, 11);
    ctx.stroke();
    text(ctx, button.label, button.x + button.w / 2, button.y + button.h / 2 + 1, 21 + pulse, '#fff7e0');
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(30,16,6,0.42)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'GOBBLE RUN!', 480, 108, 74, '#ffb03a');
    text(ctx, '— THE GREAT TURKEY ESCAPE —', 480, 158, 22, '#ffe9b0');
    ctx.fillStyle = 'rgba(24,16,10,0.72)';
    roundRect(ctx, 232, 192, 496, 182, 14);
    ctx.fill();
    text(ctx, 'Thanksgiving is coming, and Farmer Gruff', 480, 222, 19, '#f7ead2');
    text(ctx, 'has picked YOU for dinner. Run 1,200 m to', 480, 248, 19, '#f7ead2');
    text(ctx, 'the Wild Woods — dodge fences, hay bales,', 480, 274, 19, '#f7ead2');
    text(ctx, 'roaring ovens and flying carving knives!', 480, 300, 19, '#f7ead2');
    text(ctx, 'SPACE / TAP top — jump · press again mid-air — flap', 480, 330, 15.5, '#ffd94d');
    text(ctx, '↓ / S / TAP bottom — duck under knives · grab corn to slow him', 480, 354, 15.5, '#ffd94d');
    const pulse = Math.sin(state.time * 4) > 0 ? 1 : 0;
    drawButton(buttonFor(SCREEN.title), pulse);
    if (best > 0) text(ctx, `Best score so far: ${best}`, 480, 486, 16, '#f3e2c7');
    text(ctx, 'or press SPACE to start', 480, 512, 14, 'rgba(255,255,255,0.75)');
  }

  function drawOver(state, best) {
    ctx.fillStyle = state.escaped ? 'rgba(16,44,20,0.62)' : 'rgba(52,10,8,0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    if (state.escaped) {
      text(ctx, 'YOU ESCAPED!', 480, 128, 66, '#a8e063');
      text(ctx, 'Free in the Wild Woods — no oven for this turkey!', 480, 176, 21, '#eaf7d2');
      text(ctx, '🦃💨', 480, 226, 44, '#ffffff');
    } else {
      text(ctx, 'CAUGHT!', 480, 128, 70, '#ff6b4a');
      text(ctx, state.lives <= 0 ? 'Three stumbles — and the net came down.' : 'Farmer Gruff\'s net wins this time…', 480, 176, 21, '#f7d9d2');
      text(ctx, 'So close to freedom. The oven stays cold — this time.', 480, 206, 17, '#f3e2c7');
    }
    ctx.fillStyle = 'rgba(24,16,10,0.72)';
    roundRect(ctx, 296, 252, 368, 138, 14);
    ctx.fill();
    text(ctx, `SCORE  ${Math.floor(state.score)}`, 480, 282, 25, '#ffe9b0');
    text(ctx, `Distance ${Math.floor(state.metres)} m of ${FREEDOM_METRES} m`, 480, 318, 18, '#f7ead2');
    text(ctx, `Near misses ${state.nearMisses} · Best ${Math.max(best, Math.floor(state.score))}`, 480, 348, 18, '#f7ead2');
    if (state.escaped) text(ctx, 'Freedom bonus +500 included!', 480, 376, 15, '#a8e063');
    drawButton(buttonFor(SCREEN.over), 0);
    text(ctx, 'or press SPACE to run again', 480, 502, 14, 'rgba(255,255,255,0.75)');
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(20,14,8,0.55)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    text(ctx, 'PAUSED', 480, 240, 52, '#ffe9b0');
    text(ctx, 'Press P or SPACE to keep running', 480, 292, 19, '#f7ead2');
  }

  /** Paint one frame: scenery, chase, HUD, then whichever screen sits on top. */
  function draw(state, screen, best) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawSky(state);
    drawLandmarks(state);
    drawGround(state);
    drawItems(state);
    drawFarmer(state);
    drawTurkey(state);
    if (screen !== SCREEN.title) drawHud(state, best);
    if (screen === SCREEN.title) drawTitle(state, best);
    else if (screen === SCREEN.over) drawOver(state, best);
    else if (screen === SCREEN.paused) drawPaused();
  }

  return { draw };
}
