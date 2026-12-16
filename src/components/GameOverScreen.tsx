import React from 'react';
import { Award, Car, Coins, Home, Play, RotateCcw, Sparkles, Star, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { getLevelById } from '../data/levels';
import { getModeConfig } from '../data/modes';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';

export const GameOverScreen: React.FC = () => {
  const { lastRunSummary, restartGame, startCareerLevel, setScreen } = useGameStore();
  if (!lastRunSummary) return null;

  const modeCfg = getModeConfig(lastRunSummary.mode);
  const levelDef = lastRunSummary.levelId ? getLevelById(lastRunSummary.levelId) : null;
  const hasNextLevel = levelDef && lastRunSummary.levelPassed && levelDef.id < 25;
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
        padding: 20,
      }}
    >
      <div
        className="aaa-frame-crimson game-carbon-pattern"
        style={{ width: '100%', maxWidth: 540, padding: 'clamp(22px, 4vw, 32px)' }}
      >
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.22em', color: '#00E5FF' }}>
            {levelDef
              ? `CHAPTER 0${levelDef.chapter} • STAGE ${String(levelDef.id).padStart(2, '0')} — ${levelDef.title.toUpperCase()}`
              : modeCfg.name}
          </div>
          <h2 className="font-display" style={{ margin: '6px 0 10px', fontSize: 'clamp(24px, 4vw, 32px)', letterSpacing: '0.06em' }}>
            {titleMap[lastRunSummary.reason]}
          </h2>

          {/* Star / Medal Showcase */}
          {medalStars > 0 && (
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 10 }}>
              {[1, 2, 3].map((s) => (
                <Star
                  key={s}
                  size={22}
                  color={s <= medalStars ? '#F59E0B' : 'rgba(174,183,197,0.28)'}
                  fill={s <= medalStars ? '#F59E0B' : 'none'}
                />
              ))}
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, flexWrap: 'wrap' }}>
            {lastRunSummary.levelPassed && lastRunSummary.medalEarned && lastRunSummary.medalEarned !== 'none' && (
              <div
                className="font-display"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  background: 'rgba(245, 158, 11, 0.16)',
                  border: '1px solid #F59E0B',
                  color: '#F59E0B',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <Award size={14} />
                {lastRunSummary.medalEarned.toUpperCase()} MEDAL
              </div>
            )}

            {(lastRunSummary.isNewBestDistance || lastRunSummary.isNewBestScore) && (
              <div
                className="font-display"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  background: 'rgba(0, 229, 255, 0.14)',
                  border: '1px solid #00E5FF',
                  color: '#00E5FF',
                  fontSize: 11,
                  fontWeight: 800,
                }}
              >
                <Trophy size={13} />
                NEW PERSONAL BEST
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 9, marginBottom: 14 }}>
          <div className="aaa-frame" style={{ padding: 13 }}>
            <div style={{ fontSize: 10, color: '#AEB7C5', letterSpacing: '0.12em' }}>DISTANCE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 22, fontWeight: 800 }}>
              {lastRunSummary.distanceMeters.toLocaleString()} m
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: 13 }}>
            <div style={{ fontSize: 10, color: '#AEB7C5', letterSpacing: '0.12em' }}>SCORE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 22, fontWeight: 800, color: '#00E5FF' }}>
              {lastRunSummary.score.toLocaleString()}
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: 13 }}>
            <div style={{ fontSize: 10, color: '#AEB7C5', letterSpacing: '0.12em' }}>PEAK VELOCITY</div>
            <div className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 800 }}>
              {lastRunSummary.maxSpeedKmh} <span style={{ fontSize: 11, color: '#AEB7C5' }}>KM/H</span>
            </div>
          </div>

          <div className="aaa-frame" style={{ padding: 13 }}>
            <div style={{ fontSize: 10, color: '#AEB7C5', letterSpacing: '0.12em' }}>OVERTAKES</div>
            <div className="font-display tabular-nums" style={{ fontSize: 20, fontWeight: 800, color: '#F59E0B' }}>
              {lastRunSummary.nearMisses}
            </div>
          </div>
        </div>

        {unlockedRewardVeh && (
          <div
            className="aaa-frame"
            style={{
              padding: '10px 14px',
              borderColor: '#F59E0B',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
              fontSize: 12.5,
            }}
          >
            <Sparkles size={16} color="#F59E0B" />
            <span>Unlocked New Machine: <strong>{unlockedRewardVeh.name}</strong></span>
          </div>
        )}

        <div
          className="aaa-frame"
          style={{
            padding: '11px 16px',
            borderColor: 'rgba(0, 229, 255, 0.36)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
          }}
        >
          <span className="font-display" style={{ fontSize: 12.5, letterSpacing: '0.08em', color: '#00E5FF', fontWeight: 700 }}>
            +{lastRunSummary.xpEarned} XP EARNED
          </span>
          <span className="font-display tabular-nums" style={{ fontSize: 18, fontWeight: 800, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Coins size={16} />
            +{lastRunSummary.creditsEarned.toLocaleString()} VC
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {hasNextLevel && (
            <button
              className="aaa-btn-crimson"
              onClick={() => act(() => startCareerLevel(levelDef.id + 1))}
              style={{
                padding: '13px 18px',
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Play size={16} fill="#ffffff" />
              CONTINUE TO STAGE {String(levelDef.id + 1).padStart(2, '0')} »
            </button>
          )}

          <button
            className={hasNextLevel ? 'aaa-btn-gold' : 'aaa-btn-crimson'}
            onClick={() => act(() => restartGame())}
            style={{
              padding: '13px 18px',
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <RotateCcw size={16} />
            {levelDef ? 'RETRY STAGE' : 'DRIVE AGAIN »'}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <button
              className="aaa-btn-cyan"
              onClick={() => act(() => setScreen('garage'))}
              style={{ padding: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12 }}
            >
              <Car size={15} color="#F59E0B" />
              GARAGE
            </button>

            <button
              className="aaa-btn-cyan"
              onClick={() => act(() => setScreen('menu'))}
              style={{ padding: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12 }}
            >
              <Home size={15} />
              MAIN MENU
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
