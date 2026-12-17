import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  Bike,
  Car,
  CheckCircle2,
  CloudRain,
  Lock,
  Moon,
  Play,
  Star,
  Sun,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ENVIRONMENTS } from '../data/environments';
import { CAREER_CHAPTERS, CAREER_LEVELS } from '../data/levels';
import { useGameStore } from '../state/useGameStore';
import { MedalTier } from '../types/game';

const MEDAL_STARS: Record<MedalTier, number> = {
  none: 0,
  bronze: 1,
  silver: 2,
  gold: 3,
};

export const CareerScreen: React.FC = () => {
  const { save, setScreen, startCareerLevel } = useGameStore();
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [isNarrow, setIsNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 760 : false
  );

  useEffect(() => {
    const sync = () => setIsNarrow(window.innerWidth < 760);
    window.addEventListener('resize', sync);
    window.addEventListener('orientationchange', sync);
    return () => {
      window.removeEventListener('resize', sync);
      window.removeEventListener('orientationchange', sync);
    };
  }, []);

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const chapterLevels = CAREER_LEVELS.filter((l) => l.chapter === selectedChapter);
  const chapterMeta = CAREER_CHAPTERS.find((c) => c.chapter === selectedChapter) ?? CAREER_CHAPTERS[0];

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 30,
        background:
          'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(212,188,145,0.12), transparent 55%), rgba(7, 10, 18, 0.78)',
        backdropFilter: 'blur(18px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(10px, 2.5vw, 26px)',
        gap: 12,
      }}
    >
      {/* Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, flexWrap: 'wrap' }}>
        <button
          className="aaa-btn-slate"
          onClick={() => click(() => setScreen('menu'))}
          style={{ padding: '8px 16px', fontSize: 11.5, display: 'flex', alignItems: 'center', gap: 6 }}
        >
          <ArrowLeft size={15} />
          MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display ec-landscape-hide" style={{ fontSize: 10, letterSpacing: '0.22em', color: '#D4BC91' }}>
            CAREER — {CAREER_CHAPTERS.length} CHAPTERS &amp; {CAREER_LEVELS.length} STAGES
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(16px, 2.8vw, 24px)' }}>
            HIGHWAY CAMPAIGN ({save.completedLevels.length}/{CAREER_LEVELS.length})
          </h2>
        </div>

        <div className="aaa-frame" style={{ padding: '6px 12px', fontSize: 11.5 }}>
          Driver Lv.<strong className="font-display" style={{ color: '#D4BC91' }}> {save.playerLevel}</strong> • {save.xp} XP
        </div>
      </div>

      {/* Reference Two-Column Split: Left Chapters Rail + Right Chapter Stages */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: isNarrow ? '1fr' : '250px minmax(0, 1fr)',
          gridTemplateRows: isNarrow ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
          gap: 12,
        }}
      >
        {/* Left Chapter Selector Rail */}
        <div
          className="custom-scroll"
          style={{
            display: 'flex',
            flexDirection: isNarrow ? 'row' : 'column',
            gap: 8,
            overflowX: isNarrow ? 'auto' : 'hidden',
            overflowY: isNarrow ? 'hidden' : 'auto',
            paddingBottom: isNarrow ? 4 : 0,
          }}
        >
          {CAREER_CHAPTERS.map((ch) => {
            const active = ch.chapter === selectedChapter;
            const doneCount = CAREER_LEVELS.filter(
              (l) => l.chapter === ch.chapter && save.completedLevels.includes(l.id)
            ).length;
            return (
              <button
                key={ch.chapter}
                onClick={() => click(() => setSelectedChapter(ch.chapter), 700)}
                className={`aaa-nav-rail-btn ${active ? 'is-active' : ''}`}
                style={{
                  padding: isNarrow ? '8px 14px' : '11px 14px',
                  textAlign: 'left',
                  whiteSpace: isNarrow ? 'nowrap' : 'normal',
                  flexShrink: 0,
                }}
              >
                <div className="font-display" style={{ fontSize: 10, color: active ? '#F6E2BC' : '#8CE4EC', letterSpacing: '0.14em' }}>
                  CHAPTER {String(ch.chapter).padStart(2, '0')} • {doneCount}/{CAREER_LEVELS.filter((l) => l.chapter === ch.chapter).length}
                </div>
                <div className="font-display" style={{ fontSize: 12.5, fontWeight: 700, marginTop: 2 }}>
                  {ch.title.split('—')[1]?.trim()}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right Selected Chapter Stage List */}
        <div
          className="aaa-frame game-carbon-pattern custom-scroll"
          style={{ padding: 'clamp(12px, 2vw, 20px)', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8, borderBottom: '1px solid rgba(140,228,236,0.16)', paddingBottom: 8 }}>
            <div>
              <div className="font-display" style={{ fontSize: 13.5, fontWeight: 800, color: '#F59E0B' }}>
                {chapterMeta.title}
              </div>
              <div style={{ fontSize: 11.5, color: '#AEB7C5' }}>{chapterMeta.subtitle}</div>
            </div>
            <span className="font-display" style={{ fontSize: 11, color: '#00E5FF' }}>
              {chapterLevels.filter((l) => save.completedLevels.includes(l.id)).length}/5 CLEARED
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {chapterLevels.map((lvl) => {
              const unlocked =
                lvl.unlockAfterLevelId === null || save.completedLevels.includes(lvl.unlockAfterLevelId);
              const completed = save.completedLevels.includes(lvl.id);
              const medal = save.levelMedals[lvl.id] ?? 'none';
              const stars = MEDAL_STARS[medal];
              const env = ENVIRONMENTS[lvl.environment];

              return (
                <div
                  key={lvl.id}
                  className={completed ? 'aaa-frame' : 'aaa-frame'}
                  style={{
                    padding: '12px 15px',
                    opacity: unlocked ? 1 : 0.56,
                    borderLeft: `3px solid ${completed ? '#10B981' : unlocked ? '#FF2A6D' : 'rgba(174,183,197,0.22)'}`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                  }}
                >
                  <div style={{ flex: 1, minWidth: 210 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 3 }}>
                      <span className="font-display" style={{ fontSize: 11, color: '#F59E0B', fontWeight: 800 }}>
                        STAGE {String(lvl.id).padStart(2, '0')}
                      </span>
                      <strong className="font-display" style={{ fontSize: 15 }}>{lvl.title}</strong>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {lvl.vehicleRestriction === 'motorcycle' && <Bike size={13} color="#FF2A6D" />}
                        {lvl.vehicleRestriction === 'car' && <Car size={13} color="#00E5FF" />}
                        {lvl.weather === 'rain' && <CloudRain size={13} color="#8CE4EC" />}
                        {lvl.timeOfDay === 'night' ? <Moon size={13} color="#9271E8" /> : <Sun size={13} color="#F59E0B" />}
                        {completed && <CheckCircle2 size={14} color="#10B981" />}
                      </div>
                    </div>

                    <div style={{ fontSize: 12, color: '#00E5FF', fontWeight: 600 }}>
                      {lvl.objective.label}
                    </div>
                    <div style={{ fontSize: 11, color: '#AEB7C5', marginTop: 2 }}>
                      {env.name} • {lvl.trafficDensity.toUpperCase()} Traffic
                      {lvl.twoWayTraffic ? ' • Two-Way' : ''}
                      {lvl.hasTunnels ? ' • Tunnels' : ''}
                      {lvl.hasBridges ? ' • Bridges' : ''}
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end', marginBottom: 2 }}>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            color={s <= stars ? '#F59E0B' : 'rgba(174,183,197,0.25)'}
                            fill={s <= stars ? '#F59E0B' : 'none'}
                          />
                        ))}
                      </div>
                      <span className="font-display" style={{ fontSize: 10.5, color: '#D4BC91', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Award size={12} color="#F59E0B" />
                        +{lvl.rewards.credits} VC
                      </span>
                    </div>

                    <button
                      className={unlocked ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                      disabled={!unlocked}
                      onClick={() => click(() => startCareerLevel(lvl.id), 760)}
                      style={{
                        padding: '8px 16px',
                        fontSize: 11,
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 6,
                      }}
                    >
                      {unlocked ? <Play size={12} fill="#080A0F" /> : <Lock size={12} />}
                      {unlocked ? 'RACE »' : `NEED LV.${lvl.unlockAfterLevelId}`}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
