import Phaser from 'phaser';

// Every art hook lives here, so the real tileset and sprites can replace the
// placeholders without touching game code. See public/assets/README.md.

/** Size of one grid tile in pixels. Tiles, sprites and the Tiled maps all use it. */
export const TILE = 32;

/** Name of the tileset inside the Tiled maps, and its texture key. */
export const TILESET = 'tiles';

/** Layer names the Tiled maps must use. */
export const LAYERS = {
  ground: 'ground',
  walls: 'walls',
  objects: 'objects',
} as const;

/** Texture keys for everything that is not a map tile. */
export const TEX = {
  playerHull: 'player-hull',
  playerTurret: 'player-turret',
  enemyHull: 'enemy-hull',
  enemyTurret: 'enemy-turret',
  turretBase: 'turret-base',
  barrel: 'barrel',
  doorClosed: 'door-closed', // door in a horizontal wall
  doorClosedV: 'door-closed-v', // door in a vertical wall
  doorOpen: 'door-open',
  switchOff: 'switch-off',
  switchOn: 'switch-on',
  exit: 'exit',
  mine: 'mine',
  enemyMine: 'enemy-mine',
  mineLit: 'mine-lit', // blink frame of an armed mine
  enemyMineLit: 'enemy-mine-lit',
  bullet: 'bullet',
  shell: 'shell',
  enemyBullet: 'enemy-bullet',
  blast: 'blast',
} as const;
export type TexKey = (typeof TEX)[keyof typeof TEX];

/**
 * Art pack to load. The default is the "Toy box" pack; `?art=claude` or `?art=codex` loads one of
 * the realistic-direction proposals from `assets/packs/<name>/` (same tile ids, same sprite names).
 */
const PACKS = ['claude', 'codex', 'claude-v2', 'codex-v2'];
const requestedPack = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('art') ?? '';
export const ART_PACK = PACKS.includes(requestedPack) ? requestedPack : 'toybox';
/**
 * Round-2 packs add grass and asphalt ground (tile ids 80+). `?ground=grass` or `?ground=asphalt` repaints a
 * map's sand floor tiles with those, to preview one level on each ground; ids are tile ids without firstgid.
 */
const GROUNDS: Record<string, Record<number, number>> = {
  grass: { 0: 80, 3: 81, 4: 82, 5: 83, 6: 90, 7: 88 },
  asphalt: { 0: 84, 3: 85, 4: 86, 5: 87, 6: 89, 7: 89 },
};
const requestedGround = typeof location === 'undefined' ? '' : new URLSearchParams(location.search).get('ground') ?? '';
export const GROUND_REMAP: Record<number, number> | null = ART_PACK.endsWith('-v2') ? GROUNDS[requestedGround] ?? null : null;
const SPRITES_DIR = ART_PACK === 'toybox' ? 'assets/sprites' : `assets/packs/${ART_PACK}/sprites`;

