import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

interface HitBurstProps {
    x: number;
    y: number;
    color: string;
}

const PARTICLES = 8;
const DURATION = 450;

const Particle = ({ angle, color, progress }: { angle: number; color: string; progress: SharedValue<number> }) => {
    const style = useAnimatedStyle(() => {
        const dist = 10 + progress.value * 38;
        return {
            opacity: 1 - progress.value,
            transform: [
                { translateX: Math.cos(angle) * dist },
                { translateY: Math.sin(angle) * dist },
                { scale: 1 - progress.value * 0.6 },
            ],
        };
    });
    return <Animated.View style={[styles.particle, { backgroundColor: color }, style]} />;
};

/** Small particle burst + expanding ring shown where a ball was caught. */
export const HitBurst: React.FC<HitBurstProps> = ({ x, y, color }) => {
    const progress = useSharedValue(0);

    useEffect(() => {
        progress.value = withTiming(1, { duration: DURATION, easing: Easing.out(Easing.quad) });
    }, []);

    const ringStyle = useAnimatedStyle(() => ({
        opacity: 0.8 * (1 - progress.value),
        transform: [{ scale: 0.3 + progress.value * 1.4 }],
    }));

    return (
        <View pointerEvents="none" style={[styles.container, { left: x, top: y }]}>
            <Animated.View style={[styles.ring, { borderColor: color }, ringStyle]} />
            {Array.from({ length: PARTICLES }).map((_, i) => (
                <Particle key={i} angle={(i / PARTICLES) * Math.PI * 2} color={color} progress={progress} />
            ))}
        </View>
    );
};

export const HIT_BURST_DURATION = DURATION;

const styles = StyleSheet.create({
    container: {
        position: 'absolute',
        width: 0,
        height: 0,
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 15,
    },
    ring: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 4,
    },
    particle: {
        position: 'absolute',
        width: 8,
        height: 8,
        borderRadius: 4,
    },
});
