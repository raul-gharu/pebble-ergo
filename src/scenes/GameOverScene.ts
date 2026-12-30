import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from '../config/game';
import { newRun, services, setRun } from '../core/GameFlow';
import { button, clearUI, heading, panel, paragraph, uiRoot } from '../ui/dom';

export class GameOverScene extends Phaser.Scene {
  constructor() {
    super('gameover');
  }

  create(): void {
    const svc = services(this);
    svc.audio.playMusic('gameover', this);
    this.add.rectangle(0, 0, GAME_WIDTH, GAME_HEIGHT, 0x121e30).setOrigin(0);
    this.add.image(GAME_WIDTH / 2, 90, 'logo').setScale(0.7);
    const pebble = this.add.sprite(GAME_WIDTH / 2, 190, 'pebble', 'defeat-0').setOrigin(0.5, 1).setScale(1.4);
    pebble.play('pebble-defeat');
    const backdrop = document.createElement('div');
    backdrop.className = 'pp-overlay';
    backdrop.style.background = 'rgba(8,15,28,.45)';
    uiRoot().appendChild(backdrop);
    const root = panel(backdrop);
    heading(root, 'Slippery situation', 1);
    paragraph(root, 'Out of lives. Restart with five lives and a fresh run, or return to the title.', 'pp-help');
    const rowEl = document.createElement('div');
    rowEl.className = 'pp-row';
    root.appendChild(rowEl);
    button(rowEl, 'Restart', () => {
      const run = newRun(this, 'standard');
      svc.audio.playSfx('sfx-confirm');
      this.scene.start('level', { runId: run.data.runId });
    }, { primary: true });
    button(rowEl, 'Title', () => {
      setRun(this, null);
      this.scene.start('title');
    });
    root.querySelector<HTMLButtonElement>('button')?.focus();
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => clearUI());
  }
}
