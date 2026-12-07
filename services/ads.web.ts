// Web build (used only for previews): AdMob is not available, so ads are never ready.
export const initAds = () => Promise.resolve(false);
export const isPrivacyOptionsRequired = () => false;
export const showPrivacyOptions = async () => { };

export function useRewardedAd() {
    return {
        ready: false,
        showing: false,
        load: async () => { },
        show: async (_onReward: () => void) => false,
    };
}
