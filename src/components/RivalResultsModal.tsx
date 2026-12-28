import React from 'react';
import {
  ChevronRight,
  Coins,
  Home,
  RotateCcw,
  ShieldCheck,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { RIVAL_CHAMPIONSHIPS } from '../data/rivals';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';

export const RivalResultsModal: React.FC = () => {
  const { lastRivalResults, rivalConfig, save, startRivalRace, setScreen } = useGameStore();
  if (!lastRivalResults) return null;

  const res = lastRivalResults;
  const isMph = save.settings.units === 'mph';
  const unitLabel = isMph ? 'MPH' : 'KM/H';
  const maxSpeed = isMph ? Math.round(res.maxSpeedKmh * 0.621371) : res.maxSpeedKmh;

  const champDef = res.championshipId
    ? RIVAL_CHAMPIONSHIPS.find((c) => c.id === res.championshipId)
    : undefined;
  const nextEventIdx =
    champDef && res.championshipEventIndex != null ? res.championshipEventIndex + 1 : null;
  const nextEvent =
    champDef && nextEventIdx != null && nextEventIdx < champDef.events.length
      ? champDef.events[nextEventIdx]
      : null;

  const click = (fn: () => void, pitch = 720) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const handleNextEvent = () => {
    if (!champDef || !nextEvent) return;
    startRivalRace({
      subMode: 'championship',
      routeId: nextEvent.routeId,
      gridSize: nextEvent.gridSize,
      difficulty: nextEvent.difficulty,
      vehicleClass: nextEvent.vehicleClass,
      weather: nextEvent.weather,
      championshipId: champDef.id,
      championshipEventIndex: nextEvent.eventIndex,
    });
  };

  const ordinal = (p: number) =>
    p === 1 ? '1ST' : p === 2 ? '2ND' : p === 3 ? '3RD' : `${p}TH`;

  return (
    <div
      className="e11-screen e11-screen--modal"
      style={{ zIndex: 44, background: 'rgba(5,7,12,0.82)', backdropFilter: 'blur(12px)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Race results"
    >
      <div
        className="gx-card gx-podium-pop custom-scroll"
        style={{
          width: 'min(660px, 95vw)',
          maxHeight: '90dvh',
          overflowY: 'auto',
          padding: '18px 18px 16px',
          borderColor: res.position === 1 ? '#F5B53F' : 'rgba(255,77,121,0.55)',
        }}
      >
        <div className="gx-scanline" aria-hidden="true" />
        <div style={{ textAlign: 'center', marginBottom: 14 }}>
          <div style={{ display: 'inline-flex', gap: 6, marginBottom: 6 }}>
            <span className="gx-live-badge">{res.routeName.split(' ')[0]}</span>
            {res.cleanDriving && (
              <span className="gx-pill is-on" style={{ minHeight: 20, fontSize: 9 }}>
                <ShieldCheck size={10} /> CLEAN
              </span>
            )}
          </div>
          <div
            className="font-display gx-float"
            style={{
              fontSize: 'clamp(42px, 8vw, 64px)',
              fontWeight: 900,
              lineHeight: 0.95,
              color: res.position === 1 ? '#FFE08A' : res.position <= 3 ? '#8CE4EC' : '#F4F3EF',
              textShadow: res.position === 1 ? '0 0 32px rgba(245,181,63,0.45)' : undefined,
            }}
          >
            {ordinal(res.position)}
          </div>
          <div style={{ fontSize: 11, color: '#9BA6B8', letterSpacing: '0.18em', marginTop: 2 }}>
            P{res.position} / {res.totalParticipants}
          </div>
        </div>

        {/* Stat Tiles */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 7, marginBottom: 11 }}>
          {[
            { l: 'TIME', v: `${res.raceTimeSec.toFixed(1)}s`, c: '#F4F3EF' },
            { l: 'GAP', v: res.timeGapSec <= 0.01 ? 'LEAD' : `+${res.timeGapSec.toFixed(1)}s`, c: '#8CE4EC' },
            { l: 'PASS', v: `+${res.overtakesGained}`, c: '#F5B53F' },
            { l: 'TOP', v: `${maxSpeed} ${unitLabel}`, c: '#FF6B91' },
          ].map((x) => (
            <div
              key={x.l}
              style={{
                padding: '8px 6px',
                textAlign: 'center',
                background: 'rgba(8,12,20,0.86)',
                border: '1px solid rgba(255,255,255,0.1)',
                clipPath: 'polygon(7px 0, 100% 0, calc(100% - 7px) 100%, 0 100%)',
              }}
            >
              <div style={{ fontSize: 8.5, letterSpacing: '0.14em', color: '#9BA6B8' }}>{x.l}</div>
              <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: x.c }}>
                {x.v}
              </div>
            </div>
          ))}
        </div>

        {/* Rewards Strip */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            gap: 14,
            flexWrap: 'wrap',
            marginBottom: 12,
          }}
        >
          <span className="gx-pill is-on">
            <Coins size={12} /> +{res.creditsEarned.toLocaleString()} VC
          </span>
          <span className="gx-pill" style={{ color: '#8CE4EC', borderColor: 'rgba(140,228,236,0.5)' }}>
            <Zap size={12} /> +{res.xpEarned} XP
          </span>
          {res.championshipPointsEarned != null && (
            <span className="gx-pill is-on--fire">
              <Trophy size={12} /> +{res.championshipPointsEarned} PTS
            </span>
          )}
        </div>

        {/* Compact Classification */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginBottom: 14 }}>
          {res.standings.map((st) => (
            <div
              key={st.id}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '6px 11px',
                fontSize: 11.5,
                clipPath: 'polygon(6px 0, 100% 0, calc(100% - 6px) 100%, 0 100%)',
                background: st.isPlayer ? 'rgba(245,181,63,0.2)' : 'rgba(255,255,255,0.04)',
                border: st.isPlayer ? '1px solid #F5B53F' : '1px solid rgba(255,255,255,0.06)',
              }}
            >
              <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <strong className="font-display" style={{ color: st.position === 1 ? '#FFE08A' : '#8CE4EC', width: 24 }}>
                  P{st.position}
                </strong>
                <strong style={{ color: st.isPlayer ? '#FFE08A' : '#F4F3EF' }}>
                  {st.isPlayer ? 'YOU' : st.name.split(' ')[0].toUpperCase()}
                </strong>
                <span style={{ fontSize: 9.5, color: '#9BA6B8' }}>
                  {(st.isPlayer ? getVehicleById(res.vehicleId).name : st.vehicleName).split(' ')[0]}
                </span>
              </span>
              <span className="tabular-nums" style={{ fontSize: 11, fontWeight: 700 }}>
                {st.finished && st.finishTimeSec != null
                  ? `${st.finishTimeSec.toFixed(2)}s`
                  : st.gapToLeaderMeters === 0
                    ? 'LEAD'
                    : `-${st.gapToLeaderMeters}m`}
              </span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button type="button" className="gx-btn gx-btn--fire" onClick={() => click(() => startRivalRace(rivalConfig), 840)}>
            <RotateCcw size={13} /> REMATCH
          </button>
          {nextEvent && (
            <button type="button" className="gx-btn gx-btn--gold" onClick={() => click(handleNextEvent, 860)}>
              NEXT <ChevronRight size={14} />
            </button>
          )}
          <button type="button" className="gx-btn gx-btn--cyan" onClick={() => click(() => setScreen('rivals'))}>
            <Swords size={13} /> HUB
          </button>
          <button type="button" className="gx-btn" onClick={() => click(() => setScreen('menu'), 600)}>
            <Home size={13} /> MENU
          </button>
        </div>
      </div>
    </div>
  );
};
