import React from 'react';
import { Car, Flag, Home, Map as MapIcon, Play, RotateCcw, Settings } from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';
import { useGameStore } from '../state/useGameStore';

export const PauseModal: React.FC = () => {
  const {
    paused,
    worldMapOpen,
    missionsOpen,
    setPaused,
    setWorldMapOpen,
    setMissionsOpen,
    restartGame,
    setScreen,
  } = useGameStore();
  const { t } = useTranslation();

  if (!paused || worldMapOpen || missionsOpen) return null;

  const act = (fn: () => void) => {
    audioManager.playUiClick(640);
    fn();
  };

  return (
    <div className="e11-screen e11-screen--modal" role="dialog" aria-modal="true" aria-label="Pause menu">
      <div className="e11-panel e11-panel--accent e11-modal e11-modal--sm">
        <div className="e11-modal__head">
          <img
            src="/eclarive-logo.png"
            alt="ÉCLARIVE crest"
            style={{
              height: 44,
              width: 'auto',
              objectFit: 'contain',
              margin: '0 auto 8px',
              display: 'block',
            }}
          />
          <div className="e11-kicker">
            {t.brand.name} • {t.brand.version}
          </div>
          <h2 className="e11-modal__title">{t.game.paused}</h2>
        </div>

        <div className="e11-pause-grid">
          <button
            className="e11-btn e11-btn--primary is-wide"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
          >
            <Play size={15} fill="#0a0c0f" />
            {t.game.resume}
          </button>

          <button className="e11-btn" onClick={() => act(() => setWorldMapOpen(true))}>
            <MapIcon size={14} color="var(--e11-ice)" /> WORLD MAP
          </button>

          <button className="e11-btn" onClick={() => act(() => setMissionsOpen(true))}>
            <Flag size={14} color="var(--e11-amber)" /> MISSIONS
          </button>

          <button className="e11-btn" onClick={() => act(() => setScreen('garage'))}>
            <Car size={14} color="var(--e11-amber)" /> {t.game.garage}
          </button>

          <button className="e11-btn" onClick={() => act(() => setScreen('settings'))}>
            <Settings size={14} color="var(--e11-ice)" /> {t.game.settings}
          </button>

          <button className="e11-btn" onClick={() => act(() => restartGame())}>
            <RotateCcw size={14} color="var(--e11-ice)" /> {t.game.restart}
          </button>

          <button className="e11-btn e11-btn--ghost" onClick={() => act(() => setScreen('menu'))}>
            <Home size={14} /> {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
