import React, { useEffect, useState } from 'react';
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
    icon: <Flag size={26} color="#D4BC91" />,
    grad: 'linear-gradient(175deg, rgba(212,188,145,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#D4BC91',
  },
  endless: {
    icon: <InfinityIcon size={26} color="#6387FF" />,
    grad: 'linear-gradient(175deg, rgba(99,135,255,0.25) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#6387FF',
  },
  open_world: {
    icon: <Globe size={26} color="#8CE4EC" />,
    grad: 'linear-gradient(175deg, rgba(140,228,236,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#8CE4EC',
  },
  time_attack: {
    icon: <Timer size={26} color="#F5B700" />,
    grad: 'linear-gradient(175deg, rgba(245,183,0,0.2) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#F5B700',
  },
  high_speed: {
    icon: <Gauge size={26} color="#FF2A6D" />,
    grad: 'linear-gradient(175deg, rgba(255,42,109,0.24) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#FF2A6D',
  },
  zen: {
    icon: <Sparkles size={26} color="#10B981" />,
    grad: 'linear-gradient(175deg, rgba(16,185,129,0.22) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#10B981',
  },
  night_drive: {
    icon: <Moon size={26} color="#9271E8" />,
    grad: 'linear-gradient(175deg, rgba(146,113,232,0.25) 0%, rgba(17,21,29,0.96) 58%)',
    stripe: '#9271E8',
  },
};

