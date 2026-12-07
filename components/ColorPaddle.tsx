import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import Svg, { Circle, G, Path, Text as SvgText } from 'react-native-svg';
import { GAME_CONFIG } from '../constants/GameConfig';
import { ColorKey, SYMBOLS, WHEEL_SKINS, WheelSkin } from '../constants/Skins';

interface ColorPaddleProps {
    rotation: number; // 0, 1, 2, ...
    mode: 'normal' | 'hard';
    skin?: WheelSkin;
    size?: number;
}

// Segment order (clockwise from the top-left edge). Must match the color sequences in GameScreen.
const HARD_ORDER: ColorKey[] = ['R', 'B', 'G', 'Y'];
const NORMAL_ORDER: ColorKey[] = ['R', 'G', 'B'];

const polar = (c: number, r: number, deg: number) => {
    const rad = (deg - 90) * Math.PI / 180;
    return { x: c + r * Math.cos(rad), y: c + r * Math.sin(rad) };
};

/** Pie slice (inner = 0) or ring slice between two angles. */
const segmentPath = (c: number, outer: number, inner: number, start: number, end: number) => {
    const large = end - start <= 180 ? 0 : 1;
    const o1 = polar(c, outer, start);
    const o2 = polar(c, outer, end);
    if (inner <= 0) {
        return `M ${c} ${c} L ${o1.x} ${o1.y} A ${outer} ${outer} 0 ${large} 1 ${o2.x} ${o2.y} Z`;
    }
    const i1 = polar(c, inner, end);
    const i2 = polar(c, inner, start);
    return `M ${o1.x} ${o1.y} A ${outer} ${outer} 0 ${large} 1 ${o2.x} ${o2.y} L ${i1.x} ${i1.y} A ${inner} ${inner} 0 ${large} 0 ${i2.x} ${i2.y} Z`;
};

export const ColorPaddle: React.FC<ColorPaddleProps> = ({ rotation, mode, skin = WHEEL_SKINS[0], size = GAME_CONFIG.PADDLE_SIZE }) => {
    const rotationAnim = useSharedValue(0);
    const isHard = mode === 'hard';
    const segmentAngle = isHard ? 90 : 120;

    useEffect(() => {
        rotationAnim.value = withSpring(rotation * segmentAngle, {
            stiffness: 150,
            damping: 15,
            mass: 0.8
        });
    }, [rotation, segmentAngle]);

    const animatedStyle = useAnimatedStyle(() => ({
        transform: [{ rotate: `${rotationAnim.value}deg` }],
    }));

    const c = size / 2;
    const outer = c - 1;
    const inner = skin.style === 'ring' ? outer * 0.45 : skin.style === 'gap' ? outer * 0.3 : 0;
    const gap = skin.style === 'gap' ? 6 : 0;
    const order = isHard ? HARD_ORDER : NORMAL_ORDER;
    const symbolR = inner > 0 ? (outer + inner) / 2 : outer * 0.62;

    return (
        <Animated.View style={[styles.container, { width: size, height: size }, animatedStyle]}>
            <Svg height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
                <G rotation={isHard ? -45 : -60} origin={`${c}, ${c}`}>
                    {order.map((key, i) => {
                        const start = i * segmentAngle + gap / 2;
                        const end = (i + 1) * segmentAngle - gap / 2;
                        const mid = (start + end) / 2;
                        const p = polar(c, symbolR, mid);
                        return (
                            <G key={key}>
                                <Path d={segmentPath(c, outer, inner, start, end)} fill={skin.palette[key]} />
                                {skin.symbols && (
                                    <SvgText
                                        x={p.x}
                                        y={p.y + size * 0.06}
                                        fontSize={size * 0.17}
                                        fill="rgba(255,255,255,0.95)"
                                        textAnchor="middle"
                                        rotation={mid}
                                        origin={`${p.x}, ${p.y}`}
                                    >
                                        {SYMBOLS[key]}
                                    </SvgText>
                                )}
                            </G>
                        );
                    })}
                    {skin.style === 'pie' && <Circle cx={c} cy={c} r={outer * 0.16} fill="rgba(0,0,0,0.35)" />}
                </G>
            </Svg>
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
});
