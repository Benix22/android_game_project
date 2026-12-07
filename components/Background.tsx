import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { SCREEN_HEIGHT, SCREEN_WIDTH } from '../constants/GameConfig';
import { BackgroundSkin } from '../constants/Skins';

const PARTICLE_COUNT = 16;

const Particle = ({ x, size, duration, phase, color }: { x: number; size: number; duration: number; phase: number; color: string }) => {
    const p = useSharedValue(phase);

    useEffect(() => {
        p.value = withSequence(
            withTiming(1, { duration: duration * (1 - phase), easing: Easing.linear }),
            withRepeat(
                withSequence(withTiming(0, { duration: 0 }), withTiming(1, { duration, easing: Easing.linear })),
                -1
            )
        );
    }, []);

    const style = useAnimatedStyle(() => ({
        transform: [
            { translateY: SCREEN_HEIGHT + 20 - p.value * (SCREEN_HEIGHT + 40) },
            { translateX: Math.sin(p.value * Math.PI * 4) * 12 },
        ],
        // fade in/out at the edges
        opacity: Math.min(1, p.value * 6, (1 - p.value) * 6) * 0.35,
    }));

    return (
        <Animated.View
            style={[
                styles.particle,
                { left: x, width: size, height: size, borderRadius: size / 2, backgroundColor: color },
                style,
            ]}
        />
    );
};

/** Full-screen gradient with slowly rising particles. */
export const Background: React.FC<{ skin: BackgroundSkin }> = ({ skin }) => {
    const particles = useMemo(
        () =>
            Array.from({ length: PARTICLE_COUNT }).map((_, i) => ({
                key: i,
                x: Math.random() * SCREEN_WIDTH,
                size: 2 + Math.random() * 4,
                duration: 9000 + Math.random() * 9000,
                phase: Math.random(),
            })),
        []
    );

    return (
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
            <Svg width="100%" height="100%">
                <Defs>
                    <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
                        <Stop offset="0" stopColor={skin.colors[0]} />
                        <Stop offset="1" stopColor={skin.colors[1]} />
                    </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height="100%" fill="url(#bg)" />
            </Svg>
            {particles.map(({ key, ...p }) => (
                <Particle key={key} {...p} color={skin.particle} />
            ))}
        </View>
    );
};

const styles = StyleSheet.create({
    particle: {
        position: 'absolute',
        top: 0,
    },
});
