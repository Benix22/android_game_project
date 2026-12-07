import { useCallback, useState } from 'react';
import { LEVEL_THRESHOLDS } from '../constants/GameConfig';

const isSpeedReset = (score: number) =>
    score === LEVEL_THRESHOLDS.LEVEL_2 || score === LEVEL_THRESHOLDS.LEVEL_3 || score === LEVEL_THRESHOLDS.LEVEL_4;

const nextSpeed = (prevSpeed: number, newScore: number) =>
    isSpeedReset(newScore) ? 1 : Math.min(prevSpeed + 0.05, 5);

/** Speed the game would have reached after `score` catches (used when restarting from a level). */
export const speedAtScore = (score: number) => {
    let speed = 1;
    for (let s = 1; s <= score; s++) speed = nextSpeed(speed, s);
    return speed;
};

export const useGameLoop = () => {
    const [isPlaying, setIsPlaying] = useState(false);
    const [isGameOver, setIsGameOver] = useState(false);
    const [score, setScore] = useState(0);
    const [gameSpeed, setGameSpeed] = useState(1);

    const startGame = useCallback((initialScore = 0) => {
        setIsPlaying(true);
        setIsGameOver(false);
        setScore(initialScore);
        setGameSpeed(speedAtScore(initialScore));
    }, []);

    const endGame = useCallback(() => {
        setIsPlaying(false);
        setIsGameOver(true);
    }, []);

    const incrementScore = useCallback(() => {
        setScore((prev) => {
            const newScore = prev + 1;

            setGameSpeed(prevSpeed => nextSpeed(prevSpeed, newScore));

            return newScore;
        });
    }, []);

    return {
        isPlaying,
        isGameOver,
        score,
        gameSpeed,
        startGame,
        endGame,
        incrementScore,
    };
};
