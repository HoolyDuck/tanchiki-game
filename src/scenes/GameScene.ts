import Phaser from 'phaser';
import { AUTOTILE, GROUND_REMAP, LAYERS, TEX, TILE, TILESET, type TexKey } from '../assets';
import { ENEMIES, EXPLOSION, PLAYER, WEAPONS } from '../data/tuning';
import { DIRS, DX, DY, OPPOSITE, type Dir } from '../game/dir';
import {
  Tank,
  center,
  type Barrel,
  type Door,
  type Mine,
  type Shot,
  type ShotKind,
  type Switch,
} from '../game/entities';
import { propDir, readLevel, type Cell, type LevelData } from '../game/level';

export const HUD_HEIGHT = 32;

type Weapon = 'bullet' | 'explosive';
type State = 'playing' | 'won' | 'lost';

const DEPTH = { pads: 2, props: 3, hull: 4, turret: 5, shots: 6, blast: 7, hud: 10 };
const SUBSTEP = 8; // max pixels a shot moves before its collision check
const HIT_HALF = 13; // half-size of a tank's hit box in pixels

const MOVE_KEYS: Record<string, Dir> = { W: 'up', A: 'left', S: 'down', D: 'right' };
const AIM_KEYS: Record<string, Dir> = { UP: 'up', LEFT: 'left', DOWN: 'down', RIGHT: 'right' };

export class GameScene extends Phaser.Scene {
  level!: LevelData;
  state: State = 'playing';
  elapsed = 0;
  weapon: Weapon = 'bullet';
  ammo = { explosive: 0, mines: 0 };
  player!: Tank;
  enemies: Tank[] = [];
  shots: Shot[] = [];
  mines: Mine[] = [];
  barrels: Barrel[] = [];
  doors: Door[] = [];
  switches: Switch[] = [];
  exit = { x: -1, y: -1 };

  private levelKey = 'level-01';
  private walls!: Phaser.Tilemaps.TilemapLayer;
  private firstGid = 1;
  private blasts: { x: number; y: number; delay: number }[] = [];
  private cooldowns = { bullet: 0, explosive: 0, mine: 0 };
  private heldMoves: Dir[] = [];
  private tapMove: Dir | undefined;
  private aimKeys!: Record<Dir, Phaser.Input.Keyboard.Key>;
  private hud!: Phaser.GameObjects.Text;

  constructor() {
    super('game');
  }

  init(data: { level?: string }): void {
    this.levelKey = data.level ?? this.levelKey;
    this.state = 'playing';
    this.elapsed = 0;
    this.weapon = 'bullet';
    this.enemies = [];
    this.shots = [];
    this.mines = [];
    this.barrels = [];
    this.doors = [];
    this.switches = [];
    this.blasts = [];
    this.heldMoves = [];
    this.tapMove = undefined;
    this.cooldowns = { bullet: 0, explosive: 0, mine: 0 };
  }

