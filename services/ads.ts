import { useCallback, useEffect, useRef, useState } from 'react';
import mobileAds, {
    AdEventType,
    AdsConsent,
    AdsConsentPrivacyOptionsRequirementStatus,
    RewardedAd,
    RewardedAdEventType,
    TestIds,
} from 'react-native-google-mobile-ads';
import { REWARDED_AD_UNIT_ID, USE_TEST_ADS } from '../constants/Ads';

const rewardedUnitId = USE_TEST_ADS ? TestIds.REWARDED : REWARDED_AD_UNIT_ID;

let initPromise: Promise<boolean> | null = null;
let privacyOptionsRequired = false;

/**
 * Asks for GDPR consent (Google UMP form configured in AdMob) and starts the Ads SDK.
 * Resolves to whether ads can be requested. Safe to call many times.
 */
export const initAds = () => {
    if (!initPromise) {
        initPromise = (async () => {
            try {
                const info = await AdsConsent.gatherConsent();
                privacyOptionsRequired =
                    info.privacyOptionsRequirementStatus === AdsConsentPrivacyOptionsRequirementStatus.REQUIRED;
            } catch {
                // No consent form configured yet (e.g. test App ID) or no network: continue,
                // the SDK will only serve what the stored consent allows.
            }
            try {
                const info = await AdsConsent.getConsentInfo();
                if (!info.canRequestAds) return false;
                await mobileAds().initialize();
                return true;
            } catch {
                return false;
            }
        })();
    }
    return initPromise;
};

/** EU users must be able to change their consent: show a "Privacy" link when this is true. */
export const isPrivacyOptionsRequired = () => privacyOptionsRequired;

export const showPrivacyOptions = async () => {
    try {
        await AdsConsent.showPrivacyOptionsForm();
    } catch {
        // ignore
    }
};

/**
 * Rewarded video for "retry level". Call `load()` ahead of time (e.g. when the game-over
 * menu appears); `show(onReward)` plays it and calls `onReward` only if the user earned it.
 */
export function useRewardedAd() {
    const [ready, setReady] = useState(false);
    const [showing, setShowing] = useState(false);
    const adRef = useRef<RewardedAd | null>(null);
    const earnedRef = useRef(false);
    const onRewardRef = useRef<(() => void) | null>(null);
    const unsubscribers = useRef<(() => void)[]>([]);

    const cleanup = () => {
        unsubscribers.current.forEach(u => u());
        unsubscribers.current = [];
        adRef.current = null;
    };

    useEffect(() => cleanup, []);

    const load = useCallback(async () => {
        if (adRef.current) return; // already loading / loaded
        const canRequest = await initAds();
        if (!canRequest) return;

        const ad = RewardedAd.createForAdRequest(rewardedUnitId);
        adRef.current = ad;
        earnedRef.current = false;

        unsubscribers.current = [
            ad.addAdEventListener(RewardedAdEventType.LOADED, () => setReady(true)),
            ad.addAdEventListener(RewardedAdEventType.EARNED_REWARD, () => {
                earnedRef.current = true;
            }),
            ad.addAdEventListener(AdEventType.CLOSED, () => {
                setShowing(false);
                setReady(false);
                const reward = earnedRef.current ? onRewardRef.current : null;
                onRewardRef.current = null;
                cleanup();
                reward?.();
            }),
            ad.addAdEventListener(AdEventType.ERROR, () => {
                setShowing(false);
                setReady(false);
                cleanup();
            }),
        ];
        ad.load();
    }, []);

    const show = useCallback(async (onReward: () => void) => {
        const ad = adRef.current;
        if (!ad || !ready) return false;
        onRewardRef.current = onReward;
        setShowing(true);
        try {
            await ad.show();
            return true;
        } catch {
            setShowing(false);
            cleanup();
            setReady(false);
            return false;
        }
    }, [ready]);

    return { ready, showing, load, show };
}
