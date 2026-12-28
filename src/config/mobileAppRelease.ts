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
  'https://expo.dev/artifacts/eas/vCMw98daWD-OmgD22rgYS6eF769Jb806FbLNdjYOAG0.apk';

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
  version: '1.0.2',
  buildNumber: 5,
  releaseDate: '2026-12-28',
  apkUrl: resolvedApkUrl,
  changelog: [
    'Full Admin Mode with slide-out navigation drawer, product gallery upload, and order management.',
    'AI Visual Inventory Search, Shipping Labels with barcode/QR scanning & PDF export.',
    'Updated ₹ currency formatting, ₹55 standard delivery charge, and 7-day estimated delivery date.',
  ],
};
