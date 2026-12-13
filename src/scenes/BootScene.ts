import Phaser from 'phaser';
import { FILES, TILESET, makePlaceholderTextures } from '../assets';

/** Loads the tileset, maps and any real sprites, then fills the rest with placeholders. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image(TILESET, FILES.tileset);
    for (const [key, url] of Object.entries(FILES.levels)) this.load.tilemapTiledJSON(key, url);
    for (const [key, url] of Object.entries(FILES.sprites)) if (url) this.load.image(key, url);
  }

  create(): void {
    makePlaceholderTextures(this);
    this.scene.start('game', { level: 'level-01' });
  }
}
