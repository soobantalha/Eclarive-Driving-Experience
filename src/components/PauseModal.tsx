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
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(4, 7, 14, 0.82)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="aaa-frame ec-modal-scroll"
        style={{ width: '100%', maxWidth: 440, maxHeight: '94vh', overflowY: 'auto', padding: 'clamp(14px, 2.6vw, 24px)', textAlign: 'center', borderColor: 'rgba(212, 188, 145, 0.48)' }}
      >
        <img
          src="/eclarive-logo.png"
          alt="ÉCLARIVE Crest"
          className="ec-landscape-hide"
          style={{
            height: 44,
            width: 'auto',
            objectFit: 'contain',
            margin: '0 auto 6px',
            display: 'block',
            filter: 'drop-shadow(0 4px 16px rgba(212, 188, 145, 0.32))',
          }}
        />
        <div className="font-display ec-landscape-hide" style={{ fontSize: 10, letterSpacing: '0.26em', color: '#D4BC91' }}>
          {t.brand.name} • {t.brand.version}
        </div>
        <h2 className="font-display" style={{ margin: '4px 0 14px', fontSize: 'clamp(19px, 3vw, 26px)', letterSpacing: '0.06em' }}>
          {t.game.paused}
        </h2>

        <div className="ec-pause-grid" style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <button
            className="aaa-btn-gold ec-pause-resume"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
            style={{
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 13,
            }}
          >
            <Play size={15} fill="#080A0F" />
            {t.game.resume}
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => setWorldMapOpen(true))}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <MapIcon size={14} color="#8CE4EC" />
            WORLD MAP
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => setMissionsOpen(true))}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <Flag size={14} color="#D4BC91" />
            MISSIONS
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => setScreen('garage'))}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <Car size={14} color="#D4BC91" />
            {t.game.garage}
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => setScreen('settings'))}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <Settings size={14} color="#8CE4EC" />
            {t.game.settings}
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => restartGame())}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <RotateCcw size={14} color="#8CE4EC" />
            {t.game.restart}
          </button>

          <button
            className="aaa-btn-slate"
            onClick={() => act(() => setScreen('menu'))}
            style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 11.5 }}
          >
            <Home size={14} color="#AEB7C5" />
            {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
