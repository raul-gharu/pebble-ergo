import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { currentRun, formatTime, newRun, services, setRun } from '../core/GameFlow';
import { button, clearUI, heading, panel, paragraph, uiRoot } from '../ui/dom';

export class ResultsScene extends Phaser.Scene {
  constructor() {
    super('results');
  }

  create(): void {
    const svc = services(this);
    const run = currentRun(this);
    svc.audio.playMusic('victory', this);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg-sky').setDisplaySize(GAME_WIDTH, GAME_HEIGHT);
    this.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg-glacier').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setAlpha(0.7);
    const pebble = this.add.sprite(GAME_WIDTH / 2, 54, 'pebble', 'victory-0').setOrigin(0.5, 1).setScale(0.85);
    pebble.play('pebble-victory');
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    backdrop.style.background = 'rgba(8,15,28,.35)';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'Frostfall Coast complete!', 1);
    paragraph(root, 'Captain Blubber retreats, the magical stones return, and the island glows into sunset.', '');
    if (run) {
      paragraph(root, `Time ${formatTime(run.data.elapsedMs)}  ·  Score ${run.data.score}  ·  Pebbles ${run.data.pebbles}`, 'pp-help');
    }
    const rowEl = document.createElement('div');
    rowEl.className = 'pp-row';
    root.appendChild(rowEl);
    button(rowEl, 'Retry', () => {
      const difficulty = run?.data.difficulty ?? 'standard';
      const fresh = newRun(this, difficulty);
      svc.audio.playSfx('sfx-confirm');
      this.scene.start('level', { runId: fresh.data.runId });
    }, { primary: true });
    button(rowEl, 'Title', () => {
      setRun(this, null);
      this.scene.start('title');
    });
    root.querySelector<HTMLButtonElement>('button')?.focus();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => clearUI());
  }
}
