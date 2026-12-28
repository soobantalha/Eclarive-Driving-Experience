import React, { useEffect, useState } from 'react';
import {
  Award,
  BarChart3,
  ChevronRight,
  Compass,
  Coins,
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
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { CAREER_LEVELS } from '../data/levels';
import { getModeConfig } from '../data/modes';
import { getEffectiveVehicleStats, getEstimatedPowerPs, getVehicleById, VEHICLES } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import {
  enterLandscapeFullscreen,
  exitLandscapeFullscreen,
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

  useEffect(() => {
    const sync = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', sync);
    return () => document.removeEventListener('fullscreenchange', sync);
  }, []);

  const vehicle = getVehicleById(save.selectedCarId);
  const modeCfg = getModeConfig(selectedMode);
  const driverName = save.profile.driverName || 'DRIVER';
  const powerPs = getEstimatedPowerPs(vehicle, save.upgrades[vehicle.id]);
  const stats = getEffectiveVehicleStats(vehicle, save.upgrades[vehicle.id]);

  const curLevelXpBase = Math.pow(Math.max(0, save.playerLevel - 1), 2) * 220;
  const nextLevelXp = Math.pow(save.playerLevel, 2) * 220;
  const xpProgress = Math.min(
    100,
    Math.max(6, Math.round(((save.xp - curLevelXpBase) / Math.max(1, nextLevelXp - curLevelXpBase)) * 100))
  );

  const act = (fn: () => void, pitch = 660) => {
    audioManager.unlock();
    audioManager.startMusic();
    audioManager.playUiClick(pitch);
    fn();
  };

  const handlePrimaryStart = () => {
    act(() => {
      if (selectedMode === 'career') {
        startCareerLevel(activeLevelId);
      } else if (selectedMode === 'horizon_rivals') {
        setScreen('rivals');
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
            ? 'Landscape view is active from your device orientation. This browser does not allow forced fullscreen locking from JavaScript.'
            : 'This browser restricts JavaScript orientation locking (for example iOS Safari). Rotate your phone sideways with Portrait Lock off to enter landscape view.'
        );
      }
    } else {
      await exitLandscapeFullscreen();
      setIsFullscreen(false);
    }
  };

  const navItems = [
    {
      label: 'CAREER',
      meta: `${save.completedLevels.length}/${CAREER_LEVELS.length} STAGES CLEARED`,
      icon: <Flag size={15} />,
      onClick: () => setScreen('career'),
    },
    {
      label: 'HORIZON RIVALS',
      meta: 'AI RACING · DUELS · CHAMPIONSHIPS',
      icon: <Swords size={15} />,
      onClick: () => setScreen('rivals'),
    },
    {
      label: 'QUICK DRIVE',
      meta: 'EIGHT DRIVING MODES',
      icon: <Compass size={15} />,
      onClick: () => setScreen('modes'),
    },
    {
      label: 'GARAGE',
      meta: 'SHOWROOM · PAINT · UPGRADES',
      icon: <Sparkles size={15} />,
      onClick: () => {
        setGarageFilter('all');
        setScreen('garage');
      },
    },
    {
      label: 'COLLECTION',
      meta: `${VEHICLES.length} MACHINES ON FILE`,
      icon: <Layers size={15} />,
      onClick: () => {
        setGarageFilter('all');
        setScreen('showroom');
      },
    },
    {
      label: 'CHALLENGES',
      meta: `${save.unlockedAchievements.length} ACHIEVEMENTS EARNED`,
      icon: <Award size={15} />,
      onClick: () => setScreen('challenges'),
    },
    {
      label: 'STATISTICS',
      meta: `${save.bestDistance.toLocaleString()} M PERSONAL BEST`,
      icon: <BarChart3 size={15} />,
      onClick: () => setScreen('statistics'),
    },
    {
      label: 'SETTINGS',
      meta: 'GRAPHICS · AUDIO · CONTROLS',
      icon: <Gamepad2 size={15} />,
      onClick: () => setScreen('settings'),
    },
  ];

  return (
    <div className="e11-screen">
      {/* TOP HUD BAR */}
      <div className="e11-topbar">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <div className="e11-brandmark">
            <img src="/eclarive-logo.png" alt="ÉCLARIVE crest" />
            <span className="e11-brandmark__name">ÉCLARIVE</span>
            <span className="e11-brandmark__ver">V1.1</span>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap', justifyContent: 'flex-end' }}>
          <div className="e11-profile" title={`${driverName} · Level ${save.playerLevel}`}>
            <div className="e11-profile__avatar">{driverName.slice(0, 1).toUpperCase()}</div>
            <div style={{ minWidth: 0 }}>
              <div className="e11-profile__name">
                {driverName.toUpperCase()} <span style={{ color: 'var(--e11-amber)' }}>LV.{save.playerLevel}</span>
              </div>
              <div className="e11-xpbar" aria-hidden="true">
                <i style={{ width: `${xpProgress}%` }} />
              </div>
            </div>
          </div>

          <div className="e11-credits" title="Credits">
            <Coins size={14} color="var(--e11-amber)" />
            {save.credits.toLocaleString()} <small>VC</small>
          </div>

          <button className="e11-icon-btn" onClick={toggleFullscreenLandscape} title="Fullscreen / Landscape" aria-label="Toggle fullscreen">
            {isFullscreen ? <Minimize2 size={15} color="var(--e11-ice)" /> : <Maximize2 size={15} color="var(--e11-amber)" />}
          </button>
          <button className="e11-icon-btn" onClick={() => act(() => navigate('/'))} title="Brand website" aria-label="Brand website">
            <Globe size={15} color="var(--e11-ice)" />
          </button>
          <button
            className="e11-icon-btn"
            onClick={() => {
              audioManager.unlock();
              updateSettings({ muted: !save.settings.muted });
            }}
            title="Toggle sound"
            aria-label="Toggle sound"
          >
            {save.settings.muted ? <VolumeX size={15} color="var(--e11-red)" /> : <Volume2 size={15} color="var(--e11-amber)" />}
          </button>
          <button className="e11-icon-btn" onClick={() => act(() => setCreditsOpen(true))} title="Credits & release info" aria-label="Credits">
            <Info size={15} color="var(--e11-amber)" />
          </button>
        </div>
      </div>

      {/* MAIN GRID */}
      <div className="e11-menu-grid">
        <div className="e11-menu-left">
          <div className="e11-menu-heading" style={{marginBottom:14}}>
            <div className="e11-kicker">BEYOND EVERY HORIZON</div>
            <div className="e11-display" style={{fontSize:'clamp(20px,2.4vw,38px)',letterSpacing:'.03em'}}>
              {selectedMode==='career' ? 'STAGE '+String(activeLevelId).padStart(2,'0') : modeCfg.name}
            </div>
          </div>
          <nav className="e11-nav custom-scroll" aria-label="Main menu">
            <button
              className="e11-nav-item is-active"
              onClick={handlePrimaryStart}
              type="button"
            >
              <span className="e11-nav-item__idx">01</span>
              <span className="e11-nav-item__icon" style={{ color: '#0a0c0f', background: 'var(--e11-amber)' }}>
                <Play size={14} fill="#0a0c0f" />
              </span>
              <span className="e11-nav-item__body">
                <span className="e11-nav-item__label">
                  {save.totalRuns > 0 ? 'Continue' : 'Start Engine'}
                </span>
              </span>
              <ChevronRight size={16} className="e11-nav-item__chev" />
            </button>

            {navItems.map((item, i) => (
              <button
                key={item.label} title={item.meta}
                className="e11-nav-item"
                onClick={() => act(item.onClick, 640 + i * 20)}
                type="button"
              >
                <span className="e11-nav-item__idx">{String(i + 2).padStart(2, '0')}</span>
                <span className="e11-nav-item__icon">{item.icon}</span>
                <span className="e11-nav-item__body">
                  <span className="e11-nav-item__label">{item.label}</span>
                </span>
                <ChevronRight size={16} className="e11-nav-item__chev" />
              </button>
            ))}
          </nav>
        </div>

        {/* RIGHT: ACTIVE MACHINE CARD OVER LIVE 3D SCENE */}
        <div className="e11-menu-right">
          <div className="e11-machine-card e11-panel--cut" style={{ position: 'relative', overflow: 'hidden' }}>
            <div className="ev-menu-art" aria-hidden="true">
              <img src={`/art/mode-${selectedMode === 'career' ? 'career' : selectedMode === 'open_world' ? 'openworld' : selectedMode === 'time_attack' ? 'timeattack' : selectedMode === 'high_speed' || selectedMode === 'horizon_rivals' ? 'highspeed' : selectedMode === 'night_drive' ? 'night' : selectedMode}.jpg`} alt="" />
            </div>
            <div className="ev-menu-copy">
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 8 }}>
                <span className="ev-tag">CLASS {vehicle.performanceClass}</span>
                <span className="ev-tag ev-tag--ice">{vehicle.categoryLabel}</span>
              </div>
              <div className="e11-machine-card__name">{vehicle.name}</div>

              <div className="ev-menu-stats">
                <div className="ev-stat">
                  <span>OUTPUT</span>
                  <strong style={{ color: '#F5B53F' }}>{powerPs} PS</strong>
                </div>
                <div className="ev-stat">
                  <span>TOP SPEED</span>
                  <strong style={{ color: '#6FE3EE' }}>{stats.maxSpeedKmh} KM/H</strong>
                </div>
                <div className="ev-stat">
                  <span>MASS</span>
                  <strong>{vehicle.stats.massKg} KG</strong>
                </div>
              </div>

              <button
                className="e11-btn e11-btn--sm e11-btn--ghost"
                style={{ marginTop: 12 }}
                onClick={() =>
                  act(() => {
                    setGarageFilter('all');
                    setScreen('garage');
                  })
                }
              >
                <Sparkles size={12} /> GARAGE · {VEHICLES.length} MACHINES
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* FOOTER ACTION BAR */}
      <div className="e11-menu-footer">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <button className="e11-btn e11-btn--ghost e11-btn--sm" onClick={() => act(() => setScreen('modes'))}>
            MODE · <span style={{ color: 'var(--e11-ice)' }}>{selectedMode === 'career' ? `STAGE ${activeLevelId}` : modeCfg.name}</span>
          </button>
          <button className="e11-btn e11-btn--ghost e11-btn--sm" onClick={() => act(() => setScreen('settings'))}>
            <Settings size={13} /> SETTINGS
          </button>
        </div>

        <button className="e11-btn e11-btn--primary e11-btn--lg" onClick={handlePrimaryStart}>
          <Flag size={17} />
          {save.totalRuns > 0 ? 'RACE NOW' : 'START YOUR ENGINE'}
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
};
