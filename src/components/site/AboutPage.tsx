import React from 'react';
import { Play } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

export const AboutPage: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useGameStore((s) => s.navigate);

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      <SiteNavbar />

      <main style={{ flex: 1, padding: 'clamp(48px, 7vw, 96px) clamp(16px, 4vw, 48px)' }}>
        <div style={{ maxWidth: 960, margin: '0 auto' }}>
          <div style={{ marginBottom: 52 }}>
            <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 12 }}>
              {t.about.eyebrow}
            </div>
            <h1 className="font-display ec-gradient-text" style={{ fontSize: 'clamp(32px, 5vw, 54px)', margin: '0 0 24px', lineHeight: 1.08 }}>
              {t.about.title}
            </h1>
            <p style={{ fontSize: 'clamp(17px, 2vw, 20px)', lineHeight: 1.75, color: '#F4F3EF', margin: '0 0 18px' }}>
              {t.about.body1}
            </p>
            <p style={{ fontSize: 'clamp(16px, 1.8vw, 18px)', lineHeight: 1.75, color: '#AEB7C5', margin: 0 }}>
              {t.about.body2}
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: 20,
              marginBottom: 52,
            }}
          >
            <div className="glass-panel" style={{ padding: 28, borderRadius: 18 }}>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.2em', color: '#8CE4EC', marginBottom: 10 }}>
                {t.about.visionLabel}
              </div>
              <p style={{ fontSize: 15.5, lineHeight: 1.7, color: '#AEB7C5', margin: 0 }}>{t.about.visionText}</p>
            </div>

            <div className="glass-panel" style={{ padding: 28, borderRadius: 18, borderColor: 'rgba(212,188,145,0.28)' }}>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.2em', color: '#D4BC91', marginBottom: 10 }}>
                {t.about.developerLabel}
              </div>
              <div className="font-display" style={{ fontSize: 22, fontWeight: 700, marginBottom: 8 }}>
                SOOBAN TALHA TECHNOLOGIES
              </div>
              <a
                href="https://soobantalhatech.xyz"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: '#8CE4EC', fontSize: 14, textDecoration: 'none' }}
              >
                https://soobantalhatech.xyz
              </a>
            </div>
          </div>

          <section
            className="glass-panel-aurora"
            style={{
              padding: 'clamp(30px, 5vw, 54px)',
              borderRadius: 22,
              borderColor: 'rgba(212, 188, 145, 0.3)',
              marginBottom: 44,
            }}
          >
            <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 8 }}>
              {t.about.founderEyebrow}
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(22px, 3vw, 30px)', margin: '0 0 24px' }}>
              {t.about.founderTitle}
            </h2>

            <div
              className="font-editorial"
              style={{
                fontSize: 'clamp(20px, 2.2vw, 24px)',
                lineHeight: 1.65,
                color: '#F4F3EF',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
              }}
            >
              <p style={{ margin: 0 }}>{t.about.founderQuote1}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote2}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote3}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote4}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote5}</p>
            </div>

            <div style={{ marginTop: 28, paddingTop: 20, borderTop: '1px solid rgba(174,183,197,0.14)' }}>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#D4BC91' }}>
                {t.about.signatureRole}
              </div>
              <div style={{ fontSize: 14, color: '#AEB7C5', marginTop: 2 }}>{t.about.signatureCompany}</div>
            </div>
          </section>

          <div style={{ textAlign: 'center' }}>
            <button
              className="btn-primary"
              onClick={() => navigate('/play')}
              style={{
                padding: '15px 32px',
                borderRadius: 11,
                fontSize: 14,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              <Play size={15} fill="#080A0F" />
              ENTER THE EXPERIENCE
            </button>
          </div>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
};
