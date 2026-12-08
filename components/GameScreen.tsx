import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    FadeInDown,
    FadeOut,
    interpolateColor,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import { AD_RETRIES_PER_RUN } from '../constants/Ads';
import {
    ALL_KEYS,
    BALLS_PER_LEVEL,
    BASE_KEYS,
    ENABLE_DEBUG_MENU,
    FAST_BALLS_PER_LEVEL,
    GAME_CONFIG,
    getLevel,
    LEVELS,
    NORMAL_BALLS_PER_LEVEL,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    setBallsPerLevel,
    UI,
} from '../constants/GameConfig';
import {
    BallKind,
    BOSS_BONUS_COINS,
    BOSS_BONUS_POINTS,
    BOSS_HP,
    DOUBLE_BALL_GAP_MS,
    FEVER_EVERY,
    FEVER_MS,
    FEVER_MUSIC_RATE,
    GameMode,
    GOLD_BALL_COINS,
    MAGNET_CHARGES,
    MAX_SHIELDS,
    MODE_CONFIG,
    POWERUP_COLOR,
    POWERUP_DURATION,
    POWERUP_ICON,
    PowerUp,
    SLOW_FACTOR,
    SPECIAL_CHANCES,
    SPECIALS_FROM_CATCH,
    TIME_PENALTY_MS,
} from '../constants/Gameplay';
import { StringKey, t } from '../constants/i18n';
import {
    BACKGROUND_SKINS,
    CatchEffect,
    coinsForGame,
    ColorKey,
    DEFAULT_SHOP,
    getBackground,
    getWheel,
    RETRY_LEVEL_COST,
    rollChestReward,
    ShopState,
    WHEEL_SKINS,
} from '../constants/Skins';
import { useGameAudio } from '../hooks/useGameAudio';
import { speedAtScore, useGameLoop } from '../hooks/useGameLoop';
import { usePersistentState } from '../hooks/usePersistentState';
import { initAds, isPrivacyOptionsRequired, showPrivacyOptions, useRewardedAd } from '../services/ads';
import { Background } from './Background';
import { BossBall } from './BossBall';
import { ChestReveal } from './ChestReveal';
import { ColorPaddle } from './ColorPaddle';
import { DebugMenu } from './DebugMenu';
import { FallingBall } from './FallingBall';
import { FLOAT_TEXT_MS, FloatingText } from './FloatingText';
import { HIT_BURST_DURATION, HitBurst } from './HitBurst';
import { LevelBanner } from './LevelBanner';
import { Menu } from './Menu';
import { Shop } from './Shop';
import { Tutorial } from './Tutorial';

type Origin = 'top' | 'bottom';
type Ball = { id: string; color: ColorKey; speed: number; origin: Origin; kind: BallKind; power?: PowerUp };
type Burst = { id: string; x: number; y: number; color: string; effect: CatchEffect };
type Float = { id: string; text: string; color: string; x: number; y: number };
type EndReason = 'fail' | 'time' | 'quit';

// Colors as seen at the top of the wheel, in rotation order (must match ColorPaddle drawing)
const TOP_SEQUENCE_HARD: ColorKey[] = ['R', 'Y', 'G', 'B'];
const TOP_SEQUENCE_NORMAL: ColorKey[] = ['R', 'B', 'G'];

const mod = (n: number, m: number) => ((n % m) + m) % m;

const getWheelColor = (rotation: number, level: number, origin: Origin): ColorKey => {
    if (level >= 2) {
        // Bottom of the wheel is the segment opposite the top one
        const index = mod(rotation, 4) + (origin === 'bottom' ? 2 : 0);
        return TOP_SEQUENCE_HARD[index % 4];
    }
    return TOP_SEQUENCE_NORMAL[mod(rotation, 3)];
};

const haptic = (fn: () => Promise<void>) => { fn().catch(() => { }); };
const uid = () => `${Date.now()}-${Math.random()}`;

const MODE_LABEL: Record<GameMode, StringKey> = { classic: 'modeClassic', time: 'modeTime', zen: 'modeZen', sudden: 'modeSudden' };
const MODE_HINT: Record<GameMode, StringKey> = { classic: 'modeClassicHint', time: 'modeTimeHint', zen: 'modeZenHint', sudden: 'modeSuddenHint' };
const POWER_TEXT: Record<PowerUp, StringKey> = { slow: 'pwSlow', shield: 'pwShield', magnet: 'pwMagnet', double: 'pwDouble' };

