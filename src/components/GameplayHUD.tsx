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

  const isPortraitMobile = vp.w <= 680 && vp.h > vp.w;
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
      ? '#FF2A6D'
      : hudTheme === 'sim'
      ? '#F59E0B'
      : hudTheme === 'sport'
      ? '#10B981'
      : '#FF2A6D';
  const spdColor =
    hud.nitroActive
      ? '#F59E0B'
      : hudTheme === 'sim'
      ? '#F4F3EF'
      : hudTheme === 'sport'
      ? '#D4BC91'
      : '#00E5FF';

  return (
    <div className="safe-pad" style={{ position: 'fixed', inset: 0, zIndex: 15, pointerEvents: 'none' }}>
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
      {countdownPhase && hud.distanceMeters < 85 && (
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
              const isGo = countdownPhase === 'GO!';
              const litCount =
                countdownPhase === '3' ? 1 : countdownPhase === '2' ? 3 : 5;
              const isLit = idx < litCount;
              return (
                <span
                  key={idx}
                  style={{
                    width: 11,
                    height: 11,
                    borderRadius: '50%',
                    background: isGo ? '#10B981' : isLit ? '#FF2A6D' : 'rgba(255,255,255,0.12)',
                    boxShadow: isGo ? '0 0 10px #10B981' : isLit ? '0 0 10px #FF2A6D' : 'none',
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
              color: countdownPhase === 'GO!' ? '#10B981' : '#FFFFFF',
            }}
          >
            {countdownPhase}
          </div>
        </div>
      )}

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

          <div
            className="aaa-frame"
            style={{ padding: isShortLandscape ? '4px 9px' : '6px 12px', display: 'flex', alignItems: 'center', gap: 7 }}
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
                {hud.timeOfDayLabel} • {hud.weatherLabel}
              </div>
            </div>
          </div>

          {save.settings.showFps && (
            <div
              className="aaa-frame font-display tabular-nums"
              style={{ alignSelf: 'flex-start', padding: '3px 8px', fontSize: 10, color: hud.fps >= 50 ? '#10B981' : '#F59E0B' }}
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
          {(hud.activeLevel || hud.activeMission) && (
            <div className="aaa-frame" style={{ width: '100%', padding: isShortLandscape ? '4px 10px' : '7px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: isShortLandscape ? 9 : 10, color: '#F59E0B', marginBottom: 3, gap: 6 }}>
                <span className="font-display" style={{ letterSpacing: '0.1em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {hud.activeLevel
                    ? `STAGE ${String(hud.activeLevel.id).padStart(2, '0')} • ${hud.activeLevel.title.toUpperCase()}`
                    : hud.activeMission!.title.toUpperCase()}
                </span>
                <span className="font-display tabular-nums" style={{ color: '#00E5FF', flexShrink: 0 }}>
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
                    background: 'linear-gradient(90deg, #FF2A6D, #00E5FF)',
                    transition: 'width 0.15s ease',
                  }}
                />
              </div>
            </div>
          )}

          {isPortraitMobile && (
            <button
              className="aaa-btn-crimson"
              onClick={handleLandscapeTap}
              style={{
                pointerEvents: 'auto',
                padding: '5px 12px',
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
                borderColor: hud.timeRemaining <= 12 ? '#FF2A6D' : 'rgba(245,158,11,0.45)',
              }}
            >
              <span className="font-display tabular-nums" style={{ fontSize: isShortLandscape ? 14 : 19, fontWeight: 800, color: hud.timeRemaining <= 12 ? '#FF2A6D' : '#F59E0B' }}>
                {hud.timeRemaining}s
              </span>
            </div>
          )}

          {hud.lowSpeedWarningTimer !== null && (
            <div className="aaa-frame-crimson" style={{ padding: '4px 12px' }}>
              <div className="font-display" style={{ fontSize: 11, color: '#FF9BB8' }}>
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
              <Compass size={13} color="#F59E0B" />
              <span className="font-display" style={{ fontSize: 11 }}>{hud.discoveryBanner.name}</span>
            </div>
          )}

          {hud.missionCompletedToast && visibleMissionToastId === hud.missionCompletedToast.id && (
            <div className="aaa-frame" style={{ padding: '5px 12px', display: 'flex', alignItems: 'center', gap: 6, borderColor: '#F59E0B' }}>
              <Sparkles size={12} color="#F59E0B" />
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
              <Camera size={12} color="#00E5FF" />
              {!isPortraitMobile && <span>{hud.cameraLabel.split(' ')[0].toUpperCase()}</span>}
            </button>

            <button
              className="aaa-btn-cyan"
              onClick={cycleHudTheme}
              style={{ padding: isShortLandscape || isPortraitMobile ? '4px 7px' : '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 9 }}
              title="Cycle HUD Instrument Style"
              aria-label="Cycle HUD Style"
            >
              <Gauge size={11} color="#F59E0B" />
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
                <MapIcon size={13} color="#00E5FF" />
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
              className="aaa-btn-crimson"
              onClick={() => {
                audioManager.playUiClick(520);
                setPaused(true);
              }}
              style={{ padding: isShortLandscape || isPortraitMobile ? '4px 8px' : '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Pause (Esc)"
              aria-label="Pause"
            >
              <Pause size={14} />
            </button>
          </div>

          <div
            className="aaa-frame"
            style={{
              padding: isShortLandscape || isPortraitMobile ? '4px 9px' : '7px 14px',
              textAlign: 'right',
              minWidth: isShortLandscape || isPortraitMobile ? 96 : 128,
            }}
          >
            <div className="font-display tabular-nums" style={{ fontSize: isShortLandscape ? 14 : 18, fontWeight: 800, color: '#F59E0B', lineHeight: 1.05 }}>
              {hud.score.toLocaleString()}
            </div>
            <div style={{ fontSize: isShortLandscape ? 9 : 10.5, color: '#AEB7C5', marginTop: 2 }}>
              <strong className="tabular-nums" style={{ color: '#F4F3EF' }}>{hud.distanceMeters.toLocaleString()}m</strong> • PASS{' '}
              <strong className="tabular-nums" style={{ color: '#00E5FF' }}>{hud.nearMissCount}</strong>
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
            borderColor: '#F59E0B',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Trophy size={16} color="#F59E0B" />
          <div>
            <div className="font-display" style={{ fontSize: 11, color: '#F59E0B' }}>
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
                top: isPortraitMobile ? 168 : 42,
                left: 10,
                right: 10,
                display: 'flex',
                alignItems: 'flex-start',
                justifyContent: 'space-between',
                gap: 10,
              }
            : {
                position: 'absolute',
                bottom: 'clamp(10px, 1.8vw, 18px)',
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
          className="aaa-frame ec-hud-vitals"
          style={{
            padding: isShortLandscape || isPortraitMobile ? '5px 10px' : '7px 12px',
            minWidth: isShortLandscape || isPortraitMobile ? 120 : 138,
            transform: isShortLandscape || isPortraitMobile ? 'scale(0.86)' : undefined,
            transformOrigin: 'top left',
          }}
        >
          {modeCfg.hasCollisions && (
            <div style={{ marginBottom: 5 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 2 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#AEB7C5' }}>
                  <Shield size={10} color={hud.integrity > 40 ? '#10B981' : '#FF2A6D'} />
                  {isMoto ? 'RIDER' : 'CHASSIS'}
                </span>
                <span className="font-display tabular-nums">{hud.integrity}%</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.1)' }}>
                <div style={{ width: `${hud.integrity}%`, height: '100%', background: hud.integrity > 40 ? '#10B981' : '#FF2A6D' }} />
              </div>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 9.5, marginBottom: 2 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#00E5FF' }}>
                <Flame size={10} color={hud.nitroActive ? '#F59E0B' : '#00E5FF'} />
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
                    ? 'linear-gradient(90deg, #F59E0B, #FFFFFF)'
                    : 'linear-gradient(90deg, #FF2A6D, #00E5FF)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Right Pod: Dual Circular Speedo & RPM Tach */}
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            gap: 6,
            marginTop: isShortLandscape ? 44 : 0,
            transform: isShortLandscape ? 'scale(0.68)' : isPortraitMobile ? 'scale(0.76)' : undefined,
            transformOrigin: 'top right',
          }}
        >
          {isMoto && (
            <div className="aaa-frame" style={{ padding: '5px 8px', textAlign: 'center', minWidth: 48 }}>
              <div className="font-display" style={{ fontSize: 8, color: '#AEB7C5' }}>LEAN</div>
              <div className="font-display tabular-nums" style={{ fontSize: 14, fontWeight: 800, color: '#FF2A6D' }}>
                {Math.abs(hud.leanAngleDeg)}°
              </div>
            </div>
          )}

          <div
            className="aaa-frame ec-hud-tacho"
            style={{
              padding: '7px 12px',
              display: 'flex',
              flexDirection: 'column',
              gap: 3,
            }}
          >
            <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
              {[0.25, 0.4, 0.55, 0.7, 0.82, 0.92].map((thresh, idx) => {
                const active = rpmRatio >= thresh;
                const col = idx >= 4 ? '#FF2A6D' : idx >= 2 ? '#F59E0B' : '#00E5FF';
                return (
                  <span
                    key={thresh}
                    style={{
                      width: 12,
                      height: 3,
                      background: active ? col : 'rgba(255,255,255,0.12)',
                      boxShadow: active ? `0 0 6px ${col}` : 'none',
                    }}
                  />
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
              <div style={{ textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: 8, color: '#AEB7C5', letterSpacing: '0.14em' }}>GEAR</div>
                <div
                  className="font-display tabular-nums"
                  style={{ fontSize: 22, fontWeight: 800, color: hud.isDrifting ? '#F59E0B' : '#00E5FF' }}
                >
                  {hud.isDrifting ? 'D' : hud.gear === 0 ? 'R' : hud.gear}
                </div>
              </div>

              <div style={{ position: 'relative', width: 96, height: 86, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width="104" height="104" viewBox="0 0 108 108" style={{ position: 'absolute', inset: -6, transform: 'rotate(140deg)' }}>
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
                    stroke="rgba(0,229,255,0.16)"
                    strokeWidth="4"
                    strokeDasharray={`${spdCirc} ${2 * Math.PI * spdR}`}
                  />
                  <circle
                    cx="54"
                    cy="54"
                    r={spdR}
                    fill="none"
                    stroke={spdColor}
                    strokeWidth="4"
                    strokeDasharray={`${spdCirc - spdDash} ${2 * Math.PI * spdR}`}
                  />
                </svg>

                <div style={{ textAlign: 'center', lineHeight: 1, marginTop: 4 }}>
                  <div
                    className="font-display tabular-nums"
                    style={{ fontSize: 23, fontWeight: 800, color: hud.nitroActive ? '#F59E0B' : '#FFFFFF' }}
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

      <style>{`
        @media (pointer: coarse), (max-width: 1024px) {
          .ec-hud-vitals { margin-bottom: 138px; }
          .ec-hud-tacho { margin-bottom: 138px; }
        }
        @media (max-height: 500px) and (orientation: landscape) {
          .ec-hud-vitals { margin-bottom: 118px !important; }
          .ec-hud-tacho { margin-bottom: 112px !important; }
        }
      `}</style>
    </div>
  );
};
