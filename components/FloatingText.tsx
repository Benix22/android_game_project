import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { Easing, useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';

export const FLOAT_TEXT_MS = 900;

/** Short text that rises and fades out (e.g. "+2", "Defused!", "-2s"). */
export const FloatingText: React.FC<{ text: string; color: string; x: number; y: number }> = ({ text, color, x, y }) => {
    const p = useSharedValue(0);
    useEffect(() => {
        p.value = withTiming(1, { duration: FLOAT_TEXT_MS, easing: Easing.out(Easing.cubic) });
    }, []);
    const style = useAnimatedStyle(() => ({
        opacity: p.value < 0.6 ? 1 : 1 - (p.value - 0.6) / 0.4,
        transform: [{ translateY: -p.value * 50 }, { scale: 0.8 + Math.min(p.value * 3, 1) * 0.3 }],
    }));
    return (
        <Animated.Text pointerEvents="none" style={[styles.text, { color, left: x - 100, top: y - 14 }, style]}>
            {text}
        </Animated.Text>
    );
};

const styles = StyleSheet.create({
    text: {
        position: 'absolute',
        width: 200,
        textAlign: 'center',
        fontSize: 20,
        fontWeight: '900',
        textShadowColor: 'rgba(0,0,0,0.6)',
        textShadowRadius: 4,
        textShadowOffset: { width: 0, height: 1 },
        zIndex: 30,
    },
});
