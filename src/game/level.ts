import Phaser from 'phaser';
import { LAYERS, TILE } from '../assets';
import { LEVEL_DEFAULTS } from '../data/tuning';
import { isDir, type Dir } from './dir';

/** What a wall-layer cell is made of, from the tile's `kind` property in Tiled. */
export type Cell = 'floor' | 'brick' | 'steel';

export interface Spawn {
  type: string;
  x: number; // tile coordinates
  y: number;
  props: Record<string, unknown>;
}

export interface LevelData {
  name: string;
  width: number;
  height: number;
  cells: Cell[]; // row-major, width * height
  spawns: Spawn[];
  parTime: number;
  ammoExplosive: number;
  ammoMines: number;
}

/** Tiled writes properties as [{name, type, value}]; older exports as a plain object. */
export function readProps(raw: unknown): Record<string, unknown> {
  if (Array.isArray(raw)) {
    const out: Record<string, unknown> = {};
    for (const p of raw as { name: string; value: unknown }[]) out[p.name] = p.value;
    return out;
  }
  return (raw as Record<string, unknown>) ?? {};
}

function num(v: unknown, fallback: number): number {
  return typeof v === 'number' && Number.isFinite(v) ? v : fallback;
}

/** Reads the logical level (walls and spawns) out of a parsed Tiled map. */
export function readLevel(map: Phaser.Tilemaps.Tilemap, walls: Phaser.Tilemaps.TilemapLayer): LevelData {
  const { width, height } = map;
  const cells: Cell[] = new Array(width * height).fill('floor');
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const tile = walls.getTileAt(x, y);
      if (!tile || tile.index < 0) continue;
      const kind = readProps(tile.properties).kind;
      // bush, water and ice exist in the tileset but have no rules yet: they act as steel.
      cells[y * width + x] = kind === 'brick' ? 'brick' : kind === 'floor' ? 'floor' : 'steel';
    }
  }

  const layer = map.getObjectLayer(LAYERS.objects);
  const spawns: Spawn[] = (layer?.objects ?? []).map((o) => ({
    type: o.type ?? '',
    x: Math.floor(((o.x ?? 0) + (o.width ?? TILE) / 2) / TILE),
    y: Math.floor(((o.y ?? 0) + (o.height ?? TILE) / 2) / TILE),
    props: readProps(o.properties),
  }));

  const props = readProps(map.properties);
  return {
    name: typeof props.name === 'string' ? props.name : 'Untitled',
    width,
    height,
    cells,
    spawns,
    parTime: num(props.parTime, LEVEL_DEFAULTS.parTime),
    ammoExplosive: num(props.ammoExplosive, LEVEL_DEFAULTS.ammoExplosive),
    ammoMines: num(props.ammoMines, LEVEL_DEFAULTS.ammoMines),
  };
}

export function propDir(props: Record<string, unknown>, key: string, fallback: Dir): Dir {
  const v = props[key];
  return isDir(v) ? v : fallback;
}
