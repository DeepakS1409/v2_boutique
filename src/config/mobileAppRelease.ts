export interface MobileAppReleaseConfig {
  appName: string;
  packageName: string;
  platform: string;
  version: string;
  buildNumber: number;
  releaseDate: string;
  apkUrl: string;
  changelog: string[];
}

const DEFAULT_ANDROID_APK_URL =
  'https://expo.dev/artifacts/eas/P5QeyLu8yjnxwhV81XLN-1nj3FChbzP221HMY1skClY.apk';

const configuredUrl = (
  import.meta.env.VITE_ANDROID_APK_URL as string | undefined
)?.trim();

const resolvedApkUrl =
  configuredUrl && configuredUrl.startsWith('https://')
    ? configuredUrl
    : DEFAULT_ANDROID_APK_URL;

export const MOBILE_APP_RELEASE: MobileAppReleaseConfig = {
  appName: 'V2 BOUTIQUE',
  packageName: 'com.v2boutique.app',
  platform: 'Android (Standalone APK)',
  version: '1.0.0',
  buildNumber: 3,
  releaseDate: '2026-12-27',
  apkUrl: resolvedApkUrl,
  changelog: [
    'Initial V2 BOUTIQUE Android release connected to live catalogue & inventory.',
    'Shared customer account, Cart, Wishlist, and Saved Addresses sync with the website.',
    'Added Cart Checkout, Buy Now Checkout, WhatsApp order handoff, and Order Tracking.',
  ],
};
