import React from 'react';
import { ArrowLeft, Bike, Car, Crown, Gauge, Route, Shield, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { CAREER_LEVELS } from '../data/levels';
import { getVehicleById } from '../data/vehicles';
import { computeFavoriteVehicleId, useGameStore } from '../state/useGameStore';

export const StatisticsScreen: React.FC = () => {
  const { save, setScreen } = useGameStore();

  const favId = computeFavoriteVehicleId(save.vehicleSelections, save.selectedCarId);
  const favVehicle = getVehicleById(favId);
  const totalDistSplit = Math.max(1, save.carDistanceMeters + save.motorcycleDistanceMeters);
  const carPct = save.carDistanceMeters > 0 ? Math.round((save.carDistanceMeters / totalDistSplit) * 100) : 0;
  const bikePct = save.motorcycleDistanceMeters > 0 ? Math.max(0, 100 - carPct) : 0;
  const driverName = save.profile.driverName || 'DRIVER';

  const curLevelXpBase = Math.pow(Math.max(0, save.playerLevel - 1), 2) * 220;
  const nextLevelXp = Math.pow(save.playerLevel, 2) * 220;
  const xpPct = Math.min(
    100,
    Math.max(6, Math.round(((save.xp - curLevelXpBase) / Math.max(1, nextLevelXp - curLevelXpBase)) * 100))
  );

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 35,
        background:
          'radial-gradient(ellipse 90% 55% at 50% 0%, rgba(140,228,236,0.1), transparent 55%), rgba(7, 10, 18, 0.78)',
        backdropFilter: 'blur(16px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px, 2.5vw, 28px)',
        gap: 14,
      }}
    >
      {/* Top Bar */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <button
          type="button"
          className="aaa-btn-slate"
          onClick={() => {
            audioManager.unlock();
            audioManager.playUiClick(660);
            setScreen('menu');
          }}
          style={{ padding: '9px 18px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 7 }}
        >
          <ArrowLeft size={15} />
          MENU
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91' }}>
            TELEMETRY &amp; DRIVER DOSSIER
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 2.8vw, 26px)', letterSpacing: '0.06em' }}>
            PLAYER PROFILE &amp; STATS
          </h2>
        </div>

        <div
          className="aaa-frame"
          style={{ padding: '6px 12px', fontSize: 11, color: '#CBD5E1', display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <Shield size={13} color="#2DD4A8" /> Local Browser Records
        </div>
      </div>

      {/* Main Scroll Area */}
      <div className="custom-scroll" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', gap: 12, paddingRight: 4 }}>
        {/* Driver Identity Monolith */}
        <div
          className="aaa-frame"
          style={{
            padding: '16px 20px',
            borderColor: 'rgba(212, 188, 145, 0.45)',
            background: 'linear-gradient(125deg, rgba(212,188,145,0.14), rgba(10,14,24,0.88) 55%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: 16,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 10,
                background: 'linear-gradient(135deg, #F6E2BC, #D4BC91 55%, #9B7E4E)',
                color: '#080A0F',
                display: 'grid',
                placeItems: 'center',
                fontWeight: 900,
                fontSize: 20,
              }}
              className="font-display"
            >
              {driverName.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <div className="font-display" style={{ fontSize: 18, fontWeight: 700, color: '#F4F3EF', display: 'flex', alignItems: 'center', gap: 8 }}>
                {driverName}
                <span style={{ fontSize: 11, padding: '2px 8px', background: 'rgba(212,188,145,0.2)', border: '1px solid rgba(212,188,145,0.5)', color: '#F4E3C2' }}>
                  LV.{save.playerLevel}
                </span>
              </div>
              <div style={{ fontSize: 11.5, color: '#AEB7C5', marginTop: 2 }}>
                {save.completedLevels.length}/{CAREER_LEVELS.length} Career Stages • {save.totalRuns} Total Drives • {save.credits.toLocaleString()} VC
              </div>
            </div>
          </div>

          <div style={{ minWidth: 210, flex: '0 1 280px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#D4BC91', marginBottom: 5 }} className="font-display">
              <span>EXPERIENCE PROGRESS</span>
              <span className="tabular-nums">{save.xp.toLocaleString()} / {nextLevelXp.toLocaleString()} XP</span>
            </div>
            <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden' }}>
              <div style={{ width: `${xpPct}%`, height: '100%', background: 'linear-gradient(90deg, #D4BC91, #8CE4EC)' }} />
            </div>
          </div>
        </div>

        {/* KPI Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
          {[
            { label: 'PEAK VELOCITY', value: `${save.bestSpeedKmh} KM/H`, icon: <Gauge size={16} color="#8CE4EC" />, accent: '#8CE4EC' },
            { label: 'BEST SINGLE RUN', value: `${save.bestDistance.toLocaleString()} M`, icon: <Route size={16} color="#D4BC91" />, accent: '#D4BC91' },
            { label: 'TOTAL DISTANCE', value: `${(save.totalDistance / 1000).toFixed(2)} KM`, icon: <Route size={16} color="#6387FF" />, accent: '#6387FF' },
            { label: 'FAVOURITE MACHINE', value: favVehicle.name, icon: favVehicle.kind === 'motorcycle' ? <Bike size={16} color="#D4BC91" /> : <Car size={16} color="#D4BC91" />, accent: '#D4BC91' },
            { label: 'NEAR-MISS PASSES', value: save.totalNearMisses.toLocaleString(), icon: <Trophy size={16} color="#2DD4A8" />, accent: '#2DD4A8' },
            { label: 'COLLECTION OWNED', value: `${save.unlockedCars.length} VEHICLES`, icon: <Crown size={16} color="#F59E0B" />, accent: '#F59E0B' },
          ].map((card) => (
            <div
              key={card.label}
              className="aaa-frame"
              style={{
                padding: '14px 16px',
                borderTop: `2px solid ${card.accent}88`,
                background: 'rgba(10, 14, 24, 0.78)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.14em', color: '#94A3B8' }}>{card.label}</span>
                {card.icon}
              </div>
              <div className="font-display tabular-nums" style={{ fontSize: 19, fontWeight: 800, color: '#F4F3EF' }}>
                {card.value}
              </div>
            </div>
          ))}
        </div>

        {/* Cars vs Motorcycles Split */}
        <div className="aaa-frame" style={{ padding: 16, borderColor: 'rgba(140,228,236,0.28)', background: 'rgba(10, 14, 24, 0.8)' }}>
          <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#D4BC91', marginBottom: 10 }}>
            CARS VS MOTORCYCLES TELEMETRY SPLIT
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 8, color: '#E2E8F0' }}>
            <span>Cars: {(save.carDistanceMeters / 1000).toFixed(2)} km ({carPct}%)</span>
            <span>Motorcycles: {(save.motorcycleDistanceMeters / 1000).toFixed(2)} km ({bikePct}%)</span>
          </div>
          <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${carPct}%`, background: 'linear-gradient(90deg, #D4BC91, #F59E0B)', height: '100%' }} />
            <div style={{ width: `${bikePct}%`, background: 'linear-gradient(90deg, #00E5FF, #6387FF)', height: '100%' }} />
          </div>
        </div>

        {/* Recent Sessions */}
        <div className="aaa-frame" style={{ padding: 16, background: 'rgba(10, 14, 24, 0.8)' }}>
          <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#8CE4EC', marginBottom: 10 }}>
            RECENT SESSIONS (LOCAL RECORDS)
          </div>
          {save.recentRuns.length === 0 ? (
            <div style={{ fontSize: 12.5, color: '#94A3B8' }}>No drives logged yet. Launch a session to record telemetry.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {save.recentRuns.slice(0, 8).map((r, i) => (
                <div
                  key={`${r.timestamp}-${i}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '9px 12px',
                    borderRadius: 6,
                    background: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(174,183,197,0.1)',
                    fontSize: 12,
                  }}
                >
                  <strong className="font-display" style={{ color: '#F4F3EF' }}>
                    {getVehicleById(r.vehicleId).name} <span style={{ color: '#D4BC91', fontSize: 11 }}>({r.mode.toUpperCase()})</span>
                  </strong>
                  <span className="tabular-nums" style={{ color: '#AEB7C5' }}>
                    {r.distanceMeters.toLocaleString()} m • {r.maxSpeedKmh} km/h • {r.nearMisses} passes • {r.score.toLocaleString()} pts
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
