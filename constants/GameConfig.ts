import { Dimensions } from 'react-native';

const { width, height } = Dimensions.get('window');

export const SCREEN_WIDTH = width;
export const SCREEN_HEIGHT = height;

export const APP_NAME = 'SPIN & CATCH';

// Configuration Flags
// Test thresholds only in development (expo start); release builds use the real ones
const DEBUG_ENABLED = __DEV__;
export const IS_DEBUG_MODE = DEBUG_ENABLED;

// Level Thresholds
export const LEVEL_THRESHOLDS = {
    LEVEL_2: DEBUG_ENABLED ? 2 : 20,
    LEVEL_3: DEBUG_ENABLED ? 4 : 50,
    LEVEL_4: DEBUG_ENABLED ? 5 : 70,
    LEVEL_5: DEBUG_ENABLED ? 7 : 100,
    LEVEL_6: DEBUG_ENABLED ? 9 : 120,
};

// What changes at each level (shown in the level banner)
export const LEVELS: { level: number; at: number; hint: string }[] = [
    { level: 1, at: 0, hint: 'Tap to spin the wheel.\nMatch the color on top!' },
    { level: 2, at: LEVEL_THRESHOLDS.LEVEL_2, hint: 'A 4th color joins the wheel' },
    { level: 3, at: LEVEL_THRESHOLDS.LEVEL_3, hint: 'Balls change color on the way down' },
    { level: 4, at: LEVEL_THRESHOLDS.LEVEL_4, hint: 'Balls come from below too!' },
    { level: 5, at: LEVEL_THRESHOLDS.LEVEL_5, hint: 'Ghost balls vanish mid-fall' },
    { level: 6, at: LEVEL_THRESHOLDS.LEVEL_6, hint: 'Spin direction flips after every catch' },
];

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

export const COLORS = {
    RED: '#FF5E5E',
    GREEN: '#00CC66',
    BLUE: '#5599FF',
    YELLOW: '#FFD700',
};

export type GameColor = typeof COLORS[keyof typeof COLORS];

// 3 Colors (Normal)
export const BASE_COLORS = [COLORS.RED, COLORS.GREEN, COLORS.BLUE] as const;

// 4 Colors (Hard) - Order matters for rotation logic
// R -> B -> G -> Y (Clockwise check needed)
export const ALL_COLORS = [COLORS.RED, COLORS.BLUE, COLORS.GREEN, COLORS.YELLOW] as const;

// Default for initial load
export const COLOR_ARRAY = BASE_COLORS;
