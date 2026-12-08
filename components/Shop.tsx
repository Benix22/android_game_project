import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming, ZoomIn } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { LANG, t } from '../constants/i18n';
import { BACKGROUND_SKINS, Rarity, RARITY_COLORS, ShopState, WHEEL_SKINS } from '../constants/Skins';
import { ColorPaddle } from './ColorPaddle';
import { Coins } from './Coin';

interface ShopProps {
    shop: ShopState;
    onChange: (next: ShopState) => void;
    onClose: () => void;
}

type Tab = 'wheels' | 'backgrounds';

/** Shop item frame colored by rarity; legendary items get a pulsing golden glow. */
const Card: React.FC<{ rarity: Rarity; equipped: boolean; onPress: () => void; children: React.ReactNode }> = ({ rarity, equipped, onPress, children }) => {
    const glow = useSharedValue(0.4);
    React.useEffect(() => {
        if (rarity === 'legendary') glow.value = withRepeat(withSequence(withTiming(1, { duration: 900 }), withTiming(0.4, { duration: 900 })), -1);
    }, [rarity]);
    const glowStyle = useAnimatedStyle(() => ({ opacity: glow.value }));
    const color = RARITY_COLORS[rarity];
    return (
        <TouchableOpacity onPress={onPress} activeOpacity={0.8}>
            <View style={[styles.card, { borderColor: equipped ? 'white' : color + '88', backgroundColor: color + '14' }]}>
                {rarity === 'legendary' && (
                    <Animated.View pointerEvents="none" style={[styles.legendaryGlow, { borderColor: color, shadowColor: color }, glowStyle]} />
                )}
                {children}
            </View>
        </TouchableOpacity>
    );
};

