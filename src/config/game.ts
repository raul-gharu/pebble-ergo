/** Logical render resolution: wide 16:9 pixel-art viewport. World units are pixels. */
export const GAME_WIDTH = 424;
export const GAME_HEIGHT = 240;
export const FIXED_STEP_MS = 1000 / 60;
export const MAX_CATCH_UP_STEPS = 5;
export const CONTENT_VERSION = 1;
export const SAVE_SCHEMA_VERSION = 1;
export const LEVEL_SCHEMA_VERSION = 1;
const viteEnv = (import.meta as ImportMeta & { env?: { DEV?: boolean; VITE_DEBUG?: string } }).env;
export const DEBUG_BUILD = viteEnv?.DEV === true || viteEnv?.VITE_DEBUG === '1';
export const ASSET_ROOT = 'assets';
