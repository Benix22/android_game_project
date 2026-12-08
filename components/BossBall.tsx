import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    cancelAnimation,
    Easing,
    runOnJS,
    useAnimatedReaction,
    useAnimatedStyle,
    useSharedValue,
    withRepeat,
    withSequence,
    withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Path } from 'react-native-svg';
import { GAME_CONFIG } from '../constants/GameConfig';
import { BOSS_HP, BOSS_SIZE } from '../constants/Gameplay';
import { ColorKey, WheelSkin } from '../constants/Skins';

interface BossBallProps {
    skin: WheelSkin;
    pool: readonly ColorKey[];
    hp: number;
    speed: number;
    paused: boolean;
    paddleY: number;
    onArrive: (color: ColorKey) => void;
}

const pick = (pool: readonly ColorKey[], not?: ColorKey) => {
    let c = pool[Math.floor(Math.random() * pool.length)];
    while (pool.length > 1 && c === not) c = pool[Math.floor(Math.random() * pool.length)];
    return c;
};

/**
 * Giant ball that falls onto the wheel. Changes color halfway down.
 * Mount a new instance (new `key`) for each attack.
 */
export const BossBall: React.FC<BossBallProps> = ({ skin, pool, hp, speed, paused, paddleY, onArrive }) => {
    const start = -BOSS_SIZE - 10;
    const target = paddleY - GAME_CONFIG.PADDLE_SIZE / 2 - BOSS_SIZE;
    const y = useSharedValue(start);
    const [color, setColor] = useState<ColorKey>(() => pick(pool));
    const switched = useSharedValue(false);
    const wobble = useSharedValue(0);

    useEffect(() => {
        wobble.value = withRepeat(withSequence(withTiming(-6, { duration: 220 }), withTiming(6, { duration: 220 })), -1, true);
    }, []);

    // Runs on the JS thread (pick() is plain JS and can't be called from a worklet)
    const switchColor = () => setColor(c => pick(pool, c));

    useAnimatedReaction(
        () => y.value,
        v => {
            if (!switched.value && (v - start) / (target - start) > 0.5) {
                switched.value = true;
                runOnJS(switchColor)();
            }
        }
    );

    useEffect(() => {
        if (paused) {
            cancelAnimation(y);
            return;
        }
        const remaining = target - y.value;
        if (remaining <= 0) return;
        const fullDuration = 2600 / Math.sqrt(Math.max(speed, 0.3));
        y.value = withTiming(target, { duration: (remaining / (target - start)) * fullDuration, easing: Easing.linear }, finished => {
            if (finished) runOnJS(onArrive)(color);
        });
        return () => cancelAnimation(y);
    }, [paused, speed, color]);

    const style = useAnimatedStyle(() => ({
        transform: [{ translateY: y.value }, { rotate: `${wobble.value}deg` }],
    }));

    const fill = skin.palette[color];
    const s = BOSS_SIZE;
    const c = s / 2;

    return (
        <Animated.View style={[styles.boss, style]} pointerEvents="none">
            {/* HP pips */}
            <View style={styles.hp}>
                {Array.from({ length: BOSS_HP }).map((_, i) => (
                    <View key={i} style={[styles.pip, i < hp ? styles.pipOn : styles.pipOff]} />
                ))}
            </View>
            <Svg width={s + 16} height={s + 16} style={{ marginLeft: -8 }}>
                <Circle cx={c + 8} cy={c + 8} r={c + 6} fill={fill} opacity={0.25} />
                <Circle cx={c + 8} cy={c + 8} r={c} fill={fill} stroke="rgba(0,0,0,0.35)" strokeWidth={3} />
                {/* angry face */}
                <Path d={`M ${c - 14} ${c - 6} L ${c - 3} ${c - 1}`} stroke="#1A1A1A" strokeWidth={3.5} strokeLinecap="round" />
                <Path d={`M ${c + 19} ${c - 6} L ${c + 8} ${c - 1}`} stroke="#1A1A1A" strokeWidth={3.5} strokeLinecap="round" />
                <Circle cx={c - 2} cy={c + 7} r={5.5} fill="white" />
                <Circle cx={c + 18} cy={c + 7} r={5.5} fill="white" />
                <Circle cx={c - 1} cy={c + 8} r={2.6} fill="#1A1A1A" />
                <Circle cx={c + 17} cy={c + 8} r={2.6} fill="#1A1A1A" />
                <Path d={`M ${c - 2} ${c + 24} Q ${c + 8} ${c + 17} ${c + 18} ${c + 24}`} stroke="#1A1A1A" strokeWidth={3} fill="none" strokeLinecap="round" />
                {/* crown */}
                <Path d={`M ${c - 6} ${c - 18} L ${c - 2} ${c - 30} L ${c + 8} ${c - 22} L ${c + 18} ${c - 30} L ${c + 22} ${c - 18} Z`} fill="#FFD24D" stroke="#B8860B" strokeWidth={1.5} />
            </Svg>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    boss: {
        position: 'absolute',
        top: 0,
        left: '50%',
        marginLeft: -BOSS_SIZE / 2,
        width: BOSS_SIZE,
        height: BOSS_SIZE,
        zIndex: 12,
    },
    hp: {
        position: 'absolute',
        top: -22,
        left: 0,
        right: 0,
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 5,
    },
    pip: {
        width: 12,
        height: 6,
        borderRadius: 3,
    },
    pipOn: {
        backgroundColor: '#FF4D6D',
    },
    pipOff: {
        backgroundColor: 'rgba(255,255,255,0.2)',
    },
});
