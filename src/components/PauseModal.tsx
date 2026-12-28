import React from 'react';
import { Car, Flag, Home, Map as MapIcon, Play, RotateCcw, Settings, Swords } from 'lucide-react';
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
            className="gx-btn gx-btn--fire is-wide"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
          >
            <Play size={15} fill="#080A0F" />
            {t.game.resume}
          </button>

          <button className="gx-btn gx-btn--gold" onClick={() => act(() => setScreen('rivals'))}>
            <Swords size={14} /> RIVALS
          </button>

          <button className="gx-btn gx-btn--cyan" onClick={() => act(() => setWorldMapOpen(true))}>
            <MapIcon size={14} /> MAP
          </button>

          <button className="gx-btn" onClick={() => act(() => setMissionsOpen(true))}>
            <Flag size={14} color="#F5B53F" /> MISSIONS
          </button>

          <button className="gx-btn" onClick={() => act(() => setScreen('garage'))}>
            <Car size={14} color="#F5B53F" /> {t.game.garage}
          </button>

          <button className="gx-btn" onClick={() => act(() => setScreen('settings'))}>
            <Settings size={14} color="#8CE4EC" /> {t.game.settings}
          </button>

          <button className="gx-btn" onClick={() => act(() => restartGame())}>
            <RotateCcw size={14} color="#8CE4EC" /> {t.game.restart}
          </button>

          <button className="gx-btn is-wide" onClick={() => act(() => setScreen('menu'))}>
            <Home size={14} /> {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
