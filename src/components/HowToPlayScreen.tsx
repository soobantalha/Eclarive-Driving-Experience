import React from 'react';
import { ArrowLeft, Flame, Gamepad2, Smartphone, Zap } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';

export const HowToPlayScreen: React.FC = () => {
  const setScreen = useGameStore((s) => s.setScreen);
  const { t } = useTranslation();

  const back = () => {
    audioManager.playUiClick(650);
    setScreen('menu');
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        background: 'rgba(6, 9, 15, 0.88)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(16px, 3vw, 32px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <button
          className="btn-secondary"
          onClick={back}
          style={{ padding: '10px 16px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <ArrowLeft size={18} />
          {t.game.back}
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
          {t.game.howToPlay}
        </h2>
        <div style={{ width: 88 }} />
      </div>

      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 16,
          alignContent: 'start',
        }}
      >
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#00e5ff', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Gamepad2 size={18} />
            DESKTOP CONTROLS
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, fontSize: 13 }}>
            {[
              ['W / ↑', 'Accelerate'],
              ['S / ↓', 'Brake / Slow Down'],
              ['A / D or ← / →', 'Steer Left & Right'],
              ['SPACE', 'Handbrake Drift'],
              ['SHIFT or N', 'Activate Nitro Boost'],
              ['C', 'Switch Camera View (Cockpit / Chase / Close / Hood / Cinematic)'],
              ['ESC or P', 'Pause Game'],
            ].map(([k, v]) => (
              <div key={k} style={{ display: 'flex', justifyContent: 'space-between', padding: '7px 10px', borderRadius: 8, background: 'rgba(255,255,255,0.04)' }}>
                <kbd className="font-display" style={{ color: '#D4BC91', fontSize: 12 }}>{k}</kbd>
                <span style={{ color: '#AEB7C5' }}>{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#8CE4EC', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Smartphone size={18} />
            MOBILE & GAMEPAD CONTROLS
          </h3>
          <p style={{ fontSize: 13, color: '#AEB7C5', lineHeight: 1.55, marginTop: 0 }}>
            ÉCLARIVE adapts cleanly to portrait and landscape touch devices with ergonomic Steering Pads, Brake, Boost, and Drive triggers, plus optional Tilt Steering and Gamepad support.
          </p>
        </div>

        <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#D4BC91', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Zap size={18} />
            OVERTAKES & CAREER MEDALS
          </h3>
          <p style={{ fontSize: 13, color: '#AEB7C5', lineHeight: 1.55, marginTop: 0 }}>
            Weave close past moving cars and motorcycles at speed to stack Near-Miss combos, recharge Reserve Boost, and claim Bronze, Silver, and Gold medals across 25 Career Levels.
          </p>
        </div>

        <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#6387FF', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Flame size={18} />
            19 CARS & MOTORCYCLES
          </h3>
          <p style={{ fontSize: 13, color: '#AEB7C5', lineHeight: 1.55, marginTop: 0 }}>
            Visit the 3D Architectural Showroom to customize paint, rim styles, and 5 tuning stages across 12 automobiles and 7 motorcycles—from the Audi R8 V10 GT and Chronos Zero hypercar to the Zenith RR 1000 superbike.
          </p>
        </div>
      </div>
    </div>
  );
};
