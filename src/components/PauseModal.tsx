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
        style={{ width: '100%', maxWidth: 420, maxHeight: '92vh', overflowY: 'auto', padding: 'clamp(16px, 3vw, 28px)', textAlign: 'center' }}
      >
        <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.26em', color: '#00E5FF' }}>
          {t.brand.name} • {t.brand.version}
        </div>
        <h2 className="font-display" style={{ margin: '6px 0 20px', fontSize: 28, letterSpacing: '0.06em' }}>
          {t.game.paused}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            className="aaa-btn-crimson"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
            style={{
              padding: '13px 18px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14.5,
            }}
          >
            <Play size={16} fill="#ffffff" />
            {t.game.resume}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setWorldMapOpen(true))}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <MapIcon size={15} color="#00E5FF" />
            WORLD MAP
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setMissionsOpen(true))}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <Flag size={15} color="#F59E0B" />
            MISSIONS & DISCOVERIES
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('garage'))}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <Car size={15} color="#D4BC91" />
            {t.game.garage}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('settings'))}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <Settings size={15} color="#00E5FF" />
            {t.game.settings}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => restartGame())}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <RotateCcw size={15} color="#00E5FF" />
            {t.game.restart}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('menu'))}
            style={{ padding: '11px 18px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 13.5 }}
          >
            <Home size={15} color="#AEB7C5" />
            {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
