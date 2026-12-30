import { SFX_FILES, TRACKS } from '../audio/tracks';

export const ATLASES = [
  { key: 'pebble', texture: 'assets/characters/pebble.png', data: 'assets/characters/pebble.json' },
  { key: 'frostbot', texture: 'assets/enemies/frostbot.png', data: 'assets/enemies/frostbot.json' },
  { key: 'snowhopper', texture: 'assets/enemies/snowhopper.png', data: 'assets/enemies/snowhopper.json' },
  { key: 'aquabot', texture: 'assets/enemies/aquabot.png', data: 'assets/enemies/aquabot.json' },
  { key: 'blubber', texture: 'assets/bosses/blubber.png', data: 'assets/bosses/blubber.json' },
];

export const IMAGES: Record<string, string> = {
  'tile-snow': 'assets/environments/tile-snow.png',
  'tile-ice': 'assets/environments/tile-ice.png',
  'tile-rock': 'assets/environments/tile-rock.png',
  'tile-crystal': 'assets/environments/tile-crystal.png',
  'ice-arch': 'assets/environments/ice-arch.png',
  spire: 'assets/environments/spire.png',
  'crystal-cluster': 'assets/environments/crystal-cluster.png',
  ruin: 'assets/environments/ruin.png',
  crane: 'assets/environments/crane.png',
  'penguin-colony': 'assets/environments/penguin-colony.png',
  'waterfall-0': 'assets/environments/waterfall-0.png',
  'waterfall-1': 'assets/environments/waterfall-1.png',
  'waterfall-2': 'assets/environments/waterfall-2.png',
  'waterfall-3': 'assets/environments/waterfall-3.png',
  heart: 'assets/ui/heart.png',
  'heart-empty': 'assets/ui/heart-empty.png',
  gem: 'assets/ui/gem.png',
  life: 'assets/ui/life.png',
  checkpoint: 'assets/ui/checkpoint.png',
  icicle: 'assets/ui/icicle.png',
  spikes: 'assets/ui/spikes.png',
  snowball: 'assets/ui/snowball.png',
  shockwave: 'assets/ui/shockwave.png',
  logo: 'assets/ui/logo.png',
  'bg-sky': 'assets/backgrounds/sky.png',
  'bg-mountains': 'assets/backgrounds/mountains.png',
  'bg-glacier': 'assets/backgrounds/glacier.png',
  'bg-cliffs': 'assets/backgrounds/cliffs.png',
  'bg-foreground': 'assets/backgrounds/foreground.png',
  'bg-title': 'assets/backgrounds/title.png',
  'intro-0': 'assets/backgrounds/intro-0.png',
  'intro-1': 'assets/backgrounds/intro-1.png',
  'intro-2': 'assets/backgrounds/intro-2.png',
  'intro-3': 'assets/backgrounds/intro-3.png',
};

export const AUDIO: Record<string, string> = {
  ...Object.fromEntries(Object.values(TRACKS).map((track) => [track.id, track.file])),
  ...SFX_FILES,
};

export const PEBBLE_ANIMATIONS: { key: string; frames: string[]; frameRate: number; repeat: number }[] = [
  { key: 'idle', frames: Array.from({ length: 8 }, (_, i) => `idle-${i}`), frameRate: 7, repeat: -1 },
  { key: 'run', frames: Array.from({ length: 8 }, (_, i) => `run-${i}`), frameRate: 12, repeat: -1 },
  { key: 'jump', frames: Array.from({ length: 4 }, (_, i) => `jump-${i}`), frameRate: 10, repeat: 0 },
  { key: 'fall', frames: Array.from({ length: 4 }, (_, i) => `fall-${i}`), frameRate: 10, repeat: -1 },
  { key: 'land', frames: Array.from({ length: 4 }, (_, i) => `land-${i}`), frameRate: 14, repeat: 0 },
  { key: 'slide', frames: Array.from({ length: 6 }, (_, i) => `slide-${i}`), frameRate: 14, repeat: -1 },
  { key: 'dive', frames: Array.from({ length: 6 }, (_, i) => `dive-${i}`), frameRate: 14, repeat: 0 },
  { key: 'swim', frames: Array.from({ length: 8 }, (_, i) => `swim-${i}`), frameRate: 12, repeat: -1 },
  { key: 'skid', frames: Array.from({ length: 6 }, (_, i) => `skid-${i}`), frameRate: 14, repeat: 0 },
  { key: 'hurt', frames: Array.from({ length: 4 }, (_, i) => `hurt-${i}`), frameRate: 12, repeat: -1 },
  { key: 'defeat', frames: Array.from({ length: 8 }, (_, i) => `defeat-${i}`), frameRate: 10, repeat: 0 },
  { key: 'victory', frames: Array.from({ length: 12 }, (_, i) => `victory-${i}`), frameRate: 10, repeat: 0 },
];