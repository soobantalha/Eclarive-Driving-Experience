import React, { useState } from 'react';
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

  const click = (fn: () => void, pitch = 660) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const chapterLevels = CAREER_LEVELS.filter((l) => l.chapter === selectedChapter);
  const chapterMeta = CAREER_CHAPTERS.find((c) => c.chapter === selectedChapter) ?? CAREER_CHAPTERS[0];
  const clearedInChapter = chapterLevels.filter((l) => save.completedLevels.includes(l.id)).length;

  return (
    <div className="e11-screen e11-screen--dim" style={{ zIndex: 30 }}>
      <div className="e11-topbar">
        <button className="e11-btn e11-btn--ghost" onClick={() => click(() => setScreen('menu'))}>
          <ArrowLeft size={15} /> MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="e11-kicker">
            CAREER · {CAREER_CHAPTERS.length} CHAPTERS · {CAREER_LEVELS.length} STAGES
          </div>
          <h2 className="e11-title" style={{ fontSize: 'clamp(24px, 3.4vw, 36px)' }}>
            HIGHWAY CAMPAIGN
          </h2>
        </div>

        <div className="e11-chip e11-chip--amber">
          DRIVER LV.{save.playerLevel} • {save.xp.toLocaleString()} XP • {save.completedLevels.length}/{CAREER_LEVELS.length} CLEARED
        </div>
      </div>

      <div className="e11-career-split">
        {/* Chapter rail */}
        <div className="e11-chapter-rail custom-scroll">
          {CAREER_CHAPTERS.map((ch) => {
            const active = ch.chapter === selectedChapter;
            const doneCount = CAREER_LEVELS.filter(
              (l) => l.chapter === ch.chapter && save.completedLevels.includes(l.id)
            ).length;
            return (
              <button
                key={ch.chapter}
                type="button"
                onClick={() => click(() => setSelectedChapter(ch.chapter), 700)}
                className={`e11-chapter ${active ? 'is-active' : ''}`}
              >
                <span className="e11-chapter__num">{String(ch.chapter).padStart(2, '0')}</span>
                <span style={{ minWidth: 0 }}>
                  <span className="e11-chapter__title">{ch.title.split('—')[1]?.trim() ?? ch.title}</span>
                  <span className="e11-chapter__meta">{doneCount}/5 CLEARED</span>
                </span>
              </button>
            );
          })}
        </div>

        {/* Selected chapter */}
        <div className="e11-panel" style={{ padding: 'clamp(12px, 2vw, 18px)', display: 'flex', flexDirection: 'column', gap: 10, minHeight: 0 }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 8,
              paddingBottom: 8,
              borderBottom: '1px solid var(--e11-line)',
            }}
          >
            <div>
              <div className="e11-display" style={{ fontSize: 19, fontWeight: 800, letterSpacing: '0.05em', color: 'var(--e11-amber)' }}>
                {chapterMeta.title}
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--e11-mute)' }}>{chapterMeta.subtitle}</div>
            </div>
            <span className="e11-chip e11-chip--ice">{clearedInChapter}/5 CLEARED</span>
          </div>

          <div className="e11-stage-list custom-scroll">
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
                  className={`e11-stage ${completed ? 'is-done' : ''} ${unlocked ? '' : 'is-locked'}`}
                >
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <span className="e11-stage__num">STAGE {String(lvl.id).padStart(2, '0')}</span>
                      <span className="e11-stage__title">{lvl.title}</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                        {lvl.vehicleRestriction === 'motorcycle' && <Bike size={13} color="var(--e11-red)" />}
                        {lvl.vehicleRestriction === 'car' && <Car size={13} color="var(--e11-ice)" />}
                        {lvl.weather === 'rain' && <CloudRain size={13} color="var(--e11-ice)" />}
                        {lvl.timeOfDay === 'night' ? (
                          <Moon size={13} color="var(--e11-violet)" />
                        ) : (
                          <Sun size={13} color="var(--e11-amber)" />
                        )}
                        {completed && <CheckCircle2 size={14} color="var(--e11-green)" />}
                      </span>
                    </div>

                    <div className="e11-stage__obj">
                      {lvl.objective.label} <span>• {env.name}</span>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 2, justifyContent: 'flex-end', marginBottom: 2 }}>
                        {[1, 2, 3].map((s) => (
                          <Star
                            key={s}
                            size={13}
                            color={s <= stars ? 'var(--e11-amber)' : 'rgba(154,165,177,0.25)'}
                            fill={s <= stars ? 'var(--e11-amber)' : 'none'}
                          />
                        ))}
                      </div>
                      <span className="e11-display" style={{ fontSize: 11, color: 'var(--e11-amber)', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Award size={12} /> +{lvl.rewards.credits} VC
                      </span>
                    </div>

                    <button
                      className={`e11-btn e11-btn--sm ${unlocked ? 'e11-btn--primary' : ''}`}
                      disabled={!unlocked}
                      onClick={() => click(() => startCareerLevel(lvl.id), 760)}
                    >
                      {unlocked ? <Play size={12} fill="#0a0c0f" /> : <Lock size={12} />}
                      {unlocked ? 'RACE' : `NEED LV.${lvl.unlockAfterLevelId}`}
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
