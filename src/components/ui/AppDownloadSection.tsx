import { Download, Smartphone, CheckCircle2, Info } from 'lucide-react';
import { useMemo } from 'react';
import { Container, Section, getButtonClassName } from '@/components/ui';
import { MOBILE_APP_RELEASE } from '@/config/mobileAppRelease';
import './AppDownloadSection.css';

const INSTALL_STEPS = [
  'Download APK.',
  'Open the downloaded file.',
  'Allow installation from this source if Android asks.',
  'Install V2 BOUTIQUE.',
];

export function AppDownloadSection() {
  const {
    appName,
    platform,
    version,
    buildNumber,
    releaseDate,
    apkUrl,
    changelog,
  } = MOBILE_APP_RELEASE;

  const isValidApkUrl = Boolean(apkUrl && apkUrl.startsWith('https://'));

  const isIOS = useMemo(() => {
    if (typeof navigator === 'undefined') return false;
    return /iPad|iPhone|iPod/.test(navigator.userAgent);
  }, []);

  return (
    <Section id="app-download" surface="secondary" spacing="lg">
      <Container>
        <div className="v2-app-download">
          <div className="v2-app-download__intro">
            <span className="type-overline text-secondary">Mobile Experience</span>
            <h2 className="type-display-lg">Get the V2 BOUTIQUE App</h2>
            <p className="type-body text-secondary">
              Shop curated collections faster on Android with synced Cart &amp; Wishlist, saved delivery addresses, one-tap Buy Now, and live order tracking.
            </p>

            <div className="v2-app-download__identity">
              <div className="v2-app-download__icon">
                <img
                  src="/icon-192.png"
                  alt="V2 BOUTIQUE app icon"
                  className="v2-app-download__icon-img"
                />
              </div>
              <div>
                <div className="v2-app-download__name">{appName}</div>
                <div className="v2-app-download__meta">
                  <span>
                    <Smartphone size={13} strokeWidth={1.7} /> {platform}
                  </span>
                  <span>·</span>
                  <span>
                    v{version} (Build {buildNumber})
                  </span>
                  <span>·</span>
                  <span>Released {releaseDate}</span>
                </div>
              </div>
            </div>

            {isIOS ? (
              <div className="v2-app-download__notice" role="status">
                <Info size={16} strokeWidth={1.7} />
                <span>
                  This APK download is for <strong>Android devices only</strong> and cannot be installed on iPhone or iPad.
                </span>
              </div>
            ) : null}

            <div className="v2-app-download__cta-row">
              {isValidApkUrl ? (
                <a
                  href={apkUrl}
                  download="v2-boutique-app.apk"
                  rel="noopener noreferrer"
                  className={getButtonClassName({ variant: 'primary', size: 'md' })}
                >
                  <Download size={16} strokeWidth={1.7} />
                  Download for Android (APK)
                </a>
              ) : (
                <button
                  type="button"
                  disabled
                  className={getButtonClassName({ variant: 'primary', size: 'md' })}
                >
                  Android APK Coming Soon
                </button>
              )}
              <span className="type-caption text-secondary">
                Android-only APK · Manual installation required
              </span>
            </div>
          </div>

          <div className="v2-app-download__details">
            <div className="v2-app-download__card">
              <h3 className="type-h3">How to Install on Android</h3>
              <ol className="v2-app-download__steps">
                {INSTALL_STEPS.map((step, index) => (
                  <li key={step}>
                    <span className="v2-app-download__step-num">{index + 1}</span>
                    <span className="type-body-sm">{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="v2-app-download__card">
              <h3 className="type-h3">
                Release Notes · v{version}
              </h3>
              <ul className="v2-app-download__changelog">
                {changelog.map((entry) => (
                  <li key={entry}>
                    <CheckCircle2 size={14} strokeWidth={1.7} />
                    <span className="type-body-sm text-secondary">{entry}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </Container>
    </Section>
  );
}
