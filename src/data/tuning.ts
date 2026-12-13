// Every tunable number for the prototype. Times in seconds, speeds in pixels per second.
// Per-level values (par time, ammo budget) live in each Tiled map's properties instead.

export const PLAYER = {
  hp: 3,
  moveTime: 0.24, // seconds to slide one tile
  // Pressing a new direction while stopped turns in place; still holding it after
  // this long starts driving. A quick tap therefore only turns (to aim).
  turnHold: 0.12,
  hurtInvulnerable: 0.6,
};

export const WEAPONS = {
  bullet: { speed: 420, cooldown: 0.3, damage: 1 },
  explosive: { speed: 300, cooldown: 0.8 },
  // Mines blow up only their own tile and hurt only the tank that drives onto it.
  // Friendly mines (the player's) trigger on enemies; enemy mines (placed in Tiled) on the player.
  mine: { armTime: 1.0, cooldown: 0.5, damage: 2, blink: 0.5 },
};

export const EXPLOSION = {
  radius: 1, // tiles around the centre: 1 means a 3x3 area
  damage: 2,
  chainDelay: 0.15, // barrel-to-barrel delay so chains read on screen
  showTime: 0.35,
};

export const ENEMIES = {
  turret: { hp: 2, fireInterval: 1.6, tell: 0.4 },
  patroller: { hp: 2, moveTime: 0.4, fireCooldown: 1.2, tell: 0.35 },
  bulletSpeed: 260,
  bulletDamage: 1,
};

/** Defaults when a map leaves a property out. */
export const LEVEL_DEFAULTS = {
  parTime: 60,
  ammoExplosive: 0,
  ammoMines: 0,
};
