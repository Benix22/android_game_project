import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const SCREEN_WIDTH = width;
export const SCREEN_HEIGHT = height;

export const APP_NAME = 'SPIN & CATCH';

// Configuration Flags
// Test thresholds only in development (expo start); release builds use the real ones
const DEBUG_ENABLED = __DEV__;
export const IS_DEBUG_MODE = DEBUG_ENABLED;

// Test menu (tap the menu title 7 times). Set to false for the Google Play release!
export const ENABLE_DEBUG_MENU = true;

// Level Thresholds: a new level every 15 caught balls (2 in dev / "fast levels" test mode)
export const NORMAL_BALLS_PER_LEVEL = 15;
export const FAST_BALLS_PER_LEVEL = 2;
export let BALLS_PER_LEVEL = DEBUG_ENABLED ? FAST_BALLS_PER_LEVEL : NORMAL_BALLS_PER_LEVEL;
export const LEVEL_THRESHOLDS = {
    LEVEL_2: BALLS_PER_LEVEL,
    LEVEL_3: BALLS_PER_LEVEL * 2,
    LEVEL_4: BALLS_PER_LEVEL * 3,
    LEVEL_5: BALLS_PER_LEVEL * 4,
    LEVEL_6: BALLS_PER_LEVEL * 5,
};

type HintKey = 'hint1' | 'hint2' | 'hint3' | 'hint4' | 'hint5' | 'hint6';

// What changes at each level (hint shown in the level banner, see i18n)
export const LEVELS: { level: number; at: number; hint: HintKey }[] = [
    { level: 1, at: 0, hint: 'hint1' },
    { level: 2, at: LEVEL_THRESHOLDS.LEVEL_2, hint: 'hint2' },
    { level: 3, at: LEVEL_THRESHOLDS.LEVEL_3, hint: 'hint3' },
    { level: 4, at: LEVEL_THRESHOLDS.LEVEL_4, hint: 'hint4' },
    { level: 5, at: LEVEL_THRESHOLDS.LEVEL_5, hint: 'hint5' },
    { level: 6, at: LEVEL_THRESHOLDS.LEVEL_6, hint: 'hint6' },
];

/** Change balls per level at runtime (test menu). Updates the shared threshold objects in place. */
export const setBallsPerLevel = (n: number) => {
    BALLS_PER_LEVEL = n;
    LEVEL_THRESHOLDS.LEVEL_2 = n;
    LEVEL_THRESHOLDS.LEVEL_3 = n * 2;
    LEVEL_THRESHOLDS.LEVEL_4 = n * 3;
    LEVEL_THRESHOLDS.LEVEL_5 = n * 4;
    LEVEL_THRESHOLDS.LEVEL_6 = n * 5;
    LEVELS.forEach(l => { l.at = (l.level - 1) * n; });
};

export const getLevel = (score: number) => {
    let current = 1;
    for (const l of LEVELS) if (score >= l.at) current = l.level;
    return current;
};

export const GAME_CONFIG = {
    PADDLE_SIZE: 120, // Diameter of the rotating paddle
    BALL_SIZE: 20,
    PADDLE_Y_POS: height - 150, // Y position of the paddle center
    SPAWN_INTERVAL: 1500, // Initial spawn rate in ms
    SPEED_INCREMENT: 0.1, // How much speed increases per score
    LEVEL_BANNER_MS: 2200,
};

// Color keys used by the game logic (how they look depends on the equipped skin)
export const BASE_KEYS = ['R', 'G', 'B'] as const;
export const ALL_KEYS = ['R', 'B', 'G', 'Y'] as const;

// Fixed UI colors
export const UI = {
    RED: '#FF5E5E',
    YELLOW: '#FFD700',
};
