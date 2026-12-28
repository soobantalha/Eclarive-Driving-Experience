import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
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
  Swords,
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
  { id: 'supercar', label: 'SUPER' },
  { id: 'hypercar', label: 'HYPER' },
  { id: 'sports', label: 'SPORTS' },
  { id: 'luxury', label: 'LUXURY' },
  { id: 'offroad', label: 'SUV' },
  { id: 'superbike', label: 'SUPERBIKE' },
  { id: 'sportbike', label: 'SPORTBIKE' },
  { id: 'naked', label: 'NAKED' },
  { id: 'touring', label: 'TOURING' },
  { id: 'adventure', label: 'ADVENTURE' },
  { id: 'cafe_racer', label: 'CAFÉ' },
  { id: 'sport_touring', label: 'SPORT-TOUR' },
];

const CAMERA_PRESETS: { id: ShowroomCameraPreset; short: string }[] = [
  { id: 'hero', short: '360' },
  { id: 'front', short: 'FRONT' },
  { id: 'side', short: 'SIDE' },
  { id: 'rear', short: 'REAR' },
  { id: 'interior', short: 'CABIN' },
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

  const filteredList = getVehiclesByFilter(filter);
  const curIdx = Math.max(0, filteredList.findIndex((v) => v.id === inspectedId));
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
    <div className="ev-garage">
      {/* TOP BAR */}
      <div className="ev-garage__top">
        <button className="ev-iconbtn" onClick={() => click(() => setScreen('menu'))} aria-label="Back to menu">
          <ArrowLeft size={16} />
        </button>
        <div className="ev-garage__title">
          GARAGE
          <small>
            {save.unlockedCars.length}/{VEHICLES.length} OWNED
          </small>
        </div>
        <div className="ev-garage__spacer" />
        <div className="ev-credits">
          <Coins size={14} color="#F5B53F" />
          {save.credits.toLocaleString()}
        </div>
        {isUnlocked && vehicle.kind === 'car' && (
          <button
            className="gx-btn gx-btn--fire gx-btn--sm"
            onClick={() =>
              click(() => {
                selectCar(vehicle.id);
                setScreen('rivals');
              }, 820)
            }
          >
            <Swords size={12} /> RIVALS
          </button>
        )}
        <button
          className={isUnlocked ? 'gx-btn gx-btn--gold gx-btn--sm' : 'gx-btn gx-btn--sm'}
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
        >
          {isUnlocked ? <Play size={12} fill="#0a0c0f" /> : <Lock size={12} />}
          {isUnlocked
            ? 'DRIVE'
            : vehicle.price > 0
              ? `${vehicle.price.toLocaleString()} VC`
              : 'LOCKED'}
        </button>
      </div>

      {/* FILTER CHIPS */}
      <div className="ev-filters custom-scroll">
        {FILTER_OPTIONS.map((f) => (
          <button
            key={f.id}
            className={`ev-chip ${filter === f.id ? 'is-on' : ''}`}
            onClick={() =>
              click(() => {
                setFilter(f.id);
                const nextList = getVehiclesByFilter(f.id);
                if (nextList.length && !nextList.some((v) => v.id === inspectedId)) {
                  setInspectedId(nextList[0].id);
                }
              }, 680)
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* MAIN */}
      <div className="ev-garage__main">
        {/* 3D STAGE */}
        <section className="ev-stage">
          <GaragePreview3D
            carId={vehicle.id}
            colorHex={currentColor}
            rimStyle={currentRim}
            decalStyle={currentDecal}
            cameraPreset={cameraPreset}
            autoRotate={autoRotate}
          />

          <div className="ev-stage__name">
            <span className="ev-tag">
              <span>CLASS {vehicle.performanceClass}</span>
            </span>{' '}
            <span className="ev-tag ev-tag--ice">{vehicle.categoryLabel}</span>
            <h2>{vehicle.name}</h2>
          </div>

          <button type="button" className="ev-arrow ev-arrow--l" onClick={() => stepVehicle(-1)} aria-label="Previous machine">
            <ChevronLeft size={20} />
          </button>
          <button type="button" className="ev-arrow ev-arrow--r" onClick={() => stepVehicle(1)} aria-label="Next machine">
            <ChevronRight size={20} />
          </button>

          <div className="ev-stage__dock">
            <div className="ev-dockgroup">
              {CAMERA_PRESETS.map((cp) => (
                <button
                  key={cp.id}
                  type="button"
                  className={`ev-btn ev-btn--sm ${cameraPreset === cp.id ? 'ev-btn--gold' : 'ev-btn--ghost'}`}
                  onClick={() => click(() => setCameraPreset(cp.id), 700)}
                  title={cp.short}
                >
                  <Eye size={11} />
                  {cp.short}
                </button>
              ))}
              <button
                type="button"
                className={`ev-iconbtn ${autoRotate ? 'is-on' : ''}`}
                style={{ width: 30, height: 30, borderRadius: 8 }}
                onClick={() => click(() => setAutoRotate((v) => !v), 660)}
                aria-label="Toggle auto rotate"
              >
                <RotateCw size={12} />
              </button>
            </div>

            <div className="ev-dockgroup">
              {PAINT_SWATCHES.slice(0, 8).map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  className={`ev-dot ${currentColor.toLowerCase() === sw.hex.toLowerCase() ? 'is-on' : ''}`}
                  style={{ background: sw.hex }}
                  title={sw.name}
                  aria-label={sw.name}
                  onClick={() => click(() => setCarColor(vehicle.id, sw.hex), 720)}
                />
              ))}
            </div>

            {isUnlocked ? (
              <button
                type="button"
                className={`ev-btn ev-btn--sm ${isSelected ? 'ev-btn--gold' : ''}`}
                onClick={() =>
                  click(() => {
                    selectCar(vehicle.id);
                    analyticsClient.trackEvent('vehicle_selected', { vehicle: vehicle.id });
                  }, 760)
                }
              >
                <Check size={12} />
                {isSelected ? 'EQUIPPED' : 'EQUIP'}
              </button>
            ) : (
              <button
                type="button"
                className="ev-btn ev-btn--sm ev-btn--gold"
                disabled={save.credits < vehicle.price || vehicle.price === 0}
                onClick={() => click(() => purchaseCar(vehicle.id), 820)}
              >
                <Lock size={12} />
                {vehicle.price > 0 ? `BUY ${vehicle.price.toLocaleString()} VC` : vehicle.unlockRule.label}
              </button>
            )}
          </div>
        </section>

        {/* CONSOLE */}
        <aside className="ev-console">
          <div className="ev-tabs">
            {[
              { id: 'specs' as const, label: 'SPECS', icon: <Sliders size={15} /> },
              { id: 'customize' as const, label: 'STYLE', icon: <Palette size={15} /> },
              { id: 'upgrades' as const, label: 'TUNE', icon: <Wrench size={15} /> },
              { id: 'collection' as const, label: 'FLEET', icon: <Layers size={15} /> },
            ].map((tb) => (
              <button
                key={tb.id}
                type="button"
                className={`ev-tab ${tab === tb.id ? 'is-on' : ''}`}
                onClick={() => click(() => setTab(tb.id))}
              >
                {tb.icon}
                {tb.label}
              </button>
            ))}
          </div>

          <div className="ev-console__body custom-scroll">
            {tab === 'specs' && (
              <>
                <div className="ev-stats">
                  <div className="ev-stat">
                    <span>TOP SPEED</span>
                    <strong style={{ color: '#6FE3EE' }}>{displayTopSpeed}</strong>
                  </div>
                  <div className="ev-stat">
                    <span>OUTPUT</span>
                    <strong style={{ color: '#F5B53F' }}>{simPowerPs} PS</strong>
                  </div>
                  <div className="ev-stat">
                    <span>0–100</span>
                    <strong style={{ color: '#FF4B5C' }}>{simZero100}s</strong>
                  </div>
                </div>

                {[
                  { label: 'SPEED', val: effective.topSpeedRating, color: '#6FE3EE' },
                  { label: 'ACCEL', val: effective.accelRating, color: '#FF4B5C' },
                  { label: 'HANDLING', val: effective.handlingRating, color: '#A58BFF' },
                  { label: 'BRAKING', val: effective.brakingRating, color: '#F5B53F' },
                ].map((bar) => (
                  <div key={bar.label} className="ev-bar">
                    <div className="ev-bar__head">
                      <span>{bar.label}</span>
                      <span>{Math.round(bar.val)}</span>
                    </div>
                    <div className="ev-bar__track">
                      <div
                        className="ev-bar__fill"
                        style={{
                          width: `${Math.min(100, (bar.val / 125) * 100)}%`,
                          background: bar.color,
                        }}
                      />
                    </div>
                  </div>
                ))}

                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginTop: 2 }}>
                  <span className="ev-tag ev-tag--ice">{vehicle.stats.massKg} KG</span>
                  <span className="ev-tag ev-tag--ice">
                    {vehicle.drivetrain ?? (vehicle.kind === 'motorcycle' ? '2WD' : 'AWD')}
                  </span>
                  <span className="ev-tag ev-tag--gold">
                    {vehicle.price === 0 ? 'STARTER' : `${vehicle.price.toLocaleString()} VC`}
                  </span>
                </div>

              </>
            )}

            {tab === 'customize' && (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 5 }}>
                  {(['paint', 'rims', 'decals'] as const).map((sub) => (
                    <button
                      key={sub}
                      type="button"
                      className={`ev-chip ${customSubTab === sub ? 'is-on' : ''}`}
                      style={{ textAlign: 'center' }}
                      onClick={() => click(() => setCustomSubTab(sub))}
                    >
                      {sub.toUpperCase()}
                    </button>
                  ))}
                </div>

                {customSubTab === 'paint' && (
                  <div className="ev-grid-paint">
                    {PAINT_SWATCHES.map((sw) => {
                      const active = currentColor.toLowerCase() === sw.hex.toLowerCase();
                      return (
                        <button
                          key={sw.hex}
                          type="button"
                          className={`ev-paint ${active ? 'is-on' : ''}`}
                          onClick={() => click(() => setCarColor(vehicle.id, sw.hex), 720)}
                        >
                          <i style={{ background: sw.hex }} />
                          {sw.name}
                        </button>
                      );
                    })}
                  </div>
                )}

                {customSubTab === 'rims' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {RIM_STYLES.map((rm) => (
                      <button
                        key={rm.id}
                        type="button"
                        className={`ev-option ${currentRim === rm.id ? 'is-on' : ''}`}
                        onClick={() => click(() => setVehicleRim(vehicle.id, rm.id), 720)}
                      >
                        <span>{rm.name}</span>
                        <span style={{ opacity: 0.7, fontSize: 10 }}>{rm.tag}</span>
                      </button>
                    ))}
                  </div>
                )}

                {customSubTab === 'decals' && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    {DECAL_STYLES.map((dc) => (
                      <button
                        key={dc.id}
                        type="button"
                        className={`ev-option ${currentDecal === dc.id ? 'is-on' : ''}`}
                        onClick={() => click(() => setVehicleDecal(vehicle.id, dc.id), 740)}
                      >
                        <span>{dc.name}</span>
                        <span style={{ opacity: 0.7, fontSize: 10 }}>{dc.tag}</span>
                      </button>
                    ))}
                  </div>
                )}
              </>
            )}

            {tab === 'upgrades' && (
              <>
                {UPGRADE_KEYS.map((key) => {
                  const info = UPGRADE_INFO[key];
                  const lvl = upgrades[key] ?? 1;
                  const maxed = lvl >= 5;
                  const cost = maxed ? 0 : getUpgradeCost(key, lvl);
                  const canBuy = isUnlocked && !maxed && save.credits >= cost;
                  return (
                    <div key={key} className="ev-upgrade" title={info.description}>
                      <div className="ev-upgrade__head">
                        <span>{info.label}</span>
                        <span style={{ color: '#F5B53F' }}>LV.{lvl}</span>
                      </div>
                      <div className="ev-upgrade__row">
                        <div className="ev-pips">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <i key={s} className={s <= lvl ? 'is-on' : ''} />
                          ))}
                        </div>
                        <button
                          type="button"
                          className={`ev-btn ev-btn--sm ${canBuy ? 'ev-btn--gold' : ''}`}
                          disabled={!canBuy}
                          onClick={() => click(() => upgradeCar(vehicle.id, key), 780)}
                        >
                          {maxed ? 'MAX' : !isUnlocked ? 'LOCK' : `${cost} VC`}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </>
            )}

            {tab === 'collection' && (
              <div className="ev-coll">
                {filteredList.map((item) => {
                  const active = item.id === vehicle.id;
                  const unlocked = save.unlockedCars.includes(item.id);
                  const selected = save.selectedCarId === item.id;
                  const ps = getEstimatedPowerPs(item);
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`ev-vehcard ${active ? 'is-on' : ''}`}
                      onClick={() => click(() => setInspectedId(item.id), 680)}
                    >
                      <span
                        className={`ev-vehcard__badge ${
                          selected ? 'is-owned' : !unlocked ? 'is-locked' : 'is-owned'
                        }`}
                      >
                        {selected ? 'ACTIVE' : !unlocked ? (item.price > 0 ? `${Math.round(item.price / 1000)}K` : 'LOCKED') : 'OWNED'}
                      </span>
                      <span className="ev-vehcard__body">
                        <strong>{item.name}</strong>
                        <span>
                          {item.performanceClass} · {ps} PS
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
};