export const Shop: React.FC<ShopProps> = ({ shop, onChange, onClose }) => {
    const [tab, setTab] = useState<Tab>('wheels');
    const [message, setMessage] = useState<string | null>(null);
    // Item waiting for purchase confirmation
    const [pending, setPending] = useState<{ kind: Tab; id: string; price: number } | null>(null);
    const coinShake = useSharedValue(0);
    const coinStyle = useAnimatedStyle(() => ({ transform: [{ translateX: coinShake.value }] }));

    const tryItem = (kind: Tab, id: string, price: number) => {
        const ownedKey = kind === 'wheels' ? 'ownedWheels' : 'ownedBackgrounds';
        const equipKey = kind === 'wheels' ? 'wheel' : 'background';
        const owned = shop[ownedKey].includes(id);

        if (owned) {
            onChange({ ...shop, [equipKey]: id });
            Haptics.selectionAsync().catch(() => { });
            return;
        }
        if (shop.coins < price) {
            setMessage(t('notEnough'));
            coinShake.value = withSequence(
                withTiming(-8, { duration: 40 }), withTiming(8, { duration: 40 }),
                withTiming(-5, { duration: 40 }), withTiming(0, { duration: 40 }),
            );
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
            setTimeout(() => setMessage(null), 1500);
            return;
        }
        setPending({ kind, id, price });
        Haptics.selectionAsync().catch(() => { });
    };

    const showLocked = (level: number) => {
        setMessage(t('lockedLevel', { n: level }));
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => { });
        setTimeout(() => setMessage(null), 1500);
    };

    const confirmPurchase = () => {
        if (!pending) return;
        const { kind, id, price } = pending;
        setPending(null);
        if (shop.coins < price) return;
        const ownedKey = kind === 'wheels' ? 'ownedWheels' : 'ownedBackgrounds';
        const equipKey = kind === 'wheels' ? 'wheel' : 'background';
        onChange({
            ...shop,
            coins: shop.coins - price,
            [ownedKey]: [...shop[ownedKey], id],
            [equipKey]: id,
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
    };

    const status = (owned: boolean, equipped: boolean, price: number) => {
        if (equipped) return <Text style={[styles.status, styles.equipped]}>✓ {t('equipped')}</Text>;
        if (owned) return <Text style={styles.status}>{t('owned')}</Text>;
        return <Coins amount={price} size={15} color={shop.coins >= price ? 'white' : 'rgba(255,255,255,0.4)'} />;
    };

    return (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={onClose} hitSlop={12}>
                    <Text style={styles.back}>‹ {t('back')}</Text>
                </TouchableOpacity>
                <Animated.View style={coinStyle}>
                    <Coins amount={shop.coins} size={20} />
                </Animated.View>
            </View>

            <Text style={styles.title}>{t('shop')}</Text>

            <View style={styles.tabs}>
                {(['wheels', 'backgrounds'] as Tab[]).map(k => (
                    <TouchableOpacity key={k} style={[styles.tab, tab === k && styles.tabActive]} onPress={() => setTab(k)}>
                        <Text style={[styles.tabText, tab === k && styles.tabTextActive]}>{t(k)}</Text>
                    </TouchableOpacity>
                ))}
            </View>

            <ScrollView contentContainerStyle={styles.grid}>
                {tab === 'wheels'
                    ? WHEEL_SKINS.map(s => {
                        const owned = shop.ownedWheels.includes(s.id);
                        const equipped = shop.wheel === s.id;
                        const locked = !!s.unlockLevel && !owned;
                        return (
                            <Card key={s.id} rarity={s.rarity} equipped={equipped}
                                onPress={() => locked ? showLocked(s.unlockLevel!) : tryItem('wheels', s.id, s.price)}>
                                <View style={[styles.preview, locked && styles.lockedPreview]}>
                                    <ColorPaddle rotation={0} mode="hard" skin={s} size={78} />
                                </View>
                                <Text style={[styles.rarity, { color: RARITY_COLORS[s.rarity] }]}>{t(s.rarity)}</Text>
                                <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{s.name[LANG]}</Text>
                                {locked
                                    ? <Text style={styles.status}>🔒 {t('lockedLevel', { n: s.unlockLevel! })}</Text>
                                    : status(owned, equipped, s.price)}
                            </Card>
                        );
                    })
                    : BACKGROUND_SKINS.map(b => {
                        const owned = shop.ownedBackgrounds.includes(b.id);
                        const equipped = shop.background === b.id;
                        return (
                            <Card key={b.id} rarity={b.rarity} equipped={equipped}
                                onPress={() => tryItem('backgrounds', b.id, b.price)}>
                                <View style={styles.preview}>
                                    <Svg width={78} height={78}>
                                        <Defs>
                                            <LinearGradient id={`g-${b.id}`} x1="0" y1="0" x2="0" y2="1">
                                                <Stop offset="0" stopColor={b.colors[0]} />
                                                <Stop offset="1" stopColor={b.colors[1]} />
                                            </LinearGradient>
                                        </Defs>
                                        <Rect x="0" y="0" width="78" height="78" rx="14" fill={`url(#g-${b.id})`} />
                                        <Rect x="20" y="22" width="4" height="4" rx="2" fill={b.particle} opacity={0.6} />
                                        <Rect x="52" y="44" width="5" height="5" rx="2.5" fill={b.particle} opacity={0.5} />
                                        <Rect x="34" y="60" width="3" height="3" rx="1.5" fill={b.particle} opacity={0.6} />
                                    </Svg>
                                </View>
                                <Text style={[styles.rarity, { color: RARITY_COLORS[b.rarity] }]}>{t(b.rarity)}</Text>
                                <Text style={styles.name} numberOfLines={1} adjustsFontSizeToFit>{b.name[LANG]}</Text>
                                {status(owned, equipped, b.price)}
                            </Card>
                        );
                    })}
            </ScrollView>

            {pending && (() => {
                const wheel = pending.kind === 'wheels' ? WHEEL_SKINS.find(w => w.id === pending.id) : null;
                const bg = pending.kind === 'backgrounds' ? BACKGROUND_SKINS.find(b => b.id === pending.id) : null;
                const name = (wheel ?? bg)?.name[LANG] ?? '';
                return (
                    <Animated.View entering={FadeIn.duration(150)} exiting={FadeOut.duration(120)} style={styles.modalBackdrop}>
                        <Pressable style={StyleSheet.absoluteFill} onPress={() => setPending(null)} />
                        <Animated.View entering={ZoomIn.springify().damping(14)} style={styles.modal}>
                            <Text style={styles.modalTitle}>{t('buyQuestion')}</Text>
                            <View style={styles.modalPreview}>
                                {wheel && <ColorPaddle rotation={0} mode="hard" skin={wheel} size={96} />}
                                {bg && (
                                    <Svg width={96} height={96}>
                                        <Defs>
                                            <LinearGradient id="g-confirm" x1="0" y1="0" x2="0" y2="1">
                                                <Stop offset="0" stopColor={bg.colors[0]} />
                                                <Stop offset="1" stopColor={bg.colors[1]} />
                                            </LinearGradient>
                                        </Defs>
                                        <Rect x="0" y="0" width="96" height="96" rx="16" fill="url(#g-confirm)" />
                                    </Svg>
                                )}
                            </View>
                            <Text style={styles.modalName}>{name}</Text>
                            <View style={styles.modalPrice}>
                                <Coins amount={pending.price} size={20} />
                            </View>
                            <TouchableOpacity style={styles.buyBtn} onPress={confirmPurchase}>
                                <Text style={styles.buyBtnText}>{t('buy')}</Text>
                            </TouchableOpacity>
                            <TouchableOpacity style={styles.cancelBtn} onPress={() => setPending(null)} hitSlop={8}>
                                <Text style={styles.cancelText}>{t('cancel')}</Text>
                            </TouchableOpacity>
                        </Animated.View>
                    </Animated.View>
                );
            })()}

            {message && (
                <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.toast} pointerEvents="none">
                    <Text style={styles.toastText}>{message}</Text>
                </Animated.View>
            )}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: '#0E0E13',
        paddingTop: 50,
        zIndex: 65,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: 20,
        paddingRight: 72, // leave room for the mute button
    },
    back: {
        color: 'white',
        fontSize: 18,
        fontWeight: 'bold',
    },
    title: {
        color: 'white',
        fontSize: 34,
        fontWeight: '900',
        letterSpacing: 2,
        textAlign: 'center',
        marginTop: 18,
    },
    tabs: {
        flexDirection: 'row',
        alignSelf: 'center',
        marginTop: 16,
        marginBottom: 8,
        backgroundColor: 'rgba(255,255,255,0.08)',
        borderRadius: 22,
        padding: 4,
    },
    tab: {
        paddingHorizontal: 22,
        paddingVertical: 9,
        borderRadius: 18,
    },
    tabActive: {
        backgroundColor: 'white',
    },
    tabText: {
        color: 'rgba(255,255,255,0.7)',
        fontWeight: 'bold',
        fontSize: 15,
    },
    tabTextActive: {
        color: '#111',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        justifyContent: 'center',
        paddingHorizontal: 10,
        paddingBottom: 40,
    },
    card: {
        width: 140,
        margin: 8,
        paddingVertical: 14,
        borderRadius: 18,
        alignItems: 'center',
        backgroundColor: 'rgba(255,255,255,0.06)',
        borderWidth: 2,
        borderColor: 'transparent',
    },
    legendaryGlow: {
        ...StyleSheet.absoluteFillObject,
        borderRadius: 18,
        borderWidth: 2,
        shadowOpacity: 0.9,
        shadowRadius: 10,
        shadowOffset: { width: 0, height: 0 },
    },
    lockedPreview: {
        opacity: 0.45,
    },
    rarity: {
        fontSize: 11,
        fontWeight: '900',
        letterSpacing: 1,
        textTransform: 'uppercase',
        marginBottom: 2,
    },
    cardEquipped: {
        borderColor: '#FFD700',
    },
    preview: {
        width: 80,
        height: 80,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 10,
    },
    name: {
        color: 'white',
        fontSize: 16,
        fontWeight: 'bold',
        marginBottom: 4,
    },
    status: {
        color: 'rgba(255,255,255,0.6)',
        fontSize: 13,
    },
    equipped: {
        color: '#FFD700',
        fontWeight: 'bold',
    },
    modalBackdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.7)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 80,
    },
    modal: {
        width: 280,
        backgroundColor: '#1E1E26',
        borderRadius: 24,
        paddingVertical: 24,
        paddingHorizontal: 20,
        alignItems: 'center',
        borderWidth: 1,
        borderColor: 'rgba(255,255,255,0.12)',
    },
    modalTitle: {
        color: 'white',
        fontSize: 19,
        fontWeight: 'bold',
        marginBottom: 16,
        textAlign: 'center',
    },
    modalPreview: {
        width: 100,
        height: 100,
        alignItems: 'center',
        justifyContent: 'center',
        marginBottom: 12,
    },
    modalName: {
        color: 'white',
        fontSize: 20,
        fontWeight: '900',
        marginBottom: 6,
    },
    modalPrice: {
        marginBottom: 20,
    },
    buyBtn: {
        backgroundColor: '#FFD700',
        borderRadius: 26,
        paddingVertical: 13,
        alignSelf: 'stretch',
        alignItems: 'center',
    },
    buyBtnText: {
        color: '#111',
        fontSize: 18,
        fontWeight: '900',
        letterSpacing: 1,
    },
    cancelBtn: {
        marginTop: 14,
        padding: 6,
    },
    cancelText: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 16,
    },
    toast: {
        position: 'absolute',
        bottom: 60,
        alignSelf: 'center',
        backgroundColor: 'rgba(255,94,94,0.95)',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 20,
    },
    toastText: {
        color: 'white',
        fontWeight: 'bold',
    },
});
