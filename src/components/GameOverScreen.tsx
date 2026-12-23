import React from 'react';
import { Award, Car, Coins, Home, Play, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { CAREER_LEVELS, getLevelById } from '../data/levels';
import { getModeConfig } from '../data/modes';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';

export const GameOverScreen: React.FC = () => {
  const { save, lastRunSummary, restartGame, startCareerLevel, setScreen } = useGameStore();
  if (!lastRunSummary) return null;

  const isMph = save.settings.units === 'mph';
  const modeCfg = getModeConfig(lastRunSummary.mode);
  const levelDef = lastRunSummary.levelId ? getLevelById(lastRunSummary.levelId) : null;
  const hasNextLevel = levelDef && lastRunSummary.levelPassed && levelDef.id < CAREER_LEVELS.length;
  const unlockedRewardVeh =
    levelDef?.rewards.unlockVehicleId && lastRunSummary.levelPassed
      ? getVehicleById(levelDef.rewards.unlockVehicleId)
      : null;

  const titleMap: Record<typeof lastRunSummary.reason, string> = {
    crash: 'VEHICLE DAMAGED',
    time_up: 'TIME EXPIRED',
    too_slow: 'BELOW TARGET PACE',
    level_complete: 'STAGE COMPLETE',
    level_failed: 'OBJECTIVE INCOMPLETE',
    retired: 'SESSION COMPLETE',
  };

  const act = (fn: () => void) => {
    audioManager.playUiClick(680);
    fn();
  };

  const medalStars =
    lastRunSummary.medalEarned === 'gold'
      ? 3
      : lastRunSummary.medalEarned === 'silver'
        ? 2
        : lastRunSummary.medalEarned === 'bronze' || lastRunSummary.levelPassed
          ? 1
          : 0;

  const topSpeedVal = isMph
    ? Math.round(lastRunSummary.maxSpeedKmh * 0.621371)
    : lastRunSummary.maxSpeedKmh;

  return (
    <div className="e11-screen e11-screen--modal" style={{ zIndex: 42 }} role="dialog" aria-modal="true" aria-label="Run results">
      <div className="e11-panel e11-panel--accent e11-modal" style={{ maxWidth: 620 }}>
        <div className="e11-modal__head">
          <div className="e11-kicker">
            {levelDef
              ? `CHAPTER ${String(levelDef.chapter).padStart(2, '0')} • STAGE ${String(levelDef.id).padStart(2, '0')} — ${levelDef.title.toUpperCase()}`
              : modeCfg.name}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h2 className="e11-modal__title" style={{ marginBottom: 0 }}>
              {titleMap[lastRunSummary.reason]}
            </h2>
            {medalStars > 0 && (
              <div style={{ display: 'inline-flex', gap: 3 }} aria-label={`${medalStars} of 3 stars`}>
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={21}
                    color={s <= medalStars ? 'var(--e11-amber)' : 'rgba(154,165,177,0.28)'}
                    fill={s <= medalStars ? 'var(--e11-amber)' : 'none'}
                  />
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 7, flexWrap: 'wrap', marginTop: 8 }}>
            {lastRunSummary.levelPassed && lastRunSummary.medalEarned && lastRunSummary.medalEarned !== 'none' && (
              <span className="e11-chip e11-chip--amber">
                <Award size={12} /> {lastRunSummary.medalEarned.toUpperCase()} MEDAL
              </span>
            )}
            {(lastRunSummary.isNewBestDistance || lastRunSummary.isNewBestScore) && (
              <span className="e11-chip e11-chip--ice">
                <Trophy size={12} /> NEW PERSONAL BEST
              </span>
            )}
          </div>
        </div>

        <div className="e11-result-grid">
          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ink)' }}>
            <div className="e11-result-stat__label">DISTANCE</div>
            <div className="e11-result-stat__value">
              {lastRunSummary.distanceMeters.toLocaleString()} <small>M</small>
            </div>
          </div>

          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ice)' }}>
            <div className="e11-result-stat__label">SCORE</div>
            <div className="e11-result-stat__value">{lastRunSummary.score.toLocaleString()}</div>
          </div>

          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ink)' }}>
            <div className="e11-result-stat__label">PEAK SPEED</div>
            <div className="e11-result-stat__value">
              {topSpeedVal} <small>{isMph ? 'MPH' : 'KM/H'}</small>
            </div>
          </div>

          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-amber)' }}>
            <div className="e11-result-stat__label">OVERTAKES</div>
            <div className="e11-result-stat__value">{lastRunSummary.nearMisses}</div>
          </div>
        </div>

        {unlockedRewardVeh && (
          <div className="e11-panel e11-panel--accent" style={{ padding: '9px 12px', marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12.5 }}>
            <Sparkles size={15} color="var(--e11-amber)" />
            <span>
              Unlocked new machine: <strong>{unlockedRewardVeh.name}</strong>
            </span>
          </div>
        )}

        <div
          className="e11-panel"
          style={{
            padding: '9px 14px',
            marginBottom: 12,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 10,
          }}
        >
          <span className="e11-display" style={{ fontSize: 13, letterSpacing: '0.1em', color: 'var(--e11-ice)', fontWeight: 700 }}>
            +{lastRunSummary.xpEarned} XP EARNED
          </span>
          <span className="e11-num" style={{ fontSize: 20, fontWeight: 800, color: 'var(--e11-amber)', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            <Coins size={16} /> +{lastRunSummary.creditsEarned.toLocaleString()} VC
          </span>
        </div>

        <div className="e11-action-row">
          {hasNextLevel && (
            <button className="e11-btn e11-btn--primary" onClick={() => act(() => startCareerLevel(levelDef.id + 1))}>
              <Play size={14} fill="#0a0c0f" /> NEXT STAGE {String(levelDef.id + 1).padStart(2, '0')}
            </button>
          )}

          <button
            className={`e11-btn ${hasNextLevel ? 'e11-btn--ice' : 'e11-btn--primary'}`}
            onClick={() => act(() => restartGame())}
          >
            <RotateCcw size={14} /> {levelDef ? 'RETRY STAGE' : 'DRIVE AGAIN'}
          </button>

          <button className="e11-btn" onClick={() => act(() => setScreen('garage'))}>
            <Car size={14} color="var(--e11-amber)" /> GARAGE
          </button>

          <button className="e11-btn e11-btn--ghost" onClick={() => act(() => setScreen('menu'))}>
            <Home size={14} /> MAIN MENU
          </button>
        </div>
      </div>
    </div>
  );
};