  create(): void {
    const map = this.make.tilemap({ key: this.levelKey });
    const tileset = map.addTilesetImage(TILESET, TILESET);
    if (!tileset) throw new Error(`Map ${this.levelKey} has no tileset named "${TILESET}"`);
    const remap = GROUND_REMAP;
    if (remap) {
      for (const row of map.getLayer(LAYERS.ground)?.data ?? []) {
        for (const tile of row) {
          const to = remap[tile.index - tileset.firstgid];
          if (to !== undefined) tile.index = to + tileset.firstgid;
        }
      }
    }
    map.createLayer(LAYERS.ground, tileset);
    const walls = map.createLayer(LAYERS.walls, tileset) as Phaser.Tilemaps.TilemapLayer | null; // CPU layer: tiles get removed
    if (!walls) throw new Error(`Map ${this.levelKey} has no "${LAYERS.walls}" layer`);
    this.walls = walls;
    this.firstGid = tileset.firstgid;
    this.level = readLevel(map, walls);
    this.ammo = { explosive: this.level.ammoExplosive, mines: this.level.ammoMines };

    this.spawnAll();
    this.setupInput();

    this.hud = this.add
      .text(8, map.heightInPixels + 8, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e6efe0' })
      .setDepth(DEPTH.hud);
    this.updateHud();
  }

  // ---------- setup ----------

  private spawnAll(): void {
    const img = (x: number, y: number, key: TexKey, depth: number) =>
      this.add.image(center(x), center(y), key).setDepth(depth);

    for (const s of this.level.spawns) {
      switch (s.type) {
        case 'player':
          this.player = new Tank(
            'player', s.x, s.y, propDir(s.props, 'facing', 'right'), PLAYER.hp, PLAYER.moveTime,
            img(s.x, s.y, TEX.playerHull, DEPTH.hull), img(s.x, s.y, TEX.playerTurret, DEPTH.turret),
          );
          break;
        case 'turret': {
          const t = new Tank(
            'turret', s.x, s.y, propDir(s.props, 'facing', 'left'), ENEMIES.turret.hp, 0,
            img(s.x, s.y, TEX.turretBase, DEPTH.hull), img(s.x, s.y, TEX.enemyTurret, DEPTH.turret),
          );
          t.cooldown = ENEMIES.turret.fireInterval;
          this.enemies.push(t);
          break;
        }
        case 'patroller': {
          const axis = s.props.axis === 'vertical' ? 'down' : 'right';
          const t = new Tank(
            'patroller', s.x, s.y, propDir(s.props, 'facing', axis), ENEMIES.patroller.hp,
            ENEMIES.patroller.moveTime,
            img(s.x, s.y, TEX.enemyHull, DEPTH.hull), img(s.x, s.y, TEX.enemyTurret, DEPTH.turret),
          );
          this.enemies.push(t);
          break;
        }
        case 'barrel':
          this.barrels.push({ x: s.x, y: s.y, lit: false, sprite: img(s.x, s.y, TEX.barrel, DEPTH.props) });
          break;
        case 'door':
          this.doors.push({
            x: s.x, y: s.y, id: String(s.props.id ?? ''), open: false,
            sprite: img(s.x, s.y, this.closedDoorTexture(s.x, s.y), DEPTH.props),
          });
          break;
        case 'switch':
          this.switches.push({
            x: s.x, y: s.y, opens: String(s.props.opens ?? ''), on: false,
            sprite: img(s.x, s.y, TEX.switchOff, DEPTH.props),
          });
          break;
        case 'mine':
          // Enemy mines are laid in Tiled and armed from the start.
          this.mines.push({
            side: 'enemy', x: s.x, y: s.y, armTimer: 0,
            sprite: img(s.x, s.y, TEX.enemyMine, DEPTH.pads),
          });
          break;
        case 'exit':
          this.exit = { x: s.x, y: s.y };
          img(s.x, s.y, TEX.exit, DEPTH.pads);
          break;
        default:
          console.warn(`Unknown object type "${s.type}" at ${s.x},${s.y}`);
      }
    }
    if (!this.player) throw new Error(`Map ${this.levelKey} has no player object`);
  }

  private setupInput(): void {
    const kb = this.input.keyboard!;
    for (const [code, dir] of Object.entries(MOVE_KEYS)) {
      const key = kb.addKey(code);
      key.on('down', () => {
        this.heldMoves = this.heldMoves.filter((d) => d !== dir);
        this.heldMoves.push(dir);
        this.tapMove = dir;
      });
      key.on('up', () => {
        this.heldMoves = this.heldMoves.filter((d) => d !== dir);
      });
    }
    const aim = {} as Record<Dir, Phaser.Input.Keyboard.Key>;
    for (const [code, dir] of Object.entries(AIM_KEYS)) {
      const key = kb.addKey(code);
      aim[dir] = key;
      key.on('down', () => this.onAimPressed(dir));
    }
    this.aimKeys = aim;
    kb.addKey('ONE').on('down', () => this.selectWeapon('bullet'));
    kb.addKey('TWO').on('down', () => this.selectWeapon('explosive'));
    kb.addKey('SPACE').on('down', () => this.dropMine());
    kb.addKey('R').on('down', () => this.scene.restart({ level: this.levelKey }));
  }

  // ---------- frame ----------

  update(_time: number, deltaMs: number): void {
    const dt = Math.min(deltaMs / 1000, 0.05);
    if (this.state === 'playing') {
      this.elapsed += dt;
      for (const k of ['bullet', 'explosive', 'mine'] as const) this.cooldowns[k] -= dt;
      this.updatePlayer(dt);
      for (const e of this.enemies) this.updateEnemy(e, dt);
      this.enemies = this.enemies.filter((e) => e.alive);
      this.updateMines(dt);
    }
    this.updateShots(dt);
    this.updateBlasts(dt);
    this.updateHud();
  }

  private updatePlayer(dt: number): void {
    const p = this.player;
    if (!p.alive) return;
    if (p.hurtTimer > 0) {
      p.hurtTimer -= dt;
      const visible = p.hurtTimer <= 0 || Math.floor(p.hurtTimer * 12) % 2 === 0;
      p.hull.setAlpha(visible ? 1 : 0.35);
      p.turret.setAlpha(visible ? 1 : 0.35);
    }

    // Holding an arrow keeps firing bullets (the current aim wins ties);
    // explosives fire once per press, from onAimPressed.
    if (this.weapon === 'bullet') {
      if (this.aimKeys[p.aim].isDown) this.tryFire(p.aim);
      else {
        const held = DIRS.find((d) => this.aimKeys[d].isDown);
        if (held) this.tryFire(held);
      }
    }

    this.stepMovement(p, dt, this.nextPlayerMove);
    p.sync();
  }

  /** Last held WASD key, or a tap that was released before the frame saw it. */
  private nextPlayerMove = (): Dir | undefined => {
    const dir = this.heldMoves[this.heldMoves.length - 1] ?? this.tapMove;
    this.tapMove = undefined;
    return dir;
  };

  /**
   * Slides a tank between tiles. When it arrives and still wants to move, the leftover
   * time carries into the next tile, so holding a key gives an even glide.
   */
  private stepMovement(t: Tank, dt: number, want: () => Dir | undefined): void {
    if (t.moving) {
      t.progress += dt / t.moveTime;
      if (t.progress < 1) return;
      const extra = t.progress - 1;
      t.arrive();
      this.onArrive(t);
      if (!t.alive) return;
      const dir = want();
      if (dir && this.tryStartMove(t, dir)) t.progress = Math.min(extra, 0.99);
      return;
    }
    const dir = want();
    if (dir) {
      if (!this.tryStartMove(t, dir)) t.facing = dir; // bump: turn to face the wall
    }
  }

  private tryStartMove(t: Tank, dir: Dir): boolean {
    const x = t.tx + DX[dir];
    const y = t.ty + DY[dir];
    if (!this.isFreeForTank(x, y, t)) return false;
    t.startMove(dir);
    return true;
  }

  private onArrive(t: Tank): void {
    if (t.role === 'player' && t.tx === this.exit.x && t.ty === this.exit.y) this.finish('won');
  }

  private onAimPressed(dir: Dir): void {
    if (this.state !== 'playing' || !this.player.alive) return;
    this.player.setAim(dir);
    this.player.sync();
    this.tryFire(dir);
  }

  private selectWeapon(w: Weapon): void {
    this.weapon = w;
  }

  private tryFire(dir: Dir): void {
    const p = this.player;
    p.setAim(dir);
    if (this.weapon === 'bullet') {
      if (this.cooldowns.bullet > 0) return;
      this.cooldowns.bullet = WEAPONS.bullet.cooldown;
      this.spawnShot('bullet', p, dir);
    } else {
      if (this.cooldowns.explosive > 0 || this.ammo.explosive <= 0) return;
      this.cooldowns.explosive = WEAPONS.explosive.cooldown;
      this.ammo.explosive--;
      this.spawnShot('explosive', p, dir);
    }
  }

  private dropMine(): void {
    const p = this.player;
    if (this.state !== 'playing' || !p.alive) return;
    if (this.cooldowns.mine > 0 || this.ammo.mines <= 0) return;
    const x = p.cx;
    const y = p.cy;
    if (this.mines.some((m) => m.x === x && m.y === y)) return;
    this.cooldowns.mine = WEAPONS.mine.cooldown;
    this.ammo.mines--;
    const sprite = this.add.image(center(x), center(y), TEX.mine).setDepth(DEPTH.pads).setAlpha(0.5);
    this.mines.push({ side: 'player', x, y, armTimer: WEAPONS.mine.armTime, sprite });
  }

  private spawnShot(kind: ShotKind, owner: Tank, dir: Dir): void {
    const tex = kind === 'bullet' ? TEX.bullet : kind === 'explosive' ? TEX.shell : TEX.enemyBullet;
    const speed =
      kind === 'bullet' ? WEAPONS.bullet.speed : kind === 'explosive' ? WEAPONS.explosive.speed : ENEMIES.bulletSpeed;
    const sprite = this.add.image(owner.x, owner.y, tex).setDepth(DEPTH.shots);
    this.shots.push({ kind, x: owner.x, y: owner.y, dir, speed, owner, sprite, alive: true });
  }

  // ---------- enemies ----------

  private updateEnemy(e: Tank, dt: number): void {
    if (!e.alive) return;
    e.cooldown -= dt;

    if (e.tellTimer >= 0) {
      e.tellTimer -= dt;
      this.flash(e, Math.floor(e.tellTimer * 20) % 2 === 0);
      if (e.tellTimer < 0) {
        this.flash(e, false);
        this.spawnShot('enemy', e, e.aim);
        e.cooldown = e.role === 'turret' ? ENEMIES.turret.fireInterval : ENEMIES.patroller.fireCooldown;
      }
      e.sync();
      return;
    }

    if (e.role === 'turret') {
      // One rule: fires along its facing on a fixed timer.
      if (e.cooldown <= ENEMIES.turret.tell) e.tellTimer = Math.max(e.cooldown, 0);
    } else if (e.role === 'patroller') {
      // One rule: drives back and forth on its line; fires when the player is ahead in plain sight.
      if (!e.moving && e.cooldown <= 0 && this.playerInSight(e)) {
        e.aim = e.facing;
        e.tellTimer = ENEMIES.patroller.tell;
      } else {
        this.stepMovement(e, dt, () => this.patrolDir(e));
      }
      e.aim = e.facing;
    }
    e.sync();
  }

  private patrolDir(e: Tank): Dir | undefined {
    if (this.isFreeForTank(e.tx + DX[e.facing], e.ty + DY[e.facing], e)) return e.facing;
    const back = OPPOSITE[e.facing];
    if (this.isFreeForTank(e.tx + DX[back], e.ty + DY[back], e)) return back;
    return undefined;
  }

  private playerInSight(e: Tank): boolean {
    const p = this.player;
    if (!p.alive) return false;
    let x = e.tx;
    let y = e.ty;
    for (let i = 0; i < Math.max(this.level.width, this.level.height); i++) {
      x += DX[e.facing];
      y += DY[e.facing];
      if (p.occupies(x, y)) return true;
      if (this.blocksShots(x, y)) return false;
    }
    return false;
  }

  private flash(e: Tank, on: boolean): void {
    if (on) e.turret.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
    else e.turret.clearTint().setTintMode(Phaser.TintModes.MULTIPLY);
  }

  private damage(t: Tank, amount: number): void {
    if (!t.alive) return;
    if (t.role === 'player') {
      if (t.hurtTimer > 0 || this.state !== 'playing') return;
      t.hurtTimer = PLAYER.hurtInvulnerable;
    }
    t.hp -= amount;
    if (t.role !== 'player') {
      t.hull.setTint(0xffffff).setTintMode(Phaser.TintModes.FILL);
      this.time.delayedCall(80, () => t.alive && t.hull.clearTint().setTintMode(Phaser.TintModes.MULTIPLY));
    }
    if (t.hp > 0) return;
    if (t.role === 'player') {
      t.hp = 0;
      t.hull.setAlpha(0.4).setTint(0x333333);
      t.turret.setAlpha(0.4).setTint(0x333333);
      t.alive = false;
      this.finish('lost');
    } else {
      t.destroy();
    }
  }

  // ---------- shots, mines, explosions ----------

  private updateShots(dt: number): void {
    for (const s of this.shots) {
      let left = s.speed * dt;
      while (left > 0 && s.alive) {
        const step = Math.min(SUBSTEP, left);
        left -= step;
        s.x += DX[s.dir] * step;
        s.y += DY[s.dir] * step;
        this.collideShot(s);
      }
      if (s.alive) s.sprite.setPosition(s.x, s.y);
      else s.sprite.destroy();
    }
    this.shots = this.shots.filter((s) => s.alive);
  }

  private collideShot(s: Shot): void {
    const tx = Math.floor(s.x / TILE);
    const ty = Math.floor(s.y / TILE);
    if (tx < 0 || ty < 0 || tx >= this.level.width || ty >= this.level.height) {
      s.alive = false;
      return;
    }

    const tank = this.tankHitBy(s);
    if (tank) {
      s.alive = false;
      if (s.kind === 'explosive') this.queueBlast(tank.cx, tank.cy, 0);
      else this.damage(tank, s.kind === 'bullet' ? WEAPONS.bullet.damage : ENEMIES.bulletDamage);
      return;
    }

    const barrel = this.barrelAt(tx, ty);
    if (barrel) {
      s.alive = false;
      this.lightBarrel(barrel, 0);
      return;
    }
    const sw = this.switchAt(tx, ty);
    if (sw) {
      s.alive = false;
      this.activateSwitch(sw);
      if (s.kind === 'explosive') this.queueBlast(tx, ty, 0);
      return;
    }
    const cell = this.cellAt(tx, ty);
    const door = this.doorAt(tx, ty);
    if (cell === 'floor' && !(door && !door.open)) return;

    s.alive = false;
    if (s.kind === 'explosive') this.queueBlast(tx, ty, 0);
    else if (cell === 'brick') this.breakBrick(tx, ty);
  }

  private tankHitBy(s: Shot): Tank | undefined {
    const hits = (t: Tank) => t.alive && t !== s.owner && Math.abs(t.x - s.x) < HIT_HALF && Math.abs(t.y - s.y) < HIT_HALF;
    if (s.kind === 'enemy') return hits(this.player) ? this.player : undefined;
    return this.enemies.find(hits);
  }

  private updateMines(dt: number): void {
    const lit = Math.floor(this.elapsed / WEAPONS.mine.blink) % 2 === 0;
    for (const m of this.mines) {
      if (m.armTimer > 0) {
        m.armTimer -= dt;
        if (m.armTimer <= 0) m.sprite.setAlpha(1);
        continue;
      }
      // Armed mines blink between their two frames.
      const key = m.side === 'player' ? (lit ? TEX.mineLit : TEX.mine) : lit ? TEX.enemyMineLit : TEX.enemyMine;
      if (m.sprite.texture.key !== key) m.sprite.setTexture(key);
      // Only a tank of the other side sets it off, and only that tank is hurt.
      const victim =
        m.side === 'player'
          ? this.enemies.find((e) => e.alive && e.cx === m.x && e.cy === m.y)
          : this.player.alive && this.player.cx === m.x && this.player.cy === m.y
            ? this.player
            : undefined;
      if (victim) {
        m.armTimer = Infinity; // spent
        m.sprite.destroy();
        this.mineBlast(m.x, m.y);
        this.damage(victim, WEAPONS.mine.damage);
      }
    }
    this.mines = this.mines.filter((m) => m.armTimer !== Infinity);
  }

  /** A mine's blast covers its own tile only: no area damage, walls or barrels. */
  private mineBlast(x: number, y: number): void {
    const blast = this.add.image(center(x), center(y), TEX.blast).setDepth(DEPTH.blast).setDisplaySize(TILE, TILE);
    this.tweens.add({ targets: blast, alpha: 0, duration: EXPLOSION.showTime * 1000, onComplete: () => blast.destroy() });
    this.cameras.main.shake(80, 0.003);
  }

  private lightBarrel(b: Barrel, delay: number): void {
    if (b.lit) return;
    b.lit = true;
    b.sprite.setTint(0xffe080);
    this.queueBlast(b.x, b.y, delay);
  }

  private queueBlast(x: number, y: number, delay: number): void {
    this.blasts.push({ x, y, delay });
  }

  private updateBlasts(dt: number): void {
    if (this.blasts.length === 0) return;
    const due = this.blasts.filter((b) => (b.delay -= dt) <= 0);
    this.blasts = this.blasts.filter((b) => b.delay > 0);
    for (const b of due) this.explode(b.x, b.y);
  }

  /** Explosion over the square of tiles around (x, y). */
  private explode(x: number, y: number): void {
    const r = EXPLOSION.radius;
    const blast = this.add.image(center(x), center(y), TEX.blast).setDepth(DEPTH.blast);
    blast.setDisplaySize((2 * r + 1) * TILE, (2 * r + 1) * TILE);
    this.tweens.add({ targets: blast, alpha: 0, duration: EXPLOSION.showTime * 1000, onComplete: () => blast.destroy() });
    this.cameras.main.shake(120, 0.004);

    const inArea = (tx: number, ty: number) => Math.abs(tx - x) <= r && Math.abs(ty - y) <= r;
    for (let ty = y - r; ty <= y + r; ty++) {
      for (let tx = x - r; tx <= x + r; tx++) {
        if (this.cellAt(tx, ty) === 'brick') this.breakBrick(tx, ty);
        const sw = this.switchAt(tx, ty);
        if (sw) this.activateSwitch(sw);
      }
    }
    for (const b of this.barrels) if (!b.lit && inArea(b.x, b.y)) this.lightBarrel(b, EXPLOSION.chainDelay);
    const here = this.barrels.filter((b) => b.x === x && b.y === y);
    for (const b of here) b.sprite.destroy();
    this.barrels = this.barrels.filter((b) => !(b.x === x && b.y === y));

    for (const t of [this.player, ...this.enemies]) {
      if (t.alive && inArea(t.cx, t.cy)) this.damage(t, EXPLOSION.damage);
    }
  }

  private breakBrick(x: number, y: number): void {
    this.level.cells[y * this.level.width + x] = 'floor';
    this.walls.removeTileAt(x, y);
    // Re-join the bricks around the hole so their edges close up.
    const base = AUTOTILE.brick;
    if (base === undefined) return;
    for (const d of DIRS) {
      const nx = x + DX[d];
      const ny = y + DY[d];
      if (this.cellAt(nx, ny) !== 'brick') continue;
      const same = (dx: number, dy: number) => (this.cellAt(nx + dx, ny + dy) === 'brick' ? 1 : 0);
      const mask = same(0, -1) | (same(1, 0) << 1) | (same(0, 1) << 2) | (same(-1, 0) << 3);
      this.walls.putTileAt(this.firstGid + base + mask, nx, ny);
    }
  }

  private activateSwitch(sw: Switch): void {
    if (sw.on) return;
    sw.on = true;
    sw.sprite.setTexture(TEX.switchOn);
    for (const d of this.doors) {
      if (d.id === sw.opens && !d.open) {
        d.open = true;
        d.sprite.setTexture(TEX.doorOpen);
      }
    }
  }

  // ---------- grid queries ----------

  cellAt(x: number, y: number): Cell {
    if (x < 0 || y < 0 || x >= this.level.width || y >= this.level.height) return 'steel';
    return this.level.cells[y * this.level.width + x];
  }

  private barrelAt(x: number, y: number): Barrel | undefined {
    return this.barrels.find((b) => b.x === x && b.y === y);
  }

  private switchAt(x: number, y: number): Switch | undefined {
    return this.switches.find((s) => s.x === x && s.y === y);
  }

  /** A door with walls above and below sits in a vertical wall; any other door uses the horizontal sprite. */
  private closedDoorTexture(x: number, y: number): TexKey {
    const wall = (cx: number, cy: number) => this.cellAt(cx, cy) !== 'floor';
    return wall(x, y - 1) && wall(x, y + 1) ? TEX.doorClosedV : TEX.doorClosed;
  }

  private doorAt(x: number, y: number): Door | undefined {
    return this.doors.find((d) => d.x === x && d.y === y);
  }

  /** Walls, closed doors, barrels and switches stop shots. Tanks are checked separately. */
  private blocksShots(x: number, y: number): boolean {
    const door = this.doorAt(x, y);
    return this.cellAt(x, y) !== 'floor' || !!(door && !door.open) || !!this.barrelAt(x, y) || !!this.switchAt(x, y);
  }

  isFreeForTank(x: number, y: number, self: Tank): boolean {
    if (this.blocksShots(x, y)) return false;
    if (self !== this.player && this.player.alive && this.player.occupies(x, y)) return false;
    return !this.enemies.some((e) => e !== self && e.alive && e.occupies(x, y));
  }

  // ---------- end of level and HUD ----------

  private finish(result: 'won' | 'lost'): void {
    if (this.state !== 'playing') return;
    this.state = result;
    const { width } = this.scale;
    const h = this.level.height * TILE;
    const lines =
      result === 'won'
        ? [
            'LEVEL CLEAR',
            `Time ${this.elapsed.toFixed(1)} s   par ${this.level.parTime} s`,
            this.elapsed <= this.level.parTime ? 'в…  Par-time star earned' : 'в†  Par time missed',
            '',
            'R to play again',
          ]
        : ['TANK DESTROYED', '', 'R to retry'];
    this.add.rectangle(width / 2, h / 2, 360, 150, 0x0d100c, 0.88).setStrokeStyle(2, 0x9af0b0).setDepth(DEPTH.hud);
    this.add
      .text(width / 2, h / 2, lines.join('\n'), {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#e6efe0',
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(DEPTH.hud + 1);
  }

  private updateHud(): void {
    const p = this.player;
    const sel = (w: Weapon) => (this.weapon === w ? '>' : ' ');
    this.hud.setText(
      `HP ${'в– '.repeat(Math.max(p.hp, 0))}${'в–Ў'.repeat(PLAYER.hp - Math.max(p.hp, 0))}` +
        `   ${sel('bullet')}1 Bullet  ${sel('explosive')}2 Explosive x${this.ammo.explosive}` +
        `   Space Mine x${this.ammo.mines}` +
        `   ${this.elapsed.toFixed(1)}s / par ${this.level.parTime}s`,
    );
  }

  /** Snapshot for playtests (dev builds expose the scene on window.__tanchiki). */
  debugState() {
    return {
      state: this.state,
      time: Number(this.elapsed.toFixed(2)),
      player: { x: this.player.tx, y: this.player.ty, hp: this.player.hp, facing: this.player.facing, aim: this.player.aim },
      ammo: { ...this.ammo },
      weapon: this.weapon,
      enemies: this.enemies.map((e) => ({ role: e.role, x: e.tx, y: e.ty, hp: e.hp })),
      barrels: this.barrels.length,
      doorsOpen: this.doors.filter((d) => d.open).length,
      shots: this.shots.length,
      mines: this.mines.map((m) => ({ side: m.side, x: m.x, y: m.y })),
      gameObjects: this.children.length,
    };
  }
}