export const GameScreen = () => {
    const { isPlaying, isGameOver, score, gameSpeed, startGame, endGame, incrementScore } = useGameLoop();
    // NOTE: `score` counts caught balls (drives levels). Displayed points live in `points`.

    // Persistent settings
    const [legacyBest, setLegacyBest] = usePersistentState<number>('bestScore', 0);
    const [bests, setBests] = usePersistentState<Partial<Record<GameMode, number>>>('bestScores', {});
    const [mode, setMode] = usePersistentState<GameMode>('mode', 'classic');
    const [muted, setMuted] = usePersistentState<boolean>('muted', false);
    const [tutorialSeen, setTutorialSeen, tutorialLoaded] = usePersistentState<boolean>('tutorialSeen', false);
    const [shopRaw, setShop] = usePersistentState<ShopState>('shop', DEFAULT_SHOP);
    const shop: ShopState = { ...DEFAULT_SHOP, ...shopRaw };
    const wheelSkin = getWheel(shop.wheel);
    const bgSkin = getBackground(shop.background);
    const [showShop, setShowShop] = useState(false);
    const [coinsEarned, setCoinsEarned] = useState(0);
    const bestFor = (m: GameMode) => Math.max(bests[m] ?? 0, m === 'classic' ? legacyBest : 0);

    // Daily chest: one free per day + one extra per day by watching an ad
    const [chest, setChest] = usePersistentState<{ freeDay: string; adDay: string }>('chest', { freeDay: '', adDay: '' });
    const [chestReward, setChestReward] = useState<number | null>(null);
    const today = (() => {
        const d = new Date();
        return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
    })();
    const chestFree = chest.freeDay !== today;
    const chestAd = !chestFree && chest.adDay !== today;

    // Test menu
    const [showDebug, setShowDebug] = useState(false);
    const [fastLevels, setFastLevels, fastLoaded] = usePersistentState<boolean>('debugFastLevels', BALLS_PER_LEVEL === FAST_BALLS_PER_LEVEL);
    useEffect(() => {
        if (ENABLE_DEBUG_MENU && fastLoaded) setBallsPerLevel(fastLevels ? FAST_BALLS_PER_LEVEL : NORMAL_BALLS_PER_LEVEL);
    }, [fastLevels, fastLoaded]);

    const [toast, setToast] = useState<string | null>(null);
    const showToast = (text: string) => {
        setToast(text);
        setTimeout(() => setToast(null), 2800);
    };
    const [ending, setEnding] = useState(false); // short beat between the end and the game-over menu
    const [endReason, setEndReason] = useState<EndReason>('fail');
    const showField = isPlaying || ending;

    const [appActive, setAppActive] = useState(AppState.currentState === 'active');
    const rewarded = useRewardedAd();
    const [privacyRequired, setPrivacyRequired] = useState(false);
    const [adRetriesLeft, setAdRetriesLeft] = useState(AD_RETRIES_PER_RUN);
    // Music stops while a video ad is on screen
    const audio = useGameAudio(muted, appActive && !rewarded.showing);

    const [paddleRotation, setPaddleRotation] = useState(0);
    const [levelPaused, setLevelPaused] = useState(false); // while a banner is shown
    const [userPaused, setUserPaused] = useState(false); // pause button / app sent to background
    const paused = levelPaused || userPaused;
    const [banner, setBanner] = useState<{ text: string; hint: string } | null>(null);
    const [balls, setBalls] = useState<Ball[]>([]);
    const [bursts, setBursts] = useState<Burst[]>([]);
    const [floats, setFloats] = useState<Float[]>([]);
    const [tutorial, setTutorial] = useState<null | 'start' | 'menu'>(null);
    const [isNewBest, setIsNewBest] = useState(false);
    const [lastLevel, setLastLevel] = useState(1); // level where the last classic game ended
    const [runMode, setRunMode] = useState<GameMode>('classic'); // mode of the current/last run

    // Gameplay extras
    const [points, setPoints] = useState(0);
    const [combo, setCombo] = useState(0);
    const [feverMs, setFeverMs] = useState(0);
    const [slowMs, setSlowMs] = useState(0);
    const [doubleMs, setDoubleMs] = useState(0);
    const [shields, setShields] = useState(0);
    const [magnet, setMagnet] = useState(0);
    const [timeLeftMs, setTimeLeftMs] = useState(0);
    const [boss, setBoss] = useState<{ hp: number; round: number } | null>(null);

    const cfg = MODE_CONFIG[runMode];
    const levelOf = (catches: number, m: GameMode = modeRef.current) => MODE_CONFIG[m].fixedLevel ?? getLevel(catches);

    // Refs read from timers/animation callbacks so they never see stale values
    const scoreRef = useRef(0);
    const speedRef = useRef(1);
    const isPlayingRef = useRef(false);
    const rotationRef = useRef(0);
    const directionRef = useRef(1); // 1 = clockwise, -1 = counter-clockwise (level 6)
    const startScoreRef = useRef(0); // catches the current game started at (level retry)
    const startLevelRef = useRef(1);
    const levelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const modeRef = useRef<GameMode>('classic');
    const pointsRef = useRef(0);
    const comboRef = useRef(0);
    const feverRef = useRef(0);
    const slowRef = useRef(0);
    const doubleRef = useRef(0);
    const shieldsRef = useRef(0);
    const magnetRef = useRef(0);
    const timeLeftRef = useRef(0);
    const bossRef = useRef<{ hp: number; round: number } | null>(null);
    const bonusCoinsRef = useRef(0);
    const ballMeta = useRef(new Map<string, Ball>());
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { speedRef.current = gameSpeed; }, [gameSpeed]);

    const level = levelOf(score, runMode);
    // Level 4: wheel moves to the middle (balls from both sides); back to the bottom from level 5
    const paddleY = level === 4 ? SCREEN_HEIGHT / 2 : GAME_CONFIG.PADDLE_Y_POS;
    const slowActive = slowMs > 0;
    const feverActive = feverMs > 0;
    const multiplier = (doubleMs > 0 ? 2 : 1) * (feverActive ? 2 : 1);

    // Animations
    const shake = useSharedValue(0);
    const flash = useSharedValue(0);
    const scoreScale = useSharedValue(1);
    const feverHue = useSharedValue(0);
    const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
    const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
    const scoreStyle = useAnimatedStyle(() => ({ transform: [{ scale: scoreScale.value }] }));
    const feverStyle = useAnimatedStyle(() => ({
        borderColor: interpolateColor(feverHue.value, [0, 0.25, 0.5, 0.75, 1], [
            wheelSkin.palette.R, wheelSkin.palette.Y, wheelSkin.palette.G, wheelSkin.palette.B, wheelSkin.palette.R,
        ]),
    }));

    useEffect(() => {
        if (feverActive) feverHue.value = withRepeat(withTiming(1, { duration: 1200 }), -1);
        else feverHue.value = 0;
        audio.setMusicRate(feverActive ? FEVER_MUSIC_RATE : 1);
    }, [feverActive]);

    // Pause when the app goes to background (calls, home button...)
    useEffect(() => {
        const sub = AppState.addEventListener('change', state => {
            const active = state === 'active';
            setAppActive(active);
            if (!active && isPlayingRef.current) setUserPaused(true);
        });
        return () => sub.remove();
    }, []);

    useEffect(() => () => { if (levelTimer.current) clearTimeout(levelTimer.current); }, []);

    // GDPR consent + Ads SDK start
    useEffect(() => {
        initAds().then(() => setPrivacyRequired(isPrivacyOptionsRequired()));
    }, []);

    const showBanner = useCallback((text: string, hint: string, ms: number = GAME_CONFIG.LEVEL_BANNER_MS) => {
        if (levelTimer.current) clearTimeout(levelTimer.current);
        setLevelPaused(true);
        setBalls([]);
        ballMeta.current.clear();
        setBanner({ text, hint });
        levelTimer.current = setTimeout(() => {
            setLevelPaused(false);
            setBanner(null);
        }, ms);
    }, []);

    const showLevel = (lvl: (typeof LEVELS)[number]) => showBanner(`${t('level')} ${lvl.level}`, t(lvl.hint));

    // Level up (classic & sudden death)
    useEffect(() => {
        if (!isPlaying || MODE_CONFIG[modeRef.current].fixedLevel !== null) return;
        const lvl = LEVELS.find(l => l.level > 1 && l.at === score);
        if (!lvl || score === startScoreRef.current) return; // the starting level banner is shown by beginGame
        showLevel(lvl);
        audio.playLevelUp();
        haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        if (lvl.level === 6) directionRef.current = -1; // Level 6 starts inverted

        // Achievement wheels unlock when their level is reached
        const unlocked = WHEEL_SKINS.filter(w => w.unlockLevel === lvl.level && !shop.ownedWheels.includes(w.id));
        if (unlocked.length) {
            setShop({ ...shop, ownedWheels: [...shop.ownedWheels, ...unlocked.map(w => w.id)] });
            showToast(t('unlockedGold'));
        }
    }, [score, isPlaying]);

    // Timers for power-ups, fever and time attack (frozen while paused)
    useEffect(() => {
        if (!isPlaying || paused) return;
        const TICK = 200;
        const id = setInterval(() => {
            if (slowRef.current > 0) { slowRef.current = Math.max(0, slowRef.current - TICK); setSlowMs(slowRef.current); }
            if (doubleRef.current > 0) { doubleRef.current = Math.max(0, doubleRef.current - TICK); setDoubleMs(doubleRef.current); }
            if (feverRef.current > 0) { feverRef.current = Math.max(0, feverRef.current - TICK); setFeverMs(feverRef.current); }
            if (MODE_CONFIG[modeRef.current].durationMs !== null && isPlayingRef.current) {
                timeLeftRef.current = Math.max(0, timeLeftRef.current - TICK);
                setTimeLeftMs(timeLeftRef.current);
                if (timeLeftRef.current <= 0) endRunRef.current('time');
            }
        }, TICK);
        return () => clearInterval(id);
    }, [isPlaying, paused]);

    const spawnSpeed = () => {
        const m = modeRef.current;
        const base = m === 'time' ? Math.min(1 + scoreRef.current * 0.04, 4) : m === 'zen' ? 1 : speedRef.current;
        return Math.min(base * MODE_CONFIG[m].speedBoost, 5);
    };

    // Spawning: a self-scheduling timer so scoring doesn't reset the spawn rhythm
    const bossActive = boss !== null;
    useEffect(() => {
        if (!isPlaying || paused || bossActive) return;
        let timer: ReturnType<typeof setTimeout>;
        const timers: ReturnType<typeof setTimeout>[] = [];

        const add = (ball: Omit<Ball, 'id'>) => {
            const b = { ...ball, id: uid() };
            ballMeta.current.set(b.id, b);
            setBalls(prev => [...prev, b]);
        };

        const spawn = () => {
            const m = modeRef.current;
            const mc = MODE_CONFIG[m];
            const catches = scoreRef.current;
            const lvl = levelOf(catches, m);
            const pool = lvl >= 2 ? ALL_KEYS : BASE_KEYS;
            const color = pool[Math.floor(Math.random() * pool.length)];
            const origin: Origin = lvl === 4 && Math.random() > 0.5 ? 'bottom' : 'top';
            const speed = spawnSpeed();

            let kind: BallKind = 'normal';
            let power: PowerUp | undefined;
            let double = false;
            if (catches - startScoreRef.current >= SPECIALS_FROM_CATCH || m !== 'classic') {
                let r = Math.random();
                const pick = (chance: number) => { r -= chance; return r < 0; };
                if (pick(SPECIAL_CHANCES.powerup)) {
                    kind = 'powerup';
                    const options: PowerUp[] = m === 'zen' ? ['slow', 'magnet', 'double'] : ['slow', 'shield', 'magnet', 'double'];
                    power = options[Math.floor(Math.random() * options.length)];
                } else if (pick(SPECIAL_CHANCES.rainbow)) kind = 'rainbow';
                else if (pick(SPECIAL_CHANCES.gold)) { if (mc.coinMultiplier > 0) kind = 'gold'; } // no coin farming in zen
                else if (pick(SPECIAL_CHANCES.bomb)) { if (mc.bombs && lvl >= 2) kind = 'bomb'; }
                else if (pick(SPECIAL_CHANCES.double)) double = lvl >= 2;
            }

            add({ color, speed, origin, kind, power });
            if (double) {
                let second = pool[Math.floor(Math.random() * pool.length)];
                while (second === color) second = pool[Math.floor(Math.random() * pool.length)];
                timers.push(setTimeout(() => add({ color: second, speed, origin, kind: 'normal' }), DOUBLE_BALL_GAP_MS / Math.sqrt(speed)));
            }

            const slow = slowRef.current > 0 ? SLOW_FACTOR : 1;
            timer = setTimeout(spawn, GAME_CONFIG.SPAWN_INTERVAL / Math.sqrt(speed) / slow);
        };
        timer = setTimeout(spawn, 400);
        return () => { clearTimeout(timer); timers.forEach(clearTimeout); };
    }, [isPlaying, paused, bossActive]);

    const handleTap = () => {
        if (!isPlayingRef.current || paused) return;
        rotationRef.current += directionRef.current;
        setPaddleRotation(rotationRef.current);
    };

    const contactY = (origin: Origin) =>
        origin === 'top' ? paddleY - GAME_CONFIG.PADDLE_SIZE / 2 : paddleY + GAME_CONFIG.PADDLE_SIZE / 2;

    const addBurst = (origin: Origin, color: string, effect: CatchEffect = wheelSkin.effect ?? 'burst') => {
        const burst = { id: uid(), x: SCREEN_WIDTH / 2, y: contactY(origin), color, effect };
        setBursts(prev => [...prev, burst]);
        setTimeout(() => setBursts(prev => prev.filter(b => b.id !== burst.id)), HIT_BURST_DURATION + 50);
    };

    const addFloat = (text: string, color: string, origin: Origin = 'top', dy = -36) => {
        const f = { id: uid(), text, color, x: SCREEN_WIDTH / 2, y: contactY(origin) + (origin === 'top' ? dy : -dy) };
        setFloats(prev => [...prev, f]);
        setTimeout(() => setFloats(prev => prev.filter(x => x.id !== f.id)), FLOAT_TEXT_MS + 50);
    };

    const failFx = (strong: boolean) => {
        shake.value = withSequence(
            withTiming(strong ? -14 : -7, { duration: 40 }), withTiming(strong ? 14 : 7, { duration: 40 }),
            withTiming(strong ? -10 : -4, { duration: 40 }), withTiming(0, { duration: 40 }),
        );
        flash.value = withSequence(withTiming(strong ? 0.45 : 0.2, { duration: 60 }), withTiming(0, { duration: 450 }));
    };

    const endRun = (reason: EndReason) => {
        if (!isPlayingRef.current) return;
        const m = modeRef.current;
        isPlayingRef.current = false;
        if (levelTimer.current) clearTimeout(levelTimer.current);
        setLevelPaused(false);
        setUserPaused(false);
        setBanner(null);
        setBalls([]);
        ballMeta.current.clear();
        bossRef.current = null;
        setBoss(null);
        feverRef.current = 0;
        setFeverMs(0);
        endGame();
        setEndReason(reason);
        setEnding(true);
        setTimeout(() => setEnding(false), reason === 'quit' ? 150 : 700);

        if (reason === 'fail') {
            audio.playFail();
            haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
            failFx(true);
        } else if (reason === 'time') {
            audio.playLevelUp();
            haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
        }

        const catches = scoreRef.current;
        const finalLevel = levelOf(catches, m);
        if (m === 'classic') setLastLevel(finalLevel);
        const base = MODE_CONFIG[m].fixedLevel !== null
            ? catches - startScoreRef.current
            : coinsForGame(startScoreRef.current, startLevelRef.current, catches, finalLevel);
        const earned = Math.round(base * MODE_CONFIG[m].coinMultiplier) + bonusCoinsRef.current;
        setCoinsEarned(earned);
        if (earned > 0) setShop({ ...shop, coins: shop.coins + earned });

        const final = pointsRef.current;
        if (final > bestFor(m)) {
            setBests({ ...bests, [m]: final });
            if (m === 'classic') setLegacyBest(final);
            setIsNewBest(true);
        }
    };
    const endRunRef = useRef(endRun);
    endRunRef.current = endRun;

    const activatePower = (power: PowerUp, origin: Origin) => {
        if (power === 'slow') { slowRef.current = POWERUP_DURATION.slow; setSlowMs(slowRef.current); }
        if (power === 'double') { doubleRef.current = POWERUP_DURATION.double; setDoubleMs(doubleRef.current); }
        if (power === 'shield') { shieldsRef.current = Math.min(MAX_SHIELDS, shieldsRef.current + 1); setShields(shieldsRef.current); }
        if (power === 'magnet') { magnetRef.current = MAGNET_CHARGES; setMagnet(magnetRef.current); }
        addFloat(t(POWER_TEXT[power]), POWERUP_COLOR[power], origin);
        addBurst(origin, POWERUP_COLOR[power], 'burst');
        audio.playCoin();
        haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium));
    };

    /** Magnet: turn the wheel to a position that satisfies `ok`. Returns true if it fixed the catch. */
    const applyMagnet = (ok: (c: ColorKey) => boolean, lvl: number, origin: Origin) => {
        if (magnetRef.current <= 0) return false;
        for (const d of [1, -1, 2, -2, 3]) {
            const r = rotationRef.current + d;
            if (ok(getWheelColor(r, lvl, origin))) {
                rotationRef.current = r;
                setPaddleRotation(r);
                magnetRef.current -= 1;
                setMagnet(magnetRef.current);
                return true;
            }
        }
        return false;
    };

    /** A miss: shield, time penalty, or game over depending on the mode. Returns true if the run continues. */
    const handleMiss = (origin: Origin) => {
        comboRef.current = 0;
        setCombo(0);
        if (shieldsRef.current > 0) {
            shieldsRef.current -= 1;
            setShields(shieldsRef.current);
            addFloat(t('shieldSaved'), POWERUP_COLOR.shield, origin);
            addBurst(origin, POWERUP_COLOR.shield, 'zap');
            haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
            failFx(false);
            return true;
        }
        const m = modeRef.current;
        if (MODE_CONFIG[m].canLose) {
            endRun('fail');
            return false;
        }
        failFx(false);
        haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
        if (MODE_CONFIG[m].durationMs !== null) {
            timeLeftRef.current = Math.max(0, timeLeftRef.current - TIME_PENALTY_MS);
            setTimeLeftMs(timeLeftRef.current);
            addFloat(`-${TIME_PENALTY_MS / 1000}s`, UI.RED, origin);
        }
        return true;
    };

    /** Rewards for a correct catch (points, combo, fever, effects). */
    const rewardCatch = (origin: Origin, colorKey: ColorKey, kind: BallKind) => {
        const mult = (doubleRef.current > 0 ? 2 : 1) * (feverRef.current > 0 ? 2 : 1);
        pointsRef.current += mult;
        setPoints(pointsRef.current);
        if (mult > 1) addFloat(`+${mult}`, '#FFE08A', origin, -60);

        if (kind === 'gold') {
            bonusCoinsRef.current += GOLD_BALL_COINS;
            addFloat(t('goldBonus', { n: GOLD_BALL_COINS }), '#FFD24D', origin);
        }
        if (kind === 'bomb') addFloat(t('bombDefused'), '#7CFFB2', origin);

        comboRef.current += 1;
        setCombo(comboRef.current);
        if (comboRef.current % FEVER_EVERY === 0) {
            feverRef.current = FEVER_MS;
            setFeverMs(FEVER_MS);
            haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy));
        }

        audio.playHit(kind === 'gold' ? 'coin' : wheelSkin.sound);
        haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
        addBurst(origin, kind === 'rainbow' ? 'white' : wheelSkin.palette[colorKey], kind === 'gold' ? 'coins' : undefined);
        scoreScale.value = withSequence(withTiming(1.3, { duration: 80 }), withTiming(1, { duration: 160 }));
    };

    /** Count a catch; in modes with bosses, the catch that would finish a level summons the boss first. */
    const countCatch = () => {
        const m = modeRef.current;
        const mc = MODE_CONFIG[m];
        const lvl = levelOf(scoreRef.current, m);
        const next = LEVELS.find(l => l.at > scoreRef.current);
        if (mc.bosses && mc.fixedLevel === null && next && lvl < 6 && scoreRef.current + 1 === next.at) {
            startBoss();
            return;
        }
        if (lvl >= 6) directionRef.current *= -1; // Level 6: spin direction flips after every catch
        scoreRef.current += 1;
        incrementScore();
    };

    const startBoss = () => {
        bossRef.current = { hp: BOSS_HP, round: 0 };
        setBoss(bossRef.current);
        showBanner(t('boss'), t('bossHint'), 1500);
        audio.playLevelUp();
        haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
    };

    const startBossRef = useRef(startBoss);
    startBossRef.current = startBoss;

    const onBossArrive = useCallback((color: ColorKey) => bossHandler.current(color), []);
    const bossHandler = useRef<(color: ColorKey) => void>(() => { });
    bossHandler.current = color => {
        const b = bossRef.current;
        if (!b || !isPlayingRef.current) return;
        const lvl = levelOf(scoreRef.current);
        let ok = getWheelColor(rotationRef.current, lvl, 'top') === color;
        if (!ok) ok = applyMagnet(c => c === color, lvl, 'top');

        if (!ok) {
            // The boss is only a bonus: missing it never ends the run, it just escapes (no reward)
            bossRef.current = null;
            setBoss(null);
            addFloat(t('bossEscaped'), 'rgba(255,255,255,0.85)', 'top');
            addBurst('top', wheelSkin.palette[color], 'burst');
            haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
            scoreRef.current += 1;
            incrementScore(); // level up anyway
            return;
        }

        rewardCatch('top', color, 'normal');
        const hp = b.hp - 1;
        if (hp > 0) {
            bossRef.current = { hp, round: b.round + 1 };
            setBoss(bossRef.current);
            return;
        }
        // Defeated!
        bossRef.current = null;
        setBoss(null);
        pointsRef.current += BOSS_BONUS_POINTS;
        setPoints(pointsRef.current);
        bonusCoinsRef.current += BOSS_BONUS_COINS;
        showToast(t('bossDefeated', { n: BOSS_BONUS_COINS }));
        addBurst('top', '#FFD24D', 'coins');
        scoreRef.current += 1;
        incrementScore(); // triggers the level-up banner
    };

    // Called from ball animations; always runs the latest handler (no stale closures)
    const hitHandler = useRef<(id: string, color: ColorKey, origin: Origin) => void>(() => { });
    hitHandler.current = (id, color, origin) => {
        const ball = ballMeta.current.get(id);
        ballMeta.current.delete(id);
        setBalls(prev => prev.filter(b => b.id !== id));
        if (!isPlayingRef.current || !ball || bossRef.current) return;

        if (ball.kind === 'powerup') {
            if (ball.power) activatePower(ball.power, origin);
            return;
        }

        const lvl = levelOf(scoreRef.current);
        const accepts = (c: ColorKey) => (ball.kind === 'rainbow' ? true : ball.kind === 'bomb' ? c !== color : c === color);
        let ok = accepts(getWheelColor(rotationRef.current, lvl, origin));
        if (!ok) ok = applyMagnet(accepts, lvl, origin);

        if (!ok) {
            if (ball.kind === 'bomb') addBurst(origin, '#FF7A00', 'zap');
            handleMiss(origin);
            return;
        }
        rewardCatch(origin, color, ball.kind);
        countCatch();
    };
    const onBallHit = useCallback((id: string, color: ColorKey, origin: Origin) => {
        hitHandler.current(id, color, origin);
    }, []);

    const beginGame = (startLevel = 1, m: GameMode = mode) => {
        const mc = MODE_CONFIG[m];
        const lvl = LEVELS[mc.fixedLevel === null ? startLevel - 1 : 0];
        modeRef.current = m;
        setRunMode(m);
        if (startLevel === 1) setAdRetriesLeft(AD_RETRIES_PER_RUN); // fresh run
        startGame(lvl.at);
        scoreRef.current = lvl.at;
        speedRef.current = speedAtScore(lvl.at);
        startScoreRef.current = lvl.at;
        startLevelRef.current = lvl.level;
        isPlayingRef.current = true;
        directionRef.current = lvl.level >= 6 && mc.fixedLevel === null ? -1 : 1;
        rotationRef.current = 0;
        setPaddleRotation(0);

        pointsRef.current = mc.fixedLevel === null ? lvl.at : 0;
        setPoints(pointsRef.current);
        comboRef.current = 0; setCombo(0);
        feverRef.current = 0; setFeverMs(0);
        slowRef.current = 0; setSlowMs(0);
        doubleRef.current = 0; setDoubleMs(0);
        shieldsRef.current = 0; setShields(0);
        magnetRef.current = 0; setMagnet(0);
        timeLeftRef.current = mc.durationMs ?? 0; setTimeLeftMs(timeLeftRef.current);
        bossRef.current = null; setBoss(null);
        bonusCoinsRef.current = 0;
        ballMeta.current.clear();

        setBursts([]);
        setFloats([]);
        setIsNewBest(false);
        setCoinsEarned(0);
        setUserPaused(false);
        if (m === 'classic' && startLevel > 1) showLevel(lvl);
        else showBanner(t(MODE_LABEL[m]).toUpperCase(), t(MODE_HINT[m]));
    };

    const retryLevel = () => {
        if (lastLevel < 2 || shop.coins < RETRY_LEVEL_COST) return;
        setShop({ ...shop, coins: shop.coins - RETRY_LEVEL_COST });
        beginGame(lastLevel, 'classic');
    };

    const canRetryLevel = isGameOver && runMode === 'classic' && endReason === 'fail' && lastLevel >= 2;
    const canWatchAd = canRetryLevel && adRetriesLeft > 0;

    // Preload the video while the game-over menu is on screen
    useEffect(() => {
        // (re)load after a video is closed without reward, too
        if (!isPlaying && !ending && (canWatchAd || chestAd) && !rewarded.showing) rewarded.load();
    }, [isPlaying, ending, canWatchAd, chestAd, rewarded.showing]);

    const grantChest = (kind: 'free' | 'ad') => {
        const amount = rollChestReward();
        setShop({ ...shop, coins: shop.coins + amount });
        setChest(kind === 'free' ? { ...chest, freeDay: today } : { ...chest, adDay: today });
        setChestReward(amount);
    };

    const openChest = () => {
        if (chestFree) grantChest('free');
        else if (chestAd && rewarded.ready) rewarded.show(() => grantChest('ad'));
    };

    const watchAdRetry = () => {
        if (!canWatchAd) return;
        const lvl = lastLevel;
        rewarded.show(() => {
            setAdRetriesLeft(n => n - 1);
            beginGame(lvl, 'classic');
        });
    };

    const handleStart = () => {
        if (tutorialLoaded && !tutorialSeen) {
            setTutorial('start');
            return;
        }
        beginGame(1);
    };

    const closeTutorial = () => {
        const fromStart = tutorial === 'start';
        setTutorialSeen(true);
        setTutorial(null);
        if (fromStart) beginGame(1);
    };

    const gameOverTitle = endReason === 'time' ? t('timeUp') : endReason === 'quit' ? t('finished') : t('gameOver');
    const secondsLeft = Math.ceil(timeLeftMs / 1000);

    return (
        <Pressable style={[styles.container, { backgroundColor: bgSkin.colors[1] }]} onPressIn={handleTap}>
            <Background skin={bgSkin} />
            {showField && slowActive && <View pointerEvents="none" style={styles.slowTint} />}

            <Animated.View style={[styles.playfield, shakeStyle]}>
                {showField && (
                    <View style={styles.scoreContainer} pointerEvents="none">
                        <Animated.Text style={[styles.score, feverActive && styles.scoreFever, scoreStyle]}>{points}</Animated.Text>
                        {runMode === 'time' && (
                            <Text style={[styles.timer, secondsLeft <= 10 && styles.timerLow]}>⏱ {secondsLeft}s</Text>
                        )}
                        {feverActive ? (
                            <Text style={styles.feverText}>🔥 {t('fever')}</Text>
                        ) : combo >= 3 ? (
                            <Text style={styles.combo}>{t('combo')} ×{combo}</Text>
                        ) : null}
                        {/* Active power-ups */}
                        <View style={styles.powerRow}>
                            {slowMs > 0 && <PowerChip power="slow" label={`${Math.ceil(slowMs / 1000)}s`} />}
                            {doubleMs > 0 && <PowerChip power="double" label={`${Math.ceil(doubleMs / 1000)}s`} />}
                            {shields > 0 && <PowerChip power="shield" label={`×${shields}`} />}
                            {magnet > 0 && <PowerChip power="magnet" label={`×${magnet}`} />}
                        </View>
                    </View>
                )}
                {showField && (
                    <View style={[styles.paddleContainer, { top: paddleY - GAME_CONFIG.PADDLE_SIZE / 2 }]}>
                        {shields > 0 && <View pointerEvents="none" style={styles.shieldRing} />}
                        {magnet > 0 && <View pointerEvents="none" style={styles.magnetRing} />}
                        <ColorPaddle rotation={paddleRotation} mode={level >= 2 ? 'hard' : 'normal'} skin={wheelSkin} />
                    </View>
                )}

                {balls.map(ball => (
                    <FallingBall
                        key={ball.id}
                        id={ball.id}
                        color={ball.color}
                        kind={ball.kind}
                        power={ball.power}
                        skin={wheelSkin}
                        speed={ball.speed * (slowActive ? SLOW_FACTOR : 1)}
                        origin={ball.origin}
                        onHit={onBallHit}
                        gameHeight={SCREEN_HEIGHT}
                        paused={paused}
                        isLevel3={level === 3}
                        paddleY={paddleY}
                        isGhost={level === 5}
                    />
                ))}

                {boss && !levelPaused && isPlaying && (
                    <BossBall
                        key={`boss-${boss.round}`}
                        skin={wheelSkin}
                        pool={level >= 2 ? ALL_KEYS : BASE_KEYS}
                        hp={boss.hp}
                        speed={speedRef.current * cfg.speedBoost * (slowActive ? SLOW_FACTOR : 1)}
                        paused={paused}
                        paddleY={paddleY}
                        onArrive={onBossArrive}
                    />
                )}

                {bursts.map(b => <HitBurst key={b.id} x={b.x} y={b.y} color={b.color} effect={b.effect} />)}
                {floats.map(f => <FloatingText key={f.id} text={f.text} color={f.color} x={f.x} y={f.y} />)}
            </Animated.View>

            {showField && feverActive && <Animated.View pointerEvents="none" style={[styles.feverFrame, feverStyle]} />}

            <Animated.View pointerEvents="none" style={[styles.flash, flashStyle]} />

            {banner && !userPaused && <LevelBanner text={banner.text} hint={banner.hint} />}

            {toast && (
                <Animated.View entering={FadeInDown} exiting={FadeOut} style={styles.toast} pointerEvents="none">
                    <Text style={styles.toastText}>{toast}</Text>
                </Animated.View>
            )}

            {/* Pause button */}
            {isPlaying && !userPaused && (
                <TouchableOpacity style={[styles.iconBtn, styles.leftBtn]} onPress={() => setUserPaused(true)} hitSlop={12}>
                    <Ionicons name="pause" size={26} color="rgba(255,255,255,0.7)" />
                </TouchableOpacity>
            )}

            {/* Pause overlay */}
            {isPlaying && userPaused && (
                <Pressable style={styles.overlay} onPress={() => setUserPaused(false)}>
                    <Text style={styles.title}>{t('paused')}</Text>
                    <Text style={styles.subtle}>{t('tapToResume')}</Text>
                    <TouchableOpacity style={styles.endBtn} onPress={() => endRun('quit')}>
                        <Text style={styles.endBtnText}>{t('endRun')}</Text>
                    </TouchableOpacity>
                </Pressable>
            )}

            {/* Start / Game Over */}
            {!isPlaying && !ending && (
                <Menu
                    skin={wheelSkin}
                    isGameOver={isGameOver}
                    gameOverTitle={gameOverTitle}
                    score={points}
                    best={bestFor(isGameOver ? runMode : mode)}
                    isNewBest={isNewBest}
                    coins={shop.coins}
                    coinsEarned={coinsEarned}
                    mode={mode}
                    onModeChange={setMode}
                    onPlay={handleStart}
                    retryLevel={canRetryLevel ? lastLevel : null}
                    retryCost={RETRY_LEVEL_COST}
                    onRetryLevel={retryLevel}
                    adRetry={canWatchAd ? { ready: rewarded.ready } : null}
                    onWatchAd={watchAdRetry}
                    onPrivacy={privacyRequired ? showPrivacyOptions : null}
                    chest={chestFree ? { kind: 'free', ready: true } : chestAd ? { kind: 'ad', ready: rewarded.ready } : null}
                    onChest={openChest}
                    onShop={() => setShowShop(true)}
                    onSecret={ENABLE_DEBUG_MENU ? () => setShowDebug(true) : undefined}
                    onHowTo={() => setTutorial('menu')}
                />
            )}

            {chestReward !== null && (
                <ChestReveal amount={chestReward} onOpened={audio.playCoin} onClose={() => setChestReward(null)} />
            )}

            {showDebug && (
                <DebugMenu
                    coins={shop.coins}
                    fastLevels={fastLevels}
                    onAddCoins={n => setShop({ ...shop, coins: shop.coins + n })}
                    onSetCoins={n => setShop({ ...shop, coins: n })}
                    onStartLevel={l => { setShowDebug(false); beginGame(l, 'classic'); }}
                    onBossNow={() => {
                        setShowDebug(false);
                        beginGame(1, 'classic');
                        setTimeout(() => startBossRef.current(), GAME_CONFIG.LEVEL_BANNER_MS + 150);
                    }}
                    onAllPowers={() => {
                        setShowDebug(false);
                        beginGame(1, 'classic');
                        shieldsRef.current = MAX_SHIELDS; setShields(MAX_SHIELDS);
                        magnetRef.current = MAGNET_CHARGES; setMagnet(MAGNET_CHARGES);
                        slowRef.current = POWERUP_DURATION.slow; setSlowMs(slowRef.current);
                        doubleRef.current = POWERUP_DURATION.double; setDoubleMs(doubleRef.current);
                    }}
                    onToggleFast={v => {
                        setBallsPerLevel(v ? FAST_BALLS_PER_LEVEL : NORMAL_BALLS_PER_LEVEL);
                        setFastLevels(v);
                    }}
                    onUnlockAll={() => setShop({
                        ...shop,
                        ownedWheels: WHEEL_SKINS.map(w => w.id),
                        ownedBackgrounds: BACKGROUND_SKINS.map(b => b.id),
                    })}
                    onLockAll={() => setShop({ ...DEFAULT_SHOP, coins: shop.coins })}
                    onResetChest={() => { setChest({ freeDay: '', adDay: '' }); showToast('Cofre reiniciado'); }}
                    onResetBest={() => { setBests({}); setLegacyBest(0); showToast('Récords borrados'); }}
                    onShowTutorial={() => { setShowDebug(false); setTutorialSeen(false); setTutorial('menu'); }}
                    onClose={() => setShowDebug(false)}
                />
            )}

            {showShop && <Shop shop={shop} onChange={setShop} onClose={() => setShowShop(false)} />}

            {tutorial && <Tutorial onDone={closeTutorial} skin={wheelSkin} startsGame={tutorial === 'start'} />}

            {/* Mute toggle, always available */}
            <TouchableOpacity style={[styles.iconBtn, styles.rightBtn]} onPress={() => setMuted(!muted)} hitSlop={12}>
                <Ionicons name={muted ? 'volume-mute' : 'volume-high'} size={26} color="rgba(255,255,255,0.7)" />
            </TouchableOpacity>
        </Pressable>
    );
};

