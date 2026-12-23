import React from 'react';
import { ArrowLeft, Award, CheckCircle2, Lock, Trophy } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { GAME_MODES } from '../data/modes';
import { ACHIEVEMENTS } from '../data/achievements';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';

export const LeaderboardScreen: React.FC = () => {
  const { save, setScreen } = useGameStore();
  const { t } = useTranslation();

  const click = (fn: () => void) => {
    audioManager.playUiClick(650);
    fn();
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
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '10px 16px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <ArrowLeft size={18} />
          {t.game.back}
        </button>

        <div style={{ textAlign: 'center' }}>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
            {t.game.leaderboard}
          </h2>
          <div className="font-display" style={{ fontSize: 11.5, color: '#22d3ee', letterSpacing: '0.16em' }}>
            {t.game.localRecordsNote}
          </div>
        </div>

        <div style={{ width: 88 }} />
      </div>

      <div className="custom-scroll" style={{ flex: 1, paddingRight: 4 }}>
        {/* Career Summary Cards */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: 12,
            marginBottom: 20,
          }}
        >
          {[
            { label: 'BEST SINGLE DISTANCE', value: `${save.bestDistance.toLocaleString()} m`, color: '#6fe3ee' },
            { label: 'HIGHEST SCORE', value: save.bestScore.toLocaleString(), color: '#1e6bff' },
            { label: 'PEAK SPEED', value: `${save.bestSpeedKmh} KM/H`, color: '#ff6a00' },
            { label: 'CAREER DISTANCE', value: `${(save.totalDistance / 1000).toFixed(2)} km`, color: '#00d47e' },
            { label: 'TOTAL NEAR MISSES', value: save.totalNearMisses.toLocaleString(), color: '#f5b700' },
            { label: 'TOTAL DRIVES', value: save.totalRuns.toLocaleString(), color: '#ffffff' },
          ].map((stat) => (
            <div key={stat.label} className="glass-panel" style={{ padding: 14, borderRadius: 12 }}>
              <div className="font-tech" style={{ fontSize: 11, color: '#8ea0bc', letterSpacing: '0.12em' }}>
                {stat.label}
              </div>
              <div className="font-display" style={{ fontSize: 21, color: stat.color, marginTop: 4 }}>
                {stat.value}
              </div>
            </div>
          ))}
        </div>

        {/* Per-Mode Personal Records & Recent Runs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 16,
            marginBottom: 22,
          }}
        >
          <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Trophy size={17} color="#f5b700" />
              MODE PERSONAL BESTS
            </h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {GAME_MODES.map((m) => (
                <div
                  key={m.id}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '9px 12px',
                    borderRadius: 9,
                    background: 'rgba(255,255,255,0.04)',
                    fontSize: 13,
                  }}
                >
                  <span style={{ color: m.accentColor, fontWeight: 600 }}>{m.name}</span>
                  <span>
                    <strong>{(save.modeBestDistance[m.id] ?? 0).toLocaleString()} m</strong>
                    <span style={{ color: '#8ea0bc', marginLeft: 10 }}>
                      ({(save.modeBestScore[m.id] ?? 0).toLocaleString()} pts)
                    </span>
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
            <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15 }}>
              RECENT RUN LOG
            </h3>
            {save.recentRuns.length === 0 ? (
              <div style={{ color: '#8ea0bc', fontSize: 13, padding: '20px 0' }}>
                No completed runs recorded in this browser yet. Hit PLAY NOW to set your first record!
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7, maxHeight: 230, overflowY: 'auto' }} className="custom-scroll">
                {save.recentRuns.map((run, idx) => (
                  <div
                    key={`${run.timestamp}-${idx}`}
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      padding: '8px 11px',
                      borderRadius: 8,
                      background: 'rgba(255,255,255,0.04)',
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <strong style={{ color: '#6fe3ee' }}>{run.mode.replace('_', ' ').toUpperCase()}</strong>
                      <div style={{ color: '#8ea0bc' }}>
                        {run.maxSpeedKmh} km/h • {run.nearMisses} near misses
                      </div>
                    </div>
                    <div style={{ textAlign: 'right' }}>
                      <strong>{run.distanceMeters.toLocaleString()} m</strong>
                      <div style={{ color: '#f5b700' }}>{run.score.toLocaleString()} pts</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Achievements */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14 }}>
          <h3 className="font-display" style={{ margin: '0 0 14px', fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
            <Award size={18} color="#6fe3ee" />
            ACHIEVEMENTS ({save.unlockedAchievements.length} / {ACHIEVEMENTS.length})
          </h3>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
              gap: 10,
            }}
          >
            {ACHIEVEMENTS.map((ach) => {
              const unlocked = save.unlockedAchievements.includes(ach.id);
              return (
                <div
                  key={ach.id}
                  style={{
                    padding: 13,
                    borderRadius: 11,
                    background: unlocked ? 'rgba(0, 229, 255, 0.09)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${unlocked ? 'rgba(0, 229, 255, 0.4)' : 'rgba(255,255,255,0.07)'}`,
                    opacity: unlocked ? 1 : 0.65,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontSize: 13, color: unlocked ? '#fff' : '#94a3b8' }}>
                      {ach.title}
                    </div>
                    <div style={{ fontSize: 12, color: '#8ea0bc', marginTop: 2 }}>{ach.description}</div>
                    <div style={{ fontSize: 11, color: '#ff9900', marginTop: 4 }}>
                      Reward: +{ach.rewardCredits.toLocaleString()} VC
                    </div>
                  </div>
                  {unlocked ? (
                    <CheckCircle2 size={20} color="#00d47e" style={{ flexShrink: 0 }} />
                  ) : (
                    <Lock size={18} color="#64748b" style={{ flexShrink: 0 }} />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
