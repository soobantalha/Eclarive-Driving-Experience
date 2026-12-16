import React from 'react';
import { ArrowLeft, Award, CheckCircle2, Flame, Play, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore } from '../state/useGameStore';

export const ChallengesScreen: React.FC = () => {
  const { save, setScreen, startGame } = useGameStore();
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyDone = save.dailyChallengeDate === todayKey && save.dailyChallengeCompleted;

  const click = (fn: () => void) => {
    audioManager.playUiClick(660);
    fn();
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background: 'rgba(8, 10, 15, 0.94)',
        backdropFilter: 'blur(18px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(14px, 3vw, 32px)',
        gap: 16,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <button
          className="btn-secondary"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '9px 15px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}
        >
          <ArrowLeft size={16} />
          MENU
        </button>
        <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
          CHALLENGES & ACHIEVEMENTS
        </h2>
        <div style={{ width: 84 }} />
      </div>

      {/* Daily Highway Challenge */}
      <div
        className="glass-panel-aurora"
        style={{
          padding: 20,
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 14,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#D4BC91', fontSize: 11, letterSpacing: '0.18em' }} className="font-display">
            <Flame size={14} /> DAILY HIGHWAY CHALLENGE • {todayKey}
          </div>
          <h3 className="font-display" style={{ margin: '6px 0 4px', fontSize: 20 }}>
            Horizon Precision Sprint
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: '#AEB7C5' }}>
            Cover at least 2,000 meters with 5+ near-miss overtakes in a single run. Reward: +600 VC.
          </p>
        </div>

        {dailyDone ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, color: '#2DD4A8', fontWeight: 700, fontSize: 13 }}>
            <CheckCircle2 size={18} /> COMPLETED TODAY
          </div>
        ) : (
          <button
            className="btn-primary"
            onClick={() => click(() => startGame('endless'))}
            style={{ padding: '11px 18px', borderRadius: 10, fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 7 }}
          >
            <Play size={14} fill="#080A0F" />
            ATTEMPT NOW
          </button>
        )}
      </div>

      {/* Achievements Grid */}
      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
          gap: 12,
          alignContent: 'start',
        }}
      >
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = save.unlockedAchievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className="glass-panel"
              style={{
                padding: 16,
                borderRadius: 14,
                borderColor: unlocked ? 'rgba(212,188,145,0.4)' : 'rgba(174,183,197,0.12)',
                opacity: unlocked ? 1 : 0.65,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: unlocked ? '#D4BC91' : '#AEB7C5', fontSize: 11, fontWeight: 700 }} className="font-display">
                  {unlocked ? <Trophy size={14} /> : <Award size={14} />}
                  {unlocked ? 'UNLOCKED' : 'LOCKED'}
                </span>
                <span className="font-display" style={{ fontSize: 11.5, color: '#8CE4EC' }}>+{ach.rewardCredits} VC</span>
              </div>
              <div className="font-display" style={{ fontSize: 16, fontWeight: 700, marginBottom: 4 }}>{ach.title}</div>
              <div style={{ fontSize: 12.5, color: '#AEB7C5', lineHeight: 1.5 }}>{ach.description}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
