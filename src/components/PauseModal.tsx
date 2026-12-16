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
        className="aaa-frame-crimson game-carbon-pattern ec-modal-scroll"
        style={{ width: '100%', maxWidth: 460, maxHeight: '94vh', overflowY: 'auto', padding: 'clamp(12px, 2.6vw, 26px)', textAlign: 'center' }}
      >
        <div className="font-display ec-landscape-hide" style={{ fontSize: 10.5, letterSpacing: '0.26em', color: '#00E5FF' }}>
          {t.brand.name} • {t.brand.version}
        </div>
        <h2 className="font-display" style={{ margin: '4px 0 14px', fontSize: 'clamp(20px, 3vw, 28px)', letterSpacing: '0.06em' }}>
          {t.game.paused}
        </h2>

        <div className="ec-pause-grid" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            className="aaa-btn-crimson ec-pause-resume"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
            style={{
              padding: '12px 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <Play size={16} fill="#ffffff" />
            {t.game.resume}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setWorldMapOpen(true))}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <MapIcon size={14} color="#00E5FF" />
            WORLD MAP
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setMissionsOpen(true))}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <Flag size={14} color="#F59E0B" />
            MISSIONS
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('garage'))}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <Car size={14} color="#D4BC91" />
            {t.game.garage}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('settings'))}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <Settings size={14} color="#00E5FF" />
            {t.game.settings}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => restartGame())}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <RotateCcw size={14} color="#00E5FF" />
            {t.game.restart}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('menu'))}
            style={{ padding: '10px 14px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7, fontSize: 12.5 }}
          >
            <Home size={14} color="#AEB7C5" />
            {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
