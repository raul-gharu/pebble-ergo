import Phaser from 'phaser';
import { Settings } from '../core/SaveManager';
import { SFX, TRACKS, TrackDef } from './tracks';

type MusicSound = Phaser.Sound.BaseSound & { setVolume(value: number): unknown };

/** One persistent music channel plus bounded SFX, shared across scene changes. */
export class AudioManager {
  private game: Phaser.Game;
  private settings: Settings;
  private music: MusicSound | null = null;
  private trackId: string | null = null;
  private lastSfxAt = new Map<string, number>();
  private activeVoices: { key: string; until: number }[] = [];
  private maxVoices = 8;

  constructor(game: Phaser.Game, settings: Settings) {
    this.game = game;
    this.settings = settings;
    this.applyVolumes();
  }

  updateSettings(settings: Settings): void {
    this.settings = settings;
    this.applyVolumes();
  }

  private applyVolumes(): void {
    this.game.sound.setMute(this.settings.muted);
    this.game.sound.setVolume(this.settings.masterVolume);
  }

  unlock(): void {
    const manager = this.game.sound as Phaser.Sound.WebAudioSoundManager;
    if (manager.context && manager.context.state === 'suspended') void manager.context.resume();
  }

  get currentTrack(): string | null {
    return this.trackId;
  }

  playMusic(id: string, scene: Phaser.Scene, fadeMs = 220): void {
    const track = TRACKS[id];
    if (!track) return;
    if (this.trackId === id && this.music && this.music.isPlaying) return;
    const previous = this.music;
    if (previous && this.trackId === id) {
      previous.resume();
      previous.setVolume(track.volume * this.settings.musicVolume);
      return;
    }
    this.trackId = id;
    const next = this.game.sound.add(id, { loop: track.loop, volume: 0 }) as MusicSound;
    this.music = next;
    next.play();
    const target = track.volume * this.settings.musicVolume;
    scene.tweens.add({
      targets: next,
      volume: target,
      duration: fadeMs,
      onUpdate: (tween) => next.setVolume(target * tween.progress),
    });
    if (previous) {
      scene.tweens.add({
        targets: previous,
        volume: 0,
        duration: fadeMs,
        onUpdate: (tween) => previous.setVolume((1 - tween.progress) * target),
        onComplete: () => {
          previous.stop();
          previous.destroy();
          if (this.music === previous) this.music = null;
        },
      });
    }
  }

  stopMusic(scene: Phaser.Scene, fadeMs = 180): void {
    const previous = this.music;
    if (!previous) return;
    this.music = null;
    this.trackId = null;
    scene.tweens.add({
      targets: previous,
      volume: 0,
      duration: fadeMs,
      onUpdate: (tween) => previous.setVolume(1 - tween.progress),
      onComplete: () => {
        previous.stop();
        previous.destroy();
      },
    });
  }

  pauseMusic(): void {
    if (this.music?.isPlaying) this.music.pause();
  }

  resumeMusic(): void {
    if (this.music?.isPaused) this.music.resume();
  }

  playSfx(key: string, options: { volume?: number; rate?: number; cooldownMs?: number } = {}): void {
    if (this.settings.muted) return;
    const now = performance.now();
    const cooldown = options.cooldownMs ?? 45;
    const last = this.lastSfxAt.get(key) ?? -Infinity;
    if (now - last < cooldown) return;
    this.activeVoices = this.activeVoices.filter((voice) => voice.until > now);
    if (this.activeVoices.length >= this.maxVoices) return;
    this.lastSfxAt.set(key, now);
    const volume = (options.volume ?? 1) * this.settings.sfxVolume;
    const played = this.game.sound.play(key, { volume, rate: options.rate ?? 1 });
    if (played) this.activeVoices.push({ key, until: now + 1100 });
  }

  stopAllSfx(): void {
    for (const key of Object.values(SFX)) this.game.sound.stopByKey(key);
    this.activeVoices = [];
  }

  stopTrack(): void {
    if (this.music) {
      this.music.stop();
      this.music.destroy();
      this.music = null;
      this.trackId = null;
    }
  }

  static track(id: string): TrackDef | undefined {
    return TRACKS[id];
  }
}