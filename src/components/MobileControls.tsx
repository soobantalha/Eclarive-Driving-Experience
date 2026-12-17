import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Maximize2, RotateCw, ShieldAlert, Zap } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ControlInput } from '../engine/VehiclePhysics';
import { useGameStore } from '../state/useGameStore';
import { enterLandscapeFullscreen } from '../utils/mobileOrientation';

interface MobileControlsProps {
  onTouchInput: (partial: Partial<ControlInput>) => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({ onTouchInput }) => {
  const { save, updateSettings, setOrientationModal } = useGameStore();
  const touchMode = save.settings.touchControls;
  const controlScheme = save.settings.mobileControlMode ?? (save.settings.tiltSteering ? 'tilt' : 'wheel');
  const controlScale = save.settings.controlScale ?? 1.0;
  const controlOpacity = save.settings.controlOpacity ?? 0.92;
  const vibrationOn = save.settings.vibrationEnabled ?? true;

  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [isShortLandscape, setIsShortLandscape] = useState(false);
  const [wheelAngleDeg, setWheelAngleDeg] = useState(0);
  const [gasPressed, setGasPressed] = useState(false);
  const [brakePressed, setBrakePressed] = useState(false);
  const [nitroPressed, setNitroPressed] = useState(false);
  const [driftPressed, setDriftPressed] = useState(false);
  const [leftPressed, setLeftPressed] = useState(false);
  const [rightPressed, setRightPressed] = useState(false);

  const wheelOriginX = useRef<number | null>(null);

  useEffect(() => {
    const check = () => {
      const coarse =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(pointer: coarse)').matches;
      const hasTouch =
        coarse ||
        (('ontouchstart' in window || navigator.maxTouchPoints > 0) &&
          window.innerWidth <= 1024);
      setIsTouchDevice(hasTouch);
      setIsShortLandscape(window.innerHeight <= 460 && window.innerWidth > window.innerHeight);
    };
    check();
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  const visible = touchMode === 'on' || (touchMode === 'auto' && isTouchDevice);
  if (!visible) return null;

  const vibe = (ms = 10) => {
    if (!vibrationOn) return;
    try {
      if (navigator.vibrate) navigator.vibrate(ms);
    } catch {}
  };

  const handleLandscapeTap = async () => {
    audioManager.playUiClick(700);
    const res = await enterLandscapeFullscreen();
    if (!res.locked && !res.fullscreen) {
      setOrientationModal(
        true,
        res.isLandscapeNow
          ? 'Browser-enforced fullscreen lock is unavailable here, so landscape mode is driven by your device orientation.'
          : 'This browser does not allow JavaScript forced screen rotation. Rotate your device horizontally for full-width gameplay.'
      );
    }
  };

  const handleWheelStart = (e: React.PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const rect = e.currentTarget.getBoundingClientRect();
    wheelOriginX.current = rect.left + rect.width / 2;
    updateWheelFromClientX(e.clientX);
    vibe(8);
  };

  const updateWheelFromClientX = (clientX: number) => {
    if (wheelOriginX.current === null) return;
    const dx = clientX - wheelOriginX.current;
    const maxRange = 64;
    const norm = Math.max(-1, Math.min(1, dx / maxRange));
    setWheelAngleDeg(norm * 115);
    onTouchInput({ analogSteer: norm, left: false, right: false });
  };

  const handleWheelEnd = () => {
    wheelOriginX.current = null;
    setWheelAngleDeg(0);
    onTouchInput({ analogSteer: 0, left: false, right: false });
  };

  const cycleScheme = () => {
    audioManager.playUiClick(700);
    const order: ('wheel' | 'arrows' | 'tilt')[] = ['wheel', 'arrows', 'tilt'];
    const next = order[(order.indexOf(controlScheme) + 1) % order.length];
    updateSettings({
      mobileControlMode: next,
      tiltSteering: next === 'tilt',
    });
    onTouchInput({ analogSteer: 0, left: false, right: false });
  };

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      style={{
        position: 'fixed',
        left: 'max(10px, env(safe-area-inset-left, 10px))',
        right: 'max(10px, env(safe-area-inset-right, 10px))',
        bottom: 'max(8px, env(safe-area-inset-bottom, 8px))',
        zIndex: 19,
        display: 'flex',
        flexDirection: 'column',
        gap: 6,
        opacity: controlOpacity,
        pointerEvents: 'none',
        userSelect: 'none',
        WebkitUserSelect: 'none',
        WebkitTouchCallout: 'none',
      }}
    >
      {/* Top Micro Switcher Strip: Steering Mode + Landscape Fullscreen */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', gap: 6, pointerEvents: 'auto' }}>
          <button
            type="button"
            className="aaa-btn-slate"
            onClick={cycleScheme}
            style={{
              padding: '5px 11px',
              fontSize: 10,
              borderRadius: 999,
              borderColor: 'rgba(140,228,236,0.34)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <RotateCw size={11} color="#8CE4EC" />
            STEER: {controlScheme.toUpperCase()}
          </button>

          <button
            type="button"
            className="aaa-btn-slate"
            onClick={handleLandscapeTap}
            style={{
              padding: '5px 11px',
              fontSize: 10,
              borderRadius: 999,
              borderColor: 'rgba(212,188,145,0.42)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Maximize2 size={11} color="#D4BC91" />
            LANDSCAPE
          </button>
        </div>
      </div>

      {/* Main Left Steering + Right Pedals & Boost Row */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          transform: controlScale !== 1 ? `scale(${controlScale})` : undefined,
          transformOrigin: 'bottom center',
        }}
      >
        {/* LEFT: Rotary Steering Wheel, Split Arrows, or Gyro Indicator */}
        <div style={{ pointerEvents: 'auto' }}>
          {controlScheme === 'wheel' && (
            <div
              onPointerDown={handleWheelStart}
              onPointerMove={(e) => {
                if (wheelOriginX.current !== null) updateWheelFromClientX(e.clientX);
              }}
              onPointerUp={handleWheelEnd}
              onPointerCancel={handleWheelEnd}
              aria-label="Analog Racing Steering Wheel"
              style={{
                width: isShortLandscape ? 94 : 118,
                height: isShortLandscape ? 94 : 118,
                borderRadius: '50%',
                background: 'radial-gradient(circle, rgba(17,21,29,0.55) 40%, rgba(8,10,15,0.85) 100%)',
                border: '2px solid rgba(212, 188, 145, 0.35)',
                boxShadow: '0 10px 28px rgba(0,0,0,0.65)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                touchAction: 'none',
                userSelect: 'none',
              }}
            >
              {/* Rotating Racing Steering Wheel SVG */}
              <svg
                width={isShortLandscape ? 82 : 102}
                height={isShortLandscape ? 82 : 102}
                viewBox="0 0 100 100"
                style={{
                  transform: `rotate(${wheelAngleDeg}deg)`,
                  transition: wheelOriginX.current !== null ? 'none' : 'transform 0.14s ease-out',
                }}
              >
                <circle cx="50" cy="50" r="41" fill="none" stroke="#AEB7C5" strokeWidth="8.5" />
                <circle cx="50" cy="50" r="41" fill="none" stroke="#181D27" strokeWidth="5.5" strokeDasharray="34 6" />
                {/* Champagne 12-o'clock center stripe */}
                <rect x="46.5" y="5" width="7" height="9" rx="2" fill="#D4BC91" />
                {/* 3 Spokes */}
                <rect x="12" y="46" width="76" height="8" rx="3" fill="#2A3242" />
                <rect x="46" y="50" width="8" height="39" rx="3" fill="#2A3242" />
                {/* Center Horn Hub */}
                <circle cx="50" cy="50" r="14" fill="#11151D" stroke="#D4BC91" strokeWidth="2.5" />
                <path d="M50 42 L55 54 L50 51.5 L45 54 Z" fill="#8CE4EC" />
              </svg>
            </div>
          )}

          {controlScheme === 'arrows' && (
            <div style={{ display: 'flex', gap: isShortLandscape ? 12 : 14, alignItems: 'center' }}>
              <button
                type="button"
                style={{
                  width: isShortLandscape ? 66 : 74,
                  height: isShortLandscape ? 66 : 74,
                  borderRadius: '50%',
                  background: leftPressed
                    ? 'radial-gradient(circle, rgba(212,188,145,0.42), rgba(14,19,32,0.92))'
                    : 'radial-gradient(circle, rgba(22,30,48,0.78), rgba(7,10,18,0.92))',
                  border: leftPressed ? '2px solid #F6E2BC' : '1.5px solid rgba(212,188,145,0.52)',
                  boxShadow: leftPressed
                    ? '0 0 24px rgba(212,188,145,0.55), inset 0 1px 0 rgba(255,255,255,0.35)'
                    : '0 8px 24px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.18)',
                  color: '#F4F3EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  touchAction: 'none',
                  transform: leftPressed ? 'scale(0.92)' : 'scale(1)',
                  transition: 'transform 0.08s ease, box-shadow 0.12s ease',
                }}
                onPointerDown={() => {
                  vibe(8);
                  setLeftPressed(true);
                  onTouchInput({ left: true });
                }}
                onPointerUp={() => {
                  setLeftPressed(false);
                  onTouchInput({ left: false });
                }}
                onPointerLeave={() => {
                  setLeftPressed(false);
                  onTouchInput({ left: false });
                }}
                onPointerCancel={() => {
                  setLeftPressed(false);
                  onTouchInput({ left: false });
                }}
                aria-label="Steer Left"
              >
                <ArrowLeft size={28} color={leftPressed ? '#F6E2BC' : '#E2E8F0'} />
              </button>
              <button
                type="button"
                style={{
                  width: isShortLandscape ? 66 : 74,
                  height: isShortLandscape ? 66 : 74,
                  borderRadius: '50%',
                  background: rightPressed
                    ? 'radial-gradient(circle, rgba(212,188,145,0.42), rgba(14,19,32,0.92))'
                    : 'radial-gradient(circle, rgba(22,30,48,0.78), rgba(7,10,18,0.92))',
                  border: rightPressed ? '2px solid #F6E2BC' : '1.5px solid rgba(212,188,145,0.52)',
                  boxShadow: rightPressed
                    ? '0 0 24px rgba(212,188,145,0.55), inset 0 1px 0 rgba(255,255,255,0.35)'
                    : '0 8px 24px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.18)',
                  color: '#F4F3EF',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'pointer',
                  touchAction: 'none',
                  transform: rightPressed ? 'scale(0.92)' : 'scale(1)',
                  transition: 'transform 0.08s ease, box-shadow 0.12s ease',
                }}
                onPointerDown={() => {
                  vibe(8);
                  setRightPressed(true);
                  onTouchInput({ right: true });
                }}
                onPointerUp={() => {
                  setRightPressed(false);
                  onTouchInput({ right: false });
                }}
                onPointerLeave={() => {
                  setRightPressed(false);
                  onTouchInput({ right: false });
                }}
                onPointerCancel={() => {
                  setRightPressed(false);
                  onTouchInput({ right: false });
                }}
                aria-label="Steer Right"
              >
                <ArrowRight size={28} color={rightPressed ? '#F6E2BC' : '#E2E8F0'} />
              </button>
            </div>
          )}

          {controlScheme === 'tilt' && (
            <div
              className="aaa-frame font-display"
              style={{ padding: '10px 14px', fontSize: 11, color: '#00E5FF' }}
            >
              GYRO TILT STEERING ACTIVE
            </div>
          )}
        </div>

        {/* RIGHT: Circular Luminous Nitro Orb + Drift + Contoured Dark-Titanium Pedals */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'flex-end', pointerEvents: 'auto' }}>
          {/* Nitro Orb + Drift Stack */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 7 }}>
            <button
              type="button"
              style={{
                width: isShortLandscape ? 54 : 60,
                height: isShortLandscape ? 54 : 60,
                borderRadius: '50%',
                background: nitroPressed
                  ? 'radial-gradient(circle, #F59E0B, #B45309)'
                  : 'radial-gradient(circle, rgba(245,158,11,0.34), rgba(14,19,32,0.92))',
                border: '2px solid rgba(245,158,11,0.85)',
                boxShadow: nitroPressed
                  ? '0 0 28px rgba(245,158,11,0.85)'
                  : '0 6px 20px rgba(245,158,11,0.32), inset 0 1px 0 rgba(255,255,255,0.28)',
                color: '#F4F3EF',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                touchAction: 'none',
                transform: nitroPressed ? 'scale(0.92)' : 'scale(1)',
                transition: 'transform 0.08s ease',
              }}
              onPointerDown={() => {
                vibe(14);
                setNitroPressed(true);
                onTouchInput({ nitro: true, accelerate: true });
              }}
              onPointerUp={() => {
                setNitroPressed(false);
                onTouchInput({ nitro: false, accelerate: false });
              }}
              onPointerLeave={() => {
                setNitroPressed(false);
                onTouchInput({ nitro: false, accelerate: false });
              }}
              onPointerCancel={() => {
                setNitroPressed(false);
                onTouchInput({ nitro: false, accelerate: false });
              }}
              aria-label="Nitro Boost"
            >
              <Zap size={20} color="#FDE68A" fill="#FDE68A" />
              <span className="font-display" style={{ fontSize: 8.5, fontWeight: 800, color: '#FEF3C7', marginTop: 1 }}>
                NITRO
              </span>
            </button>

            <button
              type="button"
              style={{
                width: isShortLandscape ? 54 : 60,
                height: isShortLandscape ? 32 : 36,
                borderRadius: 999,
                background: driftPressed ? 'rgba(140,228,236,0.28)' : 'rgba(12, 16, 28, 0.85)',
                border: driftPressed ? '1.5px solid #8CE4EC' : '1px solid rgba(140,228,236,0.38)',
                color: '#F4F3EF',
                fontSize: 9,
                fontWeight: 800,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                cursor: 'pointer',
                touchAction: 'none',
              }}
              className="font-display"
              onPointerDown={() => {
                vibe(10);
                setDriftPressed(true);
                onTouchInput({ handbrake: true });
              }}
              onPointerUp={() => {
                setDriftPressed(false);
                onTouchInput({ handbrake: false });
              }}
              onPointerLeave={() => {
                setDriftPressed(false);
                onTouchInput({ handbrake: false });
              }}
              onPointerCancel={() => {
                setDriftPressed(false);
                onTouchInput({ handbrake: false });
              }}
              aria-label="Handbrake Drift"
            >
              <ShieldAlert size={11} color="#8CE4EC" />
              DRIFT
            </button>
          </div>

          {/* Contoured Obsidian-Steel Brake Pedal */}
          <button
            type="button"
            className="font-display"
            style={{
              width: isShortLandscape ? 58 : 66,
              height: isShortLandscape ? 56 : 64,
              borderRadius: 12,
              background: brakePressed
                ? 'linear-gradient(180deg, rgba(229,72,101,0.5), rgba(20,14,22,0.94))'
                : 'linear-gradient(180deg, rgba(32,38,52,0.88), rgba(10,13,22,0.95))',
              border: brakePressed ? '2px solid #FF4D79' : '1.5px solid rgba(229, 72, 101, 0.72)',
              boxShadow: brakePressed
                ? '0 0 20px rgba(229,72,101,0.5)'
                : '0 8px 20px rgba(0,0,0,0.6), inset 0 2px 0 rgba(255,255,255,0.16)',
              color: '#F4F3EF',
              fontSize: 10,
              fontWeight: 800,
              letterSpacing: '0.08em',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '8px 4px',
              cursor: 'pointer',
              touchAction: 'none',
              transform: brakePressed ? 'scale(0.94)' : 'scale(1)',
            }}
            onPointerDown={() => {
              vibe(12);
              setBrakePressed(true);
              onTouchInput({ brake: true });
            }}
            onPointerUp={() => {
              setBrakePressed(false);
              onTouchInput({ brake: false });
            }}
            onPointerLeave={() => {
              setBrakePressed(false);
              onTouchInput({ brake: false });
            }}
            onPointerCancel={() => {
              setBrakePressed(false);
              onTouchInput({ brake: false });
            }}
          >
            <span style={{ width: '65%', height: 3, borderRadius: 99, background: '#FF4D79' }} />
            <span>BRAKE</span>
          </button>

          {/* Tall Contoured Champagne-Gold Accelerator Pedal */}
          <button
            type="button"
            className="font-display"
            style={{
              width: isShortLandscape ? 54 : 60,
              height: isShortLandscape ? 88 : 108,
              borderRadius: 14,
              background: gasPressed
                ? 'linear-gradient(180deg, rgba(212,188,145,0.48), rgba(14,19,30,0.96))'
                : 'linear-gradient(180deg, rgba(36,44,62,0.88), rgba(9,12,20,0.96))',
              border: gasPressed ? '2px solid #F6E2BC' : '1.5px solid rgba(212, 188, 145, 0.78)',
              boxShadow: gasPressed
                ? '0 0 24px rgba(212,188,145,0.52)'
                : '0 8px 22px rgba(0,0,0,0.65), inset 0 2px 0 rgba(255,255,255,0.2)',
              color: '#F4F3EF',
              fontSize: 10.5,
              fontWeight: 800,
              letterSpacing: '0.08em',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'space-between',
              padding: '10px 4px',
              cursor: 'pointer',
              touchAction: 'none',
              transform: gasPressed ? 'scale(0.95)' : 'scale(1)',
            }}
            onPointerDown={() => {
              vibe(10);
              setGasPressed(true);
              onTouchInput({ accelerate: true });
            }}
            onPointerUp={() => {
              setGasPressed(false);
              onTouchInput({ accelerate: false });
            }}
            onPointerLeave={() => {
              setGasPressed(false);
              onTouchInput({ accelerate: false });
            }}
            onPointerCancel={() => {
              setGasPressed(false);
              onTouchInput({ accelerate: false });
            }}
          >
            GAS
          </button>
        </div>
      </div>
    </div>
  );
};
