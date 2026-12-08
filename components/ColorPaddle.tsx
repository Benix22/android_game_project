import React, { useEffect, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
    Easing,
    useAnimatedStyle,
    useSharedValue,
    withDelay,
    withRepeat,
    withSequence,
    withSpring,
    withTiming,
} from 'react-native-reanimated';
import Svg, {
    Circle,
    Defs,
    Ellipse,
    G,
    Line,
    LinearGradient,
    Path,
    RadialGradient,
    Stop,
    Text as SvgText,
} from 'react-native-svg';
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

// Deterministic pseudo-random numbers so artwork doesn't change between renders
const seeded = (seed: number) => {
    let s = seed;
    return () => {
        s = (s * 9301 + 49297) % 233280;
        return s / 233280;
    };
};

// Fruit slice colors: [rind, pith, flesh(=palette), seed]
const FRUIT: Record<ColorKey, { rind: string; pith: string; seed: string }> = {
    R: { rind: '#2E8B57', pith: '#C8F2B0', seed: '#2B1B1B' }, // watermelon
    B: { rind: '#2B2D6E', pith: '#8E9BFF', seed: '#C9D1FF' }, // blueberry
    G: { rind: '#7A4E2D', pith: '#E8F5C8', seed: '#1E1E1E' }, // kiwi
    Y: { rind: '#E0A800', pith: '#FFF6C9', seed: '#FFF6C9' }, // lemon
};

/** Animated overlay pieces that sit on top of the wheel (rotate with it). */
const Twinkle = ({ x, y, delay, size }: { x: number; y: number; delay: number; size: number }) => {
    const o = useSharedValue(0.2);
    useEffect(() => {
        o.value = withDelay(delay, withRepeat(withSequence(withTiming(1, { duration: 600 }), withTiming(0.2, { duration: 900 })), -1));
    }, []);
    const style = useAnimatedStyle(() => ({ opacity: o.value, transform: [{ scale: 0.6 + o.value * 0.6 }] }));
    return <Animated.View style={[styles.twinkle, { left: x - size / 2, top: y - size / 2, width: size, height: size, borderRadius: size / 2 }, style]} />;
};

const Pulse = ({ children }: { children: React.ReactNode }) => {
    const o = useSharedValue(0.25);
    useEffect(() => {
        o.value = withRepeat(withSequence(withTiming(0.85, { duration: 700 }), withTiming(0.25, { duration: 700 })), -1);
    }, []);
    const style = useAnimatedStyle(() => ({ opacity: o.value }));
    return <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, style]}>{children}</Animated.View>;
};

