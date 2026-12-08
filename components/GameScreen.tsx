import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeInDown, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import {
    ALL_KEYS,
    BASE_KEYS,
    ENABLE_DEBUG_MENU,
    FAST_BALLS_PER_LEVEL,
    NORMAL_BALLS_PER_LEVEL,
    setBallsPerLevel,
    BALLS_PER_LEVEL,
    GAME_CONFIG,
    getLevel,
    LEVELS,
    SCREEN_HEIGHT,
    SCREEN_WIDTH,
    UI,
} from '../constants/GameConfig';
import { t } from '../constants/i18n';
import { BACKGROUND_SKINS, CatchEffect, coinsForGame, ColorKey, rollChestReward, WHEEL_SKINS, RETRY_LEVEL_COST, DEFAULT_SHOP, getBackground, getWheel, ShopState } from '../constants/Skins';
import { AD_RETRIES_PER_RUN } from '../constants/Ads';
import { useGameAudio } from '../hooks/useGameAudio';
import { initAds, isPrivacyOptionsRequired, showPrivacyOptions, useRewardedAd } from '../services/ads';
import { speedAtScore, useGameLoop } from '../hooks/useGameLoop';
import { usePersistentState } from '../hooks/usePersistentState';
import { Background } from './Background';
import { ChestReveal } from './ChestReveal';
import { DebugMenu } from './DebugMenu';
import { ColorPaddle } from './ColorPaddle';
import { FallingBall } from './FallingBall';
import { HIT_BURST_DURATION, HitBurst } from './HitBurst';
import { LevelBanner } from './LevelBanner';
import { Menu } from './Menu';
import { Shop } from './Shop';
import { Tutorial } from './Tutorial';

type Origin = 'top' | 'bottom';
type Ball = { id: string; color: ColorKey; speed: number; origin: Origin };
type Burst = { id: string; x: number; y: number; color: string; effect: CatchEffect };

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

