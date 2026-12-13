import type Phaser from 'phaser';
import { TILE } from '../assets';
import { ANGLE, DX, DY, OPPOSITE, type Dir } from './dir';

export type Role = 'player' | 'turret' | 'patroller';

/** Pixel centre of a tile. */
export const center = (t: number) => t * TILE + TILE / 2;

/**
 * A tank on the grid: the player, a fixed turret or a patroller. It sits on tile
 * (tx, ty); while moving it also holds the target tile (nx, ny) and slides between them.
 */
export class Tank {
  nx: number;
  ny: number;
  moving = false;
  progress = 0;
  alive = true;
  hurtTimer = 0;
  cooldown = 0; // enemies: time until they may fire again
  tellTimer = -1; // enemies: >= 0 while flashing before a shot
  readonly role: Role;
  tx: number;
  ty: number;
  facing: Dir;
  hp: number;
  moveTime: number;
  readonly hull: Phaser.GameObjects.Image;
  readonly turret: Phaser.GameObjects.Image;

  constructor(
    role: Role,
    tx: number,
    ty: number,
    facing: Dir,
    hp: number,
    moveTime: number,
    hull: Phaser.GameObjects.Image,
    turret: Phaser.GameObjects.Image,
  ) {
    this.role = role;
    this.tx = this.nx = tx;
    this.ty = this.ny = ty;
    this.facing = facing;
    this.hp = hp;
    this.moveTime = moveTime;
    this.hull = hull;
    this.turret = turret;
    this.sync();
  }

  get x(): number {
    return center(this.tx) + (center(this.nx) - center(this.tx)) * this.progress;
  }

  get y(): number {
    return center(this.ty) + (center(this.ny) - center(this.ty)) * this.progress;
  }

  /** The tile the tank counts as standing on: whichever its middle is closer to. */
  get cx(): number {
    return this.progress < 0.5 ? this.tx : this.nx;
  }

  get cy(): number {
    return this.progress < 0.5 ? this.ty : this.ny;
  }

  occupies(x: number, y: number): boolean {
    return (this.tx === x && this.ty === y) || (this.moving && this.nx === x && this.ny === y);
  }

  startMove(dir: Dir): void {
    this.facing = dir;
    this.nx = this.tx + DX[dir];
    this.ny = this.ty + DY[dir];
    this.moving = true;
  }

  arrive(): void {
    this.tx = this.nx;
    this.ty = this.ny;
    this.moving = false;
    this.progress = 0;
  }

  /** Turns in place. The barrel is fixed to the hull, so it turns too. */
  turn(dir: Dir): void {
    this.facing = dir;
  }

  /** Mid-slide U-turn: heads back to the tile it came from, from where it is now. */
  reverse(): void {
    [this.tx, this.nx] = [this.nx, this.tx];
    [this.ty, this.ny] = [this.ny, this.ty];
    this.progress = 1 - this.progress;
    this.facing = OPPOSITE[this.facing];
  }

  /** Copies grid state to the sprites. The barrel always points where the tank faces. */
  sync(): void {
    const x = this.x;
    const y = this.y;
    const angle = ANGLE[this.facing];
    this.hull.setPosition(x, y).setAngle(angle);
    this.turret.setPosition(x, y).setAngle(angle);
  }

  destroy(): void {
    this.alive = false;
    this.hull.destroy();
    this.turret.destroy();
  }
}

export type ShotKind = 'bullet' | 'explosive' | 'enemy';

export interface Shot {
  kind: ShotKind;
  x: number;
  y: number;
  dir: Dir;
  speed: number;
  owner: Tank;
  sprite: Phaser.GameObjects.Image;
  alive: boolean;
}

/** Which side laid a mine; it triggers only for the other side. */
export type Side = "player" | "enemy";

export interface Mine {
  side: Side;
  x: number;
  y: number;
  armTimer: number;
  sprite: Phaser.GameObjects.Image;
}

export interface Barrel {
  x: number;
  y: number;
  sprite: Phaser.GameObjects.Image;
  lit: boolean; // already set to explode
}

export interface Door {
  x: number;
  y: number;
  id: string;
  open: boolean;
  sprite: Phaser.GameObjects.Image;
}

export interface Switch {
  x: number;
  y: number;
  opens: string;
  on: boolean;
  sprite: Phaser.GameObjects.Image;
}
