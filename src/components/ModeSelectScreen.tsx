import React from 'react';
import {
  ArrowLeft,
  Flag,
  Gauge,
  Globe,
  Infinity as InfinityIcon,
  Moon,
  Play,
  Sparkles,
  Timer,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../data/environments';
import { GAME_MODES } from '../data/modes';
import { useGameStore } from '../state/useGameStore';
import { EnvironmentId, TimeOfDaySetting, WeatherType } from '../types/game';

const MODE_VISUALS: Record<
  string,
  { icon: React.ReactNode; grad: string; stripe: string }
> = {
  career: {
    icon: <Flag size={34} color="#D4BC91" />,
    grad: 'linear-gradient(175deg, rgba(212,188,145,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#D4BC91',
  },
  endless: {
    icon: <InfinityIcon size={34} color="#6387FF" />,
    grad: 'linear-gradient(175deg, rgba(99,135,255,0.25) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#6387FF',
  },
  open_world: {
    icon: <Globe size={34} color="#8CE4EC" />,
    grad: 'linear-gradient(175deg, rgba(140,228,236,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#8CE4EC',
  },
  time_attack: {
    icon: <Timer size={34} color="#F5B700" />,
    grad: 'linear-gradient(175deg, rgba(245,183,0,0.2) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#F5B700',
  },
  high_speed: {
    icon: <Gauge size={34} color="#E54865" />,
    grad: 'linear-gradient(175deg, rgba(229,72,101,0.24) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#E54865',
  },
  zen: {
    icon: <Sparkles size={34} color="#2DD4A8" />,
    grad: 'linear-gradient(175deg, rgba(45,212,168,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#2DD4A8',
  },
  night_drive: {
    icon: <Moon size={34} color="#9271E8" />,
    grad: 'linear-gradient(175deg, rgba(146,113,232,0.25) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#9271E8',
  },
};

export const ModeSelectScreen: React.FC = () => {
  const { selectedMode, setSelectedMode, save, updateSettings, setScreen, startGame } =
    useGameStore();

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        background: 'rgba(8, 10, 15, 0.94)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px, 2.5vw, 28px)',
        gap: 14,
      }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <button
          className="game-skew-btn"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '9px 18px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 7 }}
        >
          <ArrowLeft size={15} />
          MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, color: '#D4BC91', letterSpacing: '0.22em' }}>
            SELECT DISCIPLINE
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
            MODE SELECTION
          </h2>
        </div>

        <button
          className="game-skew-btn-gold"
          onClick={() =>
            click(() => {
              if (selectedMode === 'career') setScreen('career');
              else startGame(selectedMode);
            }, 780)
          }
          style={{ padding: '10px 24px', fontSize: 13, display: 'flex', alignItems: 'center', gap: 7 }}
        >
          <Play size={14} fill="#080A0F" />
          SELECT
        </button>
      </div>

      {/* Vertical Slanted-Banner Mode Showcase Strip */}
      <div
        className="custom-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'flex',
          gap: 12,
          overflowX: 'auto',
          overflowY: 'hidden',
          paddingBottom: 6,
          alignItems: 'stretch',
        }}
      >
        {GAME_MODES.map((m) => {
          const active = selectedMode === m.id;
          const vis = MODE_VISUALS[m.id] ?? MODE_VISUALS.endless;
          const bestDist = save.modeBestDistance[m.id] ?? 0;

          return (
            <div
              key={m.id}
              onClick={() =>
                click(() => {
                  setSelectedMode(m.id);
                  analyticsClient.trackEvent('game_mode_selected', { mode: m.id });
                })
              }
              className="game-chamfer game-carbon-pattern"
              style={{
                minWidth: 215,
                flex: '1 1 215px',
                cursor: 'pointer',
                background: vis.grad,
                border: active ? `2px solid ${vis.stripe}` : '1px solid rgba(174,183,197,0.16)',
                boxShadow: active ? `0 0 28px ${vis.stripe}33` : '0 14px 32px rgba(0,0,0,0.5)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                transition: 'transform 0.18s ease, border-color 0.18s ease',
                transform: active ? 'translateY(-3px)' : 'none',
              }}
            >
              <div>
                {/* Slanted Color Banner Top */}
                <div
                  style={{
                    background: vis.stripe,
                    color: '#080A0F',
                    padding: '10px 14px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <span className="font-display" style={{ fontSize: 13, fontWeight: 800, letterSpacing: '0.06em' }}>
                    {m.name}
                  </span>
                  <span className="font-display" style={{ fontSize: 11, fontWeight: 800 }}>
                    {m.scoreMultiplier}X
                  </span>
                </div>

                {/* Emblem + Description */}
                <div style={{ padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <div
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 12,
                      background: 'rgba(8, 10, 15, 0.65)',
                      border: `1px solid ${vis.stripe}55`,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    {vis.icon}
                  </div>
                  <div style={{ fontSize: 12, color: vis.stripe, fontWeight: 700 }}>{m.tagline}</div>
                  <p style={{ margin: 0, fontSize: 12, color: '#AEB7C5', lineHeight: 1.5 }}>{m.description}</p>
                </div>
              </div>

              <div style={{ padding: '12px 16px', background: 'rgba(8, 10, 15, 0.72)', borderTop: '1px solid rgba(174,183,197,0.1)' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#AEB7C5', marginBottom: 8 }}>
                  <span>BEST RUN</span>
                  <strong className="font-display tabular-nums" style={{ color: '#F4F3EF' }}>
                    {bestDist.toLocaleString()} M
                  </strong>
                </div>
                <button
                  className={active ? 'game-skew-btn-gold' : 'game-skew-btn'}
                  onClick={(e) => {
                    e.stopPropagation();
                    click(() => {
                      setSelectedMode(m.id);
                      if (m.id === 'career') setScreen('career');
                      else startGame(m.id);
                    }, 760);
                  }}
                  style={{ width: '100%', padding: '8px 10px', fontSize: 11.5 }}
                >
                  {active ? 'LAUNCH NOW' : 'SELECT'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Bottom Route Configurator Strip */}
      <div
        className="game-hud-pod"
        style={{
          padding: 13,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: 10,
          flexShrink: 0,
        }}
      >
        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 10, color: '#D4BC91', letterSpacing: '0.14em', marginBottom: 4 }}>
            HIGHWAY ROUTE (10 BIOMES)
          </label>
          <select
            value={save.settings.startingEnvironment}
            onChange={(e) =>
              updateSettings({ startingEnvironment: e.target.value as EnvironmentId | 'cycle' })
            }
            style={{
              width: '100%',
              padding: '7px 10px',
              background: '#080A0F',
              color: '#F4F3EF',
              border: '1px solid rgba(174,183,197,0.22)',
              fontSize: 12.5,
            }}
          >
            <option value="cycle">Seamless Rotation (All 10)</option>
            {ENVIRONMENT_ORDER.map((id) => (
              <option key={id} value={id}>{ENVIRONMENTS[id].name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 10, color: '#D4BC91', letterSpacing: '0.14em', marginBottom: 4 }}>
            TIME OF DAY
          </label>
          <select
            value={save.settings.timeOfDay}
            disabled={selectedMode === 'night_drive'}
            onChange={(e) => updateSettings({ timeOfDay: e.target.value as TimeOfDaySetting })}
            style={{
              width: '100%',
              padding: '7px 10px',
              background: '#080A0F',
              color: '#F4F3EF',
              border: '1px solid rgba(174,183,197,0.22)',
              fontSize: 12.5,
            }}
          >
            <option value="cycle">Dynamic Day & Night</option>
            <option value="dawn">Sunrise / Dawn</option>
            <option value="day">Daylight</option>
            <option value="sunset">Sunset</option>
            <option value="night">Midnight</option>
          </select>
        </div>

        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 10, color: '#D4BC91', letterSpacing: '0.14em', marginBottom: 4 }}>
            WEATHER
          </label>
          <select
            value={save.settings.weather}
            onChange={(e) => updateSettings({ weather: e.target.value as WeatherType })}
            style={{
              width: '100%',
              padding: '7px 10px',
              background: '#080A0F',
              color: '#F4F3EF',
              border: '1px solid rgba(174,183,197,0.22)',
              fontSize: 12.5,
            }}
          >
            <option value="auto">Dynamic Weather</option>
            <option value="clear">Clear Skies</option>
            <option value="rain">Rainstorm (Wet Asphalt)</option>
            <option value="light_fog">Light Mist</option>
            <option value="heavy_fog">Heavy Fog</option>
          </select>
        </div>
      </div>
    </div>
  );
};