export const GameScreen = () => {
    const { isPlaying, isGameOver, score, gameSpeed, startGame, endGame, incrementScore } = useGameLoop();

    // Persistent settings
    const [bestScore, setBestScore] = usePersistentState<number>('bestScore', 0);
    const [muted, setMuted] = usePersistentState<boolean>('muted', false);
    const [tutorialSeen, setTutorialSeen, tutorialLoaded] = usePersistentState<boolean>('tutorialSeen', false);
    const [shopRaw, setShop] = usePersistentState<ShopState>('shop', DEFAULT_SHOP);
    const shop: ShopState = { ...DEFAULT_SHOP, ...shopRaw };
    const wheelSkin = getWheel(shop.wheel);
    const bgSkin = getBackground(shop.background);
    const [showShop, setShowShop] = useState(false);
    const [coinsEarned, setCoinsEarned] = useState(0);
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
    const [ending, setEnding] = useState(false); // short beat between failing and the game-over menu
    const showField = isPlaying || ending;

    const [appActive, setAppActive] = useState(AppState.currentState === 'active');
    const rewarded = useRewardedAd();
    const [privacyRequired, setPrivacyRequired] = useState(false);
    const [adRetriesLeft, setAdRetriesLeft] = useState(AD_RETRIES_PER_RUN);
    // Music stops while a video ad is on screen
    const audio = useGameAudio(muted, appActive && !rewarded.showing);

    const [paddleRotation, setPaddleRotation] = useState(0);
    const [levelPaused, setLevelPaused] = useState(false); // while a level banner is shown
    const [userPaused, setUserPaused] = useState(false); // pause button / app sent to background
    const paused = levelPaused || userPaused;
    const [banner, setBanner] = useState<{ text: string; hint: string } | null>(null);
    const [balls, setBalls] = useState<Ball[]>([]);
    const [bursts, setBursts] = useState<Burst[]>([]);
    const [tutorial, setTutorial] = useState<null | 'start' | 'menu'>(null);
    const [isNewBest, setIsNewBest] = useState(false);
    const [lastLevel, setLastLevel] = useState(1); // level where the last game ended

    const level = getLevel(score);
    // Level 4: wheel moves to the middle (balls from both sides); back to the bottom from level 5
    const paddleY = level === 4 ? SCREEN_HEIGHT / 2 : GAME_CONFIG.PADDLE_Y_POS;

    // Refs read from timers/animation callbacks so they never see stale values
    const scoreRef = useRef(0);
    const speedRef = useRef(1);
    const isPlayingRef = useRef(false);
    const rotationRef = useRef(0);
    const directionRef = useRef(1); // 1 = clockwise, -1 = counter-clockwise (level 6)
    const bestRef = useRef(bestScore);
    const startScoreRef = useRef(0); // score the current game started at (level retry)
    const startLevelRef = useRef(1);
    const levelTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => { scoreRef.current = score; }, [score]);
    useEffect(() => { speedRef.current = gameSpeed; }, [gameSpeed]);
    useEffect(() => { bestRef.current = bestScore; }, [bestScore]);

    // Animations
    const shake = useSharedValue(0);
    const flash = useSharedValue(0);
    const scoreScale = useSharedValue(1);
    const shakeStyle = useAnimatedStyle(() => ({ transform: [{ translateX: shake.value }] }));
    const flashStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
    const scoreStyle = useAnimatedStyle(() => ({ transform: [{ scale: scoreScale.value }] }));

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

    const showLevel = useCallback((lvl: (typeof LEVELS)[number]) => {
        if (levelTimer.current) clearTimeout(levelTimer.current);
        setLevelPaused(true);
        setBalls([]);
        setBanner({ text: `${t('level')} ${lvl.level}`, hint: t(lvl.hint) });
        levelTimer.current = setTimeout(() => {
            setLevelPaused(false);
            setBanner(null);
        }, GAME_CONFIG.LEVEL_BANNER_MS);
    }, []);

    // Level up
    useEffect(() => {
        if (!isPlaying) return;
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

    // Spawning: a self-scheduling timer so scoring doesn't reset the spawn rhythm
    useEffect(() => {
        if (!isPlaying || paused) return;
        let timer: ReturnType<typeof setTimeout>;
        const spawn = () => {
            const lvl = getLevel(scoreRef.current);
            const pool = lvl >= 2 ? ALL_KEYS : BASE_KEYS;
            const color = pool[Math.floor(Math.random() * pool.length)];
            const origin: Origin = lvl === 4 && Math.random() > 0.5 ? 'bottom' : 'top';
            setBalls(prev => [...prev, { id: `${Date.now()}-${Math.random()}`, color, speed: speedRef.current, origin }]);
            timer = setTimeout(spawn, GAME_CONFIG.SPAWN_INTERVAL / Math.sqrt(speedRef.current));
        };
        timer = setTimeout(spawn, 400);
        return () => clearTimeout(timer);
    }, [isPlaying, paused]);

    const handleTap = () => {
        if (!isPlayingRef.current || paused) return;
        rotationRef.current += directionRef.current;
        setPaddleRotation(rotationRef.current);
    };

    const addBurst = (origin: Origin, key: ColorKey) => {
        const y = origin === 'top' ? paddleY - GAME_CONFIG.PADDLE_SIZE / 2 : paddleY + GAME_CONFIG.PADDLE_SIZE / 2;
        const burst = { id: `${Date.now()}-${Math.random()}`, x: SCREEN_WIDTH / 2, y, color: wheelSkin.palette[key], effect: wheelSkin.effect ?? 'burst' };
        setBursts(prev => [...prev, burst]);
        setTimeout(() => setBursts(prev => prev.filter(b => b.id !== burst.id)), HIT_BURST_DURATION + 50);
    };

    const gameOver = () => {
        isPlayingRef.current = false;
        if (levelTimer.current) clearTimeout(levelTimer.current);
        setLevelPaused(false);
        setBanner(null);
        setBalls([]);
        endGame();
        setEnding(true);
        setTimeout(() => setEnding(false), 700);

        audio.playFail();
        haptic(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
        shake.value = withSequence(
            withTiming(-14, { duration: 40 }), withTiming(14, { duration: 40 }),
            withTiming(-10, { duration: 40 }), withTiming(10, { duration: 40 }),
            withTiming(0, { duration: 40 }),
        );
        flash.value = withSequence(withTiming(0.45, { duration: 60 }), withTiming(0, { duration: 450 }));

        const final = scoreRef.current;
        const finalLevel = getLevel(final);
        setLastLevel(finalLevel);
        const earned = coinsForGame(startScoreRef.current, startLevelRef.current, final, finalLevel);
        setCoinsEarned(earned);
        if (earned > 0) setShop({ ...shop, coins: shop.coins + earned });
        if (final > bestRef.current) {
            bestRef.current = final;
            setBestScore(final);
            setIsNewBest(true);
        }
    };

    // Called from ball animations; always runs the latest handler (no stale closures)
    const hitHandler = useRef<(id: string, color: ColorKey, origin: Origin) => void>(() => { });
    hitHandler.current = (id, color, origin) => {
        setBalls(prev => prev.filter(b => b.id !== id));
        if (!isPlayingRef.current) return;

        const levelBefore = getLevel(scoreRef.current);
        const wheelColor = getWheelColor(rotationRef.current, levelBefore, origin);

        if (wheelColor !== color) {
            gameOver();
            return;
        }

        scoreRef.current += 1;
        incrementScore();
        audio.playHit(wheelSkin.sound);
        haptic(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
        addBurst(origin, color);
        scoreScale.value = withSequence(withTiming(1.3, { duration: 80 }), withTiming(1, { duration: 160 }));

        // Level 6: spin direction flips after every catch
        if (levelBefore >= 6) directionRef.current *= -1;
    };
    const onBallHit = useCallback((id: string, color: ColorKey, origin: Origin) => {
        hitHandler.current(id, color, origin);
    }, []);

    const beginGame = (startLevel = 1) => {
        const lvl = LEVELS[startLevel - 1];
        if (startLevel === 1) setAdRetriesLeft(AD_RETRIES_PER_RUN); // fresh run
        startGame(lvl.at);
        scoreRef.current = lvl.at;
        speedRef.current = speedAtScore(lvl.at);
        startScoreRef.current = lvl.at;
        startLevelRef.current = lvl.level;
        isPlayingRef.current = true;
        directionRef.current = lvl.level >= 6 ? -1 : 1;
        rotationRef.current = 0;
        setPaddleRotation(0);
        setBursts([]);
        setIsNewBest(false);
        setCoinsEarned(0);
        setUserPaused(false);
        showLevel(lvl);
    };

    const retryLevel = () => {
        if (lastLevel < 2 || shop.coins < RETRY_LEVEL_COST) return;
        setShop({ ...shop, coins: shop.coins - RETRY_LEVEL_COST });
        beginGame(lastLevel);
    };

    const canWatchAd = isGameOver && lastLevel >= 2 && adRetriesLeft > 0;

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
        const level = lastLevel;
        rewarded.show(() => {
            setAdRetriesLeft(n => n - 1);
            beginGame(level);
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

    return (
        <Pressable style={[styles.container, { backgroundColor: bgSkin.colors[1] }]} onPressIn={handleTap}>
            <Background skin={bgSkin} />

            <Animated.View style={[styles.playfield, shakeStyle]}>
                {showField && (
                <View style={styles.scoreContainer}>
                    <Animated.Text style={[styles.score, scoreStyle]}>{score}</Animated.Text>
                </View>
                )}
                {showField && (
                <View style={[styles.paddleContainer, { top: paddleY - GAME_CONFIG.PADDLE_SIZE / 2 }]}>
                    <ColorPaddle rotation={paddleRotation} mode={level >= 2 ? 'hard' : 'normal'} skin={wheelSkin} />
                </View>
                )}

                {balls.map(ball => (
                    <FallingBall
                        key={ball.id}
                        id={ball.id}
                        color={ball.color}
                        skin={wheelSkin}
                        speed={ball.speed}
                        origin={ball.origin}
                        onHit={onBallHit}
                        gameHeight={SCREEN_HEIGHT}
                        paused={paused}
                        isLevel3={level === 3}
                        paddleY={paddleY}
                        isGhost={level === 5}
                    />
                ))}

                {bursts.map(b => <HitBurst key={b.id} x={b.x} y={b.y} color={b.color} effect={b.effect} />)}
            </Animated.View>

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
                </Pressable>
            )}

            {/* Start / Game Over */}
            {!isPlaying && !ending && (
                <Menu
                    skin={wheelSkin}
                    isGameOver={isGameOver}
                    score={score}
                    best={bestScore}
                    isNewBest={isNewBest}
                    coins={shop.coins}
                    coinsEarned={coinsEarned}
                    onPlay={handleStart}
                    retryLevel={isGameOver && lastLevel >= 2 ? lastLevel : null}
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
                    onStartLevel={l => { setShowDebug(false); beginGame(l); }}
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
                    onResetBest={() => { setBestScore(0); bestRef.current = 0; showToast('Récord borrado'); }}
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

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#222',
    },
    playfield: {
        ...StyleSheet.absoluteFillObject,
        alignItems: 'center',
    },
    scoreContainer: {
        marginTop: 60,
    },
    score: {
        fontSize: 60,
        fontWeight: 'bold',
        color: 'white',
        opacity: 0.3,
    },
    paddleContainer: {
        position: 'absolute',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 10,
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
