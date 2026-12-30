import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { currentRun, services } from '../core/GameFlow';
import { button, clearUI, dialogue, uiRoot } from '../ui/dom';

const SCENES = [
  { image: 'intro-0', duration: 4.2, speaker: 'Narrator', text: 'The magical stones of Frostfall Coast keep the island bright.' },
  { image: 'intro-1', duration: 4.8, speaker: 'Captain Blubber', text: "A minor withdrawal from the island's sparkle account!" },
  { image: 'intro-2', duration: 4.5, speaker: 'Pebble', text: "That's not how borrowing works." },
  { image: 'intro-3', duration: 4.5, speaker: 'Narrator', text: 'Pebble tightens his scarf and sets off to recover the stones.' },
];

export class IntroScene extends Phaser.Scene {
  private index = 0;
  private elapsed = 0;
  private image!: Phaser.GameObjects.Image;
  private pausedForVisibility = false;
  private skipAllowed = false;
  private finished = false;

  constructor() {
    super('intro');
  }

  create(): void {
    const svc = services(this);
    this.skipAllowed = svc.save.loadIntroSeen();
    svc.audio.playMusic('intro', this);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x121e30).setOrigin(0);
    this.image = this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, SCENES[0].image).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.showCaption();
    if (this.skipAllowed) {
      const skip = button(uiRoot(), 'Skip intro', () => this.finish(), { className: 'pp-hud-button' });
      skip.setAttribute('aria-label', 'Skip intro');
    }
    this.input.keyboard?.on('keydown-ESC', () => this.togglePause());
    document.addEventListener('visibilitychange', this.onVisibility);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', this.onVisibility);
      clearUI();
    });
  }

  private onVisibility = (): void => {
    this.pausedForVisibility = document.visibilityState === 'hidden';
  };

  private togglePause(): void {
    this.pausedForVisibility = !this.pausedForVisibility;
    if (this.pausedForVisibility) dialogue('Paused', 'Press Esc to resume the story.');
    else document.querySelectorAll('.pp-dialogue').forEach((el) => el.remove());
  }

  private showCaption(): void {
    const scene = SCENES[this.index];
    dialogue(scene.speaker, scene.text);
  }

  private finish(): void {
    if (this.finished) return;
    this.finished = true;
    services(this).save.saveIntroSeen();
    clearUI();
    this.scene.start('level', { runId: currentRun(this)?.data.runId });
  }

  override update(_time: number, delta: number): void {
    if (this.finished || this.pausedForVisibility || document.visibilityState === 'hidden') return;
    const svc = services(this);
    const menu = svc.input.menuSnapshot();
    if (this.skipAllowed && menu.confirm) this.advance();
    if (menu.pause) this.togglePause();
    this.elapsed += delta / 1000;
    if (this.elapsed >= SCENES[this.index].duration) this.advance();
    if (svc.settings.reducedMotion) return;
    this.image.setScale(1 + Math.min(0.03, this.elapsed * 0.006));
  }

  private advance(): void {
    this.elapsed = 0;
    this.index += 1;
    if (this.index >= SCENES.length) {
      this.finish();
      return;
    }
    this.image.setTexture(SCENES[this.index].image).setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.showCaption();
  }
}