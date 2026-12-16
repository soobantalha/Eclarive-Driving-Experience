import React from 'react';
import { ExternalLink, Mail } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { SiteRoute } from '../../types/game';
import { EclariveLogo } from './EclariveLogo';

export const SiteFooter: React.FC = () => {
  const { t } = useTranslation();
  const navigate = useGameStore((s) => s.navigate);

  const go = (route: SiteRoute, hash?: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    navigate(route, hash);
  };

  return (
    <footer
      style={{
        borderTop: '1px solid rgba(174, 183, 197, 0.14)',
        background: 'linear-gradient(180deg, #0D1119, #080A0F)',
        padding: '56px clamp(16px, 4vw, 48px) 32px',
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: 36,
          marginBottom: 42,
        }}
      >
        <div>
          <EclariveLogo size="md" showVersion showTagline taglineText="BEYOND EVERY HORIZON." />
          <p style={{ marginTop: 14, fontSize: 12, fontWeight: 600, letterSpacing: '0.16em', color: '#D4BC91' }}>
            SOOBAN TALHA TECHNOLOGIES
          </p>
        </div>

        <div>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: '#D4BC91', marginBottom: 14 }}>
            NAVIGATION
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, fontSize: 13.5 }}>
            <a href="/website" onClick={go('/website')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>{t.nav.home}</a>
            <a href="/website#collection" onClick={go('/website', '#collection')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>Collection</a>
            <a href="/play" onClick={go('/play')} style={{ color: '#D4BC91', fontWeight: 600, textDecoration: 'none' }}>Play Now</a>
            <a href="/about" onClick={go('/about')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>About</a>
            <a href="/contact" onClick={go('/contact')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>Contact</a>
            <a href="/privacy" onClick={go('/privacy')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>Privacy</a>
            <a href="/terms" onClick={go('/terms')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>Terms</a>
            <a href="/accessibility" onClick={go('/accessibility')} style={{ color: '#AEB7C5', textDecoration: 'none' }}>Accessibility</a>
          </div>
        </div>

        <div>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: '#D4BC91', marginBottom: 14 }}>
            DEVELOPER
          </div>
          <div className="font-display" style={{ fontSize: 15.5, fontWeight: 700, color: '#F4F3EF', marginBottom: 10 }}>
            SOOBAN TALHA TECHNOLOGIES
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            <a
              href="mailto:soobantalhatechnologies@gmail.com"
              style={{ color: '#AEB7C5', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <Mail size={14} color="#D4BC91" />
              soobantalhatechnologies@gmail.com
            </a>
            <a
              href="https://soobantalhatech.xyz"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#AEB7C5', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <ExternalLink size={14} color="#6387FF" />
              soobantalhatech.xyz
            </a>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          paddingTop: 18,
          borderTop: '1px solid rgba(174, 183, 197, 0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          fontSize: 12,
          color: '#AEB7C5',
        }}
      >
        <span>{t.footer.rights}</span>
        <span className="font-display" style={{ letterSpacing: '0.14em', color: '#D4BC91' }}>
          ÉCLARIVE • VERSION 1.0
        </span>
      </div>
    </footer>
  );
};
