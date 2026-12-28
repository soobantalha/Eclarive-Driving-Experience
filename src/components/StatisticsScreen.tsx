import React from 'react';
import { ArrowLeft, Bike, Car, Crown, Gauge, Play, Route, Shield, Trophy } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { CAREER_LEVELS } from '../data/levels';
import { getEstimatedPowerPs, getVehicleById } from '../data/vehicles';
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

  const kpis = [
    { label: 'PEAK SPEED', value: `${save.bestSpeedKmh}`, unit: 'KM/H', color: '#6FE3EE', icon: <Gauge size={13} /> },
    { label: 'BEST RUN', value: save.bestDistance.toLocaleString(), unit: 'M', color: '#F5B53F', icon: <Route size={13} /> },
    { label: 'TOTAL DISTANCE', value: (save.totalDistance / 1000).toFixed(2), unit: 'KM', color: '#A58BFF', icon: <Route size={13} /> },
    { label: 'FAVOURITE', value: favVehicle.name, unit: `${getEstimatedPowerPs(favVehicle)} PS`, color: '#F4F1EA', icon: favVehicle.kind === 'motorcycle' ? <Bike size={13} /> : <Car size={13} /> },
    { label: 'NEAR MISSES', value: save.totalNearMisses.toLocaleString(), unit: 'PASSES', color: '#3FE0A0', icon: <Trophy size={13} /> },
    { label: 'OWNED', value: `${save.unlockedCars.length}`, unit: 'VEHICLES', color: '#F5B53F', icon: <Crown size={13} /> },
  ];

  return (
    <div className="ev-shell">
      <div className="ev-garage__top">
        <button
          className="ev-iconbtn"
          onClick={() => {
            audioManager.unlock();
            audioManager.playUiClick(660);
            setScreen('menu');
          }}
          aria-label="Back to menu"
        >
          <ArrowLeft size={16} />
        </button>
        <div className="ev-shell__title">
          STATISTICS
          <small>DRIVER DOSSIER</small>
        </div>
        <div className="ev-garage__spacer" />
        <button className="gx-btn gx-btn--fire gx-btn--sm" onClick={() => { audioManager.unlock(); audioManager.playUiClick(800); setScreen('rivals'); }}>
          <Play size={12} fill="#080A0F" /> RIVALS
        </button>
        <div className="ev-credits">
          <Shield size={13} color="#3FE0A0" /> LOCAL
        </div>
      </div>

      <div className="ev-body">
        <div className="ev-profile">
          <img src="/art/mode-night.jpg" alt="" />
          <div className="ev-avatar">{driverName.slice(0, 1).toUpperCase()}</div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span style={{ fontFamily: 'var(--e11-display)', fontWeight: 800, fontSize: 20, letterSpacing: '0.04em' }}>
                {driverName.toUpperCase()}
              </span>
              <span className="ev-tag ev-tag--gold">LV.{save.playerLevel}</span>
            </div>
            <div className="ev-banner__sub" style={{ marginTop: 2 }}>
              {save.completedLevels.length}/{CAREER_LEVELS.length} STAGES · {save.totalRuns} DRIVES · {save.credits.toLocaleString()} VC
            </div>
          </div>
          <div style={{ minWidth: 170, flex: '0 1 240px' }}>
            <div className="ev-setrow__head" style={{ marginBottom: 4 }}>
              <span>XP</span>
              <b>{save.xp.toLocaleString()} / {nextLevelXp.toLocaleString()}</b>
            </div>
            <div className="ev-bar__track">
              <div className="ev-bar__fill" style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg, #F5B53F, #6FE3EE)' }} />
            </div>
          </div>
        </div>

        <div className="ev-kpis">
          {kpis.map((k) => (
            <div key={k.label} className="gx-card" style={{ padding: '10px 12px', borderTop: `2px solid ${k.color}` }}>
              <span style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {k.label}
                <span style={{ color: k.color }}>{k.icon}</span>
              </span>
              <strong style={{ color: k.color, fontSize: 17, display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {k.value}
              </strong>
              {k.unit && <span style={{ fontFamily: 'var(--e11-mono)', fontSize: 8, color: '#8e99a6' }}>{k.unit}</span>}
            </div>
          ))}
        </div>

        <div className="ev-panelbox" style={{ padding: 10 }}>
          <div className="ev-panel-title">CARS VS MOTORCYCLES</div>
          <div className="ev-dotbar" style={{ marginTop: 6 }}>
            <div style={{ width: `${carPct}%`, background: 'linear-gradient(90deg, #F5B53F, #FFD37A)' }} />
            <div style={{ width: `${bikePct}%`, background: 'linear-gradient(90deg, #6FE3EE, #A58BFF)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6, fontFamily: 'var(--e11-display)', fontSize: 10.5, letterSpacing: '0.08em' }}>
            <span style={{ color: '#F5B53F' }}>CARS {(save.carDistanceMeters / 1000).toFixed(2)} KM · {carPct}%</span>
            <span style={{ color: '#6FE3EE' }}>BIKES {(save.motorcycleDistanceMeters / 1000).toFixed(2)} KM · {bikePct}%</span>
          </div>
        </div>

        <div className="ev-panelbox" style={{ padding: 10 }}>
          <div className="ev-panel-title">RECENT RUNS</div>
          {save.recentRuns.length === 0 ? (
            <div style={{ fontSize: 11, color: '#8e99a6' }}>No drives logged yet.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {save.recentRuns.slice(0, 8).map((r, i) => (
                <div key={`${r.timestamp}-${i}`} className="ev-lbrow">
                  <span className="ev-lbrow__name">
                    {getVehicleById(r.vehicleId).name}
                    <span className="ev-lbrow__sub" style={{ display: 'block' }}>{r.mode.replace('_', ' ').toUpperCase()}</span>
                  </span>
                  <span className="ev-lbrow__sub">{r.maxSpeedKmh} KM/H · {r.nearMisses} NM</span>
                  <span className="ev-lbrow__val">{r.distanceMeters.toLocaleString()} M</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
