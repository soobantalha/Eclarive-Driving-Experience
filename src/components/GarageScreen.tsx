import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Car,
  Check,
  Coins,
  Eye,
  Lock,
  Palette,
  Play,
  RotateCw,
  Sliders,
  Wrench,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import {
  DEFAULT_UPGRADES,
  getEffectiveVehicleStats,
  getUpgradeCost,
  getVehicleById,
  getVehiclesByFilter,
  PAINT_SWATCHES,
  RIM_STYLES,
  UPGRADE_INFO,
} from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import { UpgradeKey, VehicleCategory, VehicleKind } from '../types/game';
import { GaragePreview3D, ShowroomCameraPreset } from './GaragePreview3D';

const UPGRADE_KEYS: UpgradeKey[] = ['engine', 'tires', 'brakes', 'handling', 'nitro'];

const FILTER_OPTIONS: { id: 'all' | VehicleKind | VehicleCategory; label: string }[] = [
  { id: 'all', label: 'All Machines' },
  { id: 'car', label: 'All Cars' },
  { id: 'motorcycle', label: 'All Motorcycles' },
  { id: 'supercar', label: 'Supercars' },
  { id: 'hypercar', label: 'Hypercars' },
  { id: 'sports', label: 'Sports Cars' },
  { id: 'luxury', label: 'Luxury' },
  { id: 'offroad', label: 'Off-Road / SUV' },
  { id: 'superbike', label: 'Superbikes' },
  { id: 'sportbike', label: 'Sportbikes' },
  { id: 'naked', label: 'Naked Street' },
  { id: 'touring', label: 'Touring Bikes' },
  { id: 'adventure', label: 'Adventure' },
  { id: 'cafe_racer', label: 'Café Racers' },
  { id: 'sport_touring', label: 'Sport-Touring' },
];

const CAMERA_PRESETS: { id: ShowroomCameraPreset; label: string }[] = [
  { id: 'hero', label: '360°' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'rear', label: 'Rear' },
  { id: 'interior', label: 'Cockpit' },
];

