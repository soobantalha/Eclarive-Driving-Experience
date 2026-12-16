import React, { useEffect, useState } from 'react';
import {
  Camera,
  Compass,
  Flame,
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
    selectedMode,
    setPaused,
    setScreen,
    setWorldMapOpen,
    achievementToast,
    clearAchievementToast,
  } = useGameStore();

  const [visibleBannerId, setVisibleBannerId] = useState<number | null>(null);
  const [visibleMissionToastId, setVisibleMissionToastId] = useState<number | null>(null);
  const [visibleDiscoveryId, setVisibleDiscoveryId] = useState<number | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);

  const modeCfg = getModeConfig(selectedMode);

  useEffect(() => {
    const check = () => {
      setIsPortraitMobile(window.innerWidth <= 680 && window.innerHeight > window.innerWidth);
    };
    check();
    window.addEventListener('resize', check);
    return () => window.removeEventListener('resize', check);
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

  const showSpeedLines =
    save.settings.speedLines && (hud.nitroActive || hud.speedKmh > 220);

  // Concentric Tachometer / Speedometer Math
  const rpmRatio = Math.min(1, Math.max(0.08, hud.rpmRatio));
  const speedRatio = Math.min(1, hud.speedKmh / 390);
  const rpmR = 46;
  const rpmCirc = 2 * Math.PI * rpmR * 0.72; // 260-degree sweep
  const rpmDash = rpmCirc * (1 - rpmRatio);
  const spdR = 36;
  const spdCirc = 2 * Math.PI * spdR * 0.72;
  const spdDash = spdCirc * (1 - speedRatio);
  const isMoto = hud.vehicleKind === 'motorcycle';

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

      {/* TOP HUD BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          padding: 'clamp(8px, 1.8vw, 18px)',
          gap: 10,
        }}
      >
        {/* Top-Left: Minimap + Environment & FPS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 245 }}>
          {hud.isOpenWorld && <MinimapHUD onOpenMap={() => setWorldMapOpen(true)} />}

          <div
            className="game-hud-pod"
            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span
              style={{
                width: 7,
                height: 7,
                borderRadius: '50%',
                background: modeCfg.accentColor,
                boxShadow: `0 0 8px ${modeCfg.accentColor}`,
              }}
            />
            <div>
              <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.1em' }}>
                {hud.environmentName}
              </div>
              <div style={{ fontSize: 9.5, color: '#AEB7C5' }}>
                {hud.timeOfDayLabel} • {hud.weatherLabel}
              </div>
            </div>
          </div>

          {save.settings.showFps && (
            <div
              className="game-hud-pod font-display tabular-nums"
              style={{ alignSelf: 'flex-start', padding: '4px 10px', fontSize: 10.5, color: hud.fps >= 50 ? '#2DD4A8' : '#D4BC91' }}
            >
              {hud.fps} FPS
            </div>
          )}
        </div>

        {/* Top-Center: Tactical Objective Rail + Near-Miss Callout + Mobile Landscape Button */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 380 }}>
          {(hud.activeLevel || hud.activeMission) && (
            <div className="game-hud-pod" style={{ width: '100%', padding: '7px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#D4BC91', marginBottom: 3 }}>
                <span className="font-display" style={{ letterSpacing: '0.14em' }}>
                  {hud.activeLevel
                    ? `STAGE ${String(hud.activeLevel.id).padStart(2, '0')} • ${hud.activeLevel.title.toUpperCase()}`
                    : hud.activeMission!.title.toUpperCase()}
                </span>
                <span className="font-display tabular-nums" style={{ color: '#8CE4EC' }}>
                  {hud.activeLevel
                    ? `${hud.activeLevel.progress}/${hud.activeLevel.target} ${hud.activeLevel.unit}`
                    : `${hud.activeMission!.progress}/${hud.activeMission!.target} ${hud.activeMission!.unit}`}
                </span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.1)' }}>
                <div
                  style={{
                    width: `${Math.min(
                      100,
                      hud.activeLevel
                        ? (hud.activeLevel.progress / Math.max(1, hud.activeLevel.target)) * 100
                        : (hud.activeMission!.progress / Math.max(1, hud.activeMission!.target)) * 100
                    )}%`,
                    height: '100%',
                    background: 'linear-gradient(90deg, #6387FF, #D4BC91)',
                    transition: 'width 0.15s ease',
                  }}
                />
              </div>
            </div>
          )}

          {isPortraitMobile && (
            <button
              className="game-skew-btn-blue"
              onClick={() => enterLandscapeFullscreen()}
              style={{
                pointerEvents: 'auto',
                padding: '6px 14px',
                fontSize: 10.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
              }}
            >
              <Maximize2 size={12} />
              TAP FOR FULLSCREEN LANDSCAPE
            </button>
          )}

          {hud.timeRemaining !== null && (
            <div
              className="game-hud-pod"
              style={{ padding: '5px 16px', borderColor: hud.timeRemaining <= 12 ? '#E54865' : 'rgba(212,188,145,0.45)' }}
            >
              <span className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 700, color: hud.timeRemaining <= 12 ? '#E54865' : '#D4BC91' }}>
                {hud.timeRemaining}s
              </span>
            </div>
          )}

          {hud.lowSpeedWarningTimer !== null && (
            <div className="game-hud-pod" style={{ padding: '6px 14px', borderColor: '#E54865', background: 'rgba(65,10,20,0.9)' }}>
              <div className="font-display" style={{ fontSize: 12, color: '#fda4af' }}>
                STAY ABOVE 160 KM/H ({hud.lowSpeedWarningTimer}s)
              </div>
            </div>
          )}

          {hud.nearMissBanner && visibleBannerId === hud.nearMissBanner.id && (
            <div
              key={hud.nearMissBanner.id}
              className="near-miss-pop game-skew-btn-gold"
              style={{ padding: '6px 18px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Zap size={13} fill="#080A0F" />
              OVERTAKE +{hud.nearMissBanner.points}
              {hud.nearMissBanner.combo > 1 && <span> x{hud.nearMissBanner.combo}</span>}
            </div>
          )}

          {hud.discoveryBanner && visibleDiscoveryId === hud.discoveryBanner.id && (
            <div className="game-hud-pod" style={{ padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Compass size={14} color="#D4BC91" />
              <span className="font-display" style={{ fontSize: 11.5 }}>{hud.discoveryBanner.name}</span>
            </div>
          )}

          {hud.missionCompletedToast && visibleMissionToastId === hud.missionCompletedToast.id && (
            <div className="game-hud-pod" style={{ padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 7, borderColor: '#D4BC91' }}>
              <Sparkles size={13} color="#D4BC91" />
              <span className="font-display" style={{ fontSize: 11.5 }}>
                {hud.missionCompletedToast.title.toUpperCase()} (+{hud.missionCompletedToast.rewardVc} VC)
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Telemetry Readout + Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
          <div className="game-hud-pod" style={{ padding: '7px 13px', textAlign: 'right', minWidth: 128 }}>
            <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#D4BC91', lineHeight: 1.05 }}>
              {hud.score.toLocaleString()}
            </div>
            <div style={{ fontSize: 10.5, color: '#AEB7C5', marginTop: 3 }}>
              <strong className="tabular-nums" style={{ color: '#F4F3EF' }}>{hud.distanceMeters.toLocaleString()}m</strong> • PASS{' '}
              <strong className="tabular-nums" style={{ color: '#8CE4EC' }}>{hud.nearMissCount}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, pointerEvents: 'auto' }}>
            <button
              className="game-skew-btn"
              onClick={() => {
                audioManager.playUiClick(520);
                setPaused(true);
              }}
              style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Pause (Esc)"
              aria-label="Pause"
            >
              <Pause size={15} />
            </button>

            <button
              className="game-skew-btn"
              onClick={() => {
                audioManager.playUiClick(740);
                onCycleCamera();
              }}
              style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 10 }}
              title="Change Camera (C)"
              aria-label="Change Camera"
            >
              <Camera size={13} color="#D4BC91" />
              <span>{hud.cameraLabel.split(' ')[0].toUpperCase()}</span>
            </button>

            {hud.isOpenWorld && (
              <button
                className="game-skew-btn"
                onClick={() => {
                  audioManager.playUiClick(640);
                  setWorldMapOpen(true);
                }}
                style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="World Map (M)"
                aria-label="World Map"
              >
                <MapIcon size={14} color="#8CE4EC" />
              </button>
            )}

            <button
              className="game-skew-btn"
              onClick={() => {
                audioManager.playUiClick(640);
                setScreen('settings');
              }}
              style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
              title="Settings"
              aria-label="Settings"
            >
              <Settings size={14} color="#AEB7C5" />
            </button>
          </div>
        </div>
      </div>

      {/* Achievement Toast */}
      {achievementToast && (
        <div
          className="game-hud-pod"
          style={{
            position: 'absolute',
            top: 90,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '9px 18px',
            borderColor: '#D4BC91',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Trophy size={17} color="#D4BC91" />
          <div>
            <div className="font-display" style={{ fontSize: 11.5, color: '#D4BC91' }}>
              ACHIEVEMENT: {achievementToast.title.toUpperCase()}
            </div>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>+{achievementToast.rewardCredits} VC</div>
          </div>
        </div>
      )}

      {/* BOTTOM TACTICAL RACING CLUSTER (Positioned cleanly near corners so Mobile Pedals/Wheel have clean space) */}
      <div
        style={{
          position: 'absolute',
          bottom: 'clamp(10px, 1.8vw, 18px)',
          left: 'clamp(10px, 1.8vw, 20px)',
          right: 'clamp(10px, 1.8vw, 20px)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: 10,
        }}
      >
        {/* Integrity & Boost Cells (Raised slightly on touch devices via CSS if needed, or compact corner pod) */}
        <div className="game-hud-pod ec-hud-vitals" style={{ padding: '9px 13px', minWidth: 148 }}>
          {modeCfg.hasCollisions && (
            <div style={{ marginBottom: 6 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#AEB7C5' }}>
                  <Shield size={10} color={hud.integrity > 40 ? '#2DD4A8' : '#E54865'} />
                  {isMoto ? 'RIDER' : 'CHASSIS'}
                </span>
                <span className="font-display tabular-nums">{hud.integrity}%</span>
              </div>
              <div style={{ height: 4, background: 'rgba(255,255,255,0.1)' }}>
                <div style={{ width: `${hud.integrity}%`, height: '100%', background: hud.integrity > 40 ? '#2DD4A8' : '#E54865' }} />
              </div>
            </div>
          )}

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#8CE4EC' }}>
                <Flame size={10} color={hud.nitroActive ? '#D4BC91' : '#8CE4EC'} />
                NITRO
              </span>
              <span className="font-display tabular-nums">{hud.nitro}%</span>
            </div>
            <div style={{ height: 5, background: 'rgba(255,255,255,0.1)' }}>
              <div
                style={{
                  width: `${hud.nitro}%`,
                  height: '100%',
                  background: hud.nitroActive ? 'linear-gradient(90deg, #D4BC91, #F4F3EF)' : 'linear-gradient(90deg, #6387FF, #8CE4EC)',
                }}
              />
            </div>
          </div>
        </div>

        {/* Concentric Circular Tachometer & Digital Speedometer */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          {isMoto && (
            <div className="game-hud-pod" style={{ padding: '6px 10px', textAlign: 'center', minWidth: 54 }}>
              <div className="font-display" style={{ fontSize: 8.5, color: '#AEB7C5' }}>LEAN</div>
              <div className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#9271E8' }}>
                {Math.abs(hud.leanAngleDeg)}°
              </div>
            </div>
          )}

          <div
            className="game-hud-pod ec-hud-tacho"
            style={{
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <div style={{ textAlign: 'center' }}>
              <div className="font-display" style={{ fontSize: 8.5, color: '#AEB7C5', letterSpacing: '0.14em' }}>GEAR</div>
              <div
                className="font-display tabular-nums"
                style={{ fontSize: 22, fontWeight: 800, color: hud.isDrifting ? '#D4BC91' : '#8CE4EC' }}
              >
                {hud.isDrifting ? 'D' : hud.gear === 0 ? 'R' : hud.gear}
              </div>
            </div>

            <div style={{ position: 'relative', width: 108, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="108" height="108" viewBox="0 0 108 108" style={{ position: 'absolute', inset: -6, transform: 'rotate(140deg)' }}>
                {/* Outer RPM Track */}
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
                  stroke={rpmRatio > 0.85 ? '#E54865' : '#D4BC91'}
                  strokeWidth="6"
                  strokeDasharray={`${rpmCirc - rpmDash} ${2 * Math.PI * rpmR}`}
                  strokeLinecap="round"
                />
                {/* Inner Speed Arc */}
                <circle
                  cx="54"
                  cy="54"
                  r={spdR}
                  fill="none"
                  stroke="rgba(99,135,255,0.18)"
                  strokeWidth="4"
                  strokeDasharray={`${spdCirc} ${2 * Math.PI * spdR}`}
                />
                <circle
                  cx="54"
                  cy="54"
                  r={spdR}
                  fill="none"
                  stroke={hud.nitroActive ? '#D4BC91' : '#8CE4EC'}
                  strokeWidth="4"
                  strokeDasharray={`${spdCirc - spdDash} ${2 * Math.PI * spdR}`}
                />
              </svg>

              <div style={{ textAlign: 'center', lineHeight: 1, marginTop: 4 }}>
                <div
                  className="font-display tabular-nums"
                  style={{ fontSize: 25, fontWeight: 800, color: hud.nitroActive ? '#D4BC91' : '#F4F3EF' }}
                >
                  {hud.speedKmh}
                </div>
                <div className="font-display" style={{ fontSize: 8.5, letterSpacing: '0.18em', color: '#8CE4EC' }}>
                  KM/H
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
      `}</style>
    </div>
  );
};
