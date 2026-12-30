import Phaser from 'phaser';
import { GAME_HEIGHT, GAME_WIDTH } from './config/game';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { IntroScene } from './scenes/IntroScene';
import { LevelScene } from './scenes/LevelScene';
import { BossScene } from './scenes/BossScene';
import { PauseScene } from './scenes/PauseScene';
import { ResultsScene } from './scenes/ResultsScene';
import { GameOverScene } from './scenes/GameOverScene';
import { LabScene } from './scenes/LabScene';
import { SaveManager } from './core/SaveManager';
import { InputManager, loadStoredBindings } from './input/InputManager';
import { AudioManager } from './audio/AudioManager';
import { GameServices } from './ui/SettingsPanel';
import { toast } from './ui/dom';

const config: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'game-canvas',
  width: GAME_WIDTH,
  height: GAME_HEIGHT,
  backgroundColor: '#121e30',
  pixelArt: true,
  roundPixels: true,
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  render: { antialias: false, powerPreference: 'high-performance' },
  audio: { disableWebAudio: false },
  scene: [BootScene, TitleScene, IntroScene, LevelScene, BossScene, PauseScene, ResultsScene, GameOverScene, LabScene],
  banner: false,
};

const game = new Phaser.Game(config);

const save = new SaveManager();
const settings = save.loadSettings();
const stored = loadStoredBindings();
const input = new InputManager({
  toggleSlide: settings.toggleSlide,
  bindings: stored?.keyboard,
  gamepad: stored?.gamepad,
});
input.attach();
const audio = new AudioManager(game, settings);
const services: GameServices = { save, audio, input, settings, touch: null };
game.registry.set('services', services);

save.onWarning = (message) => toast(message, 5000);
const unlock = (): void => audio.unlock();
window.addEventListener('pointerdown', unlock, { once: true });
window.addEventListener('keydown', unlock, { once: true });

if (import.meta.env.DEV) {
  (window as unknown as { __PEBBLE_GAME__?: Phaser.Game }).__PEBBLE_GAME__ = game;
}