// Gobble Run tuning: the field, the turkey, the farmer and the road to freedom.
// Every number the world and the renderer share lives here so the balance is one read away.

/** Logical stage size. The canvas is scaled to fit the window, never stretched. */
export const VIEW = { width: 960, height: 540 };

/** The ground line the turkey runs on, in logical pixels from the top. */
export const GROUND_Y = 452;

/** Fixed simulation step: the world advances in 1/60 s slices whatever the frame rate. */
export const STEP = 1 / 60;

/** Metres of road between the farm gate and the Wild Woods. Reach it and the turkey is free. */
export const FREEDOM_METRES = 1200;

/** Pixels scrolled per metre of road, so distance and screen motion agree. */
export const PIXELS_PER_METRE = 9;

export const TURKEY = {
  /** Fixed screen x: the world scrolls past the turkey, the turkey stays in frame. */
  x: 196,
  width: 74,
  height: 62,
  /** Shorter box while ducking, low enough to slide under a thrown carving knife. */
  duckHeight: 36,
  gravity: 2300,
  jumpVelocity: -1020,
  /** The mid-air wing flap: one weaker second jump. */
  flapVelocity: -860,
  fastFallVelocity: 1500,
  startLives: 3,
  /** Seconds of mercy blinking after a hit, so one fence cannot take two hearts. */
  mercySeconds: 1.25,
};

export const FARMER = {
  /** How far behind the turkey the farmer starts, in pixels of screen gap. */
  startGap: 300,
  maxGap: 340,
  /** At or under this gap his net lands: caught. */
  catchGap: 34,
  /** The gap he claws back each second while the turkey runs clean. */
  recoverPerSecond: 7,
  /** The gap lost the instant the turkey stumbles into something. */
  stumbleLoss: 95,
  /** The gap a corn cob buys back: a fed farmer is a slow farmer. */
  cornGain: 26,
  /** Every lunge cycle he surges for two seconds; the surge length in seconds. */
  lungeEverySeconds: 17,
  lungeSeconds: 2.1,
  lungeLossPerSecond: 26,
};

/** Scroll speed at the farm gate, and how much each metre of road adds, capped. */
export const SPEED = { start: 305, perMetre: 0.21, max: 575 };

/** Obstacle kinds, named for what the render switch and the spawner both use. */
export const KIND = {
  fence: 'fence',
  hay: 'hay',
  oven: 'oven',
  knife: 'knife',
  corn: 'corn',
};

/** World event flags returned by a step, so main.js can play sounds and announcements. */
export const EVENT = { hit: 1, corn: 2, caught: 4, escaped: 8, nearMiss: 16, jump: 32, flap: 64 };

/** The three legs of the escape, by metres: new scenery and new dangers on each. */
export const STAGES = [
  { until: 400, name: 'Sunny Acres Farmyard', sky: ['#8ec9e8', '#f7e3b0'], ground: '#9a6b3f' },
  { until: 820, name: 'The Kitchen Yard', sky: ['#f2a65a', '#f7d08a'], ground: '#8a5a34' },
  { until: Infinity, name: 'Edge of the Wild Woods', sky: ['#5f9e7a', '#d9e8a8'], ground: '#6f4f2e' },
];

/** The stage a distance falls in: farmyard, kitchen yard, or the woods' edge. */
export function stageAt(metres) {
  for (const stage of STAGES) if (metres < stage.until) return stage;
  return STAGES[STAGES.length - 1];
}

/** localStorage key for the best score kept between visits. */
export const BEST_KEY = 'gobble-run-best-score';
