/**
 * Cosmetics. Game logic only uses color KEYS (R/B/G/Y); a skin decides how each key looks.
 */
export type ColorKey = 'R' | 'B' | 'G' | 'Y';
export type Palette = Record<ColorKey, string>;
export type WheelStyle = 'pie' | 'ring' | 'gap';
export type Rarity = 'common' | 'rare' | 'epic' | 'legendary';
/** Special wheel artwork (default = flat colors). */
export type WheelRender = 'basic' | 'galaxy' | 'fruit' | 'electric' | 'gold';
export type BallLook = 'basic' | 'planet' | 'fruit' | 'neonRing' | 'gem';
export type TrailLook = 'none' | 'glow' | 'stardust' | 'juice' | 'electric' | 'gold';
export type CatchEffect = 'burst' | 'stars' | 'splash' | 'zap' | 'coins';
export type HitSound = 'default' | 'chime' | 'pop' | 'zap' | 'coin';

export interface WheelSkin {
    id: string;
    name: { en: string; es: string };
    price: number;
    rarity: Rarity;
    palette: Palette;
    style: WheelStyle;
    symbols?: boolean; // draw shapes on wheel + balls (color-blind friendly)
    render?: WheelRender;
    ball?: BallLook;
    trail?: TrailLook;
    effect?: CatchEffect;
    sound?: HitSound;
    unlockLevel?: number; // achievement: can't be bought, unlocks when reaching this level
}

export interface BackgroundSkin {
    id: string;
    name: { en: string; es: string };
    price: number;
    rarity: Rarity;
    colors: [string, string]; // vertical gradient top -> bottom
    particle: string; // floating particle color
}

export const RARITY_COLORS: Record<Rarity, string> = {
    common: '#9AA0A6',
    rare: '#4DA3FF',
    epic: '#B26BFF',
    legendary: '#FFC83D',
};

export const SYMBOLS: Record<ColorKey, string> = { R: '▲', B: '■', G: '●', Y: '◆' };

export const WHEEL_SKINS: WheelSkin[] = [
    {
        id: 'classic', name: { en: 'Classic', es: 'Clásica' }, price: 0, rarity: 'common', style: 'pie',
        palette: { R: '#FF5E5E', B: '#5599FF', G: '#00CC66', Y: '#FFD700' },
    },
    {
        id: 'access', name: { en: 'Clear Shapes', es: 'Formas' }, price: 0, rarity: 'common', style: 'pie', symbols: true,
        // Okabe–Ito color-blind safe palette
        palette: { R: '#D55E00', B: '#0072B2', G: '#009E73', Y: '#F0E442' },
    },
    {
        id: 'pastel', name: { en: 'Pastel', es: 'Pastel' }, price: 150, rarity: 'common', style: 'ring',
        palette: { R: '#FF9AA2', B: '#9AC8FF', G: '#A8E6CF', Y: '#FFE29A' },
    },
    {
        id: 'neon', name: { en: 'Fluo', es: 'Flúor' }, price: 300, rarity: 'rare', style: 'gap', trail: 'glow',
        palette: { R: '#FF2E88', B: '#00E5FF', G: '#39FF14', Y: '#FFF01F' },
    },
    {
        id: 'ocean', name: { en: 'Ocean', es: 'Océano' }, price: 450, rarity: 'rare', style: 'ring', trail: 'glow',
        palette: { R: '#FF6F61', B: '#1E90FF', G: '#20C997', Y: '#FFC145' },
    },
    {
        id: 'candy', name: { en: 'Candy', es: 'Caramelo' }, price: 650, rarity: 'rare', style: 'gap', trail: 'glow',
        palette: { R: '#FF4D6D', B: '#7B61FF', G: '#2EC4B6', Y: '#FFB703' },
    },
    {
        id: 'royal', name: { en: 'Royal', es: 'Real' }, price: 1000, rarity: 'epic', style: 'gap', trail: 'glow', effect: 'stars',
        palette: { R: '#E63946', B: '#4361EE', G: '#2A9D8F', Y: '#F4C430' },
    },
    {
        id: 'fruit', name: { en: 'Fruit Party', es: 'Frutas' }, price: 1200, rarity: 'epic', style: 'pie',
        render: 'fruit', ball: 'fruit', trail: 'juice', effect: 'splash', sound: 'pop',
        palette: { R: '#FF4F5E', B: '#5B6CF0', G: '#7BC043', Y: '#FFE14D' },
    },
    {
        id: 'galaxy', name: { en: 'Galaxy', es: 'Galaxia' }, price: 1500, rarity: 'epic', style: 'gap',
        render: 'galaxy', ball: 'planet', trail: 'stardust', effect: 'stars', sound: 'chime',
        palette: { R: '#FF4D8D', B: '#4D7CFF', G: '#3DDC97', Y: '#FFD24D' },
    },
    {
        id: 'electric', name: { en: 'Electric Neon', es: 'Neón eléctrico' }, price: 2500, rarity: 'legendary', style: 'gap',
        render: 'electric', ball: 'neonRing', trail: 'electric', effect: 'zap', sound: 'zap',
        palette: { R: '#FF2E63', B: '#00D1FF', G: '#00FF9C', Y: '#FFE600' },
    },
    {
        id: 'gold', name: { en: 'Golden Crown', es: 'Corona dorada' }, price: 0, rarity: 'legendary', style: 'pie', unlockLevel: 6,
        render: 'gold', ball: 'gem', trail: 'gold', effect: 'coins', sound: 'coin',
        palette: { R: '#E0115F', B: '#1F5FD6', G: '#2EB872', Y: '#FFB300' },
    },
];

