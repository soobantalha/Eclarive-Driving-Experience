import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  Bike,
  Car,
  Coins,
  Compass,
  Flag,
  Gamepad2,
  Globe,
  Info,
  Maximize2,
  Minimize2,
  Play,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { getModeConfig } from '../data/modes';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import { enterLandscapeFullscreen, exitLandscapeFullscreen } from '../utils/mobileOrientation';

export const MainMenu: React.FC = () => {
  const {
    save,
    selectedMode,
    activeLevelId,
    setScreen,
    setGarageFilter,
    startGame,
    startCareerLevel,
    updateSettings,
    setCreditsOpen,
    navigate,
  } = useGameStore();

  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );

  const vehicle = getVehicleById(save.selectedCarId);
  const modeCfg = getModeConfig(selectedMode);
  const driverName = save.profile.driverName || 'DRIVER';

  // XP progress bar within current player level
  const curLevelXpBase = Math.pow(Math.max(0, save.playerLevel - 1), 2) * 220;
  const nextLevelXp = Math.pow(save.playerLevel, 2) * 220;
  const xpProgress = Math.min(
    100,
    Math.max(8, Math.round(((save.xp - curLevelXpBase) / Math.max(1, nextLevelXp - curLevelXpBase)) * 100))
  );

  const act = (fn: () => void, pitch = 680) => {
    audioManager.unlock();
    audioManager.startMusic();
    audioManager.playUiClick(pitch);
    fn();
  };

  const handlePrimaryStart = () => {
    act(() => {
      if (selectedMode === 'career') {
        startCareerLevel(activeLevelId);
      } else {
        startGame();
      }
    }, 780);
  };

  const toggleFullscreenLandscape = async () => {
    audioManager.playUiClick(700);
    if (!document.fullscreenElement) {
      const res = await enterLandscapeFullscreen();
      setIsFullscreen(res.fullscreen);
    } else {
      await exitLandscapeFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 20,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        padding: 'clamp(10px, 2vw, 24px)',
        background:
          'linear-gradient(90deg, rgba(8,10,15,0.88) 0%, rgba(8,10,15,0.28) 45%, rgba(8,10,15,0.68) 100%), linear-gradient(180deg, rgba(8,10,15,0.72) 0%, transparent 25%, transparent 72%, rgba(8,10,15,0.92) 100%)',
        overflow: 'hidden',
      }}
    >
      {/* TOP GAMING HEADER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        {/* Driver Profile Badge + XP Bar */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <div
            className="game-hud-pod game-carbon-pattern"
            style={{
              padding: '7px 16px 7px 9px',
              display: 'flex',
              alignItems: 'center',
              gap: 11,
              minWidth: 210,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                background: 'linear-gradient(135deg, #D4BC91, #6387FF)',
                clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#080A0F',
                fontWeight: 800,
                fontSize: 16,
              }}
              className="font-display"
            >
              {driverName.slice(0, 1).toUpperCase()}
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 10 }}>
                <span className="font-display" style={{ fontSize: 13.5, fontWeight: 700, letterSpacing: '0.06em' }}>
                  {driverName.toUpperCase()}
                </span>
                <span className="font-display" style={{ fontSize: 10.5, color: '#D4BC91', fontWeight: 700 }}>
                  LVL {save.playerLevel}
                </span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.12)', marginTop: 4, overflow: 'hidden' }}>
                <div style={{ width: `${xpProgress}%`, height: '100%', background: 'linear-gradient(90deg, #6387FF, #D4BC91)' }} />
              </div>
            </div>
          </div>

          <div
            className="game-hud-pod"
            style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <Coins size={16} color="#D4BC91" />
            <span className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 700 }}>
              {save.credits.toLocaleString()} <span style={{ color: '#8CE4EC', fontSize: 11 }}>VC</span>
            </span>
          </div>
        </div>

        {/* Brand Crest Pill */}
        <div
          className="game-hud-pod"
          style={{ padding: '7px 16px', display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <span className="font-display ec-champagne-text" style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.2em' }}>
            ÉCLARIVE
          </span>
          <span style={{ fontSize: 10, color: '#8CE4EC', fontWeight: 700 }}>V1.0</span>
        </div>

        {/* Right Utility Icons */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <button
            className="game-skew-btn"
            onClick={toggleFullscreenLandscape}
            title="Fullscreen / Landscape Mode"
            style={{ padding: '8px 13px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {isFullscreen ? <Minimize2 size={14} color="#8CE4EC" /> : <Maximize2 size={14} color="#D4BC91" />}
            LANDSCAPE
          </button>

          <button
            className="game-skew-btn"
            onClick={() => act(() => navigate('/website'))}
            style={{ padding: '8px 13px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Globe size={14} color="#6387FF" />
            BRAND SITE
          </button>

          <button
            className="game-skew-btn"
            onClick={() => {
              audioManager.unlock();
              updateSettings({ muted: !save.settings.muted });
            }}
            aria-label="Toggle Sound"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            {save.settings.muted ? <VolumeX size={15} color="#E54865" /> : <Volume2 size={15} color="#D4BC91" />}
          </button>

          <button
            className="game-skew-btn"
            onClick={() => act(() => setScreen('settings'))}
            aria-label="Settings"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Settings size={15} color="#AEB7C5" />
          </button>

          <button
            className="game-skew-btn"
            onClick={() => act(() => setCreditsOpen(true))}
            aria-label="Credits"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Info size={15} color="#D4BC91" />
          </button>
        </div>
      </div>

      {/* MIDDLE: LEFT TACTICAL STACK + RIGHT ACTIVE VEHICLE CALLOUT */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '10px 0',
        }}
      >
        {/* Left Tactical Menu Buttons (Skewed Racing Game Style) */}
        <div
          className="custom-scroll"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 8,
            width: 'clamp(195px, 24vw, 250px)',
            maxHeight: '100%',
          }}
        >
          {[
            {
              label: 'CAREER CAMPAIGN',
              sub: `${save.completedLevels.length}/25 STAGES`,
              icon: <Flag size={16} color="#D4BC91" />,
              accent: '#D4BC91',
              onClick: () => setScreen('career'),
            },
            {
              label: '3D SHOWROOM',
              sub: '19 CARS & BIKES',
              icon: <Sparkles size={16} color="#8CE4EC" />,
              accent: '#8CE4EC',
              onClick: () => {
                setGarageFilter('all');
                setScreen('garage');
              },
            },
            {
              label: 'GAME MODES',
              sub: modeCfg.name,
              icon: <Compass size={16} color="#6387FF" />,
              accent: '#6387FF',
              onClick: () => setScreen('modes'),
            },
            {
              label: 'CHALLENGES',
              sub: `${save.unlockedAchievements.length} ACHIEVEMENTS`,
              icon: <Award size={16} color="#9271E8" />,
              accent: '#9271E8',
              onClick: () => setScreen('challenges'),
            },
            {
              label: 'STATISTICS',
              sub: `${save.bestDistance.toLocaleString()}M BEST`,
              icon: <BarChart3 size={16} color="#2DD4A8" />,
              accent: '#2DD4A8',
              onClick: () => setScreen('statistics'),
            },
            {
              label: 'CONTROLS',
              sub: 'KEYS / TOUCH / PAD',
              icon: <Gamepad2 size={16} color="#AEB7C5" />,
              accent: '#AEB7C5',
              onClick: () => setScreen('howtoplay'),
            },
          ].map((item) => (
            <button
              key={item.label}
              className="game-skew-btn game-carbon-pattern"
              onClick={() => act(item.onClick)}
              style={{
                padding: '10px 18px',
                textAlign: 'left',
                borderLeft: `4px solid ${item.accent}`,
                display: 'flex',
                alignItems: 'center',
                gap: 11,
              }}
            >
              {item.icon}
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1.15 }}>{item.label}</div>
                <div style={{ fontSize: 9.5, color: item.accent, letterSpacing: '0.12em', marginTop: 2 }}>
                  {item.sub}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Right Floating Machine Telemetry Card (Desktop/Landscape visible) */}
        <div
          className="game-hud-pod ec-hide-narrow"
          style={{
            padding: '14px 18px',
            maxWidth: 280,
            textAlign: 'right',
            borderRight: '3px solid #D4BC91',
          }}
        >
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#8CE4EC' }}>
            ACTIVE MACHINE • CLASS {vehicle.performanceClass}
          </div>
          <div className="font-display" style={{ fontSize: 21, fontWeight: 800, marginTop: 2 }}>
            {vehicle.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 11.5, color: '#AEB7C5', marginBottom: 10 }}>
            {vehicle.categoryLabel} • {vehicle.stats.massKg} KG
          </div>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            <button
              className="game-skew-btn"
              onClick={() =>
                act(() => {
                  setGarageFilter('car');
                  setScreen('garage');
                })
              }
              style={{ padding: '6px 12px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Car size={12} color="#8CE4EC" /> CARS (12)
            </button>
            <button
              className="game-skew-btn"
              onClick={() =>
                act(() => {
                  setGarageFilter('motorcycle');
                  setScreen('garage');
                })
              }
              style={{ padding: '6px 12px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Bike size={12} color="#9271E8" /> BIKES (7)
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM HORIZONTAL RACING DOCK */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        {/* Bottom-Left Quick Mode / Garage Strip */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="game-skew-btn"
            onClick={() => act(() => setScreen('modes'))}
            style={{ padding: '11px 18px', fontSize: 12, borderBottom: '2px solid #6387FF' }}
          >
            MODE: <span style={{ color: '#8CE4EC' }}>{selectedMode === 'career' ? `CAREER LV.${activeLevelId}` : modeCfg.name}</span>
          </button>

          <button
            className="game-skew-btn"
            onClick={() =>
              act(() => {
                setGarageFilter('all');
                setScreen('garage');
              })
            }
            style={{ padding: '11px 18px', fontSize: 12, borderBottom: '2px solid #D4BC91' }}
          >
            GARAGE & UPGRADES
          </button>
        </div>

        {/* Bottom-Right Primary Bold Skewed PLAY CTA */}
        <button
          className="game-skew-btn-gold"
          onClick={handlePrimaryStart}
          style={{
            padding: '14px clamp(26px, 4vw, 48px)',
            fontSize: 'clamp(15px, 2vw, 19px)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
          }}
        >
          <Flag size={19} />
          <span>{save.totalRuns > 0 ? 'RACE NOW' : 'START YOUR ENGINE'}</span>
          <Play size={18} fill="#080A0F" />
        </button>
      </div>

      <style>{`
        @media (max-width: 680px) {
          .ec-hide-narrow { display: none !important; }
        }
      `}</style>
    </div>
  );
};