const Shine = ({ size }: { size: number }) => {
    const x = useSharedValue(-1);
    useEffect(() => {
        x.value = withRepeat(
            withSequence(withTiming(1, { duration: 900, easing: Easing.inOut(Easing.quad) }), withDelay(1800, withTiming(-1, { duration: 0 }))),
            -1
        );
    }, []);
    const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value * size }, { rotate: '25deg' }] }));
    return (
        <View pointerEvents="none" style={[StyleSheet.absoluteFill, { borderRadius: size / 2, overflow: 'hidden' }]}>
            <Animated.View style={[styles.shine, { height: size * 1.6, top: -size * 0.3, left: size / 2 - size * 0.09, width: size * 0.18 }, style]} />
        </View>
    );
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
    const render = skin.render ?? 'basic';
    const inner =
        render === 'electric' ? outer * 0.32 :
            skin.style === 'ring' ? outer * 0.45 :
                skin.style === 'gap' ? outer * 0.3 : 0;
    const gap = render === 'electric' ? 8 : render === 'galaxy' ? 4 : render === 'gold' ? 2 : skin.style === 'gap' ? 6 : 0;
    const order = isHard ? HARD_ORDER : NORMAL_ORDER;
    const symbolR = inner > 0 ? (outer + inner) / 2 : outer * 0.62;
    const uid = `${skin.id}-${Math.round(size)}-${isHard ? 4 : 3}`;

    // Galaxy stars (static) + twinkles (animated)
    const stars = useMemo(() => {
        if (render !== 'galaxy') return [];
        const rnd = seeded(7);
        return Array.from({ length: 38 }).map(() => {
            const a = rnd() * 360;
            const r = inner + 3 + rnd() * (outer - inner - 5);
            const p = polar(c, r, a);
            return { ...p, r: 0.4 + rnd() * 1.1 * (size / 120), o: 0.35 + rnd() * 0.65 };
        });
    }, [render, size, inner, outer, c]);
    const twinkles = useMemo(() => {
        if (render !== 'galaxy') return [];
        const rnd = seeded(13);
        return Array.from({ length: 6 }).map((_, i) => {
            const p = polar(c, inner + 6 + rnd() * (outer - inner - 12), rnd() * 360);
            return { ...p, delay: i * 350, size: Math.max(2, 4 * (size / 120)) };
        });
    }, [render, size, inner, outer, c]);

    const renderSegment = (key: ColorKey, i: number) => {
        const start = i * segmentAngle + gap / 2;
        const end = (i + 1) * segmentAngle - gap / 2;
        const mid = (start + end) / 2;
        const color = skin.palette[key];

        switch (render) {
            case 'galaxy':
                return (
                    <Path key={key} d={segmentPath(c, outer, inner, start, end)} fill={`url(#gal-${uid}-${key})`} />
                );
            case 'fruit': {
                const f = FRUIT[key];
                const seeds = [];
                const seedR = key === 'G' ? outer * 0.32 : outer * 0.55;
                const count = key === 'Y' ? 0 : key === 'B' ? 5 : 3;
                for (let s = 0; s < count; s++) {
                    const a = start + (end - start) * ((s + 1) / (count + 1));
                    const p = polar(c, seedR + (s % 2) * outer * 0.08, a);
                    seeds.push(
                        <Ellipse key={s} cx={p.x} cy={p.y} rx={size * 0.012} ry={size * 0.024} fill={f.seed}
                            rotation={a} origin={`${p.x}, ${p.y}`} opacity={key === 'B' ? 0.7 : 1} />
                    );
                }
                // Lemon segment lines
                const lines = key === 'Y'
                    ? [0.33, 0.66].map(t => {
                        const a = start + (end - start) * t;
                        const p1 = polar(c, outer * 0.15, a);
                        const p2 = polar(c, outer * 0.8, a);
                        return <Line key={t} x1={p1.x} y1={p1.y} x2={p2.x} y2={p2.y} stroke={f.pith} strokeWidth={size * 0.015} strokeLinecap="round" />;
                    })
                    : null;
                return (
                    <G key={key}>
                        <Path d={segmentPath(c, outer, 0, start, end)} fill={f.rind} />
                        <Path d={segmentPath(c, outer * 0.9, 0, start, end)} fill={f.pith} />
                        <Path d={segmentPath(c, outer * 0.84, 0, start, end)} fill={color} />
                        {key === 'G' && <Path d={segmentPath(c, outer * 0.2, 0, start, end)} fill={f.pith} />}
                        {lines}
                        {seeds}
                    </G>
                );
            }
            case 'electric':
                return (
                    <G key={key}>
                        <Path d={segmentPath(c, outer - 3, inner, start, end)} fill={color} fillOpacity={0.16}
                            stroke={color} strokeOpacity={0.35} strokeWidth={size * 0.06} strokeLinejoin="round" />
                        <Path d={segmentPath(c, outer - 3, inner, start, end)} fill="none"
                            stroke={color} strokeWidth={size * 0.025} strokeLinejoin="round" />
                    </G>
                );
            case 'gold': {
                const p1 = polar(c, outer * 0.86, mid);
                return (
                    <G key={key}>
                        <Path d={segmentPath(c, outer * 0.86, 0, start, end)} fill={`url(#gem-${uid}-${key})`} />
                        {/* facet */}
                        <Line x1={c} y1={c} x2={p1.x} y2={p1.y} stroke="white" strokeOpacity={0.25} strokeWidth={size * 0.012} />
                    </G>
                );
            }
            default:
                return (
                    <G key={key}>
                        <Path d={segmentPath(c, outer, inner, start, end)} fill={color} />
                        {skin.symbols && (() => {
                            const p = polar(c, symbolR, mid);
                            return (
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
                            );
                        })()}
                    </G>
                );
        }
    };

    const electricGlow = render === 'electric' && (
        <Pulse>
            <Svg height={size} width={size}>
                <G rotation={isHard ? -45 : -60} origin={`${c}, ${c}`}>
                    {order.map((key, i) => (
                        <Path key={key}
                            d={segmentPath(c, outer - 3, inner, i * segmentAngle + gap / 2, (i + 1) * segmentAngle - gap / 2)}
                            fill="none" stroke={skin.palette[key]} strokeOpacity={0.5} strokeWidth={size * 0.09} strokeLinejoin="round" />
                    ))}
                </G>
            </Svg>
        </Pulse>
    );

    return (
        <Animated.View style={[styles.container, { width: size, height: size }, animatedStyle]}>
            {electricGlow}
            <Svg height={size} width={size} viewBox={`0 0 ${size} ${size}`}>
                <Defs>
                    {render === 'galaxy' && order.map(key => (
                        <RadialGradient key={key} id={`gal-${uid}-${key}`} cx={c} cy={c} r={outer} gradientUnits="userSpaceOnUse">
                            <Stop offset="0" stopColor="#0A0820" />
                            <Stop offset="0.45" stopColor="#140F38" />
                            <Stop offset="1" stopColor={skin.palette[key]} />
                        </RadialGradient>
                    ))}
                    {render === 'gold' && order.map(key => (
                        <LinearGradient key={key} id={`gem-${uid}-${key}`} x1="0" y1="0" x2={size} y2={size} gradientUnits="userSpaceOnUse">
                            <Stop offset="0" stopColor="white" stopOpacity={0.55} />
                            <Stop offset="0.25" stopColor={skin.palette[key]} />
                            <Stop offset="1" stopColor={skin.palette[key]} stopOpacity={0.75} />
                        </LinearGradient>
                    ))}
                    {render === 'gold' && (
                        <LinearGradient id={`rim-${uid}`} x1="0" y1="0" x2={size} y2={size} gradientUnits="userSpaceOnUse">
                            <Stop offset="0" stopColor="#FFF4B8" />
                            <Stop offset="0.5" stopColor="#D4A017" />
                            <Stop offset="1" stopColor="#8C6A00" />
                        </LinearGradient>
                    )}
                </Defs>

                {render === 'gold' && <Circle cx={c} cy={c} r={outer} fill={`url(#rim-${uid})`} />}

                <G rotation={isHard ? -45 : -60} origin={`${c}, ${c}`}>
                    {order.map(renderSegment)}
                </G>

                {stars.map((s, i) => <Circle key={i} cx={s.x} cy={s.y} r={s.r} fill="white" opacity={s.o} />)}

                {/* Hubs */}
                {render === 'basic' && skin.style === 'pie' && <Circle cx={c} cy={c} r={outer * 0.16} fill="rgba(0,0,0,0.35)" />}
                {render === 'galaxy' && (
                    <>
                        <Circle cx={c} cy={c} r={inner * 0.75} fill="#FFE9A8" opacity={0.25} />
                        <Circle cx={c} cy={c} r={inner * 0.45} fill="#FFF3CF" />
                    </>
                )}
                {render === 'electric' && (
                    <Circle cx={c} cy={c} r={inner * 0.55} fill="#0B0B12" stroke="white" strokeOpacity={0.9} strokeWidth={size * 0.02} />
                )}
                {render === 'gold' && (
                    <>
                        <Circle cx={c} cy={c} r={outer * 0.2} fill={`url(#rim-${uid})`} stroke="#8C6A00" strokeWidth={size * 0.01} />
                        <Path
                            d={`M ${c} ${c - outer * 0.11} L ${c + outer * 0.08} ${c} L ${c} ${c + outer * 0.11} L ${c - outer * 0.08} ${c} Z`}
                            fill="white" opacity={0.85}
                        />
                    </>
                )}
            </Svg>

            {twinkles.map((tw, i) => <Twinkle key={i} {...tw} />)}
            {render === 'gold' && <Shine size={size} />}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    container: {
        justifyContent: 'center',
        alignItems: 'center',
    },
    twinkle: {
        position: 'absolute',
        backgroundColor: 'white',
        shadowColor: 'white',
        shadowOpacity: 1,
        shadowRadius: 4,
    },
    shine: {
        position: 'absolute',
        backgroundColor: 'rgba(255,255,255,0.35)',
    },
});