export const ModeSelectScreen: React.FC = () => {
  const { selectedMode, setSelectedMode, save, updateSettings, setScreen, startGame } =
    useGameStore();

  const [isShortLandscape, setIsShortLandscape] = useState(
    typeof window !== 'undefined' ? window.innerHeight <= 500 && window.innerWidth > window.innerHeight : false
  );

  useEffect(() => {
    const sync = () =>
      setIsShortLandscape(window.innerHeight <= 500 && window.innerWidth > window.innerHeight);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        background:
          'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(212,188,145,0.12), transparent 55%), rgba(7, 10, 18, 0.78)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        padding: isShortLandscape ? '8px 14px' : 'clamp(12px, 2.5vw, 26px)',
        gap: isShortLandscape ? 8 : 14,
      }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <button
          type="button"
          className="aaa-btn-slate"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: isShortLandscape ? '7px 14px' : '9px 18px', fontSize: 12, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft size={15} />
          MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display ec-landscape-hide" style={{ fontSize: 10, color: '#D4BC91', letterSpacing: '0.24em' }}>
            CHOOSE YOUR EXPERIENCE
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: isShortLandscape ? 16 : 'clamp(18px, 3vw, 26px)', letterSpacing: '0.06em' }}>
            DRIVING MODES
          </h2>
        </div>

        <button
          type="button"
          className="aaa-btn-gold"
          onClick={() =>
            click(() => {
              if (selectedMode === 'career') setScreen('career');
              else startGame(selectedMode);
            }, 780)
          }
          style={{ padding: isShortLandscape ? '7px 16px' : '10px 24px', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <Play size={13} fill="#080A0F" />
          LAUNCH MODE
        </button>
      </div>

      {/* Responsive AAA Grid Mode Selector (Matches Reference DRIVING MODES — No Vertical Voids!) */}
      <div
        className="custom-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: isShortLandscape
            ? 'repeat(auto-fit, minmax(175px, 1fr))'
            : 'repeat(auto-fit, minmax(255px, 1fr))',
          gap: isShortLandscape ? 8 : 12,
          alignContent: 'start',
          paddingRight: 4,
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
              className="aaa-frame"
              style={{
                cursor: 'pointer',
                background: active
                  ? `linear-gradient(145deg, ${vis.stripe}26 0%, rgba(10,14,24,0.92) 70%)`
                  : 'rgba(10, 14, 24, 0.78)',
                border: active ? '2px solid #D4BC91' : '1px solid rgba(174,183,197,0.18)',
                boxShadow: active ? '0 0 24px rgba(212,188,145,0.24)' : '0 10px 24px rgba(0,0,0,0.45)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                overflow: 'hidden',
                padding: isShortLandscape ? '10px 11px' : '14px 16px',
                gap: isShortLandscape ? 6 : 10,
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, marginBottom: isShortLandscape ? 5 : 8 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div
                      style={{
                        width: isShortLandscape ? 32 : 40,
                        height: isShortLandscape ? 32 : 40,
                        borderRadius: 8,
                        background: 'rgba(8, 10, 15, 0.75)',
                        border: `1px solid ${vis.stripe}66`,
                        display: 'grid',
                        placeItems: 'center',
                        flexShrink: 0,
                      }}
                    >
                      {vis.icon}
                    </div>
                    <div>
                      <div className="font-display" style={{ fontSize: isShortLandscape ? 12.5 : 14.5, fontWeight: 800, color: '#F4F3EF', letterSpacing: '0.04em' }}>
                        {m.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: vis.stripe, fontWeight: 700 }}>{m.tagline}</div>
                    </div>
                  </div>
                  <span
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 10.5,
                      fontWeight: 800,
                      padding: '2px 7px',
                      background: 'rgba(212,188,145,0.14)',
                      border: '1px solid rgba(212,188,145,0.35)',
                      color: '#F4E3C2',
                      flexShrink: 0,
                    }}
                  >
                    {m.scoreMultiplier}X
                  </span>
                </div>

                <p className="ec-landscape-hide" style={{ margin: 0, fontSize: 12, color: '#94A3B8', lineHeight: 1.45 }}>
                  {m.description}
                </p>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, paddingTop: 8, borderTop: '1px solid rgba(174,183,197,0.12)' }}>
                <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>
                  BEST <strong className="font-display tabular-nums" style={{ color: '#F4F3EF' }}>{bestDist.toLocaleString()} M</strong>
                </div>
                <button
                  type="button"
                  className={active ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                  onClick={(e) => {
                    e.stopPropagation();
                    click(() => {
                      setSelectedMode(m.id);
                      if (m.id === 'career') setScreen('career');
                      else startGame(m.id);
                    }, 760);
                  }}
                  style={{ padding: isShortLandscape ? '6px 10px' : '7px 14px', fontSize: 10.5 }}
                >
                  {active ? 'RACE NOW →' : 'SELECT'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Route & Atmosphere Configurator */}
      <div
        className="aaa-frame"
        style={{
          padding: isShortLandscape ? '7px 10px' : 12,
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 9, color: '#00E5FF', letterSpacing: '0.1em', marginBottom: 3 }}>
            ROUTE BIOME
          </label>
          <select
            value={save.settings.startingEnvironment}
            onChange={(e) =>
              updateSettings({ startingEnvironment: e.target.value as EnvironmentId | 'cycle' })
            }
            style={{ width: '100%', padding: '5px 8px', background: '#080C16', color: '#F4F3EF', border: '1px solid rgba(140,228,236,0.24)', fontSize: 11.5 }}
          >
            <option value="cycle">All 10 (Dynamic)</option>
            {ENVIRONMENT_ORDER.map((id) => (
              <option key={id} value={id}>{ENVIRONMENTS[id].name}</option>
            ))}
          </select>
        </div>

        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 9, color: '#00E5FF', letterSpacing: '0.1em', marginBottom: 3 }}>
            TIME OF DAY
          </label>
          <select
            value={save.settings.timeOfDay}
            disabled={selectedMode === 'night_drive'}
            onChange={(e) => updateSettings({ timeOfDay: e.target.value as TimeOfDaySetting })}
            style={{ width: '100%', padding: '5px 8px', background: '#080C16', color: '#F4F3EF', border: '1px solid rgba(140,228,236,0.24)', fontSize: 11.5 }}
          >
            <option value="cycle">Dynamic Day/Night</option>
            <option value="dawn">Sunrise / Dawn</option>
            <option value="day">Daylight</option>
            <option value="sunset">Sunset</option>
            <option value="night">Midnight</option>
          </select>
        </div>

        <div>
          <label className="font-display" style={{ display: 'block', fontSize: 9, color: '#00E5FF', letterSpacing: '0.1em', marginBottom: 3 }}>
            WEATHER
          </label>
          <select
            value={save.settings.weather}
            onChange={(e) => updateSettings({ weather: e.target.value as WeatherType })}
            style={{ width: '100%', padding: '5px 8px', background: '#080C16', color: '#F4F3EF', border: '1px solid rgba(140,228,236,0.24)', fontSize: 11.5 }}
          >
            <option value="auto">Dynamic Weather</option>
            <option value="clear">Clear Skies</option>
            <option value="rain">Rain (Wet Asphalt)</option>
            <option value="light_fog">Light Mist</option>
            <option value="heavy_fog">Heavy Fog</option>
          </select>
        </div>
      </div>
    </div>
  );
};
