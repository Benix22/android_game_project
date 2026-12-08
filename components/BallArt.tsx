import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Polyline, RadialGradient, Stop } from 'react-native-svg';
import { GAME_CONFIG } from '../constants/GameConfig';
import { ColorKey, SYMBOLS, WheelSkin } from '../constants/Skins';

const B = GAME_CONFIG.BALL_SIZE;
const ART = B * 1.6; // drawing box (art can stick out of the hit circle)
const TRAIL_LEN = 54;

/** Visual of a ball (the moving/hit logic lives in FallingBall). */
export const BallArt: React.FC<{ skin: WheelSkin; colorKey: ColorKey }> = ({ skin, colorKey }) => {
    const color = skin.palette[colorKey];
    const look = skin.ball ?? 'basic';
    const id = `${skin.id}-${colorKey}`;

    if (look === 'basic') {
        return (
            <View style={[styles.basic, { backgroundColor: color, shadowColor: color }]}>
                {skin.symbols && <Text style={styles.symbol}>{SYMBOLS[colorKey]}</Text>}
            </View>
        );
    }

    const c = ART / 2;
    const r = B / 2;
    let art: React.ReactNode = null;

    if (look === 'planet') {
        art = (
            <>
                <Defs>
                    <RadialGradient id={`pl-${id}`} cx={c - r * 0.35} cy={c - r * 0.35} r={r * 1.4} gradientUnits="userSpaceOnUse">
                        <Stop offset="0" stopColor="white" stopOpacity={0.9} />
                        <Stop offset="0.35" stopColor={color} />
                        <Stop offset="1" stopColor="#120A2E" />
                    </RadialGradient>
                </Defs>
                {/* back half of the ring */}
                <Path d={`M ${c - r * 1.5} ${c} A ${r * 1.5} ${r * 0.45} -15 0 1 ${c + r * 1.5} ${c}`} stroke="#FFE9B0" strokeOpacity={0.6} strokeWidth={1.6} fill="none" transform={`rotate(-15 ${c} ${c})`} />
                <Circle cx={c} cy={c} r={r} fill={`url(#pl-${id})`} />
                <Path d={`M ${c - r * 1.5} ${c} A ${r * 1.5} ${r * 0.45} -15 0 0 ${c + r * 1.5} ${c}`} stroke="#FFE9B0" strokeWidth={1.8} fill="none" transform={`rotate(-15 ${c} ${c})`} />
            </>
        );
    } else if (look === 'fruit') {
        if (colorKey === 'R') {
            // strawberry
            art = (
                <G>
                    <Path d={`M ${c} ${c + r * 1.1} C ${c - r * 1.3} ${c + r * 0.2} ${c - r * 1.1} ${c - r * 0.9} ${c} ${c - r * 0.7} C ${c + r * 1.1} ${c - r * 0.9} ${c + r * 1.3} ${c + r * 0.2} ${c} ${c + r * 1.1} Z`} fill={color} />
                    {[[-0.4, -0.2], [0.35, -0.25], [0, 0.15], [-0.3, 0.45], [0.3, 0.45], [0, -0.45]].map(([dx, dy], i) => (
                        <Ellipse key={i} cx={c + dx * r} cy={c + dy * r} rx={0.8} ry={1.2} fill="#FFE9A0" />
                    ))}
                    <Path d={`M ${c - r * 0.7} ${c - r * 0.75} L ${c} ${c - r * 1.05} L ${c + r * 0.7} ${c - r * 0.75} L ${c} ${c - r * 0.55} Z`} fill="#3FA34D" />
                </G>
            );
        } else if (colorKey === 'B') {
            // blueberry
            art = (
                <G>
                    <Circle cx={c} cy={c} r={r} fill={color} />
                    <Circle cx={c - r * 0.35} cy={c - r * 0.35} r={r * 0.3} fill="white" opacity={0.35} />
                    <Path d={`M ${c} ${c - r * 0.95} l 2 2.5 l -2 -0.6 l -2 0.6 Z`} fill="#2B2D6E" />
                    <Circle cx={c} cy={c - r * 0.8} r={2.2} fill="#2B2D6E" />
                </G>
            );
        } else if (colorKey === 'G') {
            // kiwi slice
            art = (
                <G>
                    <Circle cx={c} cy={c} r={r} fill="#7A4E2D" />
                    <Circle cx={c} cy={c} r={r * 0.85} fill={color} />
                    <Circle cx={c} cy={c} r={r * 0.3} fill="#E8F5C8" />
                    {Array.from({ length: 8 }).map((_, i) => {
                        const a = (i / 8) * Math.PI * 2;
                        return <Circle key={i} cx={c + Math.cos(a) * r * 0.5} cy={c + Math.sin(a) * r * 0.5} r={0.9} fill="#1E1E1E" />;
                    })}
                </G>
            );
        } else {
            // lemon
            art = (
                <G>
                    <Path d={`M ${c - r * 1.25} ${c} Q ${c} ${c - r * 1.35} ${c + r * 1.25} ${c} Q ${c} ${c + r * 1.35} ${c - r * 1.25} ${c} Z`} fill={color} />
                    <Ellipse cx={c - r * 0.3} cy={c - r * 0.3} rx={r * 0.4} ry={r * 0.18} fill="white" opacity={0.45} />
                </G>
            );
        }
    } else if (look === 'neonRing') {
        art = (
            <>
                <Circle cx={c} cy={c} r={r * 1.15} fill="none" stroke={color} strokeOpacity={0.3} strokeWidth={5} />
                <Circle cx={c} cy={c} r={r * 0.85} fill={color} fillOpacity={0.2} stroke={color} strokeWidth={2.6} />
                <Circle cx={c} cy={c} r={r * 0.25} fill="white" />
            </>
        );
    } else if (look === 'gem') {
        art = (
            <>
                <Defs>
                    <LinearGradient id={`gm-${id}`} x1="0" y1="0" x2="1" y2="1">
                        <Stop offset="0" stopColor="white" stopOpacity={0.9} />
                        <Stop offset="0.4" stopColor={color} />
                        <Stop offset="1" stopColor={color} stopOpacity={0.7} />
                    </LinearGradient>
                </Defs>
                <Path d={`M ${c} ${c - r * 1.15} L ${c + r} ${c - r * 0.3} L ${c} ${c + r * 1.15} L ${c - r} ${c - r * 0.3} Z`} fill={`url(#gm-${id})`} stroke="#FFE08A" strokeWidth={1.2} />
                <Path d={`M ${c - r} ${c - r * 0.3} L ${c + r} ${c - r * 0.3} M ${c} ${c - r * 1.15} L ${c - r * 0.35} ${c - r * 0.3} L ${c} ${c + r * 1.15} L ${c + r * 0.35} ${c - r * 0.3} Z`} stroke="white" strokeOpacity={0.5} strokeWidth={0.7} fill="none" />
            </>
        );
    }

    return (
        <View style={styles.artBox} pointerEvents="none">
            <Svg width={ART} height={ART}>{art}</Svg>
        </View>
    );
};

