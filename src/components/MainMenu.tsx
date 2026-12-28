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
  Settings,
  Sparkles,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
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
      icon: <Flag size={15} />,
      onClick: () => setScreen('career'),
    },
    {
      label: 'MODES',
      icon: <Compass size={15} />,
      onClick: () => setScreen('modes'),
    },
    {
      label: 'GARAGE',
      icon: <Sparkles size={15} />,
      onClick: () => {
        setGarageFilter('all');
        setScreen('garage');
      },
    },
    {
      label: 'FLEET',
      icon: <Layers size={15} />,
      onClick: () => {
        setGarageFilter('all');
        setScreen('showroom');
      },
    },
    {
      label: 'TROPHIES',
      icon: <Award size={15} />,
      onClick: () => setScreen('challenges'),
    },
    {
      label: 'STATS',
      icon: <BarChart3 size={15} />,
      onClick: () => setScreen('statistics'),
    },
    {
      label: 'SETTINGS',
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
              className="gx-btn gx-btn--fire gx-btn--lg"
              style={{
                width: '100%',
                minHeight: 46,
                fontSize: 12,
                justifyContent: 'space-between',
                padding: '0 13px',
                marginBottom: 4,
              }}
              onClick={() => act(() => setScreen('rivals'), 860)}
              type="button"
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, minWidth: 0, whiteSpace: 'nowrap' }}>
                <Swords size={15} style={{ flexShrink: 0 }} />
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>HORIZON RIVALS</span>
              </span>
              <span className="gx-live-badge" style={{ background: '#080A0F', color: '#FFE08A', fontSize: 8, padding: '2px 5px', animation: 'none', flexShrink: 0 }}>
                #1
              </span>
            </button>

            {navItems.map((item, i) => (
              <button
                key={item.label}
                className="gx-btn"
                style={{ width: '100%', justifyContent: 'space-between', padding: '0 14px', minHeight: 38, animationDelay: `${i * 40}ms` }}
                onClick={() => act(item.onClick, 660 + i * 24)}
                type="button"
              >
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 9 }}>
                  <span style={{ color: '#F5B53F', display: 'inline-flex' }}>{item.icon}</span>
                  <span>{item.label}</span>
                </span>
                <ChevronRight size={14} style={{ opacity: 0.65 }} />
              </button>
            ))}
          </nav>
        </div>

        {/* RIGHT: FEATURED HORIZON RIVALS SPOTLIGHT + ACTIVE MACHINE */}
        <div className="e11-menu-right" style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 10 }}>
          <button
            type="button"
            className="gx-featured-card"
            style={{ width: '100%', maxWidth: 360, textAlign: 'left', cursor: 'pointer', display: 'flex', flexDirection: 'column', gap: 6 }}
            onClick={() => act(() => setScreen('rivals'), 860)}
          >
            <img src="/art/world-city.jpg" alt="" />
            <div className="gx-scanline" aria-hidden="true" />
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span className="gx-live-badge"><Swords size={10} /> FEATURED #1</span>
              <span style={{ fontSize: 10, fontWeight: 800, color: '#FFE08A', letterSpacing: '0.12em' }}>1.65× VC</span>
            </div>
            <div className="font-display" style={{ position: 'relative', zIndex: 2, fontSize: 'clamp(18px, 2vw, 24px)', fontWeight: 900, color: '#fff', letterSpacing: '0.04em' }}>
              HORIZON <span style={{ color: '#FFE08A' }}>RIVALS</span>
            </div>
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', gap: 6, flexWrap: 'wrap', fontSize: 9.5, fontWeight: 800, color: '#8CE4EC' }}>
              <span>8-CAR AI</span>•<span>DUELS</span>•<span>4 CUPS</span>
            </div>
          </button>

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

        <button className="gx-btn gx-btn--fire gx-btn--lg" onClick={handlePrimaryStart}>
          <Swords size={17} />
          {selectedMode === 'horizon_rivals' ? 'PLAY RIVALS' : 'RACE NOW'}
          <ChevronRight size={17} />
        </button>
      </div>
    </div>
  );
};
