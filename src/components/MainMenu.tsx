import React, { useEffect, useState } from 'react';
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
import { CARS, getVehicleById, MOTORCYCLES } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import {
  enterLandscapeFullscreen,
  exitLandscapeFullscreen,
  isDeviceLandscape,
} from '../utils/mobileOrientation';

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
    setOrientationModal,
    navigate,
  } = useGameStore();

  const [isFullscreen, setIsFullscreen] = useState(
    typeof document !== 'undefined' ? Boolean(document.fullscreenElement) : false
  );
  const [isLandscape, setIsLandscape] = useState(isDeviceLandscape());

  useEffect(() => {
    const sync = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
      setIsLandscape(isDeviceLandscape());
    };
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    document.addEventListener('fullscreenchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
      document.removeEventListener('fullscreenchange', sync);
    };
  }, []);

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
    audioManager.unlock();
    audioManager.playUiClick(700);
    if (!document.fullscreenElement) {
      const res = await enterLandscapeFullscreen();
      setIsFullscreen(res.fullscreen);
      if (!res.locked && !res.fullscreen) {
        setOrientationModal(
          true,
          res.isLandscapeNow
            ? 'Landscape view is active via your device orientation. This browser does not allow forced fullscreen locking from JavaScript.'
            : 'This browser restricts JavaScript orientation locking (e.g., iOS Safari). Rotate your phone sideways with Portrait Lock off to enter full-width landscape view.'
        );
      }
    } else {
      await exitLandscapeFullscreen();
      setIsFullscreen(false);
    }
  };

  const railItems = [
    {
      label: save.totalRuns > 0 ? 'CONTINUE' : 'PLAY NOW',
      sub: selectedMode === 'career' ? `STAGE ${String(activeLevelId).padStart(2, '0')}` : modeCfg.name,
      icon: <Play size={14} fill="#D4BC91" color="#D4BC91" />,
      active: true,
      accent: '#D4BC91',
      onClick: handlePrimaryStart,
    },
    {
      label: 'CAREER',
      sub: `${save.completedLevels.length}/25 STAGES`,
      icon: <Flag size={14} color="#D4BC91" />,
      active: false,
      accent: '#D4BC91',
      onClick: () => setScreen('career'),
    },
    {
      label: 'QUICK DRIVE',
      sub: 'MODES & ROUTES',
      icon: <Compass size={14} color="#00E5FF" />,
      active: false,
      accent: '#00E5FF',
      onClick: () => setScreen('modes'),
    },
    {
      label: 'GARAGE',
      sub: '3D SHOWROOM',
      icon: <Sparkles size={14} color="#8CE4EC" />,
      active: false,
      accent: '#8CE4EC',
      onClick: () => {
        setGarageFilter('all');
        setScreen('garage');
      },
    },
    {
      label: 'COLLECTION',
      sub: `${CARS.length} CARS • ${MOTORCYCLES.length} BIKES`,
      icon: <Layers size={14} color="#9271E8" />,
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
      icon: <Award size={14} color="#F59E0B" />,
      active: false,
      accent: '#F59E0B',
      onClick: () => setScreen('challenges'),
    },
    {
      label: 'STATISTICS',
      sub: `${save.bestDistance.toLocaleString()}M BEST`,
      icon: <BarChart3 size={14} color="#10B981" />,
      active: false,
      accent: '#10B981',
      onClick: () => setScreen('statistics'),
    },
    {
      label: 'SETTINGS',
      sub: 'GRAPHICS • AUDIO • PAD',
      icon: <Gamepad2 size={14} color="#AEB7C5" />,
      active: false,
      accent: '#AEB7C5',
      onClick: () => setScreen('settings'),
    },
  ];

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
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
      {/* TOP CONSOLE BAR */}
      <div
        className="ec-landscape-top-row"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
          <div
            className="aaa-frame game-carbon-pattern"
            style={{
              padding: '5px 12px 5px 7px',
              display: 'flex',
              alignItems: 'center',
              gap: 9,
              minWidth: 165,
            }}
          >
            <div
              style={{
                width: 32,
                height: 32,
                background: 'linear-gradient(135deg, #F6E2BC, #D4BC91 55%, #9B7E4E)',
                clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#080A0F',
                fontWeight: 800,
                fontSize: 14,
                flexShrink: 0,
              }}
              className="font-display"
            >
              {driverName.slice(0, 1).toUpperCase()}
            </div>
            <div style={{ flex: 1, minWidth: 90 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 8 }}>
                <span className="font-display" style={{ fontSize: 12, fontWeight: 700, maxWidth: 110, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {driverName.toUpperCase()}
                </span>
                <span className="font-display" style={{ fontSize: 10, color: '#F59E0B', fontWeight: 700 }}>
                  LV.{save.playerLevel}
                </span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.12)', marginTop: 3 }}>
                <div style={{ width: `${xpProgress}%`, height: '100%', background: 'linear-gradient(90deg, #FF2A6D, #00E5FF)' }} />
              </div>
            </div>
          </div>

          <div
            className="aaa-frame"
            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 6 }}
          >
            <Coins size={14} color="#F59E0B" />
            <span className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 800 }}>
              {save.credits.toLocaleString()} <span style={{ color: '#D4BC91', fontSize: 10 }}>VC</span>
            </span>
          </div>
        </div>

        {/* Center Crest (hidden in tight phone landscape to prevent wrapping) */}
        <div
          className="aaa-frame ec-hide-narrow ec-landscape-hide"
          style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <span className="font-display ec-champagne-text" style={{ fontSize: 14, fontWeight: 800, letterSpacing: '0.2em' }}>
            ÉCLARIVE
          </span>
          <span style={{ fontSize: 10, color: '#FF2A6D', fontWeight: 800 }}>V1.0</span>
        </div>

        {/* Right Action Strip */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            className="aaa-btn-cyan"
            onClick={toggleFullscreenLandscape}
            title={isLandscape ? 'Fullscreen / Display Mode' : 'Enter Landscape Mode'}
            aria-label="Landscape"
            style={{ padding: '7px 11px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            {isFullscreen ? <Minimize2 size={13} color="#00E5FF" /> : <Maximize2 size={13} color="#D4BC91" />}
            <span>LANDSCAPE</span>
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => navigate('/'))}
            style={{ padding: '7px 11px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Globe size={13} color="#00E5FF" />
            <span className="ec-landscape-hide">BRAND SITE</span>
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => {
              audioManager.unlock();
              updateSettings({ muted: !save.settings.muted });
            }}
            aria-label="Toggle Sound"
            title="Toggle Sound"
            style={{ padding: '7px 10px', display: 'inline-flex', alignItems: 'center' }}
          >
            {save.settings.muted ? <VolumeX size={14} color="#FF2A6D" /> : <Volume2 size={14} color="#D4BC91" />}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('settings'))}
            aria-label="Settings"
            title="Settings"
            style={{ padding: '7px 10px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Settings size={14} color="#00E5FF" />
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setCreditsOpen(true))}
            aria-label="Information"
            title="Developer Information & Credits"
            style={{ padding: '7px 10px', display: 'inline-flex', alignItems: 'center' }}
          >
            <Info size={14} color="#D4BC91" />
          </button>
        </div>
      </div>

      {/* MIDDLE: LEFT NAVIGATION RAIL (2-column grid in short phone landscape!) + RIGHT ACTIVE MACHINE */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 14,
          padding: '6px 0',
        }}
      >
        <div
          className="custom-scroll ec-landscape-rail"
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: 5,
            width: 'clamp(195px, 24vw, 245px)',
            maxHeight: '100%',
            paddingRight: 4,
          }}
        >
          {railItems.map((item) => (
            <button
              key={item.label}
              className={`aaa-nav-rail-btn ec-landscape-rail-btn ${item.active ? 'is-active' : ''}`}
              onClick={item.active ? item.onClick : () => act(item.onClick)}
              style={{
                padding: '8px 14px',
                textAlign: 'left',
                borderLeft: item.active ? undefined : `3px solid ${item.accent}`,
                display: 'flex',
                alignItems: 'center',
                gap: 10,
              }}
            >
              {item.icon}
              <div>
                <div className="font-display" style={{ fontSize: 12, fontWeight: 800, lineHeight: 1.15 }}>
                  {item.label}
                </div>
                <div
                  className="ec-landscape-rail-sub"
                  style={{
                    fontSize: 9.5,
                    color: item.active ? 'rgba(255,255,255,0.85)' : item.accent,
                    letterSpacing: '0.1em',
                    marginTop: 2,
                  }}
                >
                  {item.sub}
                </div>
              </div>
            </button>
          ))}
        </div>

        {/* Right Machine Badge (Visible Desktop + Landscape!) */}
        <div
          className="aaa-frame ec-hide-narrow"
          style={{
            padding: '12px 16px',
            maxWidth: 265,
            textAlign: 'right',
            borderRight: '3px solid #D4BC91',
          }}
        >
          <div className="font-display" style={{ fontSize: 9.5, letterSpacing: '0.18em', color: '#00E5FF' }}>
            ACTIVE MACHINE • CLASS {vehicle.performanceClass}
          </div>
          <div className="font-display" style={{ fontSize: 19, fontWeight: 800, marginTop: 2 }}>
            {vehicle.name.toUpperCase()}
          </div>
          <div className="ec-landscape-hide" style={{ fontSize: 11, color: '#AEB7C5', marginBottom: 10 }}>
            {vehicle.categoryLabel} • {vehicle.stats.massKg} KG
          </div>
          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end', marginTop: 6 }}>
            <button
              className="aaa-btn-cyan"
              onClick={() =>
                act(() => {
                  setGarageFilter('car');
                  setScreen('garage');
                })
              }
              style={{ padding: '6px 10px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <Car size={12} color="#00E5FF" /> CARS ({CARS.length})
            </button>
            <button
              className="aaa-btn-cyan"
              onClick={() =>
                act(() => {
                  setGarageFilter('motorcycle');
                  setScreen('garage');
                })
              }
              style={{ padding: '6px 10px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 4 }}
            >
              <Bike size={12} color="#FF2A6D" /> BIKES ({MOTORCYCLES.length})
            </button>
          </div>
        </div>
      </div>

      {/* BOTTOM HORIZONTAL DOCK */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button
            className="aaa-btn-cyan"
            onClick={() => act(() => setScreen('modes'))}
            style={{ padding: '9px 15px', fontSize: 11, borderBottom: '2px solid #00E5FF' }}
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
            style={{ padding: '9px 15px', fontSize: 11 }}
          >
            GARAGE & UPGRADES
          </button>
        </div>

        <button
          className="aaa-btn-gold"
          onClick={handlePrimaryStart}
          style={{
            padding: '11px clamp(20px, 3.5vw, 42px)',
            fontSize: 'clamp(13px, 1.8vw, 17px)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 9,
          }}
        >
          <Flag size={16} />
          <span>{save.totalRuns > 0 ? 'RACE NOW »' : 'START YOUR ENGINE »'}</span>
        </button>
      </div>

      <style>{`
        @media (max-width: 660px) {
          .ec-hide-narrow { display: none !important; }
        }
        @media (max-width: 660px) and (orientation: portrait) {
          .ec-landscape-rail {
            display: grid !important;
            grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
            gap: 6px !important;
            width: 100% !important;
            margin-top: auto !important;
          }
          .ec-landscape-rail-btn {
            padding: 8px 10px !important;
          }
        }
      `}</style>
    </div>
  );
};
