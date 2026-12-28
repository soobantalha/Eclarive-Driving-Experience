import React from 'react';
import { ArrowLeft, CheckCircle2, Flame, Lock, Play, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ACHIEVEMENTS } from '../data/achievements';
import { useGameStore } from '../state/useGameStore';

const ACH_ART = [
  '/art/mode-career.jpg',
  '/art/mode-timeattack.jpg',
  '/art/mode-endless.jpg',
  '/art/mode-highspeed.jpg',
  '/art/mode-openworld.jpg',
  '/art/mode-night.jpg',
  '/art/mode-zen.jpg',
  '/art/world-mountain.jpg',
  '/art/world-city.jpg',
  '/art/world-desert.jpg',
  '/art/world-coast.jpg',
  '/art/world-forest.jpg',
];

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
    <div className="ev-shell">
      <div className="ev-garage__top">
        <button className="ev-iconbtn" onClick={() => click(() => setScreen('menu'))} aria-label="Back to menu">
          <ArrowLeft size={16} />
        </button>
        <div className="ev-shell__title">
          CHALLENGES
          <small>
            <Trophy size={11} style={{ verticalAlign: 'middle', marginRight: 3 }} />
            {unlockedCount}/{ACHIEVEMENTS.length}
          </small>
        </div>
        <div className="ev-garage__spacer" />
        <div className="ev-credits">
          <Trophy size={13} color="#F5B53F" />
          {unlockedCount} UNLOCKED
        </div>
      </div>

      <div className="ev-body">
        <div className="gx-poster is-fire" style={{ minHeight: 118, padding: '14px 18px' }}>
          <img src="/art/world-city.jpg" alt="" />
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <div>
              <span className="gx-live-badge"><Flame size={10} /> FEATURED #1</span>
              <h2 className="font-display" style={{ margin: '5px 0 0', fontSize: 'clamp(19px, 2.5vw, 28px)', color: '#fff' }}>
                HORIZON <span style={{ color: '#FFE08A' }}>RIVALS</span>
              </h2>
            </div>
            <button
              type="button"
              className="gx-btn gx-btn--fire"
              onClick={() => click(() => setScreen('rivals'), 820)}
            >
              <Play size={13} fill="#080A0F" /> PLAY NOW
            </button>
          </div>
        </div>

        <div className="ev-banner gx-card">
          <img src="/art/mode-endless.jpg" alt="" />
          <div className="ev-banner__body">
            <div>
              <span className="ev-tag ev-tag--gold">
                <Flame size={11} /> DAILY · {todayKey}
              </span>
              <h2 className="ev-banner__title">HORIZON PRECISION SPRINT</h2>
              <div className="ev-banner__sub">2,000 M · 5+ NEAR MISSES · +600 VC</div>
            </div>
            {dailyDone ? (
              <span className="ev-tag ev-tag--green">
                <CheckCircle2 size={12} /> DONE TODAY
              </span>
            ) : (
              <button
                type="button"
                className="gx-btn gx-btn--gold"
                onClick={() => click(() => startGame('endless'), 760)}
              >
                <Play size={12} fill="#080A0F" /> ATTEMPT
              </button>
            )}
          </div>
        </div>

        <div className="ev-achgrid">
          {ACHIEVEMENTS.map((ach, i) => {
            const unlocked = save.unlockedAchievements.includes(ach.id);
            return (
              <div key={ach.id} className={`ev-ach ${unlocked ? 'is-unlocked' : 'is-locked'}`}>
                <img src={ACH_ART[i % ACH_ART.length]} alt="" loading="lazy" />
                <span className="ev-ach__badge">
                  {unlocked ? <Trophy size={12} /> : <Lock size={11} />}
                </span>
                <div className="ev-ach__body">
                  <div className="ev-ach__top">
                    <span className="ev-ach__title">{ach.title}</span>
                    <span className="ev-ach__reward">+{ach.rewardCredits} VC</span>
                  </div>
                  <div className="ev-ach__desc">{ach.description}</div>
                  <div className="ev-ach__bar">
                    <i style={{ width: unlocked ? '100%' : '12%' }} />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
