import React, { useEffect } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import { COLORS } from '../constants/GameConfig';
import { ColorPaddle } from './ColorPaddle';

interface TutorialProps {
    onDone: () => void;
}

/** First-run explanation: shows the wheel spinning on "taps" and the matching rule. */
export const Tutorial: React.FC<TutorialProps> = ({ onDone }) => {
    const [rotation, setRotation] = React.useState(0);
    const tap = useSharedValue(1);
    const ballY = useSharedValue(0);

    useEffect(() => {
        tap.value = withRepeat(
            withSequence(withTiming(0.75, { duration: 180 }), withTiming(1, { duration: 520 })),
            -1
        );
        ballY.value = withRepeat(withTiming(1, { duration: 1400, easing: Easing.linear }), -1);
        const id = setInterval(() => setRotation(r => r + 1), 700);
        return () => clearInterval(id);
    }, []);

    const tapStyle = useAnimatedStyle(() => ({
        transform: [{ scale: tap.value }],
        opacity: 0.4 + (1 - tap.value) * 2,
    }));
    const ballStyle = useAnimatedStyle(() => ({
        transform: [{ translateY: ballY.value * 70 }],
        opacity: ballY.value > 0.9 ? 0 : 1,
    }));

    return (
        <TouchableOpacity activeOpacity={1} style={styles.container} onPress={onDone}>
            <Text style={styles.title}>HOW TO PLAY</Text>

            <View style={styles.demo}>
                <Animated.View style={[styles.ball, ballStyle]} />
                <View style={styles.paddle}>
                    <ColorPaddle rotation={rotation} mode="normal" />
                </View>
                <Animated.View style={[styles.tap, tapStyle]} />
            </View>

            <Text style={styles.line}>👆 Tap anywhere to spin the wheel</Text>
            <Text style={styles.line}>🎯 Catch each ball with the matching color on top</Text>
            <Text style={styles.line}>💥 Wrong color = game over</Text>

            <Text style={styles.cta}>Tap to start</Text>
        </TouchableOpacity>
    );
};

const styles = StyleSheet.create({
    container: {
        ...StyleSheet.absoluteFillObject,
        backgroundColor: 'rgba(0,0,0,0.92)',
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: 32,
        zIndex: 60,
    },
    title: {
        color: 'white',
        fontSize: 30,
        fontWeight: '900',
        letterSpacing: 2,
        marginBottom: 24,
    },
    demo: {
        height: 230,
        width: 200,
        alignItems: 'center',
        marginBottom: 24,
    },
    ball: {
        width: 20,
        height: 20,
        borderRadius: 10,
        backgroundColor: COLORS.BLUE,
        marginTop: 10,
    },
    paddle: {
        position: 'absolute',
        top: 100,
    },
    tap: {
        position: 'absolute',
        top: 170,
        right: 10,
        width: 44,
        height: 44,
        borderRadius: 22,
        borderWidth: 3,
        borderColor: 'white',
    },
    line: {
        color: 'white',
        fontSize: 17,
        textAlign: 'center',
        marginBottom: 10,
    },
    cta: {
        marginTop: 28,
        color: COLORS.YELLOW,
        fontSize: 20,
        fontWeight: 'bold',
        letterSpacing: 1,
    },
});
