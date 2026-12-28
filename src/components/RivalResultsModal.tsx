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
import { AI_DIFFICULTIES, RIVAL_CHAMPIONSHIPS } from '../data/rivals';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';

export const RivalResultsModal: React.FC = () => {
  const { lastRivalResults, rivalConfig, save, startRivalRace, setScreen } = useGameStore();
  if (!lastRivalResults) return null;

  const res = lastRivalResults;
  const isMph = save.settings.units === 'mph';
  const unitLabel = isMph ? 'MPH' : 'KM/H';
  const maxSpeed = isMph ? Math.round(res.maxSpeedKmh * 0.621371) : res.maxSpeedKmh;
  const avgSpeed = isMph ? Math.round(res.avgSpeedKmh * 0.621371) : res.avgSpeedKmh;

  const champDef = res.championshipId
    ? RIVAL_CHAMPIONSHIPS.find((c) => c.id === res.championshipId)
    : undefined;
  const nextEventIdx =
    champDef && res.championshipEventIndex != null ? res.championshipEventIndex + 1 : null;
  const nextEvent =
    champDef && nextEventIdx != null && nextEventIdx < champDef.events.length
      ? champDef.events[nextEventIdx]
      : null;

  const click = (fn: () => void, pitch = 700) => {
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
      style={{ zIndex: 44 }}
      role="dialog"
      aria-modal="true"
      aria-label="Horizon Rivals race results"
    >
      <div
        className="e11-panel e11-panel--accent e11-modal custom-scroll"
        style={{ maxWidth: 680, maxHeight: '90dvh', overflowY: 'auto' }}
      >
        {/* Header */}
        <div className="e11-modal__head" style={{ marginBottom: 12 }}>
          <div className="e11-kicker">
            HORIZON RIVALS · {res.routeName} · {AI_DIFFICULTIES[res.difficulty].label}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h2
              className="e11-modal__title"
              style={{
                marginBottom: 0,
                color: res.position === 1 ? '#F5B53F' : res.position <= 3 ? '#8CE4EC' : '#F4F3EF',
              }}
            >
              {ordinal(res.position)} PLACE
            </h2>
            <span className="e11-chip e11-chip--amber">
              P{res.position} / {res.totalParticipants}
            </span>
            {res.cleanDriving && (
              <span className="e11-chip e11-chip--ice">
                <ShieldCheck size={12} /> CLEAN RACE
              </span>
            )}
          </div>
          {res.championshipPointsEarned != null && (
            <div style={{ marginTop: 6, fontSize: 12, color: '#F5B53F', fontWeight: 700 }}>
              +{res.championshipPointsEarned} CHAMPIONSHIP POINTS ({champDef?.name ?? 'SERIES'})
            </div>
          )}
        </div>

        {/* Rival reaction quote (Duel) */}
        {res.rivalName && res.rivalQuote && (
          <div
            style={{
              padding: '9px 12px',
              marginBottom: 12,
              borderRadius: 10,
              borderLeft: '3px solid #D4BC91',
              background: 'rgba(12,16,24,0.8)',
              fontSize: 12,
            }}
          >
            <div style={{ fontSize: 10, letterSpacing: '0.14em', color: '#D4BC91', marginBottom: 2 }}>
              <Swords size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
              {res.rivalName.toUpperCase()}
            </div>
            <div style={{ fontStyle: 'italic', color: '#EAEFF5' }}>“{res.rivalQuote}”</div>
          </div>
        )}

        {/* Key Metrics */}
        <div className="e11-result-grid" style={{ marginBottom: 12 }}>
          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ink)' }}>
            <div className="e11-result-stat__label">RACE TIME</div>
            <div className="e11-result-stat__value">
              {res.raceTimeSec.toFixed(2)} <small>S</small>
            </div>
          </div>
          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ice)' }}>
            <div className="e11-result-stat__label">GAP TO P1</div>
            <div className="e11-result-stat__value">
              {res.timeGapSec <= 0.01 ? 'LEAD' : `+${res.timeGapSec.toFixed(2)}`}
              {res.timeGapSec > 0.01 && <small> S</small>}
            </div>
          </div>
          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-amber)' }}>
            <div className="e11-result-stat__label">OVERTAKES</div>
            <div className="e11-result-stat__value">
              +{res.overtakesGained}
              {res.timesOvertaken > 0 && <small> / -{res.timesOvertaken}</small>}
            </div>
          </div>
          <div className="e11-result-stat" style={{ ['--stat-accent' as string]: 'var(--e11-ink)' }}>
            <div className="e11-result-stat__label">PEAK / AVG</div>
            <div className="e11-result-stat__value" style={{ fontSize: 18 }}>
              {maxSpeed} <small>/ {avgSpeed} {unitLabel}</small>
            </div>
          </div>
        </div>

        {/* Rewards Strip */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 8,
            padding: '9px 12px',
            marginBottom: 12,
            borderRadius: 10,
            background: 'rgba(212,188,145,0.1)',
            border: '1px solid rgba(212,188,145,0.38)',
            fontSize: 12,
          }}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#F5B53F', fontWeight: 700 }}>
            <Coins size={14} /> +{res.creditsEarned.toLocaleString()} VC
          </span>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: '#8CE4EC', fontWeight: 700 }}>
            <Zap size={14} /> +{res.xpEarned} XP
          </span>
          <span style={{ color: '#AEB7C5' }}>
            CP {res.checkpointsHit}/{res.checkpointsTotal} · {res.collisions} CONTACT{res.collisions === 1 ? '' : 'S'}
          </span>
        </div>

        {/* Full Standings Table */}
        <div style={{ marginBottom: 14 }}>
          <div className="e11-kicker" style={{ marginBottom: 6 }}>
            <Trophy size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
            OFFICIAL CLASSIFICATION
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {res.standings.map((st) => (
              <div
                key={st.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: 8,
                  padding: '6px 10px',
                  borderRadius: 8,
                  fontSize: 11.5,
                  background: st.isPlayer ? 'rgba(212,188,145,0.16)' : 'rgba(255,255,255,0.03)',
                  border: st.isPlayer
                    ? '1px solid rgba(212,188,145,0.55)'
                    : '1px solid rgba(255,255,255,0.06)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 0 }}>
                  <strong
                    className="e11-display"
                    style={{
                      width: 28,
                      color: st.position === 1 ? '#F5B53F' : st.position <= 3 ? '#8CE4EC' : '#9BA6B8',
                    }}
                  >
                    P{st.position}
                  </strong>
                  <div style={{ minWidth: 0 }}>
                    <div style={{ fontWeight: st.isPlayer ? 800 : 600, color: st.isPlayer ? '#FDE68A' : '#F4F3EF' }}>
                      {st.isPlayer ? `${st.name} (YOU)` : st.name}
                    </div>
                    <div style={{ fontSize: 9.5, color: '#9BA6B8' }}>
                      {st.isPlayer ? getVehicleById(res.vehicleId).name : st.vehicleName}
                      {st.personality ? ` · ${st.personality.toUpperCase()}` : ''}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: 11 }} className="tabular-nums">
                  {st.finished && st.finishTimeSec != null ? (
                    <strong>{st.finishTimeSec.toFixed(2)}s</strong>
                  ) : (
                    <span style={{ color: '#9BA6B8' }}>
                      {st.gapToLeaderMeters === 0 ? 'LEADER' : `-${st.gapToLeaderMeters}m`}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', justifyContent: 'center' }}>
          <button
            type="button"
            className="ev-btn ev-btn--gold"
            onClick={() => click(() => startRivalRace(rivalConfig), 800)}
          >
            <RotateCcw size={14} /> REMATCH
          </button>

          {nextEvent && (
            <button
              type="button"
              className="ev-btn ev-btn--gold"
              onClick={() => click(handleNextEvent, 820)}
            >
              NEXT EVENT <ChevronRight size={14} />
            </button>
          )}

          <button
            type="button"
            className="ev-btn ev-btn--slate"
            onClick={() => click(() => setScreen('rivals'), 680)}
          >
            <Swords size={14} /> RIVALS HUB
          </button>

          <button
            type="button"
            className="ev-btn ev-btn--slate"
            onClick={() => click(() => setScreen('menu'), 600)}
          >
            <Home size={14} /> MENU
          </button>
        </div>
      </div>
    </div>
  );
};
