import React from 'react';
import { ArrowLeft, CheckCircle2, Lock, Trophy } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { GAME_MODES } from '../data/modes';
import { ACHIEVEMENTS } from '../data/achievements';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';

const MODE_ART: Record<string, string> = {
  career: '/art/mode-career.jpg',
  endless: '/art/mode-endless.jpg',
  open_world: '/art/mode-openworld.jpg',
  time_attack: '/art/mode-timeattack.jpg',
  high_speed: '/art/mode-highspeed.jpg',
  zen: '/art/mode-zen.jpg',
  night_drive: '/art/mode-night.jpg',
};

const ACH_ART = [
  '/art/mode-career.jpg',
  '/art/mode-timeattack.jpg',
  '/art/mode-endless.jpg',
  '/art/mode-highspeed.jpg',
  '/art/mode-openworld.jpg',
  '/art/mode-night.jpg',
  '/art/mode-zen.jpg',
  '/art/world-mountain.jpg',
  '/art/world-city.jpg',
  '/art/world-desert.jpg',
];

export const LeaderboardScreen: React.FC = () => {
  const { save, setScreen } = useGameStore();
  const { t } = useTranslation();

  const click = (fn: () => void) => {
    audioManager.playUiClick(650);
    fn();
  };

  const stats = [
    { label: 'BEST DISTANCE', value: `${save.bestDistance.toLocaleString()} M`, color: '#6FE3EE' },
    { label: 'HIGHEST SCORE', value: save.bestScore.toLocaleString(), color: '#F5B53F' },
    { label: 'PEAK SPEED', value: `${save.bestSpeedKmh} KM/H`, color: '#FF4B5C' },
    { label: 'TOTAL DISTANCE', value: `${(save.totalDistance / 1000).toFixed(2)} KM`, color: '#3FE0A0' },
    { label: 'NEAR MISSES', value: save.totalNearMisses.toLocaleString(), color: '#A58BFF' },
    { label: 'TOTAL DRIVES', value: save.totalRuns.toLocaleString(), color: '#F4F1EA' },
  ];

  return (
    <div className="ev-shell">
      <div className="ev-garage__top">
        <button className="ev-iconbtn" onClick={() => click(() => setScreen('menu'))} aria-label={t.game.back}>
          <ArrowLeft size={16} />
        </button>
        <div className="ev-shell__title">
          {t.game.leaderboard}
          <small>LOCAL RECORDS</small>
        </div>
        <div className="ev-garage__spacer" />
        <div className="ev-credits">
          <Trophy size={13} color="#F5B53F" /> {save.recentRuns.length} RUNS
        </div>
      </div>

      <div className="ev-body">
        <div className="ev-banner" style={{ minHeight: 92 }}>
          <img src="/art/world-city.jpg" alt="" />
          <div className="ev-banner__body">
            <div>
              <span className="ev-tag ev-tag--ice">PERSONAL BESTS</span>
              <h2 className="ev-banner__title">{save.bestScore.toLocaleString()} PTS</h2>
            </div>
            <div className="ev-banner__sub">{t.game.localRecordsNote}</div>
          </div>
        </div>

        <div className="ev-kpis">
          {stats.map((st) => (
            <div key={st.label} className="ev-stat" style={{ borderTop: `2px solid ${st.color}` }}>
              <span>{st.label}</span>
              <strong style={{ color: st.color, fontSize: 17 }}>{st.value}</strong>
            </div>
          ))}
        </div>

        <div className="ev-body--row" style={{ gap: 8 }}>
          <div className="ev-panelbox" style={{ padding: 10, flex: '1 1 300px' }}>
            <div className="ev-panel-title">MODE BESTS</div>
            {GAME_MODES.map((m) => (
              <div key={m.id} className="ev-lbrow">
                <img
                  src={MODE_ART[m.id] ?? MODE_ART.endless}
                  alt=""
                  style={{ width: 40, height: 28, borderRadius: 6, objectFit: 'cover', flexShrink: 0 }}
                />
                <span className="ev-lbrow__name">{m.name}</span>
                <span className="ev-lbrow__val">{(save.modeBestDistance[m.id] ?? 0).toLocaleString()} M</span>
                <span className="ev-lbrow__sub">{(save.modeBestScore[m.id] ?? 0).toLocaleString()} PTS</span>
              </div>
            ))}
          </div>

          <div className="ev-panelbox" style={{ padding: 10, flex: '1 1 260px' }}>
            <div className="ev-panel-title">RECENT LOG</div>
            {save.recentRuns.length === 0 ? (
              <div style={{ color: '#8e99a6', fontSize: 11 }}>No runs yet.</div>
            ) : (
              save.recentRuns.map((run, idx) => (
                <div key={`${run.timestamp}-${idx}`} className="ev-lbrow">
                  <span className="ev-lbrow__name">
                    {run.mode.replace('_', ' ').toUpperCase()}
                    <span className="ev-lbrow__sub" style={{ display: 'block' }}>
                      {run.maxSpeedKmh} KM/H · {run.nearMisses} NM
                    </span>
                  </span>
                  <span className="ev-lbrow__val" style={{ display: 'block' }}>
                    {run.distanceMeters.toLocaleString()} M
                    <span className="ev-lbrow__sub" style={{ display: 'block', color: '#F5B53F' }}>
                      {run.score.toLocaleString()} PTS
                    </span>
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="ev-panel-title">ACHIEVEMENTS {save.unlockedAchievements.length}/{ACHIEVEMENTS.length}</div>
        <div className="ev-achgrid">
          {ACHIEVEMENTS.map((ach, i) => {
            const unlocked = save.unlockedAchievements.includes(ach.id);
            return (
              <div key={ach.id} className={`ev-ach ${unlocked ? 'is-unlocked' : 'is-locked'}`} style={{ minHeight: 78 }}>
                <img src={ACH_ART[i % ACH_ART.length]} alt="" loading="lazy" />
                <span className="ev-ach__badge">
                  {unlocked ? <CheckCircle2 size={12} /> : <Lock size={11} />}
                </span>
                <div className="ev-ach__body">
                  <div className="ev-ach__top">
                    <span className="ev-ach__title">{ach.title}</span>
                    <span className="ev-ach__reward">+{ach.rewardCredits} VC</span>
                  </div>
                  <div className="ev-ach__desc">{ach.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
