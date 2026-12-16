import React from 'react';
import { ArrowLeft, Bike, Car, Gauge, Route, Shield, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { getVehicleById } from '../data/vehicles';
import { computeFavoriteVehicleId, useGameStore } from '../state/useGameStore';

export const StatisticsScreen: React.FC = () => {
  const { save, setScreen } = useGameStore();

  const favId = computeFavoriteVehicleId(save.vehicleSelections, save.selectedCarId);
  const favVehicle = getVehicleById(favId);
  const totalDistSplit = Math.max(1, save.carDistanceMeters + save.motorcycleDistanceMeters);
  const carPct = Math.round((save.carDistanceMeters / totalDistSplit) * 100);
  const bikePct = save.motorcycleDistanceMeters > 0 ? 100 - carPct : 0;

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
        gap: 14,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
        <button
          className="game-skew-btn"
          onClick={() => {
            audioManager.playUiClick(650);
            setScreen('menu');
          }}
          style={{ padding: '9px 18px', fontSize: 12.5, display: 'flex', alignItems: 'center', gap: 7, background: 'rgba(17,21,29,0.9)', border: '1px solid rgba(174,183,197,0.28)', color: '#F4F3EF', cursor: 'pointer' }}
        >
          <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
            <ArrowLeft size={16} />
            MENU
          </span>
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#D4BC91' }}>
            LOCAL TELEMETRY & PERSONAL BESTS
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
            DRIVER STATISTICS
          </h2>
        </div>

        <div style={{ fontSize: 11, color: '#AEB7C5', display: 'flex', alignItems: 'center', gap: 5 }}>
          <Shield size={13} color="#2DD4A8" /> Local Browser Records
        </div>
      </div>

      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: 12,
          alignContent: 'start',
        }}
      >
        {[
          { label: 'Driver Level', value: `Lv.${save.playerLevel} (${save.xp} XP)`, icon: <Trophy size={16} color="#D4BC91" /> },
          { label: 'Best Single Run', value: `${save.bestDistance.toLocaleString()} m`, icon: <Route size={16} color="#8CE4EC" /> },
          { label: 'Peak Velocity', value: `${save.bestSpeedKmh} km/h`, icon: <Gauge size={16} color="#6387FF" /> },
          { label: 'Total Distance', value: `${(save.totalDistance / 1000).toFixed(2)} km`, icon: <Route size={16} color="#D4BC91" /> },
          { label: 'Favourite Machine', value: favVehicle.name, icon: favVehicle.kind === 'motorcycle' ? <Bike size={16} color="#9271E8" /> : <Car size={16} color="#8CE4EC" /> },
          { label: 'Near-Miss Passes', value: save.totalNearMisses.toLocaleString(), icon: <Trophy size={16} color="#2DD4A8" /> },
        ].map((card) => (
          <div key={card.label} className="game-hud-pod" style={{ padding: 16, borderRadius: 4 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11.5, color: '#AEB7C5' }}>{card.label}</span>
              {card.icon}
            </div>
            <div className="font-display tabular-nums" style={{ fontSize: 21, fontWeight: 700 }}>{card.value}</div>
          </div>
        ))}

        {/* Cars vs Motorcycles Split */}
        <div className="game-chamfer game-carbon-pattern" style={{ padding: 18, border: '1px solid rgba(140,228,236,0.25)', gridColumn: '1 / -1' }}>
          <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.18em', color: '#D4BC91', marginBottom: 10 }}>
            CARS VS MOTORCYCLES USAGE
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 8 }}>
            <span>Cars: {(save.carDistanceMeters / 1000).toFixed(2)} km ({carPct}%)</span>
            <span>Motorcycles: {(save.motorcycleDistanceMeters / 1000).toFixed(2)} km ({bikePct}%)</span>
          </div>
          <div style={{ height: 8, borderRadius: 99, background: 'rgba(255,255,255,0.08)', overflow: 'hidden', display: 'flex' }}>
            <div style={{ width: `${carPct}%`, background: '#6387FF', height: '100%' }} />
            <div style={{ width: `${bikePct}%`, background: '#9271E8', height: '100%' }} />
          </div>
        </div>

        {/* Recent Runs */}
        <div className="game-hud-pod" style={{ padding: 18, borderRadius: 4, gridColumn: '1 / -1' }}>
          <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.18em', color: '#8CE4EC', marginBottom: 10 }}>
            RECENT SESSIONS (LOCAL STORAGE)
          </div>
          {save.recentRuns.length === 0 ? (
            <div style={{ fontSize: 13, color: '#AEB7C5' }}>No runs recorded yet. Launch a drive to log telemetry.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {save.recentRuns.slice(0, 8).map((r, i) => (
                <div
                  key={`${r.timestamp}-${i}`}
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 8,
                    padding: '8px 11px',
                    borderRadius: 9,
                    background: 'rgba(255,255,255,0.03)',
                    fontSize: 12,
                  }}
                >
                  <strong className="font-display">
                    {getVehicleById(r.vehicleId).name} ({r.mode.toUpperCase()})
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
