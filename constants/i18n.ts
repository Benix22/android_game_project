import { getLocales } from 'expo-localization';

export type Lang = 'en' | 'es';

const detect = (): Lang => {
    try {
        return getLocales()[0]?.languageCode === 'es' ? 'es' : 'en';
    } catch {
        return 'en';
    }
};

export const LANG: Lang = detect();

const STRINGS = {
    en: {
        play: 'PLAY',
        retry: 'RETRY',
        shop: 'SHOP',
        howToPlay: 'How to play',
        gameOver: 'GAME OVER',
        score: 'Score',
        newBest: '★ NEW BEST! ★',
        best: 'BEST',
        paused: 'PAUSED',
        tapToResume: 'Tap to resume',
        level: 'LEVEL',
        hint1: 'Tap to spin the wheel.\nMatch the color on top!',
        hint2: 'A 4th color joins the wheel',
        hint3: 'Balls change color on the way down',
        hint4: 'Balls come from below too!',
        hint5: 'Ghost balls vanish mid-fall',
        hint6: 'Spin direction flips after every catch',
        tutTitle: 'HOW TO PLAY',
        tut1: '👆 Tap anywhere to spin the wheel',
        tut2: '🎯 Catch each ball with the matching color on top',
        tut3: '💥 Wrong color = game over',
        tutCta: 'Tap to start',
        tutClose: 'Tap to close',
        wheels: 'Wheels',
        backgrounds: 'Backgrounds',
        equipped: 'Equipped',
        owned: 'Tap to equip',
        notEnough: 'Not enough coins',
        back: 'BACK',
        earned: 'earned',
        retryLevel: 'RETRY LEVEL',
        watchAd: 'WATCH AD',
        adLoading: 'Loading ad…',
        privacy: 'Privacy',
        buyQuestion: 'Buy this item?',
        buy: 'BUY',
        cancel: 'Cancel',
        common: 'Common',
        rare: 'Rare',
        epic: 'Epic',
        legendary: 'Legendary',
        lockedLevel: 'Reach level {n}',
        unlockedGold: '🏆 Golden Crown wheel unlocked!',
        dailyChest: 'DAILY CHEST',
        extraChest: 'EXTRA CHEST ▶',
        great: 'GREAT!',
        jackpot: 'JACKPOT!',
        chestTap: 'Tap the chest!',
    },
    es: {
        play: 'JUGAR',
        retry: 'REINTENTAR',
        shop: 'TIENDA',
        howToPlay: 'Cómo jugar',
        gameOver: 'FIN DEL JUEGO',
        score: 'Puntos',
        newBest: '★ ¡NUEVO RÉCORD! ★',
        best: 'RÉCORD',
        paused: 'PAUSA',
        tapToResume: 'Toca para continuar',
        level: 'NIVEL',
        hint1: 'Toca para girar la rueda.\n¡Haz coincidir el color de arriba!',
        hint2: 'Se añade un 4.º color a la rueda',
        hint3: 'Las bolas cambian de color al caer',
        hint4: '¡También llegan bolas desde abajo!',
        hint5: 'Bolas fantasma: desaparecen a mitad de camino',
        hint6: 'El giro se invierte tras cada acierto',
        tutTitle: 'CÓMO JUGAR',
        tut1: '👆 Toca en cualquier sitio para girar la rueda',
        tut2: '🎯 Atrapa cada bola con su mismo color arriba',
        tut3: '💥 Color equivocado = fin de la partida',
        tutCta: 'Toca para empezar',
        tutClose: 'Toca para cerrar',
        wheels: 'Ruedas',
        backgrounds: 'Fondos',
        equipped: 'Equipada',
        owned: 'Toca para usar',
        notEnough: 'Faltan monedas',
        back: 'VOLVER',
        earned: 'ganadas',
        retryLevel: 'REPETIR NIVEL',
        watchAd: 'VER ANUNCIO',
        adLoading: 'Cargando anuncio…',
        privacy: 'Privacidad',
        buyQuestion: '¿Comprar este artículo?',
        buy: 'COMPRAR',
        cancel: 'Cancelar',
        common: 'Común',
        rare: 'Rara',
        epic: 'Épica',
        legendary: 'Legendaria',
        lockedLevel: 'Llega al nivel {n}',
        unlockedGold: '🏆 ¡Rueda Corona dorada desbloqueada!',
        dailyChest: 'COFRE DIARIO',
        extraChest: 'COFRE EXTRA ▶',
        great: '¡GENIAL!',
        jackpot: '¡PREMIO GORDO!',
        chestTap: '¡Toca el cofre!',
    },
} as const;

export type StringKey = keyof (typeof STRINGS)['en'];

export const t = (key: StringKey, vars?: Record<string, string | number>) => {
    let text: string = STRINGS[LANG][key];
    if (vars) for (const [k, v] of Object.entries(vars)) text = text.replace(`{${k}}`, String(v));
    return text;
};
