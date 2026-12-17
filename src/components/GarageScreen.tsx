import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bike,
  Car,
  Check,
  ChevronLeft,
  ChevronRight,
  Coins,
  Eye,
  Layers,
  Lock,
  Palette,
  Play,
  RotateCw,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import {
  DECAL_STYLES,
  DEFAULT_UPGRADES,
  getEffectiveVehicleStats,
  getEstimatedPowerPs,
  getEstimatedZeroToHundred,
  getUpgradeCost,
  getVehicleById,
  getVehicleHighlights,
  getVehiclesByFilter,
  PAINT_SWATCHES,
  RIM_STYLES,
  UPGRADE_INFO,
  VEHICLES,
} from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import { DecalStyle, UpgradeKey, VehicleCategory, VehicleKind } from '../types/game';
import { GaragePreview3D, ShowroomCameraPreset } from './GaragePreview3D';

const UPGRADE_KEYS: UpgradeKey[] = ['engine', 'tires', 'brakes', 'handling', 'nitro'];

const FILTER_OPTIONS: { id: 'all' | VehicleKind | VehicleCategory; label: string }[] = [
  { id: 'all', label: 'ALL' },
  { id: 'car', label: 'CARS' },
  { id: 'motorcycle', label: 'BIKES' },
  { id: 'supercar', label: 'SUPERCARS' },
  { id: 'hypercar', label: 'HYPERCARS' },
  { id: 'sports', label: 'SPORTS' },
  { id: 'luxury', label: 'LUXURY' },
  { id: 'offroad', label: 'SUV / 4X4' },
  { id: 'superbike', label: 'SUPERBIKES' },
  { id: 'sportbike', label: 'SPORTBIKES' },
  { id: 'naked', label: 'NAKED' },
  { id: 'touring', label: 'TOURING' },
  { id: 'adventure', label: 'ADVENTURE' },
  { id: 'cafe_racer', label: 'CAFÉ RACER' },
  { id: 'sport_touring', label: 'SPORT-TOURING' },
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
    screen,
    garageFilter,
    setScreen,
    selectCar,
    purchaseCar,
    setCarColor,
    setVehicleRim,
    setVehicleDecal,
    upgradeCar,
    startGame,
  } = useGameStore();

  const [filter, setFilter] = useState<'all' | VehicleKind | VehicleCategory>(garageFilter);
  const [inspectedId, setInspectedId] = useState(save.selectedCarId);
  const [tab, setTab] = useState<'specs' | 'customize' | 'upgrades' | 'collection'>(
    screen === 'showroom' ? 'collection' : 'specs'
  );
  const [customSubTab, setCustomSubTab] = useState<'paint' | 'rims' | 'decals'>('paint');
  const [cameraPreset, setCameraPreset] = useState<ShowroomCameraPreset>('hero');
  const [autoRotate, setAutoRotate] = useState(true);
  const [vp, setVp] = useState({
    w: typeof window !== 'undefined' ? window.innerWidth : 1280,
    h: typeof window !== 'undefined' ? window.innerHeight : 800,
  });

  useEffect(() => {
    setFilter(garageFilter);
    const list = getVehiclesByFilter(garageFilter);
    if (list.length > 0 && !list.some((v) => v.id === inspectedId)) {
      setInspectedId(list[0].id);
    }
  }, [garageFilter]);

  useEffect(() => {
    if (screen === 'showroom') setTab('collection');
  }, [screen]);

  useEffect(() => {
    const onResize = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const isShortLandscape = vp.h <= 500 && vp.w > vp.h;
  const isPortraitCompact = vp.w < 860 && !isShortLandscape;

  const filteredList = getVehiclesByFilter(filter);
  const curIdx = Math.max(
    0,
    filteredList.findIndex((v) => v.id === inspectedId)
  );
  const vehicle = getVehicleById(inspectedId);
  const isUnlocked = save.unlockedCars.includes(vehicle.id);
  const isSelected = save.selectedCarId === vehicle.id;
  const currentColor = save.carColors[vehicle.id] ?? vehicle.defaultColor;
  const currentRim = save.vehicleRims[vehicle.id] ?? vehicle.defaultRim;
  const currentDecal: DecalStyle = save.vehicleDecals?.[vehicle.id] ?? 'none';
  const upgrades = save.upgrades[vehicle.id] ?? DEFAULT_UPGRADES;
  const effective = getEffectiveVehicleStats(vehicle, upgrades);
  const isMph = save.settings.units === 'mph';
  const displayTopSpeed = isMph
    ? `${Math.round(effective.maxSpeedKmh * 0.621371)} MPH`
    : `${effective.maxSpeedKmh} KM/H`;
  const simPowerPs = getEstimatedPowerPs(vehicle, upgrades);
  const simZero100 = getEstimatedZeroToHundred(vehicle, upgrades);
  const vehHighlights = getVehicleHighlights(vehicle);

  const click = (fn: () => void, pitch = 650) => {
    audioManager.playUiClick(pitch);
    fn();
  };

  const stepVehicle = (dir: -1 | 1) => {
    if (filteredList.length === 0) return;
    const next = filteredList[(curIdx + dir + filteredList.length) % filteredList.length];
    if (next) click(() => setInspectedId(next.id), 700);
  };

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 25,
        background:
          'radial-gradient(circle at 42% 38%, rgba(28,36,56,0.78) 0%, rgba(7,10,18,0.88) 85%)',
        backdropFilter: 'blur(12px)',
        display: 'flex',
        flexDirection: 'column',
        padding: isShortLandscape ? '8px 14px' : 'clamp(10px, 2vw, 22px)',
        gap: isShortLandscape ? 6 : 10,
      }}
    >
      {/* TOP BAR */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: isShortLandscape ? 'nowrap' : 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="aaa-btn-cyan"
            onClick={() => click(() => setScreen('menu'))}
            style={{ padding: isShortLandscape ? '7px 12px' : '9px 16px', display: 'flex', alignItems: 'center', gap: 6, fontSize: 11.5 }}
          >
            <ArrowLeft size={15} />
            MENU
          </button>
          <div>
            <div className="font-display ec-landscape-hide" style={{ fontSize: 9.5, letterSpacing: '0.2em', color: '#00E5FF' }}>
              ÉCLARIVE SHOWROOM & COLLECTION
            </div>
            <h2 className="font-display" style={{ margin: 0, fontSize: isShortLandscape ? 15 : 'clamp(16px, 2.2vw, 21px)', letterSpacing: '0.06em' }}>
              GARAGE ({filteredList.length}) • {save.unlockedCars.length}/{VEHICLES.length} OWNED
            </h2>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="aaa-frame" style={{ padding: isShortLandscape ? '5px 10px' : '8px 13px', display: 'flex', alignItems: 'center', gap: 6 }}>
            <Coins size={15} color="#F59E0B" />
            <span className="font-display tabular-nums" style={{ fontSize: isShortLandscape ? 12.5 : 14, fontWeight: 700 }}>
              {save.credits.toLocaleString()} <span style={{ color: '#00E5FF', fontSize: 10.5 }}>VC</span>
            </span>
          </div>

          <button
            className={isUnlocked ? 'aaa-btn-gold' : 'aaa-btn-slate'}
            disabled={!isUnlocked && (save.credits < vehicle.price || vehicle.price === 0)}
            onClick={() =>
              click(() => {
                if (isUnlocked) {
                  selectCar(vehicle.id);
                  startGame();
                } else {
                  purchaseCar(vehicle.id);
                }
              }, 760)
            }
            style={{
              padding: isShortLandscape || isPortraitCompact ? '6px 12px' : '9px 18px',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              fontSize: isShortLandscape || isPortraitCompact ? 10.5 : 12,
            }}
          >
            {isUnlocked ? <Play size={12} fill="#080A0F" /> : <Lock size={12} />}
            {isUnlocked ? 'DRIVE NOW »' : vehicle.price > 0 ? `UNLOCK ${vehicle.price.toLocaleString()}` : 'LOCKED'}
          </button>
        </div>
      </div>

      {/* CATEGORY FILTER STRIP */}
      <div
        className="custom-scroll"
        style={{
          display: 'flex',
          gap: 6,
          overflowX: 'auto',
          overflowY: 'hidden',
          paddingBottom: 3,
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
              className={active ? 'aaa-btn-gold' : 'aaa-btn-slate'}
              style={{
                padding: isShortLandscape || isPortraitCompact ? '4px 9px' : '6px 13px',
                whiteSpace: 'nowrap',
                fontSize: 10,
                flexShrink: 0,
              }}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      {/* MAIN TWO-PANEL SHOWROOM */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: isPortraitCompact
            ? '1fr'
            : isShortLandscape
            ? 'minmax(0, 1.15fr) minmax(270px, 0.95fr)'
            : 'minmax(0, 1.45fr) minmax(330px, 0.9fr)',
          gridTemplateRows: isPortraitCompact ? 'minmax(200px, 38vh) minmax(0, 1fr)' : 'minmax(0, 1fr)',
          gap: isShortLandscape ? 8 : 12,
        }}
      >
        {/* 3D SHOWCASE STAGE WITH < / > CAROUSEL ARROWS */}
        <div
          className="aaa-frame"
          style={{
            position: 'relative',
            overflow: 'hidden',
            minHeight: isShortLandscape ? 160 : 210,
          }}
        >
          <GaragePreview3D
            carId={vehicle.id}
            colorHex={currentColor}
            rimStyle={currentRim}
            decalStyle={currentDecal}
            cameraPreset={cameraPreset}
            autoRotate={autoRotate}
          />

          {/* Top-Left Titleplate */}
          <div style={{ position: 'absolute', top: 10, left: 14, pointerEvents: 'none', maxWidth: '64%' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 3, flexWrap: 'wrap' }}>
              <span
                className="font-display"
                style={{
                  fontSize: 9.5,
                  padding: '2px 7px',
                  background: 'rgba(255, 42, 109, 0.24)',
                  border: '1px solid #FF2A6D',
                  color: '#FF9BB8',
                  fontWeight: 800,
                }}
              >
                CLASS {vehicle.performanceClass}
              </span>
              <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.14em', color: '#00E5FF' }}>
                {vehicle.categoryLabel.toUpperCase()}
              </span>
            </div>
            <div className="font-display" style={{ fontSize: isShortLandscape ? 17 : 'clamp(19px, 2.5vw, 27px)', fontWeight: 800, lineHeight: 1.08 }}>
              {vehicle.name.toUpperCase()}
            </div>
            <div className="ec-landscape-hide" style={{ fontSize: 11, color: '#AEB7C5', marginTop: 2 }}>
              Drag 360° • Scroll zoom • Paint/Rims/Decals live
            </div>
          </div>

          {/* Left/Right Showcase Carousel Arrows */}
          <button
            type="button"
            className="aaa-btn-cyan"
            onClick={() => stepVehicle(-1)}
            aria-label="Previous Machine"
            style={{
              position: 'absolute',
              left: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 34,
              height: 44,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronLeft size={20} />
          </button>

          <button
            type="button"
            className="aaa-btn-cyan"
            onClick={() => stepVehicle(1)}
            aria-label="Next Machine"
            style={{
              position: 'absolute',
              right: 10,
              top: '50%',
              transform: 'translateY(-50%)',
              width: 34,
              height: 44,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ChevronRight size={20} />
          </button>

          {/* Bottom Controls Row inside Stage: Camera Presets + Ownership CTA */}
          <div
            style={{
              position: 'absolute',
              bottom: 10,
              left: 12,
              right: 12,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 6,
              flexWrap: 'wrap',
              pointerEvents: 'none',
            }}
          >
            <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap', pointerEvents: 'auto' }}>
              {CAMERA_PRESETS.map((cp) => (
                <button
                  key={cp.id}
                  onClick={() => click(() => setCameraPreset(cp.id), 700)}
                  className={cameraPreset === cp.id ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                  style={{ padding: '4px 8px', fontSize: 9.5, display: 'inline-flex', alignItems: 'center', gap: 3 }}
                >
                  <Eye size={10} />
                  {cp.label}
                </button>
              ))}
              <button
                onClick={() => click(() => setAutoRotate((v) => !v), 660)}
                title="Toggle Auto-Rotate"
                aria-label="Toggle Auto-Rotate"
                className={autoRotate ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                style={{ padding: '4px 7px' }}
              >
                <RotateCw size={11} />
              </button>
            </div>

            <div style={{ pointerEvents: 'auto' }}>
              {isUnlocked ? (
                <button
                  className={isSelected ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                  onClick={() =>
                    click(() => {
                      selectCar(vehicle.id);
                      analyticsClient.trackEvent('vehicle_selected', { vehicle: vehicle.id });
                    }, 760)
                  }
                  style={{ padding: '6px 12px', fontSize: 10.5, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Check size={13} />
                  {isSelected ? 'SELECTED ✓' : 'SELECT MACHINE'}
                </button>
              ) : (
                <button
                  className="aaa-btn-gold"
                  disabled={save.credits < vehicle.price || vehicle.price === 0}
                  onClick={() => click(() => purchaseCar(vehicle.id), 820)}
                  style={{ padding: '7px 14px', fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 5 }}
                >
                  <Lock size={13} />
                  {vehicle.price > 0 ? `BUY ${vehicle.price.toLocaleString()} VC` : vehicle.unlockRule.label}
                </button>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT INSPECTOR & CUSTOMIZATION CONSOLE */}
        <div
          className="aaa-frame game-carbon-pattern"
          style={{
            padding: isShortLandscape ? 10 : 14,
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
            gap: 10,
          }}
        >
          {/* Console Drawer Tabs */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5, flexShrink: 0 }}>
            {[
              { id: 'specs' as const, label: 'Specs', icon: <Sliders size={12} /> },
              { id: 'customize' as const, label: 'Customize', icon: <Palette size={12} /> },
              { id: 'upgrades' as const, label: 'Upgrade', icon: <Wrench size={12} /> },
              { id: 'collection' as const, label: 'Collection', icon: <Layers size={12} /> },
            ].map((tb) => {
              const active = tab === tb.id;
              return (
                <button
                  key={tb.id}
                  className={active ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                  onClick={() => click(() => setTab(tb.id))}
                  style={{
                    padding: isShortLandscape || isPortraitCompact ? '5px 4px' : '8px 6px',
                    fontSize: 10,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 4,
                  }}
                >
                  {tb.icon}
                  <span>{tb.label}</span>
                </button>
              );
            })}
          </div>

          <div className="custom-scroll" style={{ flex: 1, minHeight: 0, paddingRight: 4 }}>
            {tab === 'specs' && (
              <div>
                <p style={{ color: '#AEB7C5', fontSize: 12, lineHeight: 1.5, marginTop: 0, marginBottom: 12 }}>
                  {vehicle.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, marginBottom: 10 }}>
                  <div className="aaa-frame" style={{ padding: '8px 9px' }}>
                    <div style={{ fontSize: 9, color: '#AEB7C5' }}>SIM. TOP SPEED</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 800, color: '#00E5FF', marginTop: 2 }}>
                      {displayTopSpeed}
                    </div>
                  </div>
                  <div className="aaa-frame" style={{ padding: '8px 9px' }}>
                    <div style={{ fontSize: 9, color: '#AEB7C5' }}>SIM. OUTPUT</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 800, color: '#F59E0B', marginTop: 2 }}>
                      {simPowerPs} PS
                    </div>
                  </div>
                  <div className="aaa-frame" style={{ padding: '8px 9px' }}>
                    <div style={{ fontSize: 9, color: '#AEB7C5' }}>0–100 KM/H</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 800, color: '#FF2A6D', marginTop: 2 }}>
                      {simZero100}s
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#C8D0DC', marginBottom: 10, padding: '6px 10px', background: 'rgba(8,10,16,0.65)', border: '1px solid rgba(212,188,145,0.22)' }}>
                  <span>{vehicle.drivetrain ?? (vehicle.kind === 'motorcycle' ? '2WD' : 'AWD')} • {vehicle.stats.massKg} KG</span>
                  <strong className="font-display tabular-nums" style={{ color: '#D4BC91' }}>
                    {vehicle.price === 0 ? 'STARTER (FREE)' : `${vehicle.price.toLocaleString()} VC`}
                  </strong>
                </div>

                {[
                  { label: 'Top Speed Index', val: effective.topSpeedRating, color: '#00E5FF' },
                  { label: 'Acceleration', val: effective.accelRating, color: '#FF2A6D' },
                  { label: 'Handling & Agility', val: effective.handlingRating, color: '#9271E8' },
                  { label: 'Braking Response', val: effective.brakingRating, color: '#F59E0B' },
                ].map((bar) => (
                  <div key={bar.label} style={{ marginBottom: 8 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, marginBottom: 3 }}>
                      <span style={{ color: '#C8D0DC' }}>{bar.label}</span>
                      <span className="font-display tabular-nums" style={{ fontWeight: 700 }}>{Math.round(bar.val)} / 125</span>
                    </div>
                    <div style={{ height: 5.5, background: 'rgba(255,255,255,0.08)' }}>
                      <div
                        style={{
                          width: `${Math.min(100, (bar.val / 125) * 100)}%`,
                          height: '100%',
                          background: bar.color,
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                  </div>
                ))}

                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 10 }}>
                  {vehHighlights.slice(0, 3).map((hl) => (
                    <div key={hl} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, color: '#CBD5E1' }}>
                      <Check size={11} color="#8CE4EC" style={{ flexShrink: 0 }} />
                      <span>{hl}</span>
                    </div>
                  ))}
                </div>

                <div style={{ fontSize: 10.5, color: '#94a3b8', marginTop: 8 }}>
                  * Balanced gameplay telemetry; {isUnlocked ? (isSelected ? 'Currently Equipped.' : 'Owned and ready.') : `Unlock requirement: ${vehicle.unlockRule.label}.`}
                </div>
              </div>
            )}

            {tab === 'customize' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {([
                    { id: 'paint', label: 'PAINT' },
                    { id: 'rims', label: 'RIMS' },
                    { id: 'decals', label: 'DECALS' },
                  ] as const).map((sub) => (
                    <button
                      key={sub.id}
                      onClick={() => click(() => setCustomSubTab(sub.id))}
                      className={customSubTab === sub.id ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                      style={{ padding: '6px 8px', fontSize: 10.5 }}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>

                {customSubTab === 'paint' && (
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7 }}>
                    {PAINT_SWATCHES.map((sw) => {
                      const active = currentColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          onClick={() => click(() => setCarColor(vehicle.id, sw.hex), 720)}
                          className="aaa-frame"
                          style={{
                            padding: 7,
                            borderColor: active ? '#FF2A6D' : 'rgba(174,183,197,0.16)',
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 4,
                            cursor: 'pointer',
                          }}
                        >
                          <span
                            style={{
                              width: 22,
                              height: 22,
                              borderRadius: '50%',
                              background: sw.hex,
                              border: active ? '2px solid #FFFFFF' : '1px solid rgba(255,255,255,0.35)',
                            }}
                          />
                          <span style={{ fontSize: 9, color: '#C8D0DC', textAlign: 'center' }}>{sw.name}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {customSubTab === 'rims' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {RIM_STYLES.map((rm) => {
                      const active = currentRim === rm.id;
                      return (
                        <button
                          key={rm.id}
                          onClick={() => click(() => setVehicleRim(vehicle.id, rm.id), 720)}
                          className={active ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                          style={{
                            padding: '9px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 11.5,
                          }}
                        >
                          <span>{rm.name}</span>
                          <span style={{ fontSize: 10, opacity: 0.85 }}>{rm.tag}</span>
                        </button>
                      );
                    })}
                  </div>
                )}

                {customSubTab === 'decals' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {DECAL_STYLES.map((dc) => {
                      const active = currentDecal === dc.id;
                      return (
                        <button
                          key={dc.id}
                          onClick={() => click(() => setVehicleDecal(vehicle.id, dc.id), 740)}
                          className={active ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                          style={{
                            padding: '9px 14px',
                            display: 'flex',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            fontSize: 11.5,
                          }}
                        >
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                            <Sparkles size={12} />
                            {dc.name}
                          </span>
                          <span style={{ fontSize: 10, opacity: 0.9 }}>{dc.tag}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'upgrades' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {UPGRADE_KEYS.map((key) => {
                  const info = UPGRADE_INFO[key];
                  const lvl = upgrades[key] ?? 1;
                  const maxed = lvl >= 5;
                  const cost = maxed ? 0 : getUpgradeCost(key, lvl);
                  const canBuy = isUnlocked && !maxed && save.credits >= cost;
                  return (
                    <div key={key} className="aaa-frame" style={{ padding: 10 }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
                        <strong className="font-display" style={{ fontSize: 12 }}>{info.label}</strong>
                        <span className="font-display" style={{ fontSize: 11, color: '#F59E0B', fontWeight: 700 }}>
                          LV.{lvl}/5
                        </span>
                      </div>
                      <div style={{ fontSize: 10.5, color: '#AEB7C5', marginBottom: 7 }}>{info.description}</div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                        <div style={{ display: 'flex', gap: 4, flex: 1 }}>
                          {[1, 2, 3, 4, 5].map((s) => (
                            <div
                              key={s}
                              style={{
                                flex: 1,
                                height: 5,
                                background: s <= lvl ? '#00E5FF' : 'rgba(255,255,255,0.1)',
                              }}
                            />
                          ))}
                        </div>
                        <button
                          className={canBuy ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                          disabled={!canBuy}
                          onClick={() => click(() => upgradeCar(vehicle.id, key), 780)}
                          style={{ padding: '5px 12px', fontSize: 10.5 }}
                        >
                          {maxed ? 'MAXED' : !isUnlocked ? 'LOCKED' : `UPGRADE ${cost} VC`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'collection' && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 9 }}>
                {filteredList.map((item) => {
                  const active = item.id === vehicle.id;
                  const unlocked = save.unlockedCars.includes(item.id);
                  const selected = save.selectedCarId === item.id;
                  const ps = getEstimatedPowerPs(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => click(() => setInspectedId(item.id), 680)}
                      className={active ? 'aaa-frame' : 'aaa-frame'}
                      style={{
                        padding: '12px 13px',
                        textAlign: 'left',
                        cursor: 'pointer',
                        color: '#F4F3EF',
                        border: active ? '1.5px solid #D4BC91' : '1px solid rgba(174,183,197,0.18)',
                        background: active
                          ? 'linear-gradient(135deg, rgba(212,188,145,0.16), rgba(11,15,25,0.9))'
                          : 'rgba(10,14,24,0.76)',
                        boxShadow: active ? '0 0 18px rgba(212,188,145,0.2)' : 'none',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <span className="font-display" style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 10, color: '#D4BC91', fontWeight: 700 }}>
                          {item.kind === 'motorcycle' ? <Bike size={12} color="#8CE4EC" /> : <Car size={12} color="#D4BC91" />}
                          CLASS {item.performanceClass}
                        </span>
                        {selected ? (
                          <span style={{ fontSize: 9, padding: '1px 6px', background: 'rgba(45,212,168,0.16)', border: '1px solid rgba(45,212,168,0.5)', color: '#2DD4A8', fontWeight: 800 }}>
                            ACTIVE
                          </span>
                        ) : !unlocked ? (
                          <span style={{ fontSize: 9.5, color: '#F59E0B', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
                            <Lock size={10} />
                            {item.price > 0 ? `${item.price.toLocaleString()} VC` : 'STAGE'}
                          </span>
                        ) : (
                          <span style={{ fontSize: 9, color: '#8CE4EC', fontWeight: 700 }}>OWNED</span>
                        )}
                      </div>
                      <div className="font-display" style={{ fontSize: 13.5, fontWeight: 700, color: '#F4F3EF', marginBottom: 2 }}>
                        {item.name}
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 10.5, color: '#94A3B8' }}>
                        <span>{item.categoryLabel}</span>
                        <span className="font-display tabular-nums" style={{ color: '#CBD5E1', fontWeight: 700 }}>{ps} PS</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