const PowerChip = ({ power, label }: { power: PowerUp; label: string }) => (
    <View style={[styles.chip, { borderColor: POWERUP_COLOR[power] }]}>
        {power === 'double'
            ? <Text style={[styles.chipX2, { color: POWERUP_COLOR[power] }]}>×2</Text>
            : <Ionicons name={POWERUP_ICON[power]} size={13} color={POWERUP_COLOR[power]} />}
        <Text style={styles.chipText}>{label}</Text>
    </View>
);

const RING = GAME_CONFIG.PADDLE_SIZE + 18;

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#222',
    },
    playfield: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
    },
    slowTint: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(91,200,255,0.10)',
    },
    scoreContainer: {
        marginTop: 60,
        alignItems: 'center',
    },
    score: {
        fontSize: 60,
        fontWeight: 'bold',
        color: 'white',
        opacity: 0.3,
    },
    scoreFever: {
        opacity: 0.85,
        color: '#FFE08A',
    },
    timer: {
        color: 'white',
        fontSize: 20,
        fontWeight: '900',
        opacity: 0.8,
        marginTop: -4,
    },
    timerLow: {
        color: UI.RED,
        opacity: 1,
    },
    combo: {
        color: 'rgba(255,255,255,0.75)',
        fontSize: 16,
        fontWeight: '900',
        letterSpacing: 1,
        marginTop: 2,
    },
    feverText: {
        color: '#FFB020',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: 1,
        marginTop: 2,
        textShadowColor: '#FF5E00',
        textShadowRadius: 8,
    },
    powerRow: {
        flexDirection: 'row',
        gap: 6,
        marginTop: 8,
    },
    chip: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderWidth: 1.5,
        borderRadius: 12,
        paddingHorizontal: 8,
        paddingVertical: 3,
        backgroundColor: 'rgba(0,0,0,0.35)',
    },
    chipX2: {
        fontWeight: '900',
        fontSize: 12,
    },
    chipText: {
        color: 'white',
        fontWeight: 'bold',
        fontSize: 12,
    },
    paddleContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
    },
    shieldRing: {
        position: 'absolute',
        width: RING,
        height: RING,
        borderRadius: RING / 2,
        borderWidth: 3,
        borderColor: POWERUP_COLOR.shield,
        opacity: 0.75,
        shadowColor: POWERUP_COLOR.shield,
        shadowOpacity: 1,
        shadowRadius: 10,
    },
    magnetRing: {
        position: 'absolute',
        width: RING + 12,
        height: RING + 12,
        borderRadius: (RING + 12) / 2,
        borderWidth: 2,
        borderStyle: 'dashed',
        borderColor: POWERUP_COLOR.magnet,
        opacity: 0.8,
    },
    feverFrame: {
        ...StyleSheet.absoluteFillObject,
        borderWidth: 6,
        zIndex: 17,
    },
    flash: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: UI.RED,
        zIndex: 18,
    },
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    title: {
        fontSize: 40,
        fontWeight: '900',
        color: 'white',
        marginBottom: 20,
        letterSpacing: 2,
        textAlign: 'center',
    },
    subtle: {
        fontSize: 18,
        color: 'rgba(255,255,255,0.7)',
    },
    endBtn: {
        marginTop: 40,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.5)',
        borderRadius: 26,
        paddingHorizontal: 28,
        paddingVertical: 11,
    },
    endBtnText: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
    },
    toast: {
        position: 'absolute',
        top: 120,
        alignSelf: 'center',
        backgroundColor: 'rgba(20,16,4,0.92)',
        borderColor: '#FFC83D',
        borderWidth: 2,
        paddingHorizontal: 18,
        paddingVertical: 10,
        borderRadius: 22,
        zIndex: 95, // above the test menu too
        marginHorizontal: 20,
    },
    toastText: {
        color: '#FFE08A',
        fontWeight: 'bold',
        fontSize: 15,
        textAlign: 'center',
    },
    iconBtn: {
        position: 'absolute',
        top: 50,
        width: 44,
        height: 44,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 70,
    },
    leftBtn: { left: 16 },
    rightBtn: { right: 16 },
});
