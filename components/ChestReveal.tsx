import * as Haptics from 'expo-haptics';
import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    Easing,
    FadeIn,
    FadeOut,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
    ZoomIn,
} from 'react-native-reanimated';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { t } from '../constants/i18n';
import { CHEST_JACKPOT } from '../constants/Skins';
import { Coins } from './Coin';

interface ChestRevealProps {
    amount: number;
    onOpened: () => void; // play sound etc.
    onClose: () => void;
}

const W = 150;

const ChestBody = () => (
    <Svg width={W} height={90}>
        <Rect x={6} y={4} width={W - 12} height={82} rx={10} fill="#8B5A2B" />
        <Rect x={6} y={30} width={W - 12} height={4} fill="#6E4420" />
        <Rect x={6} y={56} width={W - 12} height={4} fill="#6E4420" />
        <Rect x={6} y={4} width={14} height={82} fill="#E0A800" />
        <Rect x={W - 20} y={4} width={14} height={82} fill="#E0A800" />
        <Rect x={W / 2 - 13} y={0} width={26} height={30} rx={5} fill="#FFD24D" stroke="#B8860B" strokeWidth={2} />
        <Circle cx={W / 2} cy={12} r={4} fill="#5A3A16" />
        <Rect x={W / 2 - 1.5} y={13} width={3} height={8} fill="#5A3A16" />
    </Svg>
);

const ChestLid = () => (
    <Svg width={W} height={48}>
        <Path d={`M 6 46 L 6 26 Q ${W / 2} -6 ${W - 6} 26 L ${W - 6} 46 Z`} fill="#A0692F" />
        <Path d={`M 6 26 Q ${W / 2} -6 ${W - 6} 26`} stroke="#6E4420" strokeWidth={3} fill="none" />
        <Rect x={6} y={18} width={14} height={28} fill="#E0A800" />
        <Rect x={W - 20} y={18} width={14} height={28} fill="#E0A800" />
    </Svg>
);

const Rays = () => (
    <Svg width={260} height={260}>
        {Array.from({ length: 12 }).map((_, i) => {
            const a1 = (i / 12) * Math.PI * 2;
            const a2 = a1 + Math.PI / 24;
            return (
                <Path key={i}
                    d={`M 130 130 L ${130 + Math.cos(a1) * 130} ${130 + Math.sin(a1) * 130} L ${130 + Math.cos(a2) * 130} ${130 + Math.sin(a2) * 130} Z`}
                    fill="#FFE08A" opacity={0.35} />
            );
        })}
    </Svg>
);

export const ChestReveal: React.FC<ChestRevealProps> = ({ amount, onOpened, onClose }) => {
    const [open, setOpen] = useState(false);
    const [shown, setShown] = useState(0);

    const shake = useSharedValue(0);
    const lid = useSharedValue(0);
    const rays = useSharedValue(0);
    const raysSpin = useSharedValue(0);

    useEffect(() => {
        shake.value = withRepeat(withSequence(
            withTiming(-6, { duration: 70 }), withTiming(6, { duration: 70 }),
            withTiming(-4, { duration: 70 }), withTiming(0, { duration: 70 }),
            withTiming(0, { duration: 700 }),
        ), -1);
    }, []);

    const doOpen = () => {
        if (open) return;
        setOpen(true);
        shake.value = withTiming(0, { duration: 50 });
        lid.value = withSpring(1, { damping: 9 });
        rays.value = withTiming(1, { duration: 400 });
        raysSpin.value = withRepeat(withTiming(360, { duration: 9000, easing: Easing.linear }), -1);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => { });
        onOpened();
        // count up the coins
        const steps = 20;
        let i = 0;
        const id = setInterval(() => {
            i++;
            setShown(Math.round((amount * i) / steps));
            if (i >= steps) clearInterval(id);
        }, 35);
    };

    const chestStyle = useAnimatedStyle(() => ({ transform: [{ rotate: `${shake.value}deg` }] }));
    const lidStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: -lid.value * 34 }, { translateX: lid.value * 18 }, { rotate: `${lid.value * 22}deg` }],
    }));
    const raysStyle = useAnimatedStyle(() => ({ opacity: rays.value, transform: [{ rotate: `${raysSpin.value}deg` }, { scale: 0.6 + rays.value * 0.5 }] }));

    return (
        <Animated.View entering={FadeIn.duration(200)} exiting={FadeOut.duration(150)} style={styles.backdrop}>
            <Pressable style={StyleSheet.absoluteFill} onPress={open ? onClose : doOpen} />

            <Text style={styles.title}>{open && amount >= CHEST_JACKPOT ? t('jackpot') : t('dailyChest')}</Text>

            <Pressable onPress={doOpen} style={styles.stage}>
                <Animated.View style={[styles.rays, raysStyle]} pointerEvents="none"><Rays /></Animated.View>
                <Animated.View style={chestStyle}>
                    <View style={styles.chest}>
                        <Animated.View style={[styles.lid, lidStyle]}><ChestLid /></Animated.View>
                        <View style={styles.body}><ChestBody /></View>
                    </View>
                </Animated.View>
            </Pressable>

            {open ? (
                <Animated.View entering={ZoomIn.springify().damping(12)} style={styles.reward}>
                    <Coins amount={`+${shown}`} size={36} color="#FFE08A" />
                    <TouchableOpacity style={styles.btn} onPress={onClose}>
                        <Text style={styles.btnText}>{t('great')}</Text>
                    </TouchableOpacity>
                </Animated.View>
            ) : (
                <Text style={styles.hint}>{t('chestTap')}</Text>
            )}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    backdrop: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.88)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 75,
    },
    title: {
        color: 'white',
        fontSize: 30,
        fontWeight: '900',
        letterSpacing: 2,
        marginBottom: 10,
    },
    stage: {
        width: 260,
        height: 260,
        alignItems: 'center',
        justifyContent: 'center',
    },
    rays: {
        position: 'absolute',
    },
    chest: {
        width: W,
        height: 138,
        justifyContent: 'flex-end',
    },
    lid: {
        position: 'absolute',
        top: 0,
        zIndex: 2,
    },
    body: {
        height: 90,
    },
    reward: {
        alignItems: 'center',
        minHeight: 130,
    },
    hint: {
        color: 'rgba(255,255,255,0.7)',
        fontSize: 18,
        minHeight: 130,
    },
    btn: {
        marginTop: 26,
        backgroundColor: '#FFD700',
        paddingHorizontal: 48,
        paddingVertical: 14,
        borderRadius: 30,
    },
    btnText: {
        color: '#111',
        fontSize: 20,
        fontWeight: '900',
        letterSpacing: 1,
    },
});
