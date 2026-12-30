import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { ATLASES, AUDIO, IMAGES, PEBBLE_ANIMATIONS } from '../assets/manifest';

/** Loads the complete local payload, then hands off to the animated title. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super('boot');
  }

  preload(): void {
    this.load.image('boot-pixel', 'assets/ui/boot-pixel.png');
    for (const atlas of ATLASES) this.load.atlas(atlas.key, atlas.texture, atlas.data);
    for (const [key, path] of Object.entries(IMAGES)) this.load.image(key, path);
    for (const [key, path] of Object.entries(AUDIO)) this.load.audio(key, path);
    const bar = this.add.rectangle(GAME_WIDTH / 2, GAME_HEIGHT / 2 + 24, 160, 6, 0x233b5d);
    const fill = this.add.rectangle(bar.x - 78, bar.y, 4, 4, 0x62dccd).setOrigin(0, 0.5);
    this.add.text(GAME_WIDTH / 2, GAME_HEIGHT / 2 - 12, 'PEBBLE', {
      fontFamily: 'monospace', fontSize: '16px', color: '#b8e7f5',
    }).setOrigin(0.5);
    this.load.on('progress', (value: number) => fill.setDisplaySize(156 * value, 4));
    this.load.on('loaderror', (file: Phaser.Loader.File) => {
      console.warn(`Asset failed to load: ${file.key}`);
    });
  }

  create(): void {
    for (const anim of PEBBLE_ANIMATIONS) {
      const key = `pebble-${anim.key}`;
      if (this.anims.exists(key)) continue;
      this.anims.create({
        key,
        frames: anim.frames.map((frame) => ({ key: 'pebble', frame })),
        frameRate: anim.frameRate,
        repeat: anim.repeat,
      });
    }
    this.time.delayedCall(120, () => this.scene.start('title'));
  }
}