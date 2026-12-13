import './style.css';
import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { GameScene, HUD_HEIGHT } from './scenes/GameScene';
import { TILE } from './assets';

// The prototype level is 20 x 15 tiles; the HUD strip sits under it.
const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'app',
  width: 20 * TILE,
  height: 15 * TILE + HUD_HEIGHT,
  backgroundColor: '#1b1f1a',
  pixelArt: true,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  scene: [BootScene, GameScene],
});

// Debug handle for playtests and perf checks (dev builds only).
if (import.meta.env.DEV) {
  (window as unknown as { __tanchiki: unknown }).__tanchiki = {
    game,
    get scene() {
      return game.scene.getScene('game') as GameScene;
    },
  };
}
