import React, { useEffect, useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';
import { useGameStore } from '../state/useGameStore';
import { EclariveLogo } from './site/EclariveLogo';

const DRIVING_TIPS = [
  'Overtake traffic closely above 100 km/h to chain overtake combos and refill the Nitro Reserve.',
  'Press [C] or the HUD camera button to cycle Cockpit, Chase, Close Rear, Hood and Cinematic views.',
  'Motorcycles lean up to 38° through bends and thread tighter gaps than cars.',
  'Upgrade Engine, Tires, Brakes, Handling and Nitro in the Garage. Each level changes real vehicle data.',
];

export const LoadingScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const { t } = useTranslation();
  const [progress, setProgress] = useState(0);
  const [tipIndex] = useState(() => Math.floor(Math.random() * DRIVING_TIPS.length));

  useEffect(() => {
    const start = performance.now();
    const duration = 1100;
    let done = false;
    // Interval timer (not rAF) so the loader also finishes in throttled or hidden tabs.
    const timer = window.setInterval(() => {
      const pct = Math.min(100, ((performance.now() - start) / duration) * 100);
      setProgress(Math.round(pct));
      if (pct >= 100 && !done) {
        done = true;
        window.clearInterval(timer);
        setTimeout(() => setScreen('menu'), 140);
      }
    }, 40);
    return () => window.clearInterval(timer);
  }, [setScreen]);

  return (
    <div className="e11-loading" onClick={() => audioManager.unlock()}>
      <div className="e11-loading__inner">
        <div className="e11-kicker">
          {t.brand.devName} • RELEASE 1.1.0
        </div>

        <div className="e11-loading__logo">
          <EclariveLogo size="xl" showVersion showTagline taglineText={t.brand.tagline} />
        </div>

        <div className="e11-loading__bar" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="e11-loading__fill" style={{ width: `${progress}%` }} />
        </div>

        <div className="e11-loading__meta">
          <span>INITIALISING WORLD, TRAFFIC &amp; 73 MACHINES</span>
          <span style={{ color: 'var(--e11-amber)' }}>{progress}%</span>
        </div>

        <div className="e11-loading__tip e11-panel">
          <Lightbulb size={15} color="var(--e11-amber)" style={{ flexShrink: 0, marginTop: 1 }} />
          <span>
            <strong className="e11-display" style={{ color: 'var(--e11-amber)', letterSpacing: '0.12em' }}>
              DRIVER TIP ·{' '}
            </strong>
            {DRIVING_TIPS[tipIndex]}
          </span>
        </div>
      </div>

      <div
        className="e11-display"
        style={{
          position: 'absolute',
          bottom: 'calc(18px + env(safe-area-inset-bottom, 0px))',
          fontSize: 11,
          letterSpacing: '0.28em',
          color: 'var(--e11-dim)',
        }}
      >
        {t.brand.byDev}
      </div>
    </div>
  );
};
