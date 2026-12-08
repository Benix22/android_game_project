import React, { useEffect, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    FadeIn,
    FadeInDown,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
    ZoomIn,
} from 'react-native-reanimated';
import { ALL_KEYS, APP_NAME, UI } from '../constants/GameConfig';
import { GAME_MODES, GameMode } from '../constants/Gameplay';
import { StringKey, t } from '../constants/i18n';
import { WheelSkin } from '../constants/Skins';
import { ColorPaddle } from './ColorPaddle';
import { Coins } from './Coin';

interface MenuProps {
    skin: WheelSkin;
    isGameOver: boolean;
    gameOverTitle: string;
    mode: GameMode;
    onModeChange: (m: GameMode) => void;
    score: number;
    best: number;
    isNewBest: boolean;
    coins: number;
    coinsEarned: number;
    onPlay: () => void;
    retryLevel: number | null; // level that can be retried for coins (null = not offered)
    retryCost: number;
    onRetryLevel: () => void;
    adRetry: { ready: boolean } | null; // rewarded-video retry (null = not offered)
    onWatchAd: () => void;
    onPrivacy: (() => void) | null; // shown when GDPR privacy options are required
    chest: { kind: 'free' | 'ad'; ready: boolean } | null; // daily chest available (null = come back tomorrow)
    onChest: () => void;
    onShop: () => void;
    onSecret?: () => void; // 7 taps on the title (test menu)
    onHowTo: () => void;
}

const MODE_LABEL: Record<GameMode, StringKey> = { classic: 'modeClassic', time: 'modeTime', zen: 'modeZen', sudden: 'modeSudden' };

