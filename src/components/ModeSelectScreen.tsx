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

const MODE_VISUALS: Record<string, { icon: React.ReactNode; accent: string }> = {
  career: { icon: <Flag size={18} />, accent: '#f5b53f' },
  endless: { icon: <InfinityIcon size={18} />, accent: '#6fe3ee' },
  open_world: { icon: <Globe size={18} />, accent: '#3fe0a0' },
  time_attack: { icon: <Timer size={18} />, accent: '#ffd37a' },
  high_speed: { icon: <Gauge size={18} />, accent: '#ff4b5c' },
  zen: { icon: <Sparkles size={18} />, accent: '#8ad8b0' },
  night_drive: { icon: <Moon size={18} />, accent: '#a58bff' },
};

export const ModeSelectScreen: React.FC = () => {
  const { selectedMode, setSelectedMode, save, updateSettings, setScreen, startGame } =
    useGameStore();

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const launch = (modeId: typeof selectedMode) => {
    if (modeId === 'career') {
      setScreen('career');
    } else {
      startGame(modeId);
    }
  };

  return (
    <div className="e11-screen e11-screen--dim">
      <div className="e11-topbar">
        <button className="e11-btn e11-btn--ghost" onClick={() => click(() => setScreen('menu'))}>
          <ArrowLeft size={15} /> MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="e11-kicker">CHOOSE YOUR EXPERIENCE</div>
          <h2 className="e11-title" style={{ fontSize: 'clamp(24px, 3.4vw, 36px)' }}>
            DRIVING MODES
          </h2>
        </div>

        <button
          className="e11-btn e11-btn--primary"
          onClick={() => click(() => launch(selectedMode), 780)}
        >
          <Play size={14} fill="#0a0c0f" />
          {selectedMode === 'career' ? 'OPEN CAREER' : 'LAUNCH MODE'}
        </button>
      </div>

      <div className="e11-mode-grid custom-scroll">
        {GAME_MODES.map((m) => {
          const active = selectedMode === m.id;
          const vis = MODE_VISUALS[m.id] ?? MODE_VISUALS.endless;
          const bestDist = save.modeBestDistance[m.id] ?? 0;

          return (
            <div
              key={m.id}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={`${m.name}. ${m.description}`}
              className={`e11-mode-card ${active ? 'is-active' : ''}`}
              style={{ ['--mode-accent' as string]: vis.accent }}
              onClick={() =>
                click(() => {
                  setSelectedMode(m.id);
                  analyticsClient.trackEvent('game_mode_selected', { mode: m.id });
                })
              }
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  click(() => {
                    setSelectedMode(m.id);
                    analyticsClient.trackEvent('game_mode_selected', { mode: m.id });
                  });
                }
              }}
              onDoubleClick={() => click(() => launch(m.id), 780)}
            >
              <div>
                <div className="e11-mode-card__top">
                  <span className="e11-mode-card__icon">{vis.icon}</span>
                  <div style={{ minWidth: 0, flex: 1 }}>
                    <div className="e11-mode-card__name">{m.name}</div>
                    <div className="e11-mode-card__tag">{m.tagline}</div>
                  </div>
                  <span className="e11-chip" style={{ color: vis.accent, borderColor: `${vis.accent}66` }}>
                    {m.scoreMultiplier}×
                  </span>
                </div>
                <p className="e11-mode-card__desc" style={{ margin: '8px 0 0' }}>
                  {m.description}
                </p>
              </div>

              <div className="e11-mode-card__foot">
                <span>
                  BEST <strong>{bestDist.toLocaleString()} M</strong>
                </span>
                <button
                  type="button"
                  className={`e11-btn e11-btn--sm ${active ? 'e11-btn--primary' : ''}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    click(() => {
                      setSelectedMode(m.id);
                      launch(m.id);
                    }, 760);
                  }}
                >
                  {active ? 'RACE' : 'SELECT'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* ROUTE & ATMOSPHERE CONFIGURATOR */}
      <div className="e11-panel e11-config-strip">
        <div>
          <label htmlFor="mode-env">ROUTE BIOME</label>
          <select
            id="mode-env"
            className="e11-select"
            value={save.settings.startingEnvironment}
            onChange={(e) =>
              updateSettings({ startingEnvironment: e.target.value as EnvironmentId | 'cycle' })
            }
          >
            <option value="cycle">All 10 (Dynamic)</option>
            {ENVIRONMENT_ORDER.map((id) => (
              <option key={id} value={id}>
                {ENVIRONMENTS[id].name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mode-tod">TIME OF DAY</label>
          <select
            id="mode-tod"
            className="e11-select"
            value={save.settings.timeOfDay}
            disabled={selectedMode === 'night_drive'}
            onChange={(e) => updateSettings({ timeOfDay: e.target.value as TimeOfDaySetting })}
          >
            <option value="cycle">Dynamic Day / Night</option>
            <option value="dawn">Dawn</option>
            <option value="day">Daylight</option>
            <option value="sunset">Sunset</option>
            <option value="night">Midnight</option>
          </select>
        </div>

        <div>
          <label htmlFor="mode-weather">WEATHER</label>
          <select
            id="mode-weather"
            className="e11-select"
            value={save.settings.weather}
            onChange={(e) => updateSettings({ weather: e.target.value as WeatherType })}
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
