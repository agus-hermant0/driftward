// DRIFTWARD — tuning numbers, palette and names in one place.
// The playfield is a fixed logical world (WORLD) that the camera follows;
// the renderer scales it to the window, so no rule depends on screen size.

export const VIEW = { width: 1280, height: 720 };

export const WORLD = { width: 2560, height: 1600 };

/** Fixed simulation step, in seconds: 60 updates a second whatever the display rate. */
export const STEP = 1 / 60;

export const SHIP = {
  radius: 14,
  accel: 300, // px/s^2 while thrusting
  maxSpeed: 430, // px/s
  drag: 0.14, // per second; low on purpose, so the drift is felt
  turnRate: 7, // radians per second the nose chases the velocity
  thrustBurn: 6, // fuel per second at full thrust
  scanCost: 2, // fuel per scan
  scanRange: 280, // px from a site's centre
  dockRange: 110, // px from a site's centre counts as docked
};

export const MISSION = {
  startFuel: 100,
  maxFuel: 100,
  startTime: 720, // seconds on the mission clock (12:00)
  fragmentsToWin: 3,
  lowFuelAt: 20, // alarm below this
  lowTimeAt: 120, // alarm below this
};

export const SCAN = { sweepSeconds: 1.2, cooldownSeconds: 1.0 };

export const PALETTE = {
  space0: '#0b1338', // deep background, lifted so the scene is never black
  space1: '#1a2a5e', // nebula wash
  nebulaTeal: '#1d7d8f',
  nebulaViolet: '#5a34b0',
  nebulaAmber: '#9a5c1c',
  nebulaRose: '#a83a7a',
  nebulaGold: '#b08a2a',
  star: '#ffffff',
  starWarm: '#ffe9b8',
  hull: '#e8eef7', // ship hull
  hullShade: '#8fa3bd',
  flame: '#ffb347',
  flameCore: '#fff3c4',
  amber: '#f2b544', // UI accent
  teal: '#59d6c9', // UI secondary accent
  text: '#eef1f5',
  muted: '#aab6cc',
  danger: '#ff5d5d',
  panel: 'rgba(18, 30, 66, 0.78)',
  panelLine: 'rgba(160, 190, 240, 0.45)',
  line: 'rgba(89, 214, 201, 0.65)', // nav line
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
export const FONT_MONO = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';

/** The game's own names: ship, home, and the mission. All original. */
export const NAMES = {
  game: 'DRIFTWARD',
  subtitle: 'A survey of the far reaches',
  ship: 'SSV Kestrel',
  home: 'Halcyon Gate',
  beacon: 'Terminus Beacon',
};
