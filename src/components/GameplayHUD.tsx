import React, { useEffect, useState } from 'react';
import {
  Camera,
  Compass,
  Flame,
  Gauge,
  Map as MapIcon,
  Maximize2,
  Pause,
  Settings,
  Shield,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { getModeConfig } from '../data/modes';
import { useGameStore } from '../state/useGameStore';
import { enterLandscapeFullscreen } from '../utils/mobileOrientation';
import { MinimapHUD } from './MinimapHUD';

interface GameplayHUDProps {
  onCycleCamera: () => void;
}

export const GameplayHUD: React.FC<GameplayHUDProps> = ({ onCycleCamera }) => {
  const {
    hud,
    save,
    runKey,
    selectedMode,
    setPaused,
    setScreen,
    setWorldMapOpen,
    setOrientationModal,
    updateSettings,
    achievementToast,
    clearAchievementToast,
  } = useGameStore();

  const [visibleBannerId, setVisibleBannerId] = useState<number | null>(null);
  const [visibleMissionToastId, setVisibleMissionToastId] = useState<number | null>(null);
  const [visibleDiscoveryId, setVisibleDiscoveryId] = useState<number | null>(null);
  const [vp, setVp] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });
  const [countdownPhase, setCountdownPhase] = useState<'3' | '2' | '1' | 'GO!' | null>(null);

  const modeCfg = getModeConfig(selectedMode);
  const hudTheme = save.settings.hudTheme ?? 'neon';
  const hudVisible = save.settings.hudVisible ?? true;
  const minimapVisible = save.settings.minimapVisible ?? true;
  const isMph = save.settings.units === 'mph';

  useEffect(() => {
    setCountdownPhase('3');
    const t1 = setTimeout(() => setCountdownPhase('2'), 420);
    const t2 = setTimeout(() => setCountdownPhase('1'), 840);
    const t3 = setTimeout(() => {
      setCountdownPhase('GO!');
      audioManager.playUiClick(880);
    }, 1260);
    const t4 = setTimeout(() => setCountdownPhase(null), 1900);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      clearTimeout(t3);
      clearTimeout(t4);
    };
  }, [runKey]);

  useEffect(() => {
    const check = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  useEffect(() => {
    if (!hud.nearMissBanner) return;
    setVisibleBannerId(hud.nearMissBanner.id);
    const timer = setTimeout(() => {
      setVisibleBannerId((cur) => (cur === hud.nearMissBanner?.id ? null : cur));
    }, 1450);
    return () => clearTimeout(timer);
  }, [hud.nearMissBanner]);

  useEffect(() => {
    if (!hud.missionCompletedToast) return;
    setVisibleMissionToastId(hud.missionCompletedToast.id);
    const timer = setTimeout(() => {
      setVisibleMissionToastId((cur) => (cur === hud.missionCompletedToast?.id ? null : cur));
    }, 3200);
    return () => clearTimeout(timer);
  }, [hud.missionCompletedToast]);

  useEffect(() => {
    if (!hud.discoveryBanner) return;
    setVisibleDiscoveryId(hud.discoveryBanner.id);
    const timer = setTimeout(() => {
      setVisibleDiscoveryId((cur) => (cur === hud.discoveryBanner?.id ? null : cur));
    }, 3400);
    return () => clearTimeout(timer);
  }, [hud.discoveryBanner]);

  useEffect(() => {
    if (!achievementToast) return;
    audioManager.playAchievement();
    const timer = setTimeout(() => clearAchievementToast(), 4000);
    return () => clearTimeout(timer);
  }, [achievementToast, clearAchievementToast]);

  const touch = save.settings.touchControls === 'on' || (save.settings.touchControls === 'auto' &&
    (window.matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && vp.w <= 1024)));
  const isPortraitMobile = (touch || vp.w <= 680) && vp.h > vp.w;
  const isShortLandscape = vp.h <= 500 && vp.w > vp.h;

  const showSpeedLines =
    save.settings.speedLines && (hud.nitroActive || hud.speedKmh > 220);

  const cycleHudTheme = () => {
    audioManager.playUiClick(760);
    const order: ('neon' | 'sim' | 'sport')[] = ['neon', 'sim', 'sport'];
    const next = order[(order.indexOf(hudTheme) + 1) % order.length];
    updateSettings({ hudTheme: next });
  };

  const handleLandscapeTap = async () => {
    audioManager.playUiClick(700);
    const res = await enterLandscapeFullscreen();
    if (!res.locked && !res.fullscreen) {
      setOrientationModal(
        true,
        'Native orientation lock is restricted in this browser. Turn your device horizontally for landscape driving.'
      );
    }
  };

  if (!hudVisible) {
    return (
      <div className="safe-pad" style={{ position: 'fixed', top: 12, right: 12, zIndex: 15, display: 'flex', gap: 6 }}>
        <button
          className="aaa-btn-cyan"
          onClick={() => updateSettings({ hudVisible: true })}
          style={{ padding: '7px 12px', fontSize: 10.5 }}
        >
          HUD ON
        </button>
        <button
          className="aaa-btn-crimson"
          onClick={() => setPaused(true)}
          style={{ padding: '7px 10px' }}
          aria-label="Pause"
        >
          <Pause size={15} />
        </button>
      </div>
    );
  }

  const displaySpeed = isMph ? Math.round(hud.speedKmh * 0.621371) : hud.speedKmh;
  const displayUnit = isMph ? 'MPH' : 'KM/H';

  const rpmRatio = Math.min(1, Math.max(0.08, hud.rpmRatio));
  const speedRatio = Math.min(1, hud.speedKmh / 390);
  const rpmR = 46;
  const rpmCirc = 2 * Math.PI * rpmR * 0.72;
  const rpmDash = rpmCirc * (1 - rpmRatio);
  const spdR = 36;
  const spdCirc = 2 * Math.PI * spdR * 0.72;
  const spdDash = spdCirc * (1 - speedRatio);
  const isMoto = hud.vehicleKind === 'motorcycle';

  const rpmColor =
    rpmRatio > 0.86
      ? '#FF6B78'
      : hudTheme === 'sim'
      ? '#F5B53F'
      : hudTheme === 'sport'
      ? '#10B981'
      : '#F5B53F';
  const spdColor =
    hud.nitroActive
      ? '#F5B53F'
      : hudTheme === 'sim'
      ? '#F4F3EF'
      : hudTheme === 'sport'
      ? '#F5B53F'
      : '#6FE3EE';

  return (
    <div className="safe-pad" style={{ position: 'fixed', inset: 0, zIndex: 15, pointerEvents: 'none' }}>
      {hud.nitroActive && (
        <div
          aria-hidden="true"
          className="ec-nitro-vignette"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 85% 85% at 50% 50%, transparent 56%, rgba(245, 158, 11, 0.22) 85%, rgba(0, 229, 255, 0.28) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {showSpeedLines && (
        <div
          className="speed-lines-overlay"
          style={{
            position: 'absolute',
            inset: 0,
            opacity: hud.nitroActive ? 0.85 : Math.min(0.6, (hud.speedKmh - 210) / 150),
          }}
        />
      )}

      {/* START LIGHTS GANTRY COUNTDOWN */}
      {(() => {
        const rv = hud.rivalHud;
        const activePhase = rv
          ? rv.countdownPhase === 'grid'
            ? 'GRID'
            : rv.countdownPhase === 'GO'
              ? 'GO!'
              : rv.countdownPhase
          : hud.distanceMeters < 85
            ? countdownPhase
            : null;
        if (!activePhase) return null;
        if (rv && rv.countdownPhase === 'GO' && rv.raceTimeSec > 0.85) return null;
        const isGo = activePhase === 'GO!';
        const litCount =
          activePhase === 'GRID' ? 0 : activePhase === '3' ? 1 : activePhase === '2' ? 3 : 5;
        return (
          <div
            style={{
              position: 'absolute',
              top: isShortLandscape ? '15%' : '21%',
              left: '50%',
              transform: 'translateX(-50%)',
              zIndex: 25,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <div className="aaa-frame" style={{ padding: '6px 12px', display: 'flex', gap: 8, alignItems: 'center' }}>
              {[0, 1, 2, 3, 4].map((idx) => {
                const isLit = idx < litCount;
                return (
                  <span
                    key={idx}
                    style={{
                      width: 11,
                      height: 11,
                      borderRadius: '50%',
                      background: isGo ? '#10B981' : isLit ? '#FF4B5C' : 'rgba(255,255,255,0.12)',
                      boxShadow: isGo ? '0 0 10px #10B981' : isLit ? '0 0 10px #FF4B5C' : 'none',
                    }}
                  />
                );
              })}
            </div>
            <div
              className="font-display"
              style={{
                fontSize: isShortLandscape ? 32 : 'clamp(34px, 5vw, 52px)',
                fontWeight: 800,
                letterSpacing: '0.08em',
                color: isGo ? '#10B981' : activePhase === 'GRID' ? '#D4BC91' : '#FFFFFF',
              }}
            >
              {activePhase === 'GRID' ? 'FORMATION' : activePhase}
            </div>
          </div>
        );
      })()}

      {/* TOP HUD BAR (Two-row wrap on 390px Portrait; single-row horizontal on Short Landscape & Desktop) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          flexWrap: isPortraitMobile ? 'wrap' : 'nowrap',
          padding: isShortLandscape ? '6px 10px' : 'clamp(8px, 1.8vw, 16px)',
          gap: isShortLandscape ? 6 : isPortraitMobile ? 6 : 10,
        }}
      >
        {/* Top-Left */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 5, maxWidth: isShortLandscape ? 165 : isPortraitMobile ? 132 : 240, order: 1 }}>
          {hud.isOpenWorld && minimapVisible && <MinimapHUD onOpenMap={() => setWorldMapOpen(true)} />}

          {!hud.isOpenWorld && minimapVisible && !isShortLandscape && !isPortraitMobile && (
            <div
              className="gx-card"
              style={{
                width: 112,
                height: 74,
                padding: 6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 6,
                borderColor: 'rgba(140,228,236,0.34)',
              }}
            >
              <svg width="52" height="58" viewBox="0 0 52 58">
                <path d="M12 56 L18 4 M26 56 L26 4 M40 56 L34 4" stroke="rgba(140,228,236,0.3)" strokeWidth="1.2" strokeDasharray="4 4" />
                <path d="M7 56 L14 4 M45 56 L38 4" stroke="#F5B53F" strokeWidth="1.8" strokeOpacity="0.65" />
                <polygon points="26,38 31,49 26,46 21,49" fill="#8CE4EC" />
                <circle cx="26" cy="14" r="3" fill="#F5B53F" />
              </svg>
              <div style={{ textAlign: 'right', lineHeight: 1.15 }}>
                <div className="font-display" style={{ fontSize: 8, color: '#F5B53F', letterSpacing: '0.12em' }}>RADAR</div>
                <div className="font-display tabular-nums" style={{ fontSize: 12, fontWeight: 800, color: '#F4F3EF', marginTop: 2 }}>
                  {(hud.distanceMeters / 1000).toFixed(1)}
                </div>
                <div style={{ fontSize: 8.5, color: '#94A3B8' }}>KM</div>
              </div>
            </div>
          )}

          <div
            className="gx-card"
            style={{
              padding: isShortLandscape ? '3px 9px' : '6px 12px',
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              borderColor: 'rgba(255,255,255,0.16)',
            }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: modeCfg.accentColor,
                boxShadow: `0 0 8px ${modeCfg.accentColor}`,
                flexShrink: 0,
              }}
            />
            <div style={{ minWidth: 0 }}>
              <div className="font-display" style={{ fontSize: isShortLandscape ? 9 : 10.5, letterSpacing: '0.08em', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {hud.environmentName}
              </div>
              <div className="ec-landscape-hide" style={{ fontSize: 9.5, color: '#AEB7C5' }}>
                {!hud.isOpenWorld && hud.roadName + ' / '}{hud.timeOfDayLabel} • {hud.weatherLabel}
              </div>
            </div>
          </div>

          {save.settings.showFps && (
            <div
              className="aaa-frame font-display tabular-nums"
              style={{ alignSelf: 'flex-start', padding: '3px 8px', fontSize: 10, color: hud.fps >= 50 ? '#10B981' : '#F5B53F' }}
            >
              {hud.fps} FPS
            </div>
          )}
        </div>

        {/* Top-Center: Objective + Timer + Alerts */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 4,
            flex: isPortraitMobile ? '1 0 100%' : 1,
            minWidth: 0,
            maxWidth: isShortLandscape ? 290 : isPortraitMobile ? '100%' : 380,
            order: isPortraitMobile ? 3 : 2,
          }}
        >
          {hud.rivalHud && (
            <div
              className="gx-card"
              style={{
                width: '100%',
                padding: isShortLandscape ? '4px 12px' : '8px 16px',
                borderColor: hud.rivalHud.position === 1 ? '#F5B53F' : 'rgba(255,77,121,0.68)',
                boxShadow: hud.rivalHud.position === 1
                  ? '0 0 24px rgba(245,181,63,0.28)'
                  : '0 0 20px rgba(255,77,121,0.22)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span
                    className="font-display tabular-nums"
                    style={{
                      fontSize: isShortLandscape ? 16 : 21,
                      fontWeight: 800,
                      color: hud.rivalHud.position === 1 ? '#F5B53F' : '#8CE4EC',
                      lineHeight: 1,
                    }}
                  >
                    P{hud.rivalHud.position}
                  </span>
                  <span style={{ fontSize: 10, color: '#9BA6B8' }}>/ {hud.rivalHud.totalParticipants}</span>
                </div>
                <div style={{ textAlign: 'right', fontSize: isShortLandscape ? 9 : 10, lineHeight: 1.2 }}>
                  <div className="font-display tabular-nums" style={{ color: '#F4F3EF' }}>
                    {hud.rivalHud.position === 1
                      ? hud.rivalHud.gapBehindSec != null
                        ? `LEAD +${hud.rivalHud.gapBehindSec.toFixed(1)}s`
                        : 'LEADING'
                      : `GAP -${hud.rivalHud.gapToLeaderSec.toFixed(1)}s`}
                  </div>
                  <div style={{ color: '#9BA6B8' }}>
                    CP {hud.rivalHud.checkpointIndex}/{hud.rivalHud.checkpointTotal} · {Math.max(0, hud.rivalHud.routeLengthMeters - Math.floor(hud.distanceMeters))}m LEFT
                  </div>
                </div>
              </div>
              <div style={{ height: 3.5, background: 'rgba(255,255,255,0.12)', marginTop: 4 }}>
                <div
                  style={{
                    width: `${Math.min(100, (hud.distanceMeters / Math.max(1, hud.rivalHud.routeLengthMeters)) * 100)}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #D4BC91, #8CE4EC)',
                    transition: 'width 0.12s linear',
                  }}
                />
              </div>
              {hud.rivalHud.subMode === 'duel' && hud.rivalHud.rivalName && hud.rivalHud.rivalDistanceMeters != null && (
                <div style={{ fontSize: 9.5, color: '#D4BC91', marginTop: 3, display: 'flex', justifyContent: 'space-between' }}>
                  <span>VS {hud.rivalHud.rivalName.toUpperCase()}</span>
                  <span className="tabular-nums">
                    {hud.distanceMeters >= hud.rivalHud.rivalDistanceMeters ? '+' : '-'}
                    {Math.abs(Math.floor(hud.distanceMeters - hud.rivalHud.rivalDistanceMeters))}m
                  </span>
                </div>
              )}
            </div>
          )}

          {hud.rivalHud?.overtakeAlert && (
            <div
              key={`rv-alert-${hud.rivalHud.overtakeAlert.id}`}
              className="aaa-frame"
              style={{
                padding: '4px 14px',
                borderColor:
                  hud.rivalHud.overtakeAlert.kind === 'loss'
                    ? '#FF4B5C'
                    : hud.rivalHud.overtakeAlert.kind === 'lead'
                      ? '#F5B53F'
                      : '#8CE4EC',
                background: 'rgba(10,14,24,0.88)',
              }}
            >
              <span
                className="font-display"
                style={{
                  fontSize: 10.5,
                  fontWeight: 800,
                  letterSpacing: '0.1em',
                  color:
                    hud.rivalHud.overtakeAlert.kind === 'loss'
                      ? '#FF8A95'
                      : hud.rivalHud.overtakeAlert.kind === 'lead'
                        ? '#FDE68A'
                        : '#8CE4EC',
                }}
              >
                {hud.rivalHud.overtakeAlert.text}
              </span>
            </div>
          )}

          {(hud.activeLevel || hud.activeMission) && !hud.rivalHud && (
            <div className="aaa-frame" style={{ width: '100%', padding: isShortLandscape ? '4px 10px' : '7px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: isShortLandscape ? 9 : 10, color: '#F5B53F', marginBottom: 3, gap: 6 }}>
                <span className="font-display" style={{ letterSpacing: '0.1em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {hud.activeLevel
                    ? `STAGE ${String(hud.activeLevel.id).padStart(2, '0')} • ${hud.activeLevel.title.toUpperCase()}`
                    : hud.activeMission!.title.toUpperCase()}
                </span>
                <span className="font-display tabular-nums" style={{ color: '#6FE3EE', flexShrink: 0 }}>
                  {hud.activeLevel
                    ? `${hud.activeLevel.progress}/${hud.activeLevel.target} ${hud.activeLevel.unit}`
                    : `${hud.activeMission!.progress}/${hud.activeMission!.target} ${hud.activeMission!.unit}`}
                </span>
              </div>
              <div style={{ height: 3.5, background: 'rgba(255,255,255,0.1)' }}>
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      hud.activeLevel
                        ? (hud.activeLevel.progress / Math.max(1, hud.activeLevel.target)) * 100
                        : (hud.activeMission!.progress / Math.max(1, hud.activeMission!.target)) * 100
                    )}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #FF4B5C, #6FE3EE)',
                    transition: 'width 0.15s ease',
                  }}
                />
              </div>
            </div>
          )}

          {isPortraitMobile && !hud.activeLevel && !hud.activeMission && (
            <button
              type="button"
              className="aaa-btn-gold"
              onClick={handleLandscapeTap}
              style={{
                pointerEvents: 'auto',
                padding: '5px 14px',
                fontSize: 10,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <Maximize2 size={11} />
              LANDSCAPE MODE
            </button>
          )}

          {hud.timeRemaining !== null && (
            <div
              className="aaa-frame"
              style={{
                padding: isShortLandscape ? '2px 10px' : '4px 14px',
                borderColor: hud.timeRemaining <= 12 ? '#FF4B5C' : 'rgba(245,158,11,0.45)',
              }}
            >
              <span className="font-display tabular-nums" style={{ fontSize: isShortLandscape ? 14 : 19, fontWeight: 800, color: hud.timeRemaining <= 12 ? '#FF4B5C' : '#F5B53F' }}>
                {hud.timeRemaining}s
              </span>
            </div>
          )}

          {hud.lowSpeedWarningTimer !== null && (
            <div className="aaa-frame-crimson" style={{ padding: '4px 12px' }}>
              <div className="font-display" style={{ fontSize: 11, color: '#FF9AA4' }}>
                STAY ABOVE {isMph ? '100 MPH' : '160 KM/H'} ({hud.lowSpeedWarningTimer}s)
              </div>
            </div>
          )}

          {hud.nearMissBanner && visibleBannerId === hud.nearMissBanner.id && (
            <div
              key={hud.nearMissBanner.id}
              className="near-miss-pop aaa-btn-crimson"
              style={{ padding: '5px 16px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Zap size={12} fill="#ffffff" />
              OVERTAKE +{hud.nearMissBanner.points}
              {hud.nearMissBanner.combo > 1 && <span> ×{hud.nearMissBanner.combo}</span>}
            </div>
          )}

          {hud.discoveryBanner && visibleDiscoveryId === hud.discoveryBanner.id && (
            <div className="aaa-frame" style={{ padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 7 }}>
              <Compass size={13} color="#F5B53F" />
              <span className="font-display" style={{ fontSize: 11 }}>{hud.discoveryBanner.name}</span>
            </div>
          )}

          {hud.missionCompletedToast && visibleMissionToastId === hud.missionCompletedToast.id && (
            <div className="aaa-frame" style={{ padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 6, borderColor: '#F5B53F' }}>
              <Sparkles size={12} color="#F5B53F" />
              <span className="font-display" style={{ fontSize: 11 }}>
                {hud.missionCompletedToast.title.toUpperCase()} (+{hud.missionCompletedToast.rewardVc} VC)
              </span>
            </div>
          )}
        </div>

        {/* Top-Right Telemetry & Quick Bar */}
        <div
          style={{
            display: 'flex',
            flexDirection: isShortLandscape || isPortraitMobile ? 'column' : 'row',
            alignItems: isShortLandscape || isPortraitMobile ? 'flex-end' : 'flex-start',
            gap: 5,
            order: isPortraitMobile ? 2 : 3,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, pointerEvents: 'auto', flexDirection: isShortLandscape || isPortraitMobile ? 'row' : 'column' }}>
            <button
              className="aaa-btn-cyan"
              onClick={() => {
                audioManager.playUiClick(740);
                onCycleCamera();
              }}
              style={{ padding: isShortLandscape || isPortraitMobile ? '4px 7px' : '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 9.5 }}
              title="Change Camera (C)"
              aria-label="Change Camera"
            >
              <Camera size={12} color="#6FE3EE" />
              {!isPortraitMobile && <span>{hud.cameraLabel.split(' ')[0].toUpperCase()}</span>}
            </button>

            <button
              className="aaa-btn-cyan"
              onClick={cycleHudTheme}
              style={{ padding: isShortLandscape || isPortraitMobile ? '4px 7px' : '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 9 }}
              title="Cycle HUD Instrument Style"
              aria-label="Cycle HUD Style"
            >
              <Gauge size={11} color="#F5B53F" />
              {!isPortraitMobile && <span>{hudTheme.toUpperCase()}</span>}
            </button>

            {hud.isOpenWorld && (
              <button
                className="aaa-btn-cyan"
                onClick={() => {
                  audioManager.playUiClick(640);
                  setWorldMapOpen(true);
                }}
                style={{ padding: isShortLandscape || isPortraitMobile ? '4px 7px' : '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="World Map (M)"
                aria-label="World Map"
              >
                <MapIcon size={13} color="#6FE3EE" />
              </button>
            )}

            <button
              className="aaa-btn-cyan"
              onClick={() => {
                audioManager.playUiClick(640);
                setScreen('settings');
              }}
              style={{ padding: isShortLandscape || isPortraitMobile ? '4px 7px' : '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Settings"
              aria-label="Settings"
            >
              <Settings size={13} color="#AEB7C5" />
            </button>

            <button
              className="aaa-btn-slate"
              onClick={() => {
                audioManager.playUiClick(520);
                setPaused(true);
              }}
              style={{
                padding: isShortLandscape || isPortraitMobile ? '4px 8px' : '7px 10px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                borderColor: 'rgba(212, 188, 145, 0.52)',
              }}
              title="Pause (Esc)"
              aria-label="Pause"
            >
              <Pause size={14} color="#F5B53F" />
            </button>
          </div>

          <div
            className="gx-card"
            style={{
              padding: isShortLandscape || isPortraitMobile ? '3px 8px' : '7px 14px',
              textAlign: 'right',
              minWidth: isShortLandscape || isPortraitMobile ? 86 : 128,
              borderColor: 'rgba(245,181,63,0.4)',
            }}
          >
            <div className="font-display tabular-nums" style={{ fontSize: isShortLandscape ? 14 : 18, fontWeight: 800, color: '#F5B53F', lineHeight: 1.05 }}>
              {hud.score.toLocaleString()}
            </div>
            <div style={{ fontSize: isShortLandscape ? 9 : 10.5, color: '#AEB7C5', marginTop: 2 }}>
              <strong className="tabular-nums" style={{ color: '#F4F3EF' }}>{hud.distanceMeters.toLocaleString()}m</strong> • PASS{' '}
              <strong className="tabular-nums" style={{ color: '#6FE3EE' }}>{hud.nearMissCount}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Achievement Toast */}
      {achievementToast && (
        <div
          className="aaa-frame"
          style={{
            position: 'absolute',
            top: 80,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '8px 16px',
            borderColor: '#F5B53F',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Trophy size={16} color="#F5B53F" />
          <div>
            <div className="font-display" style={{ fontSize: 11, color: '#F5B53F' }}>
              ACHIEVEMENT: {achievementToast.title.toUpperCase()}
            </div>
            <div style={{ fontSize: 10, color: '#AEB7C5' }}>+{achievementToast.rewardCredits} VC</div>
          </div>
        </div>
      )}

      {/* BOTTOM TACTICAL INSTRUMENT CLUSTER (Moves to upper side rails on mobile landscape AND portrait so touch controls stay 100% clear) */}
      <div
        style={
          isShortLandscape || isPortraitMobile
            ? {
                position: 'absolute',
                top: isPortraitMobile ? 142 : 34,
                left: 10,
                right: 10,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 10,
              }
            : {
                position: 'absolute',
                bottom: touch ? 'max(175px, 26vh)' : 'clamp(10px, 1.8vw, 18px)',
                left: 'clamp(10px, 1.8vw, 20px)',
                right: 'clamp(10px, 1.8vw, 20px)',
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                gap: 10,
              }
        }
      >
        {/* Left Pod: Chassis & Nitro */}
        <div
          className="gx-card ec-hud-vitals"
          style={{
            padding: isShortLandscape || isPortraitMobile ? '4px 8px' : '8px 13px',
            minWidth: isShortLandscape || isPortraitMobile ? 104 : 148,
            transform: isShortLandscape ? 'scale(0.68)' : isPortraitMobile ? 'scale(0.72)' : undefined,
            transformOrigin: 'top left',
          }}
        >
          {modeCfg.hasCollisions && (
            <div style={{ marginBottom: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 2 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#AEB7C5' }}>
                  <Shield size={10} color={hud.integrity > 40 ? '#10B981' : '#FF4B5C'} />
                  {isMoto ? 'RIDER' : 'CHASSIS'}
                </span>
                <span className="font-display tabular-nums">{hud.integrity}%</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.1)' }}>
                <div style={{ width: `${hud.integrity}%`, height: '100%', background: hud.integrity > 40 ? '#10B981' : '#FF4B5C' }} />
              </div>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 2 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#6FE3EE' }}>
                <Flame size={10} color={hud.nitroActive ? '#F5B53F' : '#6FE3EE'} />
                NITRO
              </span>
              <span className="font-display tabular-nums">{hud.nitro}%</span>
            </div>
            <div style={{ height: 4.5, background: 'rgba(255,255,255,0.1)' }}>
              <div
                style={{
                  width: `${hud.nitro}%`,
                  height: '100%',
                  background: hud.nitroActive
                    ? 'linear-gradient(90deg, #F5B53F, #FFFFFF)'
                    : 'linear-gradient(90deg, #FF4B5C, #6FE3EE)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Pod: Drift/Combo Chip + Dual Circular Speedo Needle & RPM Tach */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-end',
            gap: 5,
            marginTop: isShortLandscape ? 36 : 0,
            transform: isShortLandscape ? 'scale(0.6)' : isPortraitMobile ? 'scale(0.64)' : undefined,
            transformOrigin: 'top right',
          }}
        >
          {(hud.isDrifting || hud.nearMissCombo > 1) && (
            <div
              className="aaa-frame"
              style={{
                padding: '4px 10px',
                borderColor: '#F5B53F',
                background: 'linear-gradient(90deg, rgba(245,158,11,0.22), rgba(10,14,24,0.88))',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Zap size={11} color="#FDE68A" fill="#FDE68A" />
              <span className="font-display" style={{ fontSize: 10.5, fontWeight: 800, color: '#FDE68A', letterSpacing: '0.08em' }}>
                {hud.isDrifting ? 'DRIFT' : 'COMBO'} {hud.nearMissCombo > 1 ? `×${hud.nearMissCombo}` : 'ACTIVE'}
              </span>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6 }}>
          {isMoto && (
            <div className="aaa-frame" style={{ padding: '5px 8px', textAlign: 'center', minWidth: 48 }}>
              <div className="font-display" style={{ fontSize: 8, color: '#AEB7C5' }}>LEAN</div>
              <div className="font-display tabular-nums" style={{ fontSize: 14, fontWeight: 800, color: '#FF6B78' }}>
                {Math.abs(hud.leanAngleDeg)}°
              </div>
            </div>
          )}

          <div
            className="gx-card ec-hud-tacho"
            style={{
              padding: '9px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              borderColor: hud.nitroActive ? '#F5B53F' : 'rgba(255,77,121,0.45)',
              boxShadow: hud.nitroActive
                ? '0 0 28px rgba(245,181,63,0.34)'
                : '0 14px 36px rgba(0,0,0,0.58), inset 0 1px 0 rgba(255,255,255,0.16)',
            }}
          >
            <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
              {[0.25, 0.4, 0.55, 0.7, 0.82, 0.92].map((thresh, idx) => {
                const active = rpmRatio >= thresh;
                const col = idx >= 4 ? '#FF6B78' : idx >= 2 ? '#F5B53F' : '#F5B53F';
                return (
                  <span
                    key={thresh}
                    style={{
                      width: 13,
                      height: 3.5,
                      borderRadius: 2,
                      background: active ? col : 'rgba(255,255,255,0.12)',
                      boxShadow: active ? `0 0 8px ${col}` : 'none',
                    }}
                  />
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: 8, color: '#F5B53F', letterSpacing: '0.14em' }}>GEAR</div>
                <div
                  className="font-display tabular-nums"
                  style={{ fontSize: 23, fontWeight: 800, color: hud.isDrifting ? '#F5B53F' : '#8CE4EC' }}
                >
                  {hud.isDrifting ? 'D' : hud.gear === 0 ? 'R' : hud.gear}
                </div>
              </div>

              <div style={{ position: 'relative', width: 100, height: 90, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="108" height="108" viewBox="0 0 108 108" style={{ position: 'absolute', inset: -6, transform: 'rotate(140deg)' }}>
                  <circle
                    cx="54"
                    cy="54"
                    r={rpmR}
                    fill="none"
                    stroke="rgba(174,183,197,0.14)"
                    strokeWidth="6"
                    strokeDasharray={`${rpmCirc} ${2 * Math.PI * rpmR}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={rpmR}
                    fill="none"
                    stroke={rpmColor}
                    strokeWidth="6"
                    strokeDasharray={`${rpmCirc - rpmDash} ${2 * Math.PI * rpmR}`}
                    strokeLinecap="round"
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={spdR}
                    fill="none"
                    stroke="rgba(140,228,236,0.16)"
                    strokeWidth="3.5"
                    strokeDasharray={`${spdCirc} ${2 * Math.PI * spdR}`}
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={spdR}
                    fill="none"
                    stroke={spdColor}
                    strokeWidth="3.5"
                    strokeDasharray={`${spdCirc - spdDash} ${2 * Math.PI * spdR}`}
                  />
                </svg>

                {/* Animated Motorsport Speedometer Needle */}
                <div
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    inset: 0,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transform: `rotate(${-128 + speedRatio * 256}deg)`,
                    transition: 'transform 0.08s linear',
                    pointerEvents: 'none',
                  }}
                >
                  <div
                    style={{
                      width: 2.5,
                      height: 36,
                      borderRadius: 99,
                      background: `linear-gradient(180deg, ${hud.nitroActive ? '#F5B53F' : '#FF6B78'} 0%, transparent 90%)`,
                      transform: 'translateY(-19px)',
                      boxShadow: `0 0 8px ${hud.nitroActive ? '#F5B53F' : '#FF6B78'}`,
                    }}
                  />
                </div>

                <div style={{ textAlign: 'center', lineHeight: 1, marginTop: 6, position: 'relative', zIndex: 2 }}>
                  <div
                    className="font-display tabular-nums"
                    style={{ fontSize: 23, fontWeight: 800, color: hud.nitroActive ? '#F5B53F' : '#FFFFFF' }}
                  >
                    {displaySpeed}
                  </div>
                  <div className="font-display" style={{ fontSize: 8, letterSpacing: '0.16em', color: spdColor }}>
                    {displayUnit}
                  </div>
                </div>
              </div>
            </div>
          </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (pointer: coarse) and (orientation: portrait) {
          .ec-hud-vitals { margin-top: 0; }
        }
      `}</style>
    </div>
  );
};
