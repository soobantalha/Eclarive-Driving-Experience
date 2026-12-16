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
  Layers,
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

  const railItems = [
    {
      label: save.totalRuns > 0 ? 'CONTINUE' : 'PLAY NOW',
      sub: selectedMode === 'career' ? `CHAPTER STAGE ${String(activeLevelId).padStart(2, '0')}` : modeCfg.name,
      icon: <Play size={15} fill="#ffffff" />,
      active: true,
      accent: '#FF2A6D',
      onClick: handlePrimaryStart,
    },
    {
      label: 'CAREER',
      sub: `${save.completedLevels.length}/25 STAGES`,
      icon: <Flag size={15} color="#D4BC91" />,
      active: false,
      accent: '#D4BC91',
      onClick: () => setScreen('career'),
    },
    {
      label: 'QUICK DRIVE',
      sub: 'MODES & ROUTES',
      icon: <Compass size={15} color="#00E5FF" />,
      active: false,
      accent: '#00E5FF',
      onClick: () => setScreen('modes'),
    },
    {
      label: '3D GARAGE',
      sub: 'SHOWROOM & TUNING',
      icon: <Sparkles size={15} color="#8CE4EC" />,
      active: false,
      accent: '#8CE4EC',
      onClick: () => {
        setGarageFilter('all');
        setScreen('garage');
      },
    },
    {
      label: 'COLLECTION',
      sub: '12 CARS • 7 BIKES',
      icon: <Layers size={15} color="#9271E8" />,
      active: false,
      accent: '#9271E8',
      onClick: () => {
        setGarageFilter('all');
        setScreen('showroom');
      },
    },
    {
      label: 'CHALLENGES',
      sub: `${save.unlockedAchievements.length} ACHIEVEMENTS`,
      icon: <Award size={15} color="#F59E0B" />,
      active: false,
      accent: '#F59E0B',
      onClick: () => setScreen('challenges'),
    },
    {
      label: 'STATISTICS',
      sub: `${save.bestDistance.toLocaleString()}M BEST`,
      icon: <BarChart3 size={15} color="#10B981" />,
      active: false,
      accent: '#10B981',
      onClick: () => setScreen('statistics'),
    },
    {
      label: 'CONTROLS',
      sub: 'KEYS • TOUCH • PAD',
      icon: <Gamepad2 size={15} color="#AEB7C5" />,
      active: false,
      accent: '#AEB7C5',
      onClick: () => setScreen('howtoplay'),
    },
  ];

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
        padding: 'clamp(10px, 2vw, 22px)',
        background:
          'linear-gradient(90deg, rgba(6,9,17,0.9) 0%, rgba(6,9,17,0.28) 44%, rgba(6,9,17,0.72) 100%), linear-gradient(180deg, rgba(6,9,17,0.78) 0%, transparent 22%, transparent 74%, rgba(6,9,17,0.92) 100%)',
        overflow: 'hidden',
      }}
    >
      {/* TOP AAA CONSOLE HEADER BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        {/* Driver Profile Badge + XP Bar + Credits */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <div
            className="aaa-frame game-carbon-pattern"
            style={{
              padding: '7px 16px 7px 9px',
              display: 'flex',
              alignItems: 'center',
              gap: 11,
              minWidth: 204,
            }}
          >
            <div
              style={{
                width: 38,
                height: 38,
                background: 'linear-gradient(135deg, #FF2A6D, #00E5FF)',
                clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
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
                <span className="font-display" style={{ fontSize: 10.5, color: '#F59E0B', fontWeight: 700 }}>
                  LV.{save.playerLevel}
                </span>
              </div>
              <div style={{ height: 5, background: 'rgba(255,255,255,0.12)', marginTop: 4, overflow: 'hidden' }}>
                <div style={{ width: `${xpProgress}%`, height: '100%', background: 'linear-gradient(90deg, #FF2A6D, #00E5FF)' }} />
              </div>
            </div>
          </div>

          <div
            className="aaa-frame"
            style={{ padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <Coins size={16} color="#F59E0B" />
            <span className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 800 }}>
              {save.credits.toLocaleString()} <span style={{ color: '#D4BC91', fontSize: 11 }}>VC</span>
            </span>
          </div>
        </div>

        {/* Center Crest */}
        <div
          className="aaa-frame ec-hide-narrow"
          style={{ padding: '7px 18px', display: 'flex', alignItems: 'center', gap: 10 }}
        >
          <span className="font-display ec-champagne-text" style={{ fontSize: 15, fontWeight: 800, letterSpacing: '0.22em' }}>
            ÉCLARIVE
          </span>
          <span style={{ fontSize: 10, color: '#FF2A6D', fontWeight: 800 }}>V1.0</span>
        </div>

        {/* Right Utility Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
          <button
            className="aaa-btn-cyan"
            onClick={toggleFullscreenLandscape}
            title="Fullscreen / Landscape Mode"
            style={{ padding: '8px 13px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            {isFullscreen ? <Minimize2 size={14} color="#00E5FF" /> : <Maximize2 size={14} color="#D4BC91" />}
            LANDSCAPE
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => navigate('/'))}
            style={{ padding: '8px 13px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 6 }}
          >
            <Globe size={14} color="#00E5FF" />
            BRAND SITE
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => {
              audioManager.unlock();
              updateSettings({ muted: !save.settings.muted });
            }}
            aria-label="Toggle Sound"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            {save.settings.muted ? <VolumeX size={15} color="#FF2A6D" /> : <Volume2 size={15} color="#D4BC91" />}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('settings'))}
            aria-label="Settings"
            title="Settings"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Settings size={15} color="#00E5FF" />
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setCreditsOpen(true))}
            aria-label="Credits"
            title="About & Credits"
            style={{ padding: '8px 11px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Info size={15} color="#D4BC91" />
          </button>
        </div>
      </div>

      {/* MIDDLE: LEFT ILLUMINATED RAIL + RIGHT ACTIVE VEHICLE CALLOUT */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          padding: '8px 0',
        }}
      >
        <div
          className="custom-scroll"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 6,
            width: 'clamp(198px, 24vw, 248px)',
            maxHeight: '100%',
            paddingRight: 4,
          }}
        >
          {railItems.map((item) => (
            <button
              key={item.label}
              className={`aaa-nav-rail-btn ${item.active ? 'is-active' : ''}`}
              onClick={item.active ? item.onClick : () => act(item.onClick)}
              style={{
                padding: '9px 14px',
                textAlign: 'left',
                borderLeft: item.active ? undefined : `3px solid ${item.accent}`,
                display: 'flex',
                alignItems: 'center',
                gap: 11,
              }}
            >
              {item.icon}
              <div>
                <div className="font-display" style={{ fontSize: 12.5, fontWeight: 800, lineHeight: 1.15 }}>
                  {item.label}
                </div>
                <div
                  style={{
                    fontSize: 9.5,
                    color: item.active ? 'rgba(255,255,255,0.85)' : item.accent,
                    letterSpacing: '0.12em',
                    marginTop: 2,
                  }}
                >
                  {item.sub}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Right Floating Machine Badge */}
        <div
          className="aaa-frame ec-hide-narrow"
          style={{
            padding: '15px 18px',
            maxWidth: 286,
            textAlign: 'right',
            borderRight: '3px solid #FF2A6D',
          }}
        >
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#00E5FF' }}>
            ACTIVE MACHINE • CLASS {vehicle.performanceClass}
          </div>
          <div className="font-display" style={{ fontSize: 21, fontWeight: 800, marginTop: 2 }}>
            {vehicle.name.toUpperCase()}
          </div>
          <div style={{ fontSize: 11.5, color: '#AEB7C5', marginBottom: 12 }}>
            {vehicle.categoryLabel} • {vehicle.stats.massKg} KG
          </div>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
            <button
              className="aaa-btn-cyan"
              onClick={() =>
                act(() => {
                  setGarageFilter('car');
                  setScreen('garage');
                })
              }
              style={{ padding: '7px 12px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Car size={12} color="#00E5FF" /> CARS (12)
            </button>
            <button
              className="aaa-btn-cyan"
              onClick={() =>
                act(() => {
                  setGarageFilter('motorcycle');
                  setScreen('garage');
                })
              }
              style={{ padding: '7px 12px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Bike size={12} color="#FF2A6D" /> BIKES (7)
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM HORIZONTAL DOCK */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 12,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('modes'))}
            style={{ padding: '10px 18px', fontSize: 11.5, borderBottom: '2px solid #00E5FF' }}
          >
            MODE: <span style={{ color: '#00E5FF' }}>{selectedMode === 'career' ? `CAREER LV.${activeLevelId}` : modeCfg.name}</span>
          </button>

          <button
            className="aaa-btn-gold"
            onClick={() =>
              act(() => {
                setGarageFilter('all');
                setScreen('garage');
              })
            }
            style={{ padding: '10px 18px', fontSize: 11.5 }}
          >
            GARAGE & UPGRADES
          </button>
        </div>

        {/* Primary Crimson Console CTA */}
        <button
          className="aaa-btn-crimson"
          onClick={handlePrimaryStart}
          style={{
            padding: '14px clamp(24px, 4vw, 46px)',
            fontSize: 'clamp(14px, 2vw, 18px)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 11,
          }}
        >
          <Flag size={18} />
          <span>{save.totalRuns > 0 ? 'RACE NOW »' : 'START YOUR ENGINE »'}</span>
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
