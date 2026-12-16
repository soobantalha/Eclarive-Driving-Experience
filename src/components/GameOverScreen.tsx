import React from 'react';
import { Award, Car, Coins, Home, Play, RotateCcw, Sparkles, Trophy } from 'lucide-react';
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
    level_complete: 'LEVEL COMPLETE',
    level_failed: 'OBJECTIVE INCOMPLETE',
    retired: 'SESSION COMPLETE',
  };

  const act = (fn: () => void) => {
    audioManager.playUiClick(680);
    fn();
  };

  const medalColor =
    lastRunSummary.medalEarned === 'gold'
      ? '#D4BC91'
      : lastRunSummary.medalEarned === 'silver'
        ? '#CFD6E0'
        : '#C98A5B';

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 42,
        background: 'rgba(8, 10, 15, 0.88)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="glass-panel-aurora"
        style={{ width: '100%', maxWidth: 520, padding: 28, borderRadius: 20 }}
      >
        <div style={{ textAlign: 'center', marginBottom: 18 }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.22em', color: modeCfg.accentColor }}>
            {levelDef ? `CHAPTER 0${levelDef.chapter} • LEVEL ${String(levelDef.id).padStart(2, '0')} — ${levelDef.title.toUpperCase()}` : modeCfg.name}
          </div>
          <h2 className="font-display" style={{ margin: '6px 0 10px', fontSize: 'clamp(22px, 4vw, 30px)' }}>
            {titleMap[lastRunSummary.reason]}
          </h2>

          {lastRunSummary.levelPassed && lastRunSummary.medalEarned && lastRunSummary.medalEarned !== 'none' && (
            <div
              className="font-display"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(212, 188, 145, 0.14)',
                border: `1px solid ${medalColor}`,
                color: medalColor,
                fontSize: 12,
                fontWeight: 700,
                marginRight: 6,
              }}
            >
              <Award size={14} />
              {lastRunSummary.medalEarned.toUpperCase()} MEDAL EARNED
            </div>
          )}

          {(lastRunSummary.isNewBestDistance || lastRunSummary.isNewBestScore) && (
            <div
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                padding: '6px 14px',
                borderRadius: 999,
                background: 'rgba(140, 228, 236, 0.12)',
                border: '1px solid #8CE4EC',
                color: '#8CE4EC',
                fontSize: 11.5,
                fontWeight: 700,
              }}
              className="font-display"
            >
              <Trophy size={13} />
              NEW LOCAL RECORD
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 9, marginBottom: 14 }}>
          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 13, borderRadius: 11 }}>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>DISTANCE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 21 }}>
              {lastRunSummary.distanceMeters.toLocaleString()} m
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 13, borderRadius: 11 }}>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>SCORE</div>
            <div className="font-display tabular-nums" style={{ fontSize: 21, color: '#8CE4EC' }}>
              {lastRunSummary.score.toLocaleString()}
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 13, borderRadius: 11 }}>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>TOP SPEED</div>
            <div className="font-display tabular-nums" style={{ fontSize: 19 }}>
              {lastRunSummary.maxSpeedKmh} <span style={{ fontSize: 11, color: '#AEB7C5' }}>KM/H</span>
            </div>
          </div>

          <div style={{ background: 'rgba(255,255,255,0.03)', padding: 13, borderRadius: 11 }}>
            <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>OVERTAKES</div>
            <div className="font-display tabular-nums" style={{ fontSize: 19, color: '#D4BC91' }}>
              {lastRunSummary.nearMisses}
            </div>
          </div>
        </div>

        {unlockedRewardVeh && (
          <div
            style={{
              padding: '10px 14px',
              borderRadius: 11,
              background: 'rgba(212, 188, 145, 0.14)',
              border: '1px solid #D4BC91',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
              marginBottom: 12,
              fontSize: 12.5,
            }}
          >
            <Sparkles size={16} color="#D4BC91" />
            <span>Unlocked New Machine: <strong>{unlockedRewardVeh.name}</strong></span>
          </div>
        )}

        <div
          style={{
            padding: '11px 15px',
            borderRadius: 11,
            background: 'rgba(99, 135, 255, 0.1)',
            border: '1px solid rgba(99, 135, 255, 0.3)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 18,
          }}
        >
          <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.08em' }}>
            +{lastRunSummary.xpEarned} XP EARNED
          </span>
          <span className="font-display tabular-nums" style={{ fontSize: 17, color: '#D4BC91', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Coins size={16} />
            +{lastRunSummary.creditsEarned.toLocaleString()} VC
          </span>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
          {hasNextLevel && (
            <button
              className="btn-primary"
              onClick={() => act(() => startCareerLevel(levelDef.id + 1))}
              style={{
                padding: '13px 18px',
                borderRadius: 11,
                fontSize: 14,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Play size={16} fill="#080A0F" />
              NEXT LEVEL (LV.{String(levelDef.id + 1).padStart(2, '0')})
            </button>
          )}

          <button
            className={hasNextLevel ? 'btn-secondary' : 'btn-primary'}
            onClick={() => act(() => restartGame())}
            style={{
              padding: '13px 18px',
              borderRadius: 11,
              fontSize: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 8,
            }}
          >
            <RotateCcw size={16} />
            {levelDef ? 'RETRY LEVEL' : 'DRIVE AGAIN'}
          </button>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
            <button
              className="btn-secondary"
              onClick={() => act(() => setScreen('garage'))}
              style={{ padding: 11, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12.5 }}
            >
              <Car size={15} color="#D4BC91" />
              SHOWROOM
            </button>

            <button
              className="btn-secondary"
              onClick={() => act(() => setScreen('menu'))}
              style={{ padding: 11, borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: 12.5 }}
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
