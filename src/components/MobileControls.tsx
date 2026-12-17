import React, { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Flame, Maximize2, RotateCw, ShieldAlert } from 'lucide-react';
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
            className="aaa-btn-cyan"
            onClick={cycleScheme}
            style={{ padding: '5px 11px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <RotateCw size={11} color="#00E5FF" />
            STEER: {controlScheme.toUpperCase()}
          </button>

          <button
            className="aaa-btn-cyan"
            onClick={handleLandscapeTap}
            style={{ padding: '5px 11px', fontSize: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          >
            <Maximize2 size={11} color="#FF2A6D" />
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
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                className="aaa-btn-cyan"
                style={{ width: 68, height: 68, display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}
                onPointerDown={() => {
                  vibe(8);
                  onTouchInput({ left: true });
                }}
                onPointerUp={() => onTouchInput({ left: false })}
                onPointerLeave={() => onTouchInput({ left: false })}
                onPointerCancel={() => onTouchInput({ left: false })}
                aria-label="Steer Left"
              >
                <ArrowLeft size={28} />
              </button>
              <button
                className="aaa-btn-cyan"
                style={{ width: 68, height: 68, display: 'flex', alignItems: 'center', justifyContent: 'center', touchAction: 'none' }}
                onPointerDown={() => {
                  vibe(8);
                  onTouchInput({ right: true });
                }}
                onPointerUp={() => onTouchInput({ right: false })}
                onPointerLeave={() => onTouchInput({ right: false })}
                onPointerCancel={() => onTouchInput({ right: false })}
                aria-label="Steer Right"
              >
                <ArrowRight size={28} />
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

        {/* RIGHT: Handbrake, Nitro Boost, Steel Brake Pedal, Tall Steel Accelerator Pedal */}
        <div style={{ display: 'flex', gap: 9, alignItems: 'flex-end', pointerEvents: 'auto' }}>
          {/* Nitro + Drift Stack */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
            <button
              className="aaa-btn-crimson"
              style={{
                width: isShortLandscape ? 54 : 58,
                height: isShortLandscape ? 42 : 48,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                touchAction: 'none',
                transform: nitroPressed ? 'scale(0.93)' : undefined,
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
              <Flame size={19} color="#ffffff" fill="#ffffff" />
              <span style={{ fontSize: 8.5, fontWeight: 800 }}>NITRO</span>
            </button>

            <button
              className="aaa-btn-cyan"
              style={{
                width: isShortLandscape ? 54 : 58,
                height: isShortLandscape ? 34 : 40,
                fontSize: 9,
                borderColor: driftPressed ? '#F59E0B' : 'rgba(140,228,236,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 3,
                touchAction: 'none',
              }}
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
              <ShieldAlert size={11} color="#F59E0B" />
              DRIFT
            </button>
          </div>

          {/* Perforated Steel Brake Pedal */}
          <button
            className={`pedal-metal font-display ${brakePressed ? 'is-pressed' : ''}`}
            style={{
              width: isShortLandscape ? 60 : 66,
              height: isShortLandscape ? 54 : 62,
              borderRadius: 10,
              borderColor: brakePressed ? '#E54865' : 'rgba(229, 72, 101, 0.7)',
              color: '#080A0F',
              fontSize: 10.5,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              paddingBottom: 6,
              cursor: 'pointer',
              touchAction: 'none',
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
            BRAKE
          </button>

          {/* Tall Perforated Steel Accelerator Pedal */}
          <button
            className={`pedal-metal font-display ${gasPressed ? 'is-pressed' : ''}`}
            style={{
              width: isShortLandscape ? 54 : 58,
              height: isShortLandscape ? 86 : 106,
              borderRadius: 12,
              borderColor: gasPressed ? '#D4BC91' : 'rgba(140, 228, 236, 0.75)',
              color: '#080A0F',
              fontSize: 11,
              fontWeight: 800,
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'center',
              paddingBottom: 8,
              cursor: 'pointer',
              touchAction: 'none',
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