export const Menu: React.FC<MenuProps> = ({
    skin, isGameOver, gameOverTitle, mode, onModeChange, score, best, isNewBest, coins, coinsEarned, onPlay, retryLevel, retryCost, onRetryLevel, adRetry, onWatchAd, onPrivacy, chest, onChest, onShop, onHowTo, onSecret,
}) => {
    // Hidden test menu: 7 quick taps on the title
    const taps = React.useRef<number[]>([]);
    const tapTitle = () => {
        if (!onSecret) return;
        const now = Date.now();
        taps.current = [...taps.current.filter(ts => now - ts < 3000), now];
        if (taps.current.length >= 7) {
            taps.current = [];
            onSecret();
        }
    };

    // Idle wheel spin
    const [rotation, setRotation] = useState(0);
    useEffect(() => {
        const id = setInterval(() => setRotation(r => r + 1), 900);
        return () => clearInterval(id);
    }, []);

    // Pulsing play button
    const pulse = useSharedValue(1);
    useEffect(() => {
        pulse.value = withRepeat(withSequence(withTiming(1.06, { duration: 700 }), withTiming(1, { duration: 700 })), -1);
    }, []);
    const pulseStyle = useAnimatedStyle(() => ({ transform: [{ scale: pulse.value }] }));
    const chestPulseStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${(pulse.value - 1) * 60}deg` }] }));

    // Title letters colored with the equipped palette
    let colorIndex = 0;
    const title = APP_NAME.split('').map((ch, i) => {
        if (ch === ' ' || ch === '&') return <Text key={i} style={styles.titleLetter}>{ch}</Text>;
        const color = skin.palette[ALL_KEYS[colorIndex++ % 4]];
        return <Text key={i} style={[styles.titleLetter, { color }]}>{ch}</Text>;
    });

    return (
        <Animated.View entering={FadeIn.duration(250)} style={styles.overlay}>
            <View style={styles.coinsCorner}>
                <Coins amount={coins} size={18} />
            </View>

            {chest && (
                <Animated.View entering={FadeInDown.delay(200)} style={[styles.chestCorner, chestPulseStyle]}>
                    <TouchableOpacity
                        style={[styles.chestBtn, chest.kind === 'ad' && styles.chestBtnAd, !chest.ready && styles.btnDisabled]}
                        onPress={onChest}
                        disabled={!chest.ready}
                    >
                        <Text style={styles.chestIcon}>🎁</Text>
                        <Text style={styles.chestText}>{chest.kind === 'free' ? t('dailyChest') : t('extraChest')}</Text>
                        {chest.kind === 'free' && <View style={styles.badge} />}
                    </TouchableOpacity>
                </Animated.View>
            )}

            <Text style={styles.title} onPress={tapTitle} suppressHighlighting>{title}</Text>

            {isGameOver ? (
                <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.result}>
                    <Text style={styles.gameOver}>{gameOverTitle}</Text>
                    <Text style={styles.finalScore}>{score}</Text>
                    {isNewBest ? (
                        <Text style={styles.newBest}>{t('newBest')}</Text>
                    ) : (
                        <Text style={styles.best}>{t('best')} {best}</Text>
                    )}
                    {coinsEarned > 0 && (
                        <Animated.View entering={FadeInDown.delay(250)} style={styles.earned}>
                            <Coins amount={`+${coinsEarned}`} size={18} color={UI.YELLOW} />
                            <Text style={styles.earnedText}> {t('earned')}</Text>
                        </Animated.View>
                    )}
                </Animated.View>
            ) : (
                <View style={styles.result}>
                    <View style={styles.wheel}>
                        <ColorPaddle rotation={rotation} mode="hard" skin={skin} size={130} />
                    </View>
                    {best > 0 && <Text style={styles.best}>{t('best')} {best}</Text>}
                </View>
            )}

            {/* Game mode selector */}
            <View style={styles.modes}>
                {GAME_MODES.map(m => (
                    <TouchableOpacity key={m} style={[styles.modeChip, mode === m && styles.modeChipActive]} onPress={() => onModeChange(m)}>
                        <Text style={[styles.modeText, mode === m && styles.modeTextActive]}>{t(MODE_LABEL[m])}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <Animated.View style={pulseStyle}>
                <TouchableOpacity style={styles.btn} onPress={onPlay}>
                    <Text style={styles.btnText}>{isGameOver ? t('retry') : t('play')}</Text>
                </TouchableOpacity>
            </Animated.View>

            {retryLevel !== null && (
                <Animated.View entering={FadeInDown.delay(350)}>
                    <TouchableOpacity
                        style={[styles.btnRetry, coins < retryCost && styles.btnDisabled]}
                        onPress={onRetryLevel}
                        disabled={coins < retryCost}
                    >
                        <Text style={styles.btnRetryText}>{t('retryLevel')} {retryLevel}  </Text>
                        <Coins amount={retryCost} size={16} color="#111" />
                    </TouchableOpacity>
                    {coins < retryCost && !adRetry && <Text style={styles.retryHint}>{t('notEnough')}</Text>}
                </Animated.View>
            )}

            {retryLevel !== null && adRetry && (
                <Animated.View entering={FadeInDown.delay(450)}>
                    <TouchableOpacity
                        style={[styles.btnAd, !adRetry.ready && styles.btnDisabled]}
                        onPress={onWatchAd}
                        disabled={!adRetry.ready}
                    >
                        <Text style={styles.btnAdText}>
                            {adRetry.ready ? `▶  ${t('watchAd')}` : t('adLoading')}
                        </Text>
                    </TouchableOpacity>
                </Animated.View>
            )}

            <TouchableOpacity style={styles.btnSecondary} onPress={onShop}>
                <Text style={styles.btnSecondaryText}>🛍  {t('shop')}</Text>
            </TouchableOpacity>

            <View style={styles.links}>
                <TouchableOpacity style={styles.linkBtn} onPress={onHowTo}>
                    <Text style={styles.link}>{t('howToPlay')}</Text>
                </TouchableOpacity>
                {onPrivacy && (
                    <TouchableOpacity style={styles.linkBtn} onPress={onPrivacy}>
                        <Text style={styles.link}>{t('privacy')}</Text>
                    </TouchableOpacity>
                )}
            </View>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    overlay: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.55)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 20,
    },
    coinsCorner: {
        position: 'absolute',
        top: 60,
        left: 20,
    },
    chestCorner: {
        position: 'absolute',
        top: 96,
        left: 16,
    },
    chestBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: 'rgba(255,200,61,0.16)',
        borderColor: '#FFC83D',
        borderWidth: 1.5,
        borderRadius: 18,
        paddingHorizontal: 10,
        paddingVertical: 6,
    },
    chestBtnAd: {
        backgroundColor: 'rgba(123,97,255,0.18)',
        borderColor: '#7B61FF',
    },
    chestIcon: {
        fontSize: 18,
        marginRight: 6,
    },
    chestText: {
        color: 'white',
        fontWeight: '900',
        fontSize: 12,
        letterSpacing: 0.5,
    },
    badge: {
        position: 'absolute',
        top: -4,
        right: -4,
        width: 12,
        height: 12,
        borderRadius: 6,
        backgroundColor: '#FF3B5C',
        borderWidth: 2,
        borderColor: '#111',
    },
    title: {
        fontSize: 42,
        fontWeight: '900',
        letterSpacing: 2,
        textAlign: 'center',
        marginBottom: 24,
        paddingHorizontal: 16,
    },
    titleLetter: {
        color: 'white',
        fontSize: 42,
        fontWeight: '900',
    },
    result: {
        alignItems: 'center',
        marginBottom: 32,
    },
    wheel: {
        marginBottom: 18,
    },
    gameOver: {
        fontSize: 26,
        fontWeight: 'bold',
        color: UI.RED,
        letterSpacing: 1,
    },
    finalScore: {
        fontSize: 72,
        fontWeight: '900',
        color: 'white',
        lineHeight: 84,
    },
    newBest: {
        fontSize: 20,
        fontWeight: '900',
        color: UI.YELLOW,
        letterSpacing: 1,
    },
    best: {
        fontSize: 17,
        fontWeight: 'bold',
        color: 'rgba(255,255,255,0.6)',
        letterSpacing: 2,
    },
    earned: {
        flexDirection: 'row',
        alignItems: 'center',
        marginTop: 14,
    },
    earnedText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 15,
    },
    modes: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        gap: 6,
        marginBottom: 18,
        paddingHorizontal: 16,
    },
    modeChip: {
        paddingHorizontal: 12,
        paddingVertical: 7,
        borderRadius: 16,
        borderWidth: 1.5,
        borderColor: 'rgba(255,255,255,0.3)',
    },
    modeChipActive: {
        backgroundColor: 'white',
        borderColor: 'white',
    },
    modeText: {
        color: 'rgba(255,255,255,0.75)',
        fontWeight: 'bold',
        fontSize: 13,
    },
    modeTextActive: {
        color: '#111',
    },
    btn: {
        backgroundColor: 'white',
        paddingHorizontal: 56,
        paddingVertical: 16,
        borderRadius: 32,
        minWidth: 220,
        alignItems: 'center',
    },
    btnText: {
        fontSize: 22,
        fontWeight: '900',
        color: '#111',
        letterSpacing: 1,
    },
    btnRetry: {
        marginTop: 14,
        backgroundColor: UI.YELLOW,
        paddingVertical: 13,
        borderRadius: 30,
        minWidth: 220,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
    },
    btnDisabled: {
        opacity: 0.35,
    },
    btnRetryText: {
        fontSize: 17,
        fontWeight: '900',
        color: '#111',
        letterSpacing: 1,
    },
    retryHint: {
        marginTop: 4,
        color: 'rgba(255,255,255,0.55)',
        fontSize: 12,
        textAlign: 'center',
    },
    btnAd: {
        marginTop: 10,
        backgroundColor: '#7B61FF',
        paddingVertical: 12,
        borderRadius: 30,
        minWidth: 220,
        alignItems: 'center',
    },
    btnAdText: {
        fontSize: 16,
        fontWeight: '900',
        color: 'white',
        letterSpacing: 1,
    },
    links: {
        flexDirection: 'row',
        gap: 16,
    },
    btnSecondary: {
        marginTop: 14,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.6)',
        paddingVertical: 12,
        borderRadius: 30,
        minWidth: 220,
        alignItems: 'center',
    },
    btnSecondaryText: {
        fontSize: 17,
        fontWeight: 'bold',
        color: 'white',
        letterSpacing: 1,
    },
    linkBtn: {
        marginTop: 18,
        padding: 8,
    },
    link: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 15,
        textDecorationLine: 'underline',
    },
});
