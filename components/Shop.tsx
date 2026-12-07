import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, { FadeIn, FadeOut, useAnimatedStyle, useSharedValue, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { LANG, t } from '../constants/i18n';
import { BACKGROUND_SKINS, ShopState, WHEEL_SKINS } from '../constants/Skins';
import { ColorPaddle } from './ColorPaddle';
import { Coins } from './Coin';

interface ShopProps {
    shop: ShopState;
    onChange: (next: ShopState) => void;
    onClose: () => void;
}

type Tab = 'wheels' | 'backgrounds';

export const Shop: React.FC<ShopProps> = ({ shop, onChange, onClose }) => {
    const [tab, setTab] = useState<Tab>('wheels');
    const [message, setMessage] = useState<string | null>(null);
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
                        return (
                            <TouchableOpacity
                                key={s.id}
                                style={[styles.card, equipped && styles.cardEquipped]}
                                onPress={() => tryItem('wheels', s.id, s.price)}
                            >
                                <View style={styles.preview}>
                                    <ColorPaddle rotation={0} mode="hard" skin={s} size={78} />
                                </View>
                                <Text style={styles.name}>{s.name[LANG]}</Text>
                                {status(owned, equipped, s.price)}
                            </TouchableOpacity>
                        );
                    })
                    : BACKGROUND_SKINS.map(b => {
                        const owned = shop.ownedBackgrounds.includes(b.id);
                        const equipped = shop.background === b.id;
                        return (
                            <TouchableOpacity
                                key={b.id}
                                style={[styles.card, equipped && styles.cardEquipped]}
                                onPress={() => tryItem('backgrounds', b.id, b.price)}
                            >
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
                                <Text style={styles.name}>{b.name[LANG]}</Text>
                                {status(owned, equipped, b.price)}
                            </TouchableOpacity>
                        );
                    })}
            </ScrollView>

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
        backgroundColor: 'rgba(10,10,14,0.96)',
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
