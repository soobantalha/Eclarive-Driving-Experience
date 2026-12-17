import React, { useState } from 'react';
import { Globe, Menu, Play, X } from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { LANGUAGE_LABELS, LanguageCode } from '../../i18n/translations';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { SiteRoute } from '../../types/game';
import { EclariveLogo } from './EclariveLogo';

export const SiteNavbar: React.FC = () => {
  const { t, lang, setLang } = useTranslation();
  const { siteRoute, navigate } = useGameStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const go = (route: SiteRoute, hash?: string) => {
    audioManager.unlock();
    audioManager.playUiClick(680);
    setMobileOpen(false);
    navigate(route, hash);
  };

  const navItems: { label: string; route: SiteRoute; hash?: string }[] = [
    { label: 'Experience', route: '/', hash: '#experience' },
    { label: 'Flagship', route: '/', hash: '#flagship' },
    { label: 'Machines', route: '/', hash: '#collection' },
    { label: 'Worlds', route: '/', hash: '#world' },
    { label: 'About', route: '/about' },
    { label: 'Contact', route: '/contact' },
  ];

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 50,
        width: '100%',
        background: 'rgba(8, 10, 15, 0.78)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(174, 183, 197, 0.12)',
      }}
    >
      <div
        style={{
          maxWidth: 1320,
          margin: '0 auto',
          padding: '12px clamp(16px, 3vw, 34px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
        }}
      >
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            go('/');
          }}
          style={{ textDecoration: 'none', display: 'inline-flex', alignItems: 'center' }}
          aria-label="ÉCLARIVE Home"
        >
          <EclariveLogo size="sm" showVersion />
        </a>

        <nav aria-label="Primary" className="ec-desktop-nav" style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          {navItems.map((item) => {
            const active = !item.hash && siteRoute === item.route;
            return (
              <a
                key={item.label}
                href={item.hash ? `${item.route}${item.hash}` : item.route}
                onClick={(e) => {
                  e.preventDefault();
                  go(item.route, item.hash);
                }}
                style={{
                  textDecoration: 'none',
                  fontSize: 13,
                  fontWeight: active ? 700 : 500,
                  color: active ? '#D4BC91' : '#AEB7C5',
                  letterSpacing: '0.06em',
                  textTransform: 'uppercase',
                  transition: 'color 0.2s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 10px',
              borderRadius: 9,
              background: 'rgba(17, 21, 29, 0.72)',
              border: '1px solid rgba(174, 183, 197, 0.16)',
            }}
          >
            <Globe size={13} color="#D4BC91" />
            <select
              aria-label={t.nav.language}
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              style={{
                background: 'transparent',
                color: '#F4F3EF',
                border: 'none',
                outline: 'none',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code} style={{ background: '#080A0F', color: '#F4F3EF' }}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          <button
            className="aaa-btn-gold ec-nav-cta"
            onClick={() => go('/play')}
            style={{
              padding: '9px 20px',
              minHeight: 38,
              fontSize: 11.5,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 7,
              whiteSpace: 'nowrap',
            }}
          >
            <Play size={13} fill="#080A0F" />
            PLAY NOW
          </button>

          <button
            className="aaa-btn-slate ec-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle Menu"
            style={{
              width: 40,
              height: 38,
              padding: 0,
              display: 'none',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {mobileOpen ? <X size={19} /> : <Menu size={19} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div
          style={{
            padding: '12px 20px 20px',
            borderTop: '1px solid rgba(174, 183, 197, 0.12)',
            display: 'flex',
            flexDirection: 'column',
            gap: 10,
            background: 'rgba(8, 10, 15, 0.96)',
          }}
        >
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.hash ? `${item.route}${item.hash}` : item.route}
              onClick={(e) => {
                e.preventDefault();
                go(item.route, item.hash);
              }}
              style={{
                textDecoration: 'none',
                color: '#F4F3EF',
                fontSize: 14,
                fontWeight: 600,
                padding: '8px 4px',
                borderBottom: '1px solid rgba(174, 183, 197, 0.08)',
              }}
            >
              {item.label}
            </a>
          ))}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, marginTop: 4 }}>
            {(
              [
                { label: 'CAREER', screen: 'career' as const },
                { label: 'GARAGE', screen: 'garage' as const },
                { label: 'MODES', screen: 'modes' as const },
                { label: 'SETTINGS', screen: 'settings' as const },
              ]
            ).map((btn) => (
              <button
                key={btn.screen}
                type="button"
                className="aaa-btn-slate font-display"
                onClick={() => {
                  useGameStore.getState().setScreen(btn.screen);
                  go('/play');
                }}
                style={{ minHeight: 38, fontSize: 11, letterSpacing: '0.12em' }}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <button
            className="aaa-btn-crimson"
            onClick={() => go('/play')}
            style={{
              marginTop: 4,
              padding: '12px 18px',
              minHeight: 46,
              fontSize: 13.5,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <Play size={15} fill="#ffffff" />
            ENTER THE EXPERIENCE
          </button>
        </div>
      )}

      <style>{`
        @media (max-width: 960px) {
          .ec-desktop-nav { display: none !important; }
          .ec-mobile-toggle { display: inline-flex !important; }
          .ec-nav-cta { display: none !important; }
        }
      `}</style>
    </header>
  );
};
