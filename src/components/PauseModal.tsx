import React from 'react';
import { Play, RotateCcw, Settings, Car, Home, Map as MapIcon, Flag } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';
import { analyticsClient } from '../analytics/AnalyticsClient';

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
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 40,
        background: 'rgba(3, 5, 10, 0.82)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="glass-panel-aurora"
        style={{ width: '100%', maxWidth: 410, padding: 28, borderRadius: 22, textAlign: 'center' }}
      >
        <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.26em', color: '#D4BC91' }}>
          {t.brand.name} • {t.brand.version}
        </div>
        <h2 className="font-display" style={{ margin: '6px 0 20px', fontSize: 28 }}>
          {t.game.paused}
        </h2>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          <button
            className="btn-primary"
            onClick={() =>
              act(() => {
                setPaused(false);
                analyticsClient.trackEvent('game_resumed');
              })
            }
            style={{
              padding: '13px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14.5,
            }}
          >
            <Play size={17} fill="#03050a" />
            {t.game.resume}
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => setWorldMapOpen(true))}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <MapIcon size={16} color="#22d3ee" />
            WORLD MAP
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => setMissionsOpen(true))}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <Flag size={16} color="#e8d5b7" />
            MISSIONS & DISCOVERIES
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => setScreen('garage'))}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <Car size={16} color="#e8d5b7" />
            {t.game.garage}
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => setScreen('settings'))}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <Settings size={16} color="#22d3ee" />
            {t.game.settings}
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => restartGame())}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <RotateCcw size={16} color="#22d3ee" />
            {t.game.restart}
          </button>

          <button
            className="btn-secondary"
            onClick={() => act(() => setScreen('menu'))}
            style={{
              padding: '11px 18px',
              borderRadius: 11,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
              fontSize: 14,
            }}
          >
            <Home size={16} color="#94a3b8" />
            {t.game.mainMenu}
          </button>
        </div>
      </div>
    </div>
  );
};
