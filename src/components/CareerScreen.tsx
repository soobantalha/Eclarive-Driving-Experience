import React, { useState } from 'react';
import { ArrowLeft, Award, Bike, Car, CheckCircle2, CloudRain, Lock, Moon, Play, Sun } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ENVIRONMENTS } from '../data/environments';
import { CAREER_CHAPTERS, CAREER_LEVELS } from '../data/levels';
import { useGameStore } from '../state/useGameStore';
import { MedalTier } from '../types/game';

const MEDAL_COLOR: Record<MedalTier, string> = {
  none: 'rgba(174, 183, 197, 0.25)',
  bronze: '#C98A5B',
  silver: '#CFD6E0',
  gold: '#D4BC91',
};

export const CareerScreen: React.FC = () => {
  const { save, setScreen, startCareerLevel } = useGameStore();
  const [selectedChapter, setSelectedChapter] = useState(1);

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const chapterLevels = CAREER_LEVELS.filter((l) => l.chapter === selectedChapter);
  const chapterMeta = CAREER_CHAPTERS.find((c) => c.chapter === selectedChapter) ?? CAREER_CHAPTERS[0];

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background: 'rgba(8, 10, 15, 0.94)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(14px, 3vw, 32px)',
        gap: 14,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <button
          className="game-skew-btn"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '9px 18px', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(17,21,29,0.9)', border: '1px solid rgba(174,183,197,0.28)', color: '#F4F3EF', cursor: 'pointer' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ArrowLeft size={16} />
            MENU
          </span>
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.22em', color: '#D4BC91' }}>
            CAREER PROGRESSION • 5 CHAPTERS
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
            HIGHWAY CAMPAIGN ({save.completedLevels.length}/25)
          </h2>
        </div>

        <div className="game-hud-pod" style={{ padding: '8px 14px', borderRadius: 4, fontSize: 12 }}>
          Driver Lv.<strong className="font-display" style={{ color: '#D4BC91' }}> {save.playerLevel}</strong> • {save.xp} XP
        </div>
      </div>

      {/* Chapter Tabs */}
      <div className="custom-scroll" style={{ display: 'flex', gap: 8, overflowX: 'auto', overflowY: 'hidden', paddingBottom: 4, flexShrink: 0 }}>
        {CAREER_CHAPTERS.map((ch) => {
          const active = ch.chapter === selectedChapter;
          const doneCount = CAREER_LEVELS.filter(
            (l) => l.chapter === ch.chapter && save.completedLevels.includes(l.id)
          ).length;
          return (
            <button
              key={ch.chapter}
              onClick={() => click(() => setSelectedChapter(ch.chapter), 700)}
              className="game-hud-pod"
              style={{
                padding: '10px 18px',
                borderRadius: 4,
                clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
                whiteSpace: 'nowrap',
                cursor: 'pointer',
                textAlign: 'left',
                background: active ? 'linear-gradient(135deg, rgba(212,188,145,0.22), rgba(17,21,29,0.92))' : 'rgba(17,21,29,0.82)',
                borderColor: active ? '#D4BC91' : 'rgba(174,183,197,0.2)',
                color: '#F4F3EF',
                flexShrink: 0,
              }}
            >
              <div className="font-display" style={{ fontSize: 10.5, color: active ? '#D4BC91' : '#8CE4EC', letterSpacing: '0.12em' }}>
                CHAPTER 0{ch.chapter} • {doneCount}/5
              </div>
              <div style={{ fontSize: 12.5, fontWeight: 600, marginTop: 2 }}>{ch.title.split('—')[1]?.trim()}</div>
            </button>
          );
        })}
      </div>

      <div style={{ fontSize: 13, color: '#AEB7C5' }}>{chapterMeta.subtitle}</div>

      {/* Level List */}
      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
          gap: 12,
          alignContent: 'start',
        }}
      >
        {chapterLevels.map((lvl) => {
          const unlocked =
            lvl.unlockAfterLevelId === null || save.completedLevels.includes(lvl.unlockAfterLevelId);
          const completed = save.completedLevels.includes(lvl.id);
          const medal = save.levelMedals[lvl.id] ?? 'none';
          const env = ENVIRONMENTS[lvl.environment];

          return (
            <div
              key={lvl.id}
              className="game-chamfer game-carbon-pattern"
              style={{
                padding: 18,
                opacity: unlocked ? 1 : 0.56,
                border: `1px solid ${completed ? 'rgba(212,188,145,0.45)' : 'rgba(140,228,236,0.18)'}`,
                background: 'linear-gradient(160deg, rgba(27,32,43,0.92) 0%, rgba(8,10,15,0.96) 100%)',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                  <span className="font-display" style={{ fontSize: 11, color: '#D4BC91', letterSpacing: '0.16em' }}>
                    LEVEL {String(lvl.id).padStart(2, '0')}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {lvl.vehicleRestriction === 'motorcycle' && <Bike size={14} color="#9271E8" />}
                    {lvl.vehicleRestriction === 'car' && <Car size={14} color="#8CE4EC" />}
                    {lvl.weather === 'rain' && <CloudRain size={14} color="#8CE4EC" />}
                    {lvl.timeOfDay === 'night' ? <Moon size={14} color="#9271E8" /> : <Sun size={14} color="#D4BC91" />}
                    {completed && <CheckCircle2 size={15} color="#2DD4A8" />}
                  </div>
                </div>

                <h3 className="font-display" style={{ margin: '0 0 4px', fontSize: 18 }}>{lvl.title}</h3>
                <div style={{ fontSize: 12, color: '#AEB7C5', marginBottom: 10 }}>{lvl.subtitle}</div>

                <div
                  style={{
                    padding: '8px 10px',
                    borderRadius: 9,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(174,183,197,0.1)',
                    fontSize: 12,
                    marginBottom: 8,
                  }}
                >
                  <div style={{ color: '#8CE4EC', fontWeight: 600 }}>{lvl.objective.label}</div>
                  <div style={{ color: '#AEB7C5', fontSize: 11, marginTop: 3 }}>
                    {env.name} • {lvl.trafficDensity.toUpperCase()} Traffic
                    {lvl.twoWayTraffic ? ' • Two-Way' : ''}
                    {lvl.hasTunnels ? ' • Tunnels' : ''}
                    {lvl.hasBridges ? ' • Bridges' : ''}
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}>
                  <Award size={15} color={MEDAL_COLOR[medal]} />
                  <span style={{ color: MEDAL_COLOR[medal], textTransform: 'uppercase', fontWeight: 700 }}>
                    {medal === 'none' ? `+${lvl.rewards.credits} VC` : `${medal} Medal`}
                  </span>
                </div>

                <button
                  className={unlocked ? 'game-skew-btn game-skew-btn-gold' : 'game-skew-btn'}
                  disabled={!unlocked}
                  onClick={() => click(() => startCareerLevel(lvl.id), 760)}
                  style={{
                    padding: '9px 18px',
                    fontSize: 12,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: unlocked ? 'pointer' : 'not-allowed',
                    background: unlocked ? undefined : 'rgba(17,21,29,0.85)',
                    border: unlocked ? undefined : '1px solid rgba(174,183,197,0.2)',
                    color: unlocked ? '#080A0F' : '#AEB7C5',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    {unlocked ? <Play size={13} fill="#080A0F" /> : <Lock size={13} />}
                    {unlocked ? 'RACE' : `NEED LV.${lvl.unlockAfterLevelId}`}
                  </span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
