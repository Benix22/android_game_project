/**
 * Cosmetics. Game logic only uses color KEYS (R/B/G/Y); a skin decides how each key looks.
 */
export type ColorKey = 'R' | 'B' | 'G' | 'Y';
export type Palette = Record<ColorKey, string>;
export type WheelStyle = 'pie' | 'ring' | 'gap';

export interface WheelSkin {
    id: string;
    name: { en: string; es: string };
    price: number;
    palette: Palette;
    style: WheelStyle;
    symbols?: boolean; // draw shapes on wheel + balls (color-blind friendly)
}

export interface BackgroundSkin {
    id: string;
    name: { en: string; es: string };
    price: number;
    colors: [string, string]; // vertical gradient top -> bottom
    particle: string; // floating particle color
}

export const SYMBOLS: Record<ColorKey, string> = { R: '▲', B: '■', G: '●', Y: '◆' };

export const WHEEL_SKINS: WheelSkin[] = [
    {
        id: 'classic', name: { en: 'Classic', es: 'Clásica' }, price: 0, style: 'pie',
        palette: { R: '#FF5E5E', B: '#5599FF', G: '#00CC66', Y: '#FFD700' },
    },
    {
        id: 'access', name: { en: 'Clear Shapes', es: 'Formas' }, price: 0, style: 'pie', symbols: true,
        // Okabe–Ito color-blind safe palette
        palette: { R: '#D55E00', B: '#0072B2', G: '#009E73', Y: '#F0E442' },
    },
    {
        id: 'pastel', name: { en: 'Pastel', es: 'Pastel' }, price: 150, style: 'ring',
        palette: { R: '#FF9AA2', B: '#9AC8FF', G: '#A8E6CF', Y: '#FFE29A' },
    },
    {
        id: 'neon', name: { en: 'Neon', es: 'Neón' }, price: 300, style: 'gap',
        palette: { R: '#FF2E88', B: '#00E5FF', G: '#39FF14', Y: '#FFF01F' },
    },
    {
        id: 'ocean', name: { en: 'Ocean', es: 'Océano' }, price: 450, style: 'ring',
        palette: { R: '#FF6F61', B: '#1E90FF', G: '#20C997', Y: '#FFC145' },
    },
    {
        id: 'candy', name: { en: 'Candy', es: 'Caramelo' }, price: 650, style: 'gap',
        palette: { R: '#FF4D6D', B: '#7B61FF', G: '#2EC4B6', Y: '#FFB703' },
    },
    {
        id: 'royal', name: { en: 'Royal', es: 'Real' }, price: 1000, style: 'gap',
        palette: { R: '#E63946', B: '#4361EE', G: '#2A9D8F', Y: '#F4C430' },
    },
];

export const BACKGROUND_SKINS: BackgroundSkin[] = [
    { id: 'charcoal', name: { en: 'Charcoal', es: 'Carbón' }, price: 0, colors: ['#2A2A2A', '#1A1A1A'], particle: '#FFFFFF' },
    { id: 'midnight', name: { en: 'Midnight', es: 'Medianoche' }, price: 100, colors: ['#141E46', '#05070F'], particle: '#9DB4FF' },
    { id: 'sunset', name: { en: 'Sunset', es: 'Atardecer' }, price: 250, colors: ['#5B1E4E', '#1F0A1A'], particle: '#FFB36B' },
    { id: 'forest', name: { en: 'Forest', es: 'Bosque' }, price: 250, colors: ['#123D2E', '#06140F'], particle: '#9BFFB0' },
    { id: 'aurora', name: { en: 'Aurora', es: 'Aurora' }, price: 600, colors: ['#0B3B4F', '#2B0E3F'], particle: '#7CF5E0' },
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
