import React, { useEffect } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
    Easing,
    cancelAnimation,
    runOnJS,
    useAnimatedReaction,
    useAnimatedStyle,
    useSharedValue,
    withTiming
} from 'react-native-reanimated';
import { ALL_KEYS, GAME_CONFIG } from '../constants/GameConfig';
import { ColorKey, WheelSkin } from '../constants/Skins';
import { BallKind, PowerUp } from '../constants/Gameplay';
import { BallArt, BallTrail } from './BallArt';
import { BombArt, GoldHalo, PowerUpArt, RainbowArt } from './SpecialBallArt';

interface FallingBallProps {
    id: string;
    color: ColorKey;
    skin: WheelSkin;
    speed: number;
    origin?: 'top' | 'bottom'; // New prop
    onHit: (id: string, color: ColorKey, origin: 'top' | 'bottom') => void;
    gameHeight: number;
    paused?: boolean;
    isLevel3?: boolean;
    paddleY: number;
    isGhost?: boolean;
    kind?: BallKind;
    power?: PowerUp;
}

export const FallingBall: React.FC<FallingBallProps> = ({ id, color, skin, speed, origin = 'top', onHit, gameHeight, paused, isLevel3, paddleY, isGhost, kind = 'normal', power }) => {
    const changesColor = isLevel3 && kind !== 'rainbow' && kind !== 'powerup';
    // Initial position depends on origin
    const startPos = origin === 'top' ? -GAME_CONFIG.BALL_SIZE : gameHeight;
    const translateY = useSharedValue(startPos);

    // Level 3 Logic
    const [currentBallColor, setCurrentBallColor] = React.useState<ColorKey>(color);
    const hasSwitchedColor = useSharedValue(false);

    // Level 5 Logic (Ghost Effect)
    // Opacity: 1 -> 0 (at 30%) -> 0 (at 80%) -> 1
    // We can drive this off translateY.

    // Derived value for opacity
    const opacityStyle = useAnimatedStyle(() => {
        if (!isGhost) return { opacity: 1 };

        const currentVal = translateY.value;
        // Assume Origin TOP for now (Level 5 restricts to TOP)
        // Start: -20, End: ~600. Total Dist ~620.
        // 30%: start + 0.3 * total
        // 80%: start + 0.8 * total

        let targetDistance = paddleY - (GAME_CONFIG.PADDLE_SIZE / 2) - GAME_CONFIG.BALL_SIZE;
        let start = -GAME_CONFIG.BALL_SIZE;

        // Handle bottom origin just in case
        if (origin === 'bottom') {
            targetDistance = paddleY + (GAME_CONFIG.PADDLE_SIZE / 2);
            start = gameHeight;
        }

        const totalDist = Math.abs(targetDistance - start);
        const currentDist = Math.abs(currentVal - start);
        const progress = currentDist / totalDist; // 0 to 1

        if (progress < 0.3) return { opacity: 1 };
        if (progress > 0.8) return { opacity: 1 };
        return { opacity: 0 }; // Invisible in the middle 50%
    });

    useAnimatedReaction(
        () => translateY.value,
        (currentValue: number) => {
            if (changesColor && !hasSwitchedColor.value) {
                // Calculate percentage traveled
                let start = origin === 'top' ? -GAME_CONFIG.BALL_SIZE : gameHeight;
                let end = origin === 'top'
                    ? paddleY - (GAME_CONFIG.PADDLE_SIZE / 2) - GAME_CONFIG.BALL_SIZE
                    : paddleY + (GAME_CONFIG.PADDLE_SIZE / 2);

                const totalDist = Math.abs(end - start);
                const currentDist = Math.abs(currentValue - start);

                // Switch at 75%
                if (currentDist >= totalDist * 0.25) {
                    hasSwitchedColor.value = true;
                    runOnJS(handleColorSwitch)();
                }
            }
        }
    );

    function handleColorSwitch() {
        const pool = ALL_KEYS;
        let newColor = pool[Math.floor(Math.random() * pool.length)];
        // Ensure strictly different
        while (newColor === currentBallColor) {
            newColor = pool[Math.floor(Math.random() * pool.length)];
        }
        setCurrentBallColor(newColor);
    }

    useEffect(() => {
        if (paused) {
            cancelAnimation(translateY);
            return;
        }

        // Calculate Target based on Origin and Paddle Y
        let targetDistance = 0;
        if (origin === 'top') {
            // Falls down to Paddle Top
            targetDistance = paddleY - (GAME_CONFIG.PADDLE_SIZE / 2) - GAME_CONFIG.BALL_SIZE;
        } else {
            // Falls UP to Paddle Bottom
            targetDistance = paddleY + (GAME_CONFIG.PADDLE_SIZE / 2);
        }


        const currentPos = translateY.value;
        const remainingDistance = Math.abs(targetDistance - currentPos); // Distance is absolute

        // Velocity reference
        const refDistance = gameHeight / 2;
        const refVelocity = refDistance / (1500 / speed);

        const duration = remainingDistance / refVelocity;

        if (remainingDistance <= 0) return;

        translateY.value = withTiming(targetDistance, {
            duration: duration,
            easing: Easing.linear
        }, (finished) => {
            if (finished) {
                runOnJS(onHit)(id, currentBallColor, origin);
            }
        });

        return () => {
            cancelAnimation(translateY);
        };
    }, [speed, paused, currentBallColor, origin, paddleY, gameHeight]);

    const animatedStyle = useAnimatedStyle(() => {
        return {
            transform: [{ translateY: translateY.value }],
        };
    });

    return (
        <Animated.View
            style={[
                styles.ball,
                animatedStyle,
                opacityStyle // Apply ghost effect
            ]}
        >
            {kind !== 'powerup' && kind !== 'bomb' && <BallTrail skin={skin} colorKey={currentBallColor} up={origin === 'top'} />}
            {kind === 'rainbow' && <RainbowArt skin={skin} />}
            {kind === 'bomb' && <BombArt color={skin.palette[currentBallColor]} />}
            {kind === 'powerup' && power && <PowerUpArt power={power} />}
            {(kind === 'normal' || kind === 'gold') && <BallArt skin={skin} colorKey={currentBallColor} />}
            {kind === 'gold' && <GoldHalo />}
        </Animated.View>
    );
};

const styles = StyleSheet.create({
    ball: {
        position: 'absolute',
        top: 0,
        left: '50%',
        marginLeft: -GAME_CONFIG.BALL_SIZE / 2,
        width: GAME_CONFIG.BALL_SIZE,
        height: GAME_CONFIG.BALL_SIZE,
    },
});
