import React, { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';
import { useGameStore } from '../state/useGameStore';
import { EclariveLogo } from './site/EclariveLogo';

const DRIVING_TIPS = [
  'Overtake highway traffic closely above 100 km/h to chain Near-Miss combos and charge your Nitro Reserve.',
  'Switch freely between Cockpit, Hood, Chase, and Rider cameras using Key [C] or the top-right HUD button.',
  'Motorcycles slice through tighter gaps and lean up to 38° through sweeping S-bends.',
  'Upgrade Engine, Tires, Handling, Brakes, and Nitro in the Garage to dominate Chapter 05 Horizon Apex.',
];

export const LoadingScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [tipIndex] = useState(() => Math.floor(Math.random() * DRIVING_TIPS.length));

  useEffect(() => {
    const start = performance.now();
    const duration = 1100;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(Math.round(pct));
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setScreen('menu');
        }, 140);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [setScreen]);

  return (
    <div
      onClick={() => audioManager.unlock()}
      className="ec-mesh-bg"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
        background:
          'radial-gradient(circle at 30% 35%, rgba(255,42,109,0.14), transparent 52%), radial-gradient(circle at 75% 65%, rgba(0,229,255,0.12), transparent 52%), #080A0F',
      }}
    >
      <div className="aaa-frame-crimson" style={{ textAlign: 'center', maxWidth: 580, width: '100%', padding: 'clamp(28px, 5vw, 44px)' }}>
        <div
          className="font-display"
          style={{
            fontSize: 10.5,
            letterSpacing: '0.26em',
            color: '#00E5FF',
            marginBottom: 18,
          }}
        >
          {t.brand.devName} • VERSION 1.0
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 30 }}>
          <EclariveLogo size="xl" showVersion showTagline taglineText={t.brand.tagline} />
        </div>

        <div
          style={{
            width: '100%',
            height: 8,
            background: 'rgba(255,255,255,0.08)',
            overflow: 'hidden',
            border: '1px solid rgba(140,228,236,0.28)',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #FF2A6D, #F59E0B, #00E5FF)',
              boxShadow: '0 0 18px rgba(255, 42, 109, 0.55)',
              transition: 'width 60ms linear',
            }}
          />
        </div>

        <div
          className="font-display"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 10,
            fontSize: 11.5,
            color: '#C8D0DC',
            letterSpacing: '0.12em',
          }}
        >
          <span>LOADING PADDOCK, TRAFFIC & 3D FLEET</span>
          <span style={{ color: '#00E5FF', fontWeight: 800 }}>{progress}%</span>
        </div>

        <div
          className="aaa-frame"
          style={{
            marginTop: 22,
            padding: '11px 14px',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            textAlign: 'left',
            fontSize: 12,
            color: '#AEB7C5',
          }}
        >
          <Lightbulb size={16} color="#F59E0B" style={{ flexShrink: 0 }} />
          <span>
            <strong className="font-display" style={{ color: '#F59E0B', letterSpacing: '0.08em' }}>TIP: </strong>
            {DRIVING_TIPS[tipIndex]}
          </span>
        </div>
      </div>

      <div
        className="font-display"
        style={{
          position: 'absolute',
          bottom: 22,
          fontSize: 11,
          letterSpacing: '0.22em',
          color: '#64748b',
        }}
      >
        {t.brand.byDev}
      </div>
    </div>
  );
};
