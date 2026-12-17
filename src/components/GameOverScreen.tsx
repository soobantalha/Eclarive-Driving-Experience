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
    level_complete: 'RACE COMPLETE',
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
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 42,
        background: 'rgba(5, 8, 16, 0.9)',
        backdropFilter: 'blur(18px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'clamp(8px, 2vw, 20px)',
      }}
    >
      <div
        className="aaa-frame ec-modal-scroll"
        style={{
          width: '100%',
          maxWidth: 600,
          maxHeight: '94vh',
          overflowY: 'auto',
          padding: 'clamp(14px, 2.8vw, 26px)',
          borderColor: 'rgba(212, 188, 145, 0.48)',
        }}
      >
        {/* Top Compact Title + Stars */}
        <div style={{ textAlign: 'center', marginBottom: 12 }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#00E5FF' }}>
            {levelDef
              ? `CHAPTER 0${levelDef.chapter} • STAGE ${String(levelDef.id).padStart(2, '0')} — ${levelDef.title.toUpperCase()}`
              : modeCfg.name}
          </div>

          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, flexWrap: 'wrap', margin: '4px 0 6px' }}>
            <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(20px, 3.6vw, 28px)', letterSpacing: '0.06em' }}>
              {titleMap[lastRunSummary.reason]}
            </h2>

            {medalStars > 0 && (
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                {[1, 2, 3].map((s) => (
                  <Star
                    key={s}
                    size={19}
                    color={s <= medalStars ? '#F59E0B' : 'rgba(174,183,197,0.28)'}
                    fill={s <= medalStars ? '#F59E0B' : 'none'}
                  />
                ))}
              </div>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 7, flexWrap: 'wrap' }}>
            {lastRunSummary.levelPassed && lastRunSummary.medalEarned && lastRunSummary.medalEarned !== 'none' && (
              <div
                className="font-display"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid #F59E0B',
                  color: '#F59E0B',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                <Award size={12} />
                {lastRunSummary.medalEarned.toUpperCase()} MEDAL
              </div>
            )}

            {(lastRunSummary.isNewBestDistance || lastRunSummary.isNewBestScore) && (
              <div
                className="font-display"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  padding: '4px 10px',
                  background: 'rgba(0, 229, 255, 0.14)',
                  border: '1px solid #00E5FF',
                  color: '#00E5FF',
                  fontSize: 10.5,
                  fontWeight: 800,
                }}
              >
                <Trophy size={12} />
                NEW PERSONAL BEST
              </div>
            )}
          </div>
        </div>

        {/* 4-Column in Landscape / 2-Column on Portrait */}
        <div
          className="ec-results-short-grid"
          style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8, marginBottom: 10 }}
        >
          <div className="aaa-frame" style={{ padding: '9px 11px' }}>
            <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.1em' }}>DISTANCE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 800 }}>
              {lastRunSummary.distanceMeters.toLocaleString()} m
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: '9px 11px' }}>
            <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.1em' }}>SCORE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#00E5FF' }}>
              {lastRunSummary.score.toLocaleString()}
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: '9px 11px' }}>
            <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.1em' }}>PEAK SPEED</div>
            <div className="font-display tabular-nums" style={{ fontSize: 17, fontWeight: 800 }}>
              {topSpeedVal} <span style={{ fontSize: 10, color: '#AEB7C5' }}>{isMph ? 'MPH' : 'KM/H'}</span>
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: '9px 11px' }}>
            <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.1em' }}>OVERTAKES</div>
            <div className="font-display tabular-nums" style={{ fontSize: 17, fontWeight: 800, color: '#F59E0B' }}>
              {lastRunSummary.nearMisses}
            </div>
          </div>
        </div>

        {unlockedRewardVeh && (
          <div
            className="aaa-frame"
            style={{
              padding: '8px 12px',
              borderColor: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 9,
              fontSize: 12,
            }}
          >
            <Sparkles size={15} color="#F59E0B" />
            <span>Unlocked New Machine: <strong>{unlockedRewardVeh.name}</strong></span>
          </div>
        )}

        <div
          className="aaa-frame"
          style={{
            padding: '8px 14px',
            borderColor: 'rgba(0, 229, 255, 0.36)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 12,
          }}
        >
          <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.08em', color: '#00E5FF', fontWeight: 700 }}>
            +{lastRunSummary.xpEarned} XP EARNED
          </span>
          <span className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 5 }}>
            <Coins size={15} />
            +{lastRunSummary.creditsEarned.toLocaleString()} VC
          </span>
        </div>

        {/* Action Row (Compact grid so Continue & Retry NEVER clip off bottom!) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
          <div style={{ display: 'grid', gridTemplateColumns: hasNextLevel ? '1fr 1fr' : '1fr', gap: 8 }}>
            {hasNextLevel && (
              <button
                className="aaa-btn-gold"
                onClick={() => act(() => startCareerLevel(levelDef.id + 1))}
                style={{ padding: '10px 14px', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
              >
                <Play size={14} fill="#080A0F" />
                CONTINUE TO STAGE {String(levelDef.id + 1).padStart(2, '0')} »
              </button>
            )}

            <button
              className={hasNextLevel ? 'aaa-btn-gold' : 'aaa-btn-crimson'}
              onClick={() => act(() => restartGame())}
              style={{ padding: '11px 14px', fontSize: 12.5, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
            >
              <RotateCcw size={14} />
              {levelDef ? 'RETRY STAGE' : 'DRIVE AGAIN »'}
            </button>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            <button
              className="aaa-btn-cyan"
              onClick={() => act(() => setScreen('garage'))}
              style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11.5 }}
            >
              <Car size={14} color="#F59E0B" />
              GARAGE
            </button>

            <button
              className="aaa-btn-cyan"
              onClick={() => act(() => setScreen('menu'))}
              style={{ padding: '9px 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 11.5 }}
            >
              <Home size={14} />
              MAIN MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