/** Files loaded at boot. Served from public/. 32 px art. */
export const FILES = {
  tileset: ART_PACK === 'toybox' ? 'assets/tiles/toybox-tiles.png' : `assets/packs/${ART_PACK}/tiles.png`,
  levels: {
    'level-01': 'assets/maps/level-01.json',
  } as Record<string, string>,
  /**
   * Sprite images; a key left out falls back to a generated placeholder.
   * Sprites face up (north) and are centred on their tile.
   */
  sprites: {
    [TEX.playerHull]: `${SPRITES_DIR}/player-hull.png`,
    [TEX.playerTurret]: `${SPRITES_DIR}/player-turret.png`,
    [TEX.enemyHull]: `${SPRITES_DIR}/enemy-hull.png`,
    [TEX.enemyTurret]: `${SPRITES_DIR}/enemy-turret.png`,
    [TEX.turretBase]: `${SPRITES_DIR}/turret-base.png`,
    [TEX.barrel]: `${SPRITES_DIR}/barrel.png`,
    [TEX.doorClosed]: `${SPRITES_DIR}/door-closed.png`,
    [TEX.doorClosedV]: `${SPRITES_DIR}/door-closed-v.png`,
    [TEX.doorOpen]: `${SPRITES_DIR}/door-open.png`,
    [TEX.switchOff]: `${SPRITES_DIR}/switch-off.png`,
    [TEX.switchOn]: `${SPRITES_DIR}/switch-on.png`,
    [TEX.exit]: `${SPRITES_DIR}/exit.png`,
    [TEX.mine]: `${SPRITES_DIR}/mine.png`,
    [TEX.mineLit]: `${SPRITES_DIR}/mine-lit.png`,
    [TEX.enemyMine]: `${SPRITES_DIR}/enemy-mine.png`,
    [TEX.enemyMineLit]: `${SPRITES_DIR}/enemy-mine-lit.png`,
    [TEX.bullet]: `${SPRITES_DIR}/bullet.png`, // 8 x 8
    [TEX.shell]: `${SPRITES_DIR}/shell.png`, // 12 x 12
    [TEX.enemyBullet]: `${SPRITES_DIR}/enemy-bullet.png`, // 8 x 8
    [TEX.blast]: `${SPRITES_DIR}/blast.png`, // 96 x 96
  } as Partial<Record<TexKey, string>>,
};

/**
 * Tiles that join their neighbours of the same kind: tile ID = base + mask, where
 * mask adds 1 for a neighbour above, 2 right, 4 below, 8 left. Used to re-join walls
 * when a brick breaks. IDs are tile IDs in Tiled (without the tileset's firstgid).
 */
export const AUTOTILE: Partial<Record<string, number>> = {
  steel: 8,
  brick: 24,
};

/**
 * Draws flat-shape placeholders for every texture key that no file provided.
 * Tank hulls and turrets are drawn facing up; the game rotates them.
 */
