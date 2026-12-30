export interface TrackDef {
  id: string;
  file: string;
  title: string;
  loop: boolean;
  volume: number;
  bpm: number;
}

export const TRACKS: Record<string, TrackDef> = {
  title: { id: 'title', file: 'assets/music/title.ogg', title: "Pebble's Adventure", loop: true, volume: 0.72, bpm: 120 },
  frostfall: { id: 'frostfall', file: 'assets/music/frostfall.ogg', title: 'Frostfall Funk', loop: true, volume: 0.72, bpm: 152 },
  boss: { id: 'boss', file: 'assets/music/boss.ogg', title: 'Seal the Deal', loop: true, volume: 0.78, bpm: 162 },
  intro: { id: 'intro', file: 'assets/music/intro.ogg', title: 'The Missing Pebbles', loop: false, volume: 0.66, bpm: 100 },
  victory: { id: 'victory', file: 'assets/music/victory.ogg', title: 'Cool as Ice', loop: false, volume: 0.8, bpm: 128 },
  gameover: { id: 'gameover', file: 'assets/music/gameover.ogg', title: 'Slippery Situation', loop: false, volume: 0.75, bpm: 96 },
};

export const SFX = {
  gem: 'sfx-gem',
  jump: 'sfx-jump',
  slide: 'sfx-slide',
  dive: 'sfx-dive',
  splash: 'sfx-splash',
  bubble: 'sfx-bubble',
  enemy: 'sfx-enemy',
  hurt: 'sfx-hurt',
  health: 'sfx-health',
  extraLife: 'sfx-extra-life',
  checkpoint: 'sfx-checkpoint',
  bossHit: 'sfx-boss-hit',
  bossDown: 'sfx-boss-down',
  confirm: 'sfx-confirm',
  cancel: 'sfx-cancel',
  victory: 'sfx-victory',
} as const;

export const SFX_FILES: Record<string, string> = {
  [SFX.gem]: 'assets/sounds/gem.ogg',
  [SFX.jump]: 'assets/sounds/jump.ogg',
  [SFX.slide]: 'assets/sounds/slide.ogg',
  [SFX.dive]: 'assets/sounds/dive.ogg',
  [SFX.splash]: 'assets/sounds/splash.ogg',
  [SFX.bubble]: 'assets/sounds/bubble.ogg',
  [SFX.enemy]: 'assets/sounds/enemy.ogg',
  [SFX.hurt]: 'assets/sounds/hurt.ogg',
  [SFX.health]: 'assets/sounds/health.ogg',
  [SFX.extraLife]: 'assets/sounds/extra-life.ogg',
  [SFX.checkpoint]: 'assets/sounds/checkpoint.ogg',
  [SFX.bossHit]: 'assets/sounds/boss-hit.ogg',
  [SFX.bossDown]: 'assets/sounds/boss-down.ogg',
  [SFX.confirm]: 'assets/sounds/confirm.ogg',
  [SFX.cancel]: 'assets/sounds/cancel.ogg',
  [SFX.victory]: 'assets/sounds/victory.ogg',
};
