import { Ionicons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withRepeat, withSequence, withTiming } from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { GAME_CONFIG } from '../constants/GameConfig';
import { POWERUP_COLOR, POWERUP_ICON, PowerUp } from '../constants/Gameplay';
import { ColorKey, WheelSkin } from '../constants/Skins';

const B = GAME_CONFIG.BALL_SIZE;
const ART = B * 1.9;

const polar = (c: number, r: number, deg: number) => {
    const rad = ((deg - 90) * Math.PI) / 180;
    return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
};

const useSpin = (duration: number) => {
    const v = useSharedValue(0);
    useEffect(() => {
        v.value = withRepeat(withTiming(360, { duration, easing: Easing.linear }), -1);
    }, []);
    return useAnimatedStyle(() => ({ transform: [{ rotate: `${v.value}deg` }] }));
};

const usePulse = (min = 0.85, max = 1.15, duration = 350) => {
    const v = useSharedValue(min);
    useEffect(() => {
        v.value = withRepeat(withSequence(withTiming(max, { duration }), withTiming(min, { duration })), -1);
    }, []);
    return useAnimatedStyle(() => ({ transform: [{ scale: v.value }] }));
};

/** Spinning 4-color ball: any wheel color catches it. */
export const RainbowArt: React.FC<{ skin: WheelSkin }> = ({ skin }) => {
    const spin = useSpin(900);
    const c = ART / 2;
    const r = B / 2 + 1;
    const keys: ColorKey[] = ['R', 'B', 'G', 'Y'];
    return (
        <View style={styles.box} pointerEvents="none">
            <Svg width={ART} height={ART} style={StyleSheet.absoluteFill}>
                <Circle cx={c} cy={c} r={r + 6} fill="white" opacity={0.18} />
            </Svg>
            <Animated.View style={[StyleSheet.absoluteFill, spin]}>
                <Svg width={ART} height={ART}>
                    {keys.map((k, i) => {
                        const p1 = polar(c, r, i * 90);
                        const p2 = polar(c, r, (i + 1) * 90);
                        return <Path key={k} d={`M ${c} ${c} L ${p1.x} ${p1.y} A ${r} ${r} 0 0 1 ${p2.x} ${p2.y} Z`} fill={skin.palette[k]} />;
                    })}
                    <Circle cx={c} cy={c} r={r * 0.35} fill="white" />
                </Svg>
            </Animated.View>
        </View>
    );
};

/** Dark bomb with a ring of its color and a burning fuse: catch it with any OTHER color. */
export const BombArt: React.FC<{ color: string }> = ({ color }) => {
    const spark = usePulse(0.6, 1.3, 120);
    const c = ART / 2;
    const r = B / 2;
    return (
        <View style={styles.box} pointerEvents="none">
            <Svg width={ART} height={ART} style={StyleSheet.absoluteFill}>
                <Path d={`M ${c + r * 0.4} ${c - r * 0.85} Q ${c + r * 0.9} ${c - r * 1.5} ${c + r * 1.25} ${c - r * 1.25}`} stroke="#C8A27A" strokeWidth={2} fill="none" />
                <Circle cx={c} cy={c} r={r} fill="#1A1A1F" stroke={color} strokeWidth={3.5} />
                <Circle cx={c - r * 0.35} cy={c - r * 0.35} r={r * 0.22} fill="white" opacity={0.35} />
                {/* "X" mark: don't use this color */}
                <Path d={`M ${c - 3.5} ${c - 3.5} L ${c + 3.5} ${c + 3.5} M ${c + 3.5} ${c - 3.5} L ${c - 3.5} ${c + 3.5}`} stroke={color} strokeWidth={2.4} strokeLinecap="round" />
            </Svg>
            <Animated.View style={[styles.spark, { left: c + r * 1.25 - 4, top: c - r * 1.25 - 4 }, spark]} />
        </View>
    );
};

/** Golden halo drawn around a normal ball. */
export const GoldHalo: React.FC = () => {
    const spin = useSpin(2200);
    const c = ART / 2;
    const r = B / 2 + 5;
    return (
        <Animated.View style={[styles.box, spin]} pointerEvents="none">
            <Svg width={ART} height={ART}>
                <Circle cx={c} cy={c} r={r} fill="none" stroke="#FFD24D" strokeWidth={2.5} strokeDasharray="5 4" />
                {[0, 120, 240].map(a => {
                    const p = polar(c, r + 1, a);
                    return <Circle key={a} cx={p.x} cy={p.y} r={2.2} fill="white" />;
                })}
            </Svg>
        </Animated.View>
    );
};

/** Power-up capsule: catch with any color. */
export const PowerUpArt: React.FC<{ power: PowerUp }> = ({ power }) => {
    const pulse = usePulse(0.9, 1.1, 400);
    const color = POWERUP_COLOR[power];
    return (
        <Animated.View style={[styles.capsule, { borderColor: color, shadowColor: color }, pulse]} pointerEvents="none">
            {power === 'double'
                ? <Animated.Text style={[styles.x2, { color }]}>×2</Animated.Text>
                : <Ionicons name={POWERUP_ICON[power]} size={16} color={color} />}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    box: {
        position: 'absolute',
        left: (B - ART) / 2,
        top: (B - ART) / 2,
        width: ART,
        height: ART,
    },
    spark: {
        position: 'absolute',
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: '#FFB020',
        shadowColor: '#FF7A00',
        shadowOpacity: 1,
        shadowRadius: 5,
    },
    capsule: {
        position: 'absolute',
        left: -6,
        top: -6,
        width: B + 12,
        height: B + 12,
        borderRadius: 10,
        borderWidth: 2.5,
        backgroundColor: 'rgba(15,15,25,0.9)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowOpacity: 0.9,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
    },
    x2: {
        fontWeight: '900',
        fontSize: 14,
    },
});