export const GarageScreen: React.FC = () => {
  const {
    save,
    garageFilter,
    setScreen,
    selectCar,
    purchaseCar,
    setCarColor,
    setVehicleRim,
    upgradeCar,
    startGame,
  } = useGameStore();

  const [filter, setFilter] = useState<'all' | VehicleKind | VehicleCategory>(garageFilter);
  const [inspectedId, setInspectedId] = useState(save.selectedCarId);
  const [tab, setTab] = useState<'specs' | 'finish' | 'upgrades'>('specs');
  const [cameraPreset, setCameraPreset] = useState<ShowroomCameraPreset>('hero');
  const [autoRotate, setAutoRotate] = useState(true);
  const [isCompact, setIsCompact] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 900 : false
  );

  useEffect(() => {
    setFilter(garageFilter);
    const list = getVehiclesByFilter(garageFilter);
    if (list.length > 0 && !list.some((v) => v.id === inspectedId)) {
      setInspectedId(list[0].id);
    }
  }, [garageFilter]);

  useEffect(() => {
    const onResize = () => setIsCompact(window.innerWidth < 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const filteredList = getVehiclesByFilter(filter);
  const vehicle = getVehicleById(inspectedId);
  const isUnlocked = save.unlockedCars.includes(vehicle.id);
  const isSelected = save.selectedCarId === vehicle.id;
  const currentColor = save.carColors[vehicle.id] ?? vehicle.defaultColor;
  const currentRim = save.vehicleRims[vehicle.id] ?? vehicle.defaultRim;
  const upgrades = save.upgrades[vehicle.id] ?? DEFAULT_UPGRADES;
  const effective = getEffectiveVehicleStats(vehicle, upgrades);

  const click = (fn: () => void, pitch = 650) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        background: 'radial-gradient(circle at 52% 38%, #151B27 0%, #080A0F 85%)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(10px, 2vw, 24px)',
        gap: 12,
      }}
    >
      {/* Top Architectural Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            className="btn-secondary"
            onClick={() => click(() => setScreen('menu'))}
            style={{ padding: '9px 14px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 7, fontSize: 12.5 }}
          >
            <ArrowLeft size={16} />
            MENU
          </button>
          <div>
            <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#D4BC91' }}>
              ÉCLARIVE ARCHITECTURAL SHOWROOM
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(16px, 2.2vw, 22px)', letterSpacing: '0.06em' }}>
              {filteredList.length} MACHINES • {save.unlockedCars.length}/19 OWNED
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div
            className="glass-panel"
            style={{ padding: '8px 13px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 7 }}
          >
            <Coins size={16} color="#D4BC91" />
            <span className="font-display tabular-nums" style={{ fontSize: 14 }}>
              {save.credits.toLocaleString()} <span style={{ color: '#8CE4EC', fontSize: 11 }}>VC</span>
            </span>
          </div>

          <button
            className="btn-primary"
            disabled={!isUnlocked}
            onClick={() =>
              click(() => {
                if (isUnlocked) {
                  selectCar(vehicle.id);
                  startGame();
                }
              }, 760)
            }
            style={{
              padding: '9px 18px',
              borderRadius: 10,
              display: 'flex',
              alignItems: 'center',
              gap: 7,
              fontSize: 12.5,
            }}
          >
            <Play size={15} fill="#080A0F" />
            {isUnlocked ? 'DRIVE NOW' : 'LOCKED'}
          </button>
        </div>
      </div>

      {/* Category Filter Strip */}
      <div
        className="custom-scroll"
        style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          overflowY: 'hidden',
          paddingBottom: 4,
          flexShrink: 0,
        }}
      >
        {FILTER_OPTIONS.map((f) => {
          const active = filter === f.id;
          return (
            <button
              key={f.id}
              onClick={() =>
                click(() => {
                  setFilter(f.id);
                  const nextList = getVehiclesByFilter(f.id);
                  if (nextList.length && !nextList.some((v) => v.id === inspectedId)) {
                    setInspectedId(nextList[0].id);
                  }
                }, 680)
              }
              style={{
                padding: '6px 12px',
                borderRadius: 999,
                whiteSpace: 'nowrap',
                fontSize: 11.5,
                fontWeight: active ? 700 : 500,
                cursor: 'pointer',
                background: active ? 'rgba(212, 188, 145, 0.16)' : 'rgba(17, 21, 29, 0.72)',
                border: `1px solid ${active ? '#D4BC91' : 'rgba(174, 183, 197, 0.16)'}`,
                color: active ? '#D4BC91' : '#AEB7C5',
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* Hero 3D Stage + Telemetry Drawer */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: isCompact ? '1fr' : 'minmax(0, 1.55fr) minmax(320px, 0.85fr)',
          gridTemplateRows: isCompact ? 'minmax(220px, 44vh) minmax(0, 1fr)' : '1fr',
          gap: 12,
        }}
      >
        {/* 3D Showroom Hero Stage */}
        <div
          className="glass-panel"
          style={{
            borderRadius: 16,
            position: 'relative',
            overflow: 'hidden',
            minHeight: 210,
          }}
        >
          <GaragePreview3D
            carId={vehicle.id}
            colorHex={currentColor}
            rimStyle={currentRim}
            cameraPreset={cameraPreset}
            autoRotate={autoRotate}
          />

          {/* Top-Left Machine Titleplate */}
          <div style={{ position: 'absolute', top: 14, left: 16, pointerEvents: 'none', maxWidth: '65%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span
                className="font-display"
                style={{
                  fontSize: 10,
                  padding: '2px 8px',
                  borderRadius: 999,
                  background: 'rgba(212, 188, 145, 0.16)',
                  border: '1px solid rgba(212, 188, 145, 0.4)',
                  color: '#D4BC91',
                  letterSpacing: '0.14em',
                }}
              >
                CLASS {vehicle.performanceClass}
              </span>
              <span className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.16em', color: '#8CE4EC' }}>
                {vehicle.categoryLabel.toUpperCase()}
              </span>
            </div>
            <div className="font-display" style={{ fontSize: 'clamp(20px, 2.8vw, 30px)', fontWeight: 700, color: '#F4F3EF' }}>
              {vehicle.name}
            </div>
            <div style={{ fontSize: 11.5, color: '#AEB7C5', marginTop: 2 }}>
              {vehicle.seriesLabel} • Drag to orbit 360° • Scroll to zoom
            </div>
          </div>

          {/* Top-Right Camera Angle Presets (moves cleanly above bottom dock on narrow phones) */}
          <div
            className="showroom-cam-bar"
            style={{
              position: 'absolute',
              top: 14,
              right: 14,
              display: 'flex',
              gap: 5,
              flexWrap: 'wrap',
              justifyContent: 'flex-end',
              maxWidth: 260,
            }}
          >
            {CAMERA_PRESETS.map((cp) => (
              <button
                key={cp.id}
                onClick={() => click(() => setCameraPreset(cp.id), 700)}
                className="game-skew-btn"
                style={{
                  padding: '5px 10px',
                  fontSize: 10.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: cameraPreset === cp.id ? 'linear-gradient(135deg, rgba(99,135,255,0.42), rgba(27,32,43,0.92))' : 'rgba(8, 10, 15, 0.84)',
                  border: `1px solid ${cameraPreset === cp.id ? '#8CE4EC' : 'rgba(174, 183, 197, 0.22)'}`,
                  color: '#F4F3EF',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  <Eye size={11} />
                  {cp.label}
                </span>
              </button>
            ))}
            <button
              onClick={() => click(() => setAutoRotate((v) => !v), 660)}
              title="Toggle turntable rotation"
              className="game-skew-btn"
              style={{
                padding: '5px 9px',
                cursor: 'pointer',
                background: autoRotate ? 'rgba(212, 188, 145, 0.25)' : 'rgba(8, 10, 15, 0.84)',
                border: `1px solid ${autoRotate ? '#D4BC91' : 'rgba(174, 183, 197, 0.22)'}`,
                color: '#D4BC91',
              }}
            >
              <span><RotateCw size={12} /></span>
            </button>
          </div>

          {/* Bottom-Right Primary Ownership Action */}
          <div
            style={{
              position: 'absolute',
              bottom: 14,
              right: 14,
              left: 14,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              pointerEvents: 'none',
            }}
          >
            <div
              className="game-hud-pod"
              style={{
                padding: '6px 12px',
                borderRadius: 4,
                fontSize: 11.5,
                fontWeight: 700,
                letterSpacing: '0.06em',
                color: isUnlocked ? '#2DD4A8' : '#D4BC91',
                pointerEvents: 'auto',
              }}
            >
              {isUnlocked ? (isSelected ? 'ACTIVE IN GARAGE' : 'OWNED • READY TO DRIVE') : `LOCKED • ${vehicle.unlockRule.label}`}
            </div>

            <div style={{ pointerEvents: 'auto' }}>
              {isUnlocked ? (
                <button
                  className={isSelected ? 'game-skew-btn' : 'game-skew-btn game-skew-btn-gold'}
                  onClick={() =>
                    click(() => {
                      selectCar(vehicle.id);
                      analyticsClient.trackEvent('vehicle_selected', { vehicle: vehicle.id });
                    }, 760)
                  }
                  style={{
                    padding: '10px 22px',
                    fontSize: 12.5,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 6,
                    cursor: 'pointer',
                    background: isSelected ? 'rgba(17,21,29,0.92)' : undefined,
                    border: isSelected ? '1px solid rgba(45,212,168,0.6)' : undefined,
                    color: isSelected ? '#2DD4A8' : '#080A0F',
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <Check size={15} />
                    {isSelected ? 'EQUIPPED' : 'SELECT MACHINE'}
                  </span>
                </button>
              ) : (
                <button
                  className="game-skew-btn game-skew-btn-gold"
                  disabled={save.credits < vehicle.price || vehicle.price === 0}
                  onClick={() => click(() => purchaseCar(vehicle.id), 820)}
                  style={{
                    padding: '10px 22px',
                    fontSize: 12.5,
                    fontWeight: 800,
                    letterSpacing: '0.08em',
                    display: 'flex',
                    alignItems: 'center',
                    gap: 7,
                    cursor: save.credits < vehicle.price || vehicle.price === 0 ? 'not-allowed' : 'pointer',
                    opacity: save.credits < vehicle.price || vehicle.price === 0 ? 0.55 : 1,
                  }}
                >
                  <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <Lock size={14} />
                    {vehicle.price > 0 ? `UNLOCK • ${vehicle.price.toLocaleString()} VC` : vehicle.unlockRule.label}
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right Specs / Finish / Upgrades Panel */}
        <div
          className="game-chamfer game-carbon-pattern"
          style={{
            border: '1px solid rgba(140,228,236,0.2)',
            background: 'linear-gradient(165deg, rgba(22,27,36,0.95) 0%, rgba(8,10,15,0.97) 100%)',
            padding: 16,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <div style={{ display: 'flex', gap: 6, marginBottom: 12 }}>
            {[
              { id: 'specs' as const, label: 'Specs', icon: <Sliders size={13} /> },
              { id: 'finish' as const, label: 'Paint & Rims', icon: <Palette size={13} /> },
              { id: 'upgrades' as const, label: 'Tuning', icon: <Wrench size={13} /> },
            ].map((tb) => (
              <button
                key={tb.id}
                className={tab === tb.id ? 'game-skew-btn game-skew-btn-gold' : 'game-skew-btn'}
                onClick={() => click(() => setTab(tb.id))}
                style={{
                  flex: 1,
                  padding: '8px 10px',
                  fontSize: 11.5,
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 5,
                  background: tab === tb.id ? undefined : 'rgba(17,21,29,0.85)',
                  border: tab === tb.id ? undefined : '1px solid rgba(174,183,197,0.2)',
                  color: tab === tb.id ? '#080A0F' : '#F4F3EF',
                }}
              >
                <span style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
                  {tb.icon}
                  {tb.label}
                </span>
              </button>
            ))}
          </div>

          <div className="custom-scroll" style={{ flex: 1, paddingRight: 4 }}>
            {tab === 'specs' && (
              <div>
                <p style={{ color: '#AEB7C5', fontSize: 12.5, lineHeight: 1.55, marginTop: 0 }}>
                  {vehicle.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
                  <div style={{ padding: '9px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(174,183,197,0.12)' }}>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>SIM. TOP SPEED</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, color: '#8CE4EC', marginTop: 2 }}>
                      {effective.maxSpeedKmh} km/h
                    </div>
                  </div>
                  <div style={{ padding: '9px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(174,183,197,0.12)' }}>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>SIM. MASS</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, color: '#F4F3EF', marginTop: 2 }}>
                      {vehicle.stats.massKg} kg
                    </div>
                  </div>
                  <div style={{ padding: '9px 10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(174,183,197,0.12)' }}>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>CHASSIS</div>
                    <div className="font-display" style={{ fontSize: 13, color: '#D4BC91', marginTop: 4 }}>
                      {vehicle.kind === 'motorcycle' ? '2-WHEEL' : '4-WHEEL'}
                    </div>
                  </div>
                </div>

                {[
                  { label: 'Top Speed Index', val: effective.topSpeedRating, color: '#8CE4EC' },
                  { label: 'Acceleration', val: effective.accelRating, color: '#6387FF' },
                  { label: 'Handling & Agility', val: effective.handlingRating, color: '#9271E8' },
                  { label: 'Braking Response', val: effective.brakingRating, color: '#D4BC91' },
                ].map((bar) => (
                  <div key={bar.label} style={{ marginBottom: 11 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: '#AEB7C5' }}>{bar.label}</span>
                      <span className="font-display tabular-nums">{Math.round(bar.val)} / 115</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 99, background: 'rgba(255,255,255,0.08)' }}>
                      <div
                        style={{
                          width: `${Math.min(100, (bar.val / 115) * 100)}%`,
                          height: '100%',
                          borderRadius: 99,
                          background: bar.color,
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                  </div>
                ))}

                <div style={{ fontSize: 11, color: '#AEB7C5', opacity: 0.78, marginTop: 10 }}>
                  * Simulated performance metrics grounded in ÉCLARIVE physics balancing, not manufacturer claims.
                </div>
              </div>
            )}

            {tab === 'finish' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.16em', color: '#D4BC91', marginBottom: 8 }}>
                    BESPOKE EXTERIOR PAINT
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                    {PAINT_SWATCHES.map((sw) => {
                      const active = currentColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          onClick={() => click(() => setCarColor(vehicle.id, sw.hex), 720)}
                          style={{
                            padding: 7,
                            borderRadius: 10,
                            background: active ? 'rgba(212,188,145,0.14)' : 'rgba(255,255,255,0.03)',
                            border: `1px solid ${active ? '#D4BC91' : 'rgba(174,183,197,0.14)'}`,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 5,
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              width: 24,
                              height: 24,
                              borderRadius: '50%',
                              background: sw.hex,
                              border: '1px solid rgba(255,255,255,0.35)',
                            }}
                          />
                          <span style={{ fontSize: 9.5, color: '#AEB7C5', textAlign: 'center' }}>{sw.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.16em', color: '#D4BC91', marginBottom: 8 }}>
                    WHEEL ARCHITECTURE
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {RIM_STYLES.map((rm) => {
                      const active = currentRim === rm.id;
                      return (
                        <button
                          key={rm.id}
                          onClick={() => click(() => setVehicleRim(vehicle.id, rm.id), 720)}
                          style={{
                            padding: '9px 12px',
                            borderRadius: 10,
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            background: active ? 'rgba(99,135,255,0.16)' : 'rgba(255,255,255,0.03)',
                            border: `1px solid ${active ? '#6387FF' : 'rgba(174,183,197,0.14)'}`,
                            color: '#F4F3EF',
                            cursor: 'pointer',
                            fontSize: 12,
                          }}
                        >
                          <span className="font-display">{rm.name}</span>
                          <span style={{ fontSize: 10.5, color: '#D4BC91' }}>{rm.tag}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {tab === 'upgrades' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
                {UPGRADE_KEYS.map((key) => {
                  const info = UPGRADE_INFO[key];
                  const lvl = upgrades[key] ?? 1;
                  const maxed = lvl >= 5;
                  const cost = maxed ? 0 : getUpgradeCost(key, lvl);
                  const canBuy = isUnlocked && !maxed && save.credits >= cost;
                  return (
                    <div
                      key={key}
                      style={{
                        padding: 11,
                        borderRadius: 11,
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid rgba(174,183,197,0.12)',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                        <strong className="font-display" style={{ fontSize: 12.5 }}>{info.label}</strong>
                        <span className="font-display" style={{ fontSize: 11.5, color: '#D4BC91' }}>
                          STAGE {lvl}/5
                        </span>
                      </div>
                      <div style={{ fontSize: 11, color: '#AEB7C5', marginBottom: 8 }}>{info.description}</div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <div
                              key={s}
                              style={{
                                flex: 1,
                                height: 5,
                                borderRadius: 4,
                                background: s <= lvl ? '#D4BC91' : 'rgba(255,255,255,0.1)',
                              }}
                            />
                          ))}
                        </div>
                        <button
                          className="btn-secondary"
                          disabled={!canBuy}
                          onClick={() => click(() => upgradeCar(vehicle.id, key), 780)}
                          style={{ padding: '5px 11px', borderRadius: 8, fontSize: 11 }}
                        >
                          {maxed ? 'MAXED' : !isUnlocked ? 'LOCKED' : `${cost} VC`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Fleet Strip */}
      <div
        className="custom-scroll"
        style={{
          display: 'flex',
          gap: 9,
          overflowX: 'auto',
          overflowY: 'hidden',
          paddingBottom: 4,
          flexShrink: 0,
        }}
      >
        {filteredList.map((item) => {
          const active = item.id === vehicle.id;
          const unlocked = save.unlockedCars.includes(item.id);
          const selected = save.selectedCarId === item.id;
          return (
            <button
              key={item.id}
              onClick={() => click(() => setInspectedId(item.id), 680)}
              className="game-hud-pod"
              style={{
                minWidth: 172,
                padding: '10px 14px',
                borderRadius: 4,
                clipPath: 'polygon(10px 0, 100% 0, calc(100% - 10px) 100%, 0 100%)',
                textAlign: 'left',
                cursor: 'pointer',
                background: active
                  ? 'linear-gradient(145deg, rgba(212,188,145,0.22), rgba(27,32,43,0.95))'
                  : 'rgba(17, 21, 29, 0.84)',
                borderColor: active ? '#D4BC91' : 'rgba(174, 183, 197, 0.18)',
                color: '#F4F3EF',
                flexShrink: 0,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, fontSize: 10, color: '#8CE4EC' }}>
                  {item.kind === 'motorcycle' ? <Bike size={12} /> : <Car size={12} />}
                  {item.performanceClass}
                </span>
                {selected ? (
                  <span style={{ fontSize: 9.5, color: '#2DD4A8', fontWeight: 700 }}>ACTIVE</span>
                ) : !unlocked ? (
                  <Lock size={11} color="#D4BC91" />
                ) : null}
              </div>
              <div className="font-display" style={{ fontSize: 13, fontWeight: 700 }}>{item.name}</div>
              <div style={{ fontSize: 10.5, color: '#AEB7C5', marginTop: 2 }}>{item.categoryLabel}</div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