export const BACKGROUND_SKINS: BackgroundSkin[] = [
    { id: 'charcoal', name: { en: 'Charcoal', es: 'Carbón' }, price: 0, rarity: 'common', colors: ['#2A2A2A', '#1A1A1A'], particle: '#FFFFFF' },
    { id: 'midnight', name: { en: 'Midnight', es: 'Medianoche' }, price: 100, rarity: 'common', colors: ['#141E46', '#05070F'], particle: '#9DB4FF' },
    { id: 'sunset', name: { en: 'Sunset', es: 'Atardecer' }, price: 250, rarity: 'rare', colors: ['#5B1E4E', '#1F0A1A'], particle: '#FFB36B' },
    { id: 'forest', name: { en: 'Forest', es: 'Bosque' }, price: 250, rarity: 'rare', colors: ['#123D2E', '#06140F'], particle: '#9BFFB0' },
    { id: 'aurora', name: { en: 'Aurora', es: 'Aurora' }, price: 600, rarity: 'epic', colors: ['#0B3B4F', '#2B0E3F'], particle: '#7CF5E0' },
];

export const DEFAULT_SHOP = {
    coins: 0,
    ownedWheels: ['classic', 'access'],
    ownedBackgrounds: ['charcoal'],
    wheel: 'classic',
    background: 'charcoal',
};
export type ShopState = typeof DEFAULT_SHOP;

export const getWheel = (id: string) => WHEEL_SKINS.find(s => s.id === id) ?? WHEEL_SKINS[0];
export const getBackground = (id: string) => BACKGROUND_SKINS.find(s => s.id === id) ?? BACKGROUND_SKINS[0];

/** Coins earned: 1 per catch + 5 per level reached beyond the one the game started at. */
export const coinsForGame = (startScore: number, startLevel: number, score: number, level: number) =>
    (score - startScore) + 5 * (level - startLevel);

/** Price to restart a game from the level where you lost. */
export const RETRY_LEVEL_COST = 100;

/** Daily chest reward: mostly small, sometimes a jackpot. */
export const rollChestReward = () => {
    const r = Math.random();
    if (r < 0.6) return 20 + Math.floor(Math.random() * 21); // 20-40
    if (r < 0.9) return 50 + Math.floor(Math.random() * 31); // 50-80
    return 150; // jackpot
};
export const CHEST_JACKPOT = 150;
