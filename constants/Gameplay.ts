/**
 * Special balls, power-ups, combos, bosses and game modes.
 */

export type GameMode = 'classic' | 'time' | 'zen' | 'sudden';
export const GAME_MODES: GameMode[] = ['classic', 'time', 'zen', 'sudden'];

export type BallKind = 'normal' | 'rainbow' | 'bomb' | 'gold' | 'powerup';
export type PowerUp = 'slow' | 'shield' | 'magnet' | 'double';

export const MODE_CONFIG: Record<GameMode, {
    fixedLevel: number | null; // null = levels progress normally
    canLose: boolean; // a miss ends the game
    bosses: boolean;
    bombs: boolean;
    coinMultiplier: number;
    durationMs: number | null; // time attack
    speedBoost: number; // multiplies ball speed
}> = {
    classic: { fixedLevel: null, canLose: true, bosses: true, bombs: true, coinMultiplier: 1, durationMs: null, speedBoost: 1 },
    time: { fixedLevel: 2, canLose: false, bosses: false, bombs: true, coinMultiplier: 0.5, durationMs: 60000, speedBoost: 1 },
    zen: { fixedLevel: 2, canLose: false, bosses: false, bombs: false, coinMultiplier: 0, durationMs: null, speedBoost: 0.75 },
    sudden: { fixedLevel: null, canLose: true, bosses: true, bombs: true, coinMultiplier: 2, durationMs: null, speedBoost: 1.8 },
};

/** Chance of each special ball per spawn (after the first few catches). */
export const SPECIAL_CHANCES = {
    powerup: 0.06,
    rainbow: 0.06,
    gold: 0.07,
    bomb: 0.07, // only from level 2 and in modes with bombs
    double: 0.06, // two balls of different colors back to back (level 2+)
};
export const SPECIALS_FROM_CATCH = 3;
export const DOUBLE_BALL_GAP_MS = 260;

export const GOLD_BALL_COINS = 5;

export const POWERUP_DURATION = {
    slow: 6000,
    double: 10000,
};
export const SLOW_FACTOR = 0.55;
export const MAGNET_CHARGES = 3;
export const MAX_SHIELDS = 3;

export const POWERUP_ICON: Record<PowerUp, 'hourglass' | 'shield' | 'magnet' | 'flash'> = {
    slow: 'hourglass',
    shield: 'shield',
    magnet: 'magnet',
    double: 'flash',
};
export const POWERUP_COLOR: Record<PowerUp, string> = {
    slow: '#5BC8FF',
    shield: '#7CFFB2',
    magnet: '#C08BFF',
    double: '#FFD24D',
};

// Combos & fever
export const FEVER_EVERY = 10; // consecutive catches
export const FEVER_MS = 8000;
export const FEVER_MUSIC_RATE = 1.25;

// Bosses
export const BOSS_HP = 3;
export const BOSS_SIZE = 58;
export const BOSS_BONUS_POINTS = 10;
export const BOSS_BONUS_COINS = 10;

// Time attack
export const TIME_PENALTY_MS = 2000;
