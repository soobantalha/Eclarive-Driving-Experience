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
    updateSettings,
    achievementToast,
    clearAchievementToast,
  } = useGameStore();

  const [visibleBannerId, setVisibleBannerId] = useState<number | null>(null);
  const [visibleMissionToastId, setVisibleMissionToastId] = useState<number | null>(null);
  const [visibleDiscoveryId, setVisibleDiscoveryId] = useState<number | null>(null);
  const [isPortraitMobile, setIsPortraitMobile] = useState(false);
  const [countdownPhase, setCountdownPhase] = useState<'3' | '2' | '1' | 'GO!' | null>(null);

  const modeCfg = getModeConfig(selectedMode);
  const hudTheme = save.settings.hudTheme ?? 'neon';

  // Race Gantry Start Lights (3-2-1-GO!) non-blocking launch sequence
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

  const cycleHudTheme = () => {
    audioManager.playUiClick(760);
    const order: ('neon' | 'sim' | 'sport')[] = ['neon', 'sim', 'sport'];
    const next = order[(order.indexOf(hudTheme) + 1) % order.length];
    updateSettings({ hudTheme: next });
  };

  // Dual Concentric Tachometer / Speedometer Math
  const rpmRatio = Math.min(1, Math.max(0.08, hud.rpmRatio));
  const speedRatio = Math.min(1, hud.speedKmh / 390);
  const rpmR = 46;
  const rpmCirc = 2 * Math.PI * rpmR * 0.72;
  const rpmDash = rpmCirc * (1 - rpmRatio);
  const spdR = 36;
  const spdCirc = 2 * Math.PI * spdR * 0.72;
  const spdDash = spdCirc * (1 - speedRatio);
  const isMoto = hud.vehicleKind === 'motorcycle';

  // Instrument colors driven by hudTheme ('neon' | 'sim' | 'sport')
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

      {/* START LIGHTS GANTRY COUNTDOWN (3-2-1-GO!) */}
      {countdownPhase && hud.distanceMeters < 85 && (
        <div
          style={{
            position: 'absolute',
            top: '21%',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 25,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <div
            className="aaa-frame"
            style={{ padding: '7px 14px', display: 'flex', gap: 9, alignItems: 'center' }}
          >
            {[0, 1, 2, 3, 4].map((idx) => {
              const isGo = countdownPhase === 'GO!';
              const litCount =
                countdownPhase === '3' ? 1 : countdownPhase === '2' ? 3 : countdownPhase === '1' ? 5 : 5;
              const isLit = idx < litCount;
              return (
                <span
                  key={idx}
                  style={{
                    width: 12,
                    height: 12,
                    borderRadius: '50%',
                    background: isGo ? '#10B981' : isLit ? '#FF2A6D' : 'rgba(255,255,255,0.12)',
                    boxShadow: isGo
                      ? '0 0 12px #10B981'
                      : isLit
                      ? '0 0 12px #FF2A6D'
                      : 'none',
                  }}
                />
              );
            })}
          </div>
          <div
            className="font-display"
            style={{
              fontSize: 'clamp(34px, 5vw, 56px)',
              fontWeight: 800,
              letterSpacing: '0.08em',
              color: countdownPhase === 'GO!' ? '#10B981' : '#FFFFFF',
              textShadow:
                countdownPhase === 'GO!'
                  ? '0 0 28px rgba(16,185,129,0.75)'
                  : '0 0 28px rgba(255,42,109,0.75)',
            }}
          >
            {countdownPhase}
          </div>
        </div>
      )}

      {/* TOP HUD BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          padding: 'clamp(8px, 1.8vw, 16px)',
          gap: 10,
        }}
      >
        {/* Top-Left: Minimap + Environment + FPS */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 6, maxWidth: 245 }}>
          {hud.isOpenWorld && <MinimapHUD onOpenMap={() => setWorldMapOpen(true)} />}

          <div
            className="aaa-frame"
            style={{ padding: '6px 12px', display: 'flex', alignItems: 'center', gap: 8 }}
          >
            <span
              style={{
                width: 8,
                height: 8,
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
              className="aaa-frame font-display tabular-nums"
              style={{ alignSelf: 'flex-start', padding: '4px 10px', fontSize: 10.5, color: hud.fps >= 50 ? '#10B981' : '#F59E0B' }}
            >
              {hud.fps} FPS
            </div>
          )}
        </div>

        {/* Top-Center: Tactical Objective Rail + Near-Miss Callout + Landscape Button */}
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, flex: 1, maxWidth: 380 }}>
          {(hud.activeLevel || hud.activeMission) && (
            <div className="aaa-frame" style={{ width: '100%', padding: '7px 14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#F59E0B', marginBottom: 4 }}>
                <span className="font-display" style={{ letterSpacing: '0.14em' }}>
                  {hud.activeLevel
                    ? `STAGE ${String(hud.activeLevel.id).padStart(2, '0')} • ${hud.activeLevel.title.toUpperCase()}`
                    : hud.activeMission!.title.toUpperCase()}
                </span>
                <span className="font-display tabular-nums" style={{ color: '#00E5FF' }}>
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
              className="aaa-frame"
              style={{
                padding: '5px 16px',
                borderColor: hud.timeRemaining <= 12 ? '#FF2A6D' : 'rgba(245,158,11,0.45)',
              }}
            >
              <span className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: hud.timeRemaining <= 12 ? '#FF2A6D' : '#F59E0B' }}>
                {hud.timeRemaining}s
              </span>
            </div>
          )}

          {hud.lowSpeedWarningTimer !== null && (
            <div className="aaa-frame-crimson" style={{ padding: '6px 14px' }}>
              <div className="font-display" style={{ fontSize: 12, color: '#FF9BB8' }}>
                STAY ABOVE 160 KM/H ({hud.lowSpeedWarningTimer}s)
              </div>
            </div>
          )}

          {hud.nearMissBanner && visibleBannerId === hud.nearMissBanner.id && (
            <div
              key={hud.nearMissBanner.id}
              className="near-miss-pop aaa-btn-crimson"
              style={{ padding: '6px 18px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <Zap size={13} fill="#ffffff" />
              OVERTAKE +{hud.nearMissBanner.points}
              {hud.nearMissBanner.combo > 1 && <span> ×{hud.nearMissBanner.combo}</span>}
            </div>
          )}

          {hud.discoveryBanner && visibleDiscoveryId === hud.discoveryBanner.id && (
            <div className="aaa-frame" style={{ padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <Compass size={14} color="#F59E0B" />
              <span className="font-display" style={{ fontSize: 11.5 }}>{hud.discoveryBanner.name}</span>
            </div>
          )}

          {hud.missionCompletedToast && visibleMissionToastId === hud.missionCompletedToast.id && (
            <div className="aaa-frame" style={{ padding: '6px 14px', display: 'flex', alignItems: 'center', gap: 7, borderColor: '#F59E0B' }}>
              <Sparkles size={13} color="#F59E0B" />
              <span className="font-display" style={{ fontSize: 11.5 }}>
                {hud.missionCompletedToast.title.toUpperCase()} (+{hud.missionCompletedToast.rewardVc} VC)
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Telemetry Readout + Action Buttons */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 7 }}>
          <div className="aaa-frame" style={{ padding: '7px 14px', textAlign: 'right', minWidth: 132 }}>
            <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#F59E0B', lineHeight: 1.05 }}>
              {hud.score.toLocaleString()}
            </div>
            <div style={{ fontSize: 10.5, color: '#AEB7C5', marginTop: 3 }}>
              <strong className="tabular-nums" style={{ color: '#F4F3EF' }}>{hud.distanceMeters.toLocaleString()}m</strong> • PASS{' '}
              <strong className="tabular-nums" style={{ color: '#00E5FF' }}>{hud.nearMissCount}</strong>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 5, pointerEvents: 'auto' }}>
            <button
              className="aaa-btn-crimson"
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
              className="aaa-btn-cyan"
              onClick={() => {
                audioManager.playUiClick(740);
                onCycleCamera();
              }}
              style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 10 }}
              title="Change Camera (C)"
              aria-label="Change Camera"
            >
              <Camera size={13} color="#00E5FF" />
              <span>{hud.cameraLabel.split(' ')[0].toUpperCase()}</span>
            </button>

            <button
              className="aaa-btn-cyan"
              onClick={cycleHudTheme}
              style={{ padding: '6px 10px', display: 'flex', alignItems: 'center', gap: 4, fontSize: 9.5 }}
              title="Cycle HUD Instrument Style"
              aria-label="Cycle HUD Style"
            >
              <Gauge size={12} color="#F59E0B" />
              <span>{hudTheme.toUpperCase()}</span>
            </button>

            {hud.isOpenWorld && (
              <button
                className="aaa-btn-cyan"
                onClick={() => {
                  audioManager.playUiClick(640);
                  setWorldMapOpen(true);
                }}
                style={{ padding: '7px 10px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                title="World Map (M)"
                aria-label="World Map"
              >
                <MapIcon size={14} color="#00E5FF" />
              </button>
            )}

            <button
              className="aaa-btn-cyan"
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
          className="aaa-frame"
          style={{
            position: 'absolute',
            top: 90,
            left: '50%',
            transform: 'translateX(-50%)',
            padding: '9px 18px',
            borderColor: '#F59E0B',
            display: 'flex',
            alignItems: 'center',
            gap: 10,
          }}
        >
          <Trophy size={17} color="#F59E0B" />
          <div>
            <div className="font-display" style={{ fontSize: 11.5, color: '#F59E0B' }}>
              ACHIEVEMENT: {achievementToast.title.toUpperCase()}
            </div>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>+{achievementToast.rewardCredits} VC</div>
          </div>
        </div>
      )}

      {/* BOTTOM TACTICAL INSTRUMENT CLUSTER */}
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
        {/* Left Pod: Chassis & Nitro Telemetry */}
        <div className="aaa-frame ec-hud-vitals" style={{ padding: '9px 14px', minWidth: 152 }}>
          {modeCfg.hasCollisions && (
            <div style={{ marginBottom: 7 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, marginBottom: 3 }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 4, color: '#00E5FF' }}>
                <Flame size={10} color={hud.nitroActive ? '#F59E0B' : '#00E5FF'} />
                NITRO
              </span>
              <span className="font-display tabular-nums">{hud.nitro}%</span>
            </div>
            <div style={{ height: 5, background: 'rgba(255,255,255,0.1)' }}>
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

        {/* Right Pod: Dual Circular Speedo & RPM Tach + Shift LEDs + Gear + Motorcycle Lean */}
        <div style={{ display: 'flex', alignItems: 'flex-end', gap: 8 }}>
          {isMoto && (
            <div className="aaa-frame" style={{ padding: '6px 10px', textAlign: 'center', minWidth: 54 }}>
              <div className="font-display" style={{ fontSize: 8.5, color: '#AEB7C5' }}>LEAN</div>
              <div className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#FF2A6D' }}>
                {Math.abs(hud.leanAngleDeg)}°
              </div>
            </div>
          )}

          <div
            className="aaa-frame ec-hud-tacho"
            style={{
              padding: '8px 14px',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
            }}
          >
            {/* Shift LED Array (Sport / Sim / Neon style) */}
            <div style={{ display: 'flex', gap: 3, justifyContent: 'center' }}>
              {[0.25, 0.4, 0.55, 0.7, 0.82, 0.92].map((thresh, idx) => {
                const active = rpmRatio >= thresh;
                const col = idx >= 4 ? '#FF2A6D' : idx >= 2 ? '#F59E0B' : '#00E5FF';
                return (
                  <span
                    key={thresh}
                    style={{
                      width: 14,
                      height: 3.5,
                      background: active ? col : 'rgba(255,255,255,0.12)',
                      boxShadow: active ? `0 0 6px ${col}` : 'none',
                    }}
                  />
                );
              })}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <div style={{ textAlign: 'center' }}>
                <div className="font-display" style={{ fontSize: 8.5, color: '#AEB7C5', letterSpacing: '0.14em' }}>GEAR</div>
                <div
                  className="font-display tabular-nums"
                  style={{ fontSize: 24, fontWeight: 800, color: hud.isDrifting ? '#F59E0B' : '#00E5FF' }}
                >
                  {hud.isDrifting ? 'D' : hud.gear === 0 ? 'R' : hud.gear}
                </div>
              </div>

              <div style={{ position: 'relative', width: 108, height: 96, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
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
                    style={{ fontSize: 26, fontWeight: 800, color: hud.nitroActive ? '#F59E0B' : '#FFFFFF' }}
                  >
                    {hud.speedKmh}
                  </div>
                  <div className="font-display" style={{ fontSize: 8.5, letterSpacing: '0.18em', color: spdColor }}>
                    KM/H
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
      `}</style>
    </div>
  );
};
