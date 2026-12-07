/**
 * AdMob configuration.
 *
 * While USE_TEST_ADS is true the app shows Google's test ads (safe to tap, no revenue).
 * To go live:
 *   1. Put your AdMob App ID in app.json -> plugins -> react-native-google-mobile-ads -> androidAppId
 *   2. Put your rewarded ad unit ID below in REWARDED_AD_UNIT_ID
 *   3. Set USE_TEST_ADS to false
 * Never tap your own real ads: AdMob can suspend the account.
 */
export const USE_TEST_ADS = true;

export const REWARDED_AD_UNIT_ID = 'ca-app-pub-XXXXXXXXXXXXXXXX/XXXXXXXXXX';

/** How many ad-funded level retries are allowed per run (a run ends when you start a fresh game). */
export const AD_RETRIES_PER_RUN = 1;
