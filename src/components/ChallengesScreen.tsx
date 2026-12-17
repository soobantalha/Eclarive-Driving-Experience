import React from 'react';
import { ArrowLeft, Award, CheckCircle2, Flame, Play, ShieldCheck, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore } from '../state/useGameStore';

export const ChallengesScreen: React.FC = () => {
  const { save, setScreen, startGame } = useGameStore();
  const todayKey = new Date().toISOString().slice(0, 10);
  const dailyDone = save.dailyChallengeDate === todayKey && save.dailyChallengeCompleted;
  const unlockedCount = save.unlockedAchievements.length;

  const click = (fn: () => void, pitch = 680) => {
    audioManager.unlock();
    audioManager.playUiClick(pitch);
    fn();
  };

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background:
          'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(212,188,145,0.12), transparent 55%), rgba(7, 10, 18, 0.78)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px, 2.5vw, 28px)',
        gap: 14,
      }}
    >
      {/* Console Top Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <button
          type="button"
          className="aaa-btn-slate"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '9px 18px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <ArrowLeft size={15} />
          MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91' }}>
            MILESTONES &amp; DAILY EVENTS
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 2.8vw, 26px)', letterSpacing: '0.06em' }}>
            CHALLENGES &amp; ACHIEVEMENTS
          </h2>
        </div>

        <div
          className="aaa-frame"
          style={{
            padding: '7px 14px',
            borderColor: 'rgba(212, 188, 145, 0.42)',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
          }}
        >
          <Trophy size={14} color="#D4BC91" />
          <span className="font-display tabular-nums" style={{ fontSize: 12.5, fontWeight: 700, color: '#F4F3EF' }}>
            {unlockedCount} / {ACHIEVEMENTS.length} UNLOCKED
          </span>
        </div>
      </div>

      {/* Daily Highway Event Console Banner */}
      <div
        className="aaa-frame"
        style={{
          padding: 'clamp(14px, 2.2vw, 22px)',
          borderColor: 'rgba(212, 188, 145, 0.48)',
          background:
            'linear-gradient(125deg, rgba(212,188,145,0.16) 0%, rgba(13,18,30,0.88) 45%, rgba(140,228,236,0.1) 100%)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 16,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: '1 1 280px' }}>
          <div
            style={{
              width: 50,
              height: 50,
              borderRadius: '50%',
              background: 'radial-gradient(circle, rgba(212,188,145,0.34), rgba(212,188,145,0.06))',
              border: '1px solid rgba(212,188,145,0.6)',
              display: 'grid',
              placeItems: 'center',
              flexShrink: 0,
            }}
          >
            <Flame size={22} color="#D4BC91" />
          </div>
          <div>
            <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.2em', color: '#D4BC91', marginBottom: 4 }}>
              DAILY HIGHWAY CHALLENGE • {todayKey}
            </div>
            <h3 className="font-display" style={{ margin: '0 0 4px', fontSize: 'clamp(17px, 2.2vw, 21px)', color: '#F4F3EF' }}>
              Horizon Precision Sprint
            </h3>
            <p style={{ margin: 0, fontSize: 12.5, color: '#CBD5E1', lineHeight: 1.45 }}>
              Cover 2,000 meters with 5+ clean near-miss overtakes in a single run. Reward:{' '}
              <strong style={{ color: '#8CE4EC' }}>+600 VC</strong>
            </p>
          </div>
        </div>

        {dailyDone ? (
          <div
            className="aaa-frame"
            style={{
              padding: '10px 18px',
              borderColor: 'rgba(45, 212, 168, 0.5)',
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              color: '#2DD4A8',
              fontWeight: 700,
              fontSize: 12.5,
            }}
          >
            <CheckCircle2 size={17} /> COMPLETED TODAY
          </div>
        ) : (
          <button
            type="button"
            className="aaa-btn-gold"
            onClick={() => click(() => startGame('endless'), 760)}
            style={{ padding: '12px 24px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
          >
            <Play size={14} fill="#080A0F" />
            ATTEMPT CHALLENGE →
          </button>
        )}
      </div>

      {/* Achievements Grid — Layered Gold/Obsidian Medallion Cards */}
      <div
        className="custom-scroll"
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 10,
          alignContent: 'start',
          paddingRight: 4,
        }}
      >
        {ACHIEVEMENTS.map((ach) => {
          const unlocked = save.unlockedAchievements.includes(ach.id);
          return (
            <div
              key={ach.id}
              className="aaa-frame"
              style={{
                padding: '14px 16px',
                borderColor: unlocked ? 'rgba(212,188,145,0.52)' : 'rgba(174,183,197,0.16)',
                background: unlocked
                  ? 'linear-gradient(135deg, rgba(212,188,145,0.12), rgba(12,16,26,0.86))'
                  : 'rgba(10, 14, 24, 0.72)',
                display: 'flex',
                alignItems: 'center',
                gap: 13,
              }}
            >
              <div
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: '50%',
                  background: unlocked ? 'rgba(212,188,145,0.2)' : 'rgba(255,255,255,0.04)',
                  border: `1px solid ${unlocked ? 'rgba(212,188,145,0.65)' : 'rgba(174,183,197,0.2)'}`,
                  display: 'grid',
                  placeItems: 'center',
                  flexShrink: 0,
                }}
              >
                {unlocked ? <Trophy size={18} color="#D4BC91" /> : <Award size={18} color="#64748B" />}
              </div>

              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                  <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: unlocked ? '#F4F3EF' : '#CBD5E1' }}>
                    {ach.title}
                  </div>
                  <span
                    className="font-display tabular-nums"
                    style={{
                      fontSize: 11,
                      fontWeight: 700,
                      color: unlocked ? '#2DD4A8' : '#8CE4EC',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      flexShrink: 0,
                    }}
                  >
                    {unlocked && <ShieldCheck size={12} />}
                    +{ach.rewardCredits} VC
                  </span>
                </div>
                <div style={{ fontSize: 12, color: '#94A3B8', lineHeight: 1.4 }}>{ach.description}</div>
                <div style={{ marginTop: 8, height: 3.5, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
                  <div
                    style={{
                      width: unlocked ? '100%' : '14%',
                      height: '100%',
                      background: unlocked ? 'linear-gradient(90deg, #D4BC91, #2DD4A8)' : 'rgba(140,228,236,0.35)',
                    }}
                  />
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
