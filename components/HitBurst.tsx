import React, { useEffect, useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { Easing, SharedValue, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { CatchEffect } from '../constants/Skins';

interface HitBurstProps {
    x: number;
    y: number;
    color: string;
    effect?: CatchEffect;
}

const DURATION = 520;

type ParticleSpec = {
    angle: number;
    dist: number;
    size: number;
    color: string;
    gravity: number; // extra downward drop at the end (px)
    spin: number; // degrees
    kind: 'dot' | 'star' | 'bolt' | 'coin';
};

const Particle = ({ spec, progress }: { spec: ParticleSpec; progress: SharedValue<number> }) => {
    const style = useAnimatedStyle(() => {
        const p = progress.value;
        const d = 8 + p * spec.dist;
        return {
            opacity: spec.kind === 'bolt' ? (p < 0.6 ? 1 : 1 - (p - 0.6) / 0.4) : 1 - p,
            transform: [
                { translateX: Math.cos(spec.angle) * d },
                { translateY: Math.sin(spec.angle) * d + p * p * spec.gravity },
                { rotate: `${spec.kind === 'bolt' ? (spec.angle * 180) / Math.PI + 90 : p * spec.spin}deg` },
                { scale: spec.kind === 'bolt' ? 1 : 1 - p * 0.5 },
            ],
        };
    });

    if (spec.kind === 'star') {
        return (
            <Animated.View style={[styles.center, style]}>
                <Text style={{ color: spec.color, fontSize: spec.size, lineHeight: spec.size * 1.15 }}>★</Text>
            </Animated.View>
        );
    }
    if (spec.kind === 'bolt') {
        return <Animated.View style={[styles.bolt, { backgroundColor: spec.color, shadowColor: spec.color, height: spec.size }, style]} />;
    }
    if (spec.kind === 'coin') {
        return <Animated.View style={[styles.coin, { width: spec.size, height: spec.size, borderRadius: spec.size / 2 }, style]} />;
    }
    return (
        <Animated.View
            style={[styles.particle, { backgroundColor: spec.color, width: spec.size, height: spec.size, borderRadius: spec.size / 2 }, style]}
        />
    );
};

const makeParticles = (effect: CatchEffect, color: string): ParticleSpec[] => {
    const n = effect === 'splash' ? 12 : effect === 'zap' ? 7 : 9;
    return Array.from({ length: n }).map((_, i): ParticleSpec => {
        const base = (i / n) * Math.PI * 2;
        const jitter = (Math.random() - 0.5) * 0.5;
        switch (effect) {
            case 'stars':
                return { angle: base + jitter, dist: 40 + Math.random() * 18, size: 12 + Math.random() * 6, color: i % 3 === 0 ? 'white' : color, gravity: 0, spin: 180, kind: 'star' };
            case 'splash':
                return { angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.3, dist: 26 + Math.random() * 30, size: 5 + Math.random() * 6, color, gravity: 45, spin: 0, kind: 'dot' };
            case 'zap':
                return { angle: base + jitter, dist: 30, size: 14 + Math.random() * 10, color: i % 2 ? 'white' : color, gravity: 0, spin: 0, kind: 'bolt' };
            case 'coins':
                return { angle: -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.2, dist: 30 + Math.random() * 22, size: 9, color, gravity: 60, spin: 0, kind: 'coin' };
            default:
                return { angle: base, dist: 38, size: 8, color, gravity: 0, spin: 0, kind: 'dot' };
        }
    });
};

/** Particle burst + expanding ring shown where a ball was caught. */
export const HitBurst: React.FC<HitBurstProps> = ({ x, y, color, effect = 'burst' }) => {
    const progress = useSharedValue(0);
    const particles = useMemo(() => makeParticles(effect, color), []);

    useEffect(() => {
        progress.value = withTiming(1, { duration: DURATION, easing: Easing.out(Easing.quad) });
    }, []);

    const ringColor = effect === 'coins' ? '#FFD24D' : color;
    const ringStyle = useAnimatedStyle(() => ({
        opacity: 0.8 * (1 - progress.value),
        transform: [{ scale: 0.3 + progress.value * (effect === 'zap' ? 1.9 : 1.4) }],
    }));

    return (
        <View pointerEvents="none" style={[styles.container, { left: x, top: y }]}>
            <Animated.View style={[styles.ring, { borderColor: ringColor }, effect === 'zap' && styles.ringZap, ringStyle]} />
            {particles.map((spec, i) => <Particle key={i} spec={spec} progress={progress} />)}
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
    center: {
        position: 'absolute',
    },
    ring: {
        position: 'absolute',
        width: 60,
        height: 60,
        borderRadius: 30,
        borderWidth: 4,
    },
    ringZap: {
        borderWidth: 2,
        shadowColor: 'white',
        shadowOpacity: 1,
        shadowRadius: 6,
    },
    particle: {
        position: 'absolute',
    },
    bolt: {
        position: 'absolute',
        width: 3,
        borderRadius: 2,
        shadowOpacity: 1,
        shadowRadius: 4,
    },
    coin: {
        position: 'absolute',
        backgroundColor: '#FFC83D',
        borderWidth: 1.5,
        borderColor: '#E09B00',
    },
});
