import { AudioPlayer, setAudioModeAsync, useAudioPlayer } from 'expo-audio';
import { useCallback, useEffect, useRef } from 'react';
import { HitSound } from '../constants/Skins';

const MUSIC_VOLUME = 0.35;

/**
 * Sound effects + looping background music.
 * Music only plays while `active` (app in foreground) and not muted.
 */
export function useGameAudio(muted: boolean, active: boolean) {
    const hitPlayer = useAudioPlayer(require('../assets/drop.mp3'));
    const failPlayer = useAudioPlayer(require('../assets/fail.mp3'));
    const levelPlayer = useAudioPlayer(require('../assets/drop2.mp3'));
    const musicPlayer = useAudioPlayer(require('../assets/music.mp3'));
    const chimePlayer = useAudioPlayer(require('../assets/hit_chime.mp3'));
    const popPlayer = useAudioPlayer(require('../assets/hit_pop.mp3'));
    const zapPlayer = useAudioPlayer(require('../assets/hit_zap.mp3'));
    const coinPlayer = useAudioPlayer(require('../assets/hit_coin.mp3'));

    const mutedRef = useRef(muted);
    mutedRef.current = muted;

    useEffect(() => {
        setAudioModeAsync({
            playsInSilentMode: false,
            interruptionMode: 'mixWithOthers',
            shouldPlayInBackground: false,
        }).catch(() => { });
    }, []);

    useEffect(() => {
        try {
            musicPlayer.loop = true;
            musicPlayer.volume = MUSIC_VOLUME;
            if (!muted && active) musicPlayer.play();
            else musicPlayer.pause();
        } catch {
            // Player may be released while the app is closing
        }
    }, [muted, active, musicPlayer]);

    const fire = useCallback((player: AudioPlayer) => {
        if (mutedRef.current) return;
        try {
            player.seekTo(0).catch(() => { });
            player.play();
        } catch {
            // ignore
        }
    }, []);

    const setMusicRate = useCallback((rate: number) => {
        try {
            musicPlayer.playbackRate = rate;
        } catch {
            // ignore
        }
    }, [musicPlayer]);

    return {
        setMusicRate,
        playHit: useCallback((sound: HitSound = 'default') => {
            const player =
                sound === 'chime' ? chimePlayer :
                    sound === 'pop' ? popPlayer :
                        sound === 'zap' ? zapPlayer :
                            sound === 'coin' ? coinPlayer : hitPlayer;
            fire(player);
        }, [fire, hitPlayer, chimePlayer, popPlayer, zapPlayer, coinPlayer]),
        playCoin: useCallback(() => fire(coinPlayer), [fire, coinPlayer]),
        playFail: useCallback(() => fire(failPlayer), [fire, failPlayer]),
        playLevelUp: useCallback(() => fire(levelPlayer), [fire, levelPlayer]),
    };
}
