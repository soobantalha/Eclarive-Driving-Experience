import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

interface LegalPageProps {
  kind: 'privacy' | 'terms' | 'accessibility';
}

export const LegalPage: React.FC<LegalPageProps> = ({ kind }) => {
  const { t } = useTranslation();
  const navigate = useGameStore((s) => s.navigate);

  const title =
    kind === 'privacy'
      ? t.legal.privacyTitle
      : kind === 'terms'
        ? t.legal.termsTitle
        : t.legal.accessibilityTitle;

  const sections: { heading: string; body: string }[] =
    kind === 'privacy'
      ? [
          {
            heading: '1. No Login, No Email, No Personal Credentials',
            body: 'ÉCLARIVE requires no account registration, email address, password, phone number, or social login. First-time players choose only a plain-text driver display name (nickname recommended).',
          },
          {
            heading: '2. Pseudonymous Browser Visitor Identifier',
            body: 'Each browser installation generates a random pseudonymous UUID using crypto.randomUUID() stored strictly in localStorage. This internal identifier is never displayed in the game interface, profile, or URLs, and we do not use invasive cross-device fingerprinting.',
          },
          {
            heading: '3. Gameplay & Session Analytics (Manageable in Settings)',
            body: 'When you enter your callsign and continue into the game, ÉCLARIVE records your chosen display name, active website/gameplay duration (excluding paused and backgrounded tabs), driving distance, score, selected vehicle, game mode, explored regions, and milestone events (missions, achievements, discoveries). We do not collect device fingerprints, emails, passwords, or IP logs in the sheet. You can turn telemetry sharing off at any time in Settings → General.',
          },
          {
            heading: '4. Server-Side Google Sheets Processing',
            body: 'Opted-in analytics are sent to our same-origin Vercel serverless endpoint, validated and sanitized server-side, and forwarded securely to Sooban Talha Technologies’ private Google Sheets analytics spreadsheet. Secrets and spreadsheet credentials never reside in browser code.',
          },
          {
            heading: '5. Withdrawing Consent & Data Deletion',
            body: 'You can switch to Private Play or withdraw consent anytime inside Settings, immediately halting future analytics. You may also trigger a server-side deletion request from Settings or contact soobantalhatechnologies@gmail.com.',
          },
        ]
      : kind === 'terms'
        ? [
            {
              heading: '1. License & Interactive Entertainment',
              body: 'ÉCLARIVE Version 1.1 is published by Sooban Talha Technologies for personal, non-commercial browser entertainment. All fictional vehicle designs, procedural 3D worlds, branding, and code remain the intellectual property of Sooban Talha Technologies.',
            },
            {
              heading: '2. Availability & Browser Requirements',
              body: '3D gameplay relies on WebGL support in modern desktop and mobile browsers. Hardware-independent fallbacks are displayed when WebGL is unavailable.',
            },
            {
              heading: '3. Contact & Official Channels',
              body: 'Official support and partnership enquiries can be directed to soobantalhatechnologies@gmail.com or https://soobantalhatech.xyz.',
            },
          ]
        : [
            {
              heading: '1. Reduced Motion Support',
              body: 'ÉCLARIVE respects the operating system prefers-reduced-motion setting across website transitions, scroll reveals, and radial speed effects.',
            },
            {
              heading: '2. Multi-Device & Input Flexibility',
              body: 'Gameplay supports desktop keyboard controls (WASD / Arrow keys, Space, Shift, M for Map, C for Camera, Esc for Pause), configurable steering sensitivity, mobile landscape touch pads, and optional gyroscope tilt steering.',
            },
            {
              heading: '3. Readability & Audio Controls',
              body: 'High-contrast Space Grotesk & Manrope typography scales across phones and wide displays. Master, Music, and SFX volume sliders plus instant mute are available in Settings.',
            },
          ];

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SiteNavbar />

      <main style={{ flex: 1, padding: 'clamp(44px, 6vw, 86px) clamp(16px, 4vw, 48px)' }}>
        <div style={{ maxWidth: 820, margin: '0 auto' }}>
          <button
            className="btn-secondary"
            onClick={() => navigate('/website')}
            style={{
              padding: '9px 15px',
              borderRadius: 10,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              fontSize: 13,
              marginBottom: 24,
            }}
          >
            <ArrowLeft size={15} />
            {t.legal.backHome}
          </button>

          <div className="font-display" style={{ fontSize: 12, letterSpacing: '0.22em', color: '#22d3ee', marginBottom: 8 }}>
            ÉCLARIVE VERSION 1.1.0 • SOOBAN TALHA TECHNOLOGIES
          </div>
          <h1 className="font-display ec-gradient-text" style={{ fontSize: 'clamp(30px, 4.5vw, 46px)', margin: '0 0 28px' }}>
            {title}
          </h1>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
            {sections.map((sec) => (
              <section key={sec.heading} className="glass-panel" style={{ padding: 24, borderRadius: 16 }}>
                <h2 className="font-display" style={{ fontSize: 18, margin: '0 0 10px', color: '#e8d5b7' }}>
                  {sec.heading}
                </h2>
                <p style={{ fontSize: 15, lineHeight: 1.7, color: '#cbd5e1', margin: 0 }}>{sec.body}</p>
              </section>
            ))}
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
