import React, { useState } from 'react';
import { Lightbulb } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';

import { EclariveLogo } from './site/EclariveLogo';

const DRIVING_TIPS = [
  'Overtake traffic closely above 100 km/h to chain overtake combos and refill the Nitro Reserve.',
  'Press [C] or the HUD camera button to cycle Cockpit, Chase, Close Rear, Hood and Cinematic views.',
  'Motorcycles lean up to 38° through bends and thread tighter gaps than cars.',
  'Upgrade Engine, Tires, Brakes, Handling and Nitro in the Garage. Each level changes real vehicle data.',
];

export const LoadingScreen: React.FC = () => {
  const { t } = useTranslation();
  const [tipIndex] = useState(() => Math.floor(Math.random() * DRIVING_TIPS.length));

  return (
    <div className="e11-loading" onClick={() => audioManager.unlock()}>
      <div className="e11-loading__inner">
        <div className="e11-kicker">{t.brand.devName} • RELEASE 1.1.0</div>

        <div className="e11-loading__logo">
          <EclariveLogo size="xl" showVersion showTagline taglineText={t.brand.tagline} />
        </div>

        <div role="status" className="e11-loading__meta">
          Preparing the first drive?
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
