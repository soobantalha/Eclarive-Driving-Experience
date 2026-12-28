import React from 'react';
import {
  ArrowLeft,
  Flag,
  Globe,
  Infinity as InfinityIcon,
  Moon,
  Play,
  Sparkles,
  Swords,
  Timer,
  Gauge,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../data/environments';
import { GAME_MODES } from '../data/modes';
import { useGameStore } from '../state/useGameStore';
import { EnvironmentId, TimeOfDaySetting, WeatherType } from '../types/game';

const MODE_ART: Record<string, { img: string; icon: React.ReactNode }> = {
  career: { img: '/art/mode-career.jpg', icon: <Flag size={15} /> },
  endless: { img: '/art/mode-endless.jpg', icon: <InfinityIcon size={15} /> },
  open_world: { img: '/art/mode-openworld.jpg', icon: <Globe size={15} /> },
  time_attack: { img: '/art/mode-timeattack.jpg', icon: <Timer size={15} /> },
  high_speed: { img: '/art/mode-highspeed.jpg', icon: <Gauge size={15} /> },
  zen: { img: '/art/mode-zen.jpg', icon: <Sparkles size={15} /> },
  night_drive: { img: '/art/mode-night.jpg', icon: <Moon size={15} /> },
  horizon_rivals: { img: '/art/world-city.jpg', icon: <Swords size={15} /> },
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
    } else if (modeId === 'horizon_rivals') {
      setScreen('rivals');
    } else {
      startGame(modeId);
    }
  };

  return (
    <div className="ev-modes">
      <div className="ev-modes__top">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
          <button className="ev-iconbtn" onClick={() => click(() => setScreen('menu'))} aria-label="Back to menu">
            <ArrowLeft size={16} />
          </button>
          <h2 className="ev-modes__title">
            MODES<span>08</span>
          </h2>
        </div>

        <button
          className="gx-btn gx-btn--fire"
          onClick={() => click(() => launch(selectedMode), 820)}
        >
          <Play size={13} fill="#080A0F" />
          {selectedMode === 'career' ? 'CAREER' : selectedMode === 'horizon_rivals' ? 'PLAY RIVALS' : 'RACE'}
        </button>
      </div>

      <div className="ev-modes__grid custom-scroll">
        {GAME_MODES.map((m, i) => {
          const active = selectedMode === m.id;
          const art = MODE_ART[m.id] ?? MODE_ART.endless;
          const bestDist = save.modeBestDistance[m.id] ?? 0;

          const pick = () => {
            setSelectedMode(m.id);
            analyticsClient.trackEvent('game_mode_selected', { mode: m.id });
          };

          return (
            <div
              key={m.id}
              role="button"
              tabIndex={0}
              aria-pressed={active}
              aria-label={m.name}
              className={`gx-poster ${i === 0 ? 'ev-poster--hero is-fire' : active ? 'is-on' : ''}`}
              style={{ animationDelay: `${i * 45}ms` }}
              onClick={() => click(pick)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  click(pick);
                }
              }}
              onDoubleClick={() => click(() => launch(m.id), 780)}
            >
              <img src={art.img} alt="" loading="lazy" />
              <div style={{ position: 'absolute', top: 10, left: 10, right: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {m.id === 'horizon_rivals' ? (
                  <span className="gx-live-badge"><Swords size={10} /> NEW • #1</span>
                ) : (
                  <span className="gx-pill" style={{ minHeight: 22, padding: '0 8px', fontSize: 9.5 }}>
                    {String(i + 1).padStart(2, '0')}
                  </span>
                )}
                <span className="ev-poster__cta" style={{ position: 'static' }}>
                  {active ? <Play size={14} fill="currentColor" /> : art.icon}
                </span>
              </div>
              <div className="ev-poster__body">
                <span className="ev-poster__name">{m.name}</span>
                <span className="ev-poster__meta">
                  {m.scoreMultiplier}× · {bestDist > 0 ? `${bestDist.toLocaleString()}M` : 'NEW'}
                </span>
              </div>
              {active && (
                <button
                  type="button"
                  className={`gx-btn gx-btn--sm ${m.id === 'horizon_rivals' ? 'gx-btn--fire' : 'gx-btn--gold'}`}
                  style={{ position: 'absolute', right: 12, bottom: 12 }}
                  onClick={(e) => {
                    e.stopPropagation();
                    click(() => {
                      setSelectedMode(m.id);
                      launch(m.id);
                    }, 760);
                  }}
                >
                  <Play size={11} fill="#080A0F" /> GO
                </button>
              )}
            </div>
          );
        })}
      </div>

      <div className="ev-modes__strip">
        <div>
          <label htmlFor="mode-env">ROUTE</label>
          <select
            id="mode-env"
            value={save.settings.startingEnvironment}
            onChange={(e) =>
              updateSettings({ startingEnvironment: e.target.value as EnvironmentId | 'cycle' })
            }
          >
            <option value="cycle">Dynamic · All 10</option>
            {ENVIRONMENT_ORDER.map((id) => (
              <option key={id} value={id}>
                {ENVIRONMENTS[id].name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="mode-tod">TIME</label>
          <select
            id="mode-tod"
            value={save.settings.timeOfDay}
            disabled={selectedMode === 'night_drive'}
            onChange={(e) => updateSettings({ timeOfDay: e.target.value as TimeOfDaySetting })}
          >
            <option value="cycle">Dynamic</option>
            <option value="dawn">Dawn</option>
            <option value="day">Day</option>
            <option value="sunset">Sunset</option>
            <option value="night">Night</option>
          </select>
        </div>

        <div>
          <label htmlFor="mode-weather">WEATHER</label>
          <select
            id="mode-weather"
            value={save.settings.weather}
            onChange={(e) => updateSettings({ weather: e.target.value as WeatherType })}
          >
            <option value="auto">Dynamic</option>
            <option value="clear">Clear</option>
            <option value="rain">Rain</option>
            <option value="light_fog">Mist</option>
            <option value="heavy_fog">Fog</option>
          </select>
        </div>
      </div>
    </div>
  );
};
