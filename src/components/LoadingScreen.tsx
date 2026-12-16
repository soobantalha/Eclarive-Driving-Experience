import React, { useEffect, useState } from 'react';
import { useGameStore } from '../state/useGameStore';
import { useTranslation } from '../i18n/useTranslation';
import { audioManager } from '../audio/AudioManager';
import { EclariveLogo } from './site/EclariveLogo';

export const LoadingScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const start = performance.now();
    const duration = 1150;
    let raf = 0;

    const tick = (now: number) => {
      const pct = Math.min(100, ((now - start) / duration) * 100);
      setProgress(Math.round(pct));
      if (pct < 100) {
        raf = requestAnimationFrame(tick);
      } else {
        setTimeout(() => {
          setScreen('menu');
        }, 160);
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
      }}
    >
      <div style={{ textAlign: 'center', maxWidth: 560, width: '100%' }}>
        <div
          className="font-display"
          style={{
            fontSize: 11.5,
            letterSpacing: '0.28em',
            color: '#e8d5b7',
            marginBottom: 20,
          }}
        >
          {t.brand.devName}
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 34 }}>
          <EclariveLogo size="xl" showVersion showTagline taglineText={t.brand.tagline} />
        </div>

        <div
          style={{
            width: '100%',
            height: 5,
            borderRadius: 999,
            background: 'rgba(255,255,255,0.08)',
            overflow: 'hidden',
            border: '1px solid rgba(212,188,145,0.28)',
          }}
        >
          <div
            style={{
              width: `${progress}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #6387FF, #8CE4EC, #D4BC91)',
              boxShadow: '0 0 14px rgba(212, 188, 145, 0.55)',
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
            color: '#AEB7C5',
            letterSpacing: '0.1em',
          }}
        >
          <span>INITIALIZING MULTI-VEHICLE 3D UNIVERSE</span>
          <span style={{ color: '#D4BC91', fontWeight: 700 }}>{progress}%</span>
        </div>
      </div>

      <div
        className="font-display"
        style={{
          position: 'absolute',
          bottom: 24,
          fontSize: 11.5,
          letterSpacing: '0.22em',
          color: '#64748b',
        }}
      >
        {t.brand.byDev}
      </div>
    </div>
  );
};