/** Tail drawn behind the ball. `up` = tail goes up (ball falling down). */
export const BallTrail: React.FC<{ skin: WheelSkin; colorKey: ColorKey; up: boolean }> = ({ skin, colorKey, up }) => {
    const look = skin.trail ?? 'none';
    if (look === 'none') return null;
    const color = look === 'gold' ? '#FFD24D' : skin.palette[colorKey];
    const w = B;
    const L = TRAIL_LEN;
    const id = `tr-${skin.id}-${colorKey}`;
    // Drawn pointing up (far end at y=0, ball at y=L); flipped for balls coming from below
    let art: React.ReactNode;

    const glow = (
        <>
            <Defs>
                <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                    <Stop offset="0" stopColor={color} stopOpacity={0} />
                    <Stop offset="1" stopColor={color} stopOpacity={0.65} />
                </LinearGradient>
            </Defs>
            <Path d={`M ${w / 2} 0 L ${w * 0.85} ${L} L ${w * 0.15} ${L} Z`} fill={`url(#${id})`} />
        </>
    );

    if (look === 'glow') art = glow;
    else if (look === 'stardust' || look === 'gold') {
        art = (
            <>
                {glow}
                {[[0.3, 0.2, 1.1], [0.7, 0.45, 1.4], [0.45, 0.7, 1.2], [0.6, 0.12, 0.8]].map(([x, y, rr], i) => (
                    <Circle key={i} cx={w * x} cy={L * y} r={rr} fill="white" opacity={0.9 - y * 0.4} />
                ))}
            </>
        );
    } else if (look === 'juice') {
        art = (
            <>
                {[[0.5, 0.78, 3.4, 0.75], [0.35, 0.5, 2.6, 0.55], [0.62, 0.28, 2, 0.4], [0.45, 0.08, 1.4, 0.25]].map(([x, y, rr, o], i) => (
                    <Circle key={i} cx={w * x} cy={L * y} r={rr} fill={color} opacity={o} />
                ))}
            </>
        );
    } else if (look === 'electric') {
        art = (
            <>
                <Polyline points={`${w * 0.5},${L} ${w * 0.2},${L * 0.75} ${w * 0.7},${L * 0.5} ${w * 0.3},${L * 0.25} ${w * 0.55},0`}
                    fill="none" stroke={color} strokeOpacity={0.35} strokeWidth={4} strokeLinejoin="round" />
                <Polyline points={`${w * 0.5},${L} ${w * 0.2},${L * 0.75} ${w * 0.7},${L * 0.5} ${w * 0.3},${L * 0.25} ${w * 0.55},0`}
                    fill="none" stroke="white" strokeWidth={1.2} strokeLinejoin="round" />
            </>
        );
    }

    return (
        <View
            pointerEvents="none"
            style={[styles.trail, up ? { bottom: B / 2 } : { top: B / 2, transform: [{ scaleY: -1 }] }]}
        >
            <Svg width={w} height={L}>{art}</Svg>
        </View>
    );
};

const styles = StyleSheet.create({
    basic: {
        width: B,
        height: B,
        borderRadius: B / 2,
        borderWidth: 2,
        borderColor: 'rgba(255,255,255,0.35)',
        alignItems: 'center',
        justifyContent: 'center',
        shadowOpacity: 0.8,
        shadowRadius: 8,
        shadowOffset: { width: 0, height: 0 },
    },
    symbol: {
        color: 'white',
        fontSize: 10,
        lineHeight: 12,
        fontWeight: 'bold',
    },
    artBox: {
        position: 'absolute',
        left: (B - ART) / 2,
        top: (B - ART) / 2,
        width: ART,
        height: ART,
    },
    trail: {
        position: 'absolute',
        left: 0,
        width: B,
        height: TRAIL_LEN,
        zIndex: -1,
    },
});