export function makePlaceholderTextures(scene: Phaser.Scene): void {
  const draw = (key: TexKey, w: number, h: number, paint: (g: Phaser.GameObjects.Graphics) => void) => {
    if (scene.textures.exists(key)) return;
    const g = scene.make.graphics({}, false);
    paint(g);
    g.generateTexture(key, w, h);
    g.destroy();
  };

  const hull = (color: number, tread: number) => (g: Phaser.GameObjects.Graphics) => {
    g.fillStyle(tread).fillRect(3, 3, 7, 26).fillRect(22, 3, 7, 26);
    g.fillStyle(color).fillRoundedRect(7, 5, 18, 22, 3);
    g.lineStyle(1, 0x000000, 0.35);
    for (let y = 5; y < 29; y += 4) g.lineBetween(3, y, 10, y).lineBetween(22, y, 29, y);
  };
  const turret = (color: number) => (g: Phaser.GameObjects.Graphics) => {
    g.fillStyle(0x1d1d1d).fillRect(14, 1, 4, 15);
    g.fillStyle(color).fillCircle(16, 16, 7);
    g.lineStyle(1, 0x000000, 0.4).strokeCircle(16, 16, 7);
  };

  draw(TEX.playerHull, TILE, TILE, hull(0x4f8fc9, 0x2c3a46));
  draw(TEX.playerTurret, TILE, TILE, turret(0x8cc4f0));
  draw(TEX.enemyHull, TILE, TILE, hull(0xc0503e, 0x3e2a26));
  draw(TEX.enemyTurret, TILE, TILE, turret(0xe8907a));
  draw(TEX.turretBase, TILE, TILE, (g) => {
    g.fillStyle(0x4a3a36).fillRect(2, 2, 28, 28);
    g.fillStyle(0x6e5650).fillRect(5, 5, 22, 22);
    g.fillStyle(0x2a201e).fillCircle(5, 5, 2).fillCircle(27, 5, 2).fillCircle(5, 27, 2).fillCircle(27, 27, 2);
  });
  draw(TEX.barrel, TILE, TILE, (g) => {
    g.fillStyle(0xb5302a).fillCircle(16, 16, 12);
    g.fillStyle(0xe0c040).fillCircle(16, 16, 5);
    g.lineStyle(2, 0x5a1612).strokeCircle(16, 16, 12);
  });
  for (const key of [TEX.doorClosed, TEX.doorClosedV]) draw(key, TILE, TILE, (g) => {
    g.fillStyle(0xd8a828).fillRect(0, 0, 32, 32);
    g.fillStyle(0x2a2a2a);
    for (let i = -32; i < 32; i += 10) g.fillTriangle(i, 32, i + 5, 32, i + 37, 0).fillTriangle(i, 32, i + 32, 0, i + 37, 0);
    g.lineStyle(2, 0x5a4410).strokeRect(1, 1, 30, 30);
  });
  draw(TEX.doorOpen, TILE, TILE, (g) => {
    g.lineStyle(2, 0xd8a828, 0.6).strokeRect(1, 1, 30, 30);
  });
  draw(TEX.switchOff, TILE, TILE, (g) => {
    g.fillStyle(0x3a3a44).fillRect(4, 4, 24, 24);
    g.fillStyle(0xd03030).fillCircle(16, 16, 7);
    g.lineStyle(2, 0x9a9aa8).strokeRect(4, 4, 24, 24);
  });
  draw(TEX.switchOn, TILE, TILE, (g) => {
    g.fillStyle(0x3a3a44).fillRect(4, 4, 24, 24);
    g.fillStyle(0x40d060).fillCircle(16, 16, 7);
    g.lineStyle(2, 0x9a9aa8).strokeRect(4, 4, 24, 24);
  });
  draw(TEX.exit, TILE, TILE, (g) => {
    g.fillStyle(0x2f7a46).fillRect(2, 2, 28, 28);
    g.lineStyle(2, 0x9af0b0).strokeRect(4, 4, 24, 24).strokeRect(10, 10, 12, 12);
  });
  draw(TEX.mine, TILE, TILE, (g) => {
    g.fillStyle(0x2e2e26).fillCircle(16, 16, 8);
    g.fillStyle(0xf0d040).fillCircle(16, 16, 3);
  });
  draw(TEX.enemyMine, TILE, TILE, (g) => {
    g.fillStyle(0x2e2622).fillCircle(16, 16, 8);
    g.fillStyle(0xff4030).fillCircle(16, 16, 3);
    g.lineStyle(1, 0xff4030, 0.7).strokeCircle(16, 16, 10);
  });
  draw(TEX.mineLit, TILE, TILE, (g) => g.fillStyle(0x2e2e26).fillCircle(16, 16, 8).fillStyle(0xfff080).fillCircle(16, 16, 4));
  draw(TEX.enemyMineLit, TILE, TILE, (g) => g.fillStyle(0x2e2622).fillCircle(16, 16, 8).fillStyle(0xff9080).fillCircle(16, 16, 4));
  draw(TEX.bullet, 8, 8, (g) => g.fillStyle(0xfff2a0).fillCircle(4, 4, 3));
  draw(TEX.shell, 12, 12, (g) => g.fillStyle(0xff9a30).fillCircle(6, 6, 5).lineStyle(1, 0x5a2a00).strokeCircle(6, 6, 5));
  draw(TEX.enemyBullet, 8, 8, (g) => g.fillStyle(0xff5a5a).fillCircle(4, 4, 3));
  draw(TEX.blast, TILE * 3, TILE * 3, (g) => {
    g.fillStyle(0xff7a20, 0.55).fillRect(0, 0, TILE * 3, TILE * 3);
    g.fillStyle(0xffd060, 0.8).fillCircle(48, 48, 30);
    g.fillStyle(0xffffff, 0.9).fillCircle(48, 48, 12);
  });
}
