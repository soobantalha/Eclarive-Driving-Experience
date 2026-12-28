import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Flag,
  History,
  Lock,
  Play,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { ACHIEVEMENTS } from '../data/achievements';
import {
  AI_DIFFICULTIES,
  AI_PERSONALITIES,
  createDefaultRivalSave,
  evaluateVehicleClass,
  getCarsForClass,
  getPerformanceIndex,
  NAMED_RIVALS,
  pickAiRosterNames,
  RIVAL_CHAMPIONSHIPS,
  RIVAL_CLASSES,
  RIVAL_ROUTES,
} from '../data/rivals';
import { getVehicleById } from '../data/vehicles';
import { useGameStore } from '../state/useGameStore';
import type { TimeOfDaySetting, WeatherType } from '../types/game';
import type {
  RivalDifficulty,
  RivalPersonality,
  RivalRaceConfig,
  RivalRouteId,
  RivalVehicleClass,
} from '../types/rivals';

type RivalsTab = 'quick_race' | 'duel' | 'championship' | 'history';

const PERSONALITY_ORDER: RivalPersonality[] = ['aggressive', 'defensive', 'technical', 'high_speed'];
const DIFFICULTY_ORDER: RivalDifficulty[] = ['rookie', 'professional', 'expert', 'legendary'];
const CLASS_ORDER: RivalVehicleClass[] = ['street', 'sport', 'super', 'hyper'];
const GRID_OPTIONS: (4 | 6 | 8)[] = [4, 6, 8];

export const HorizonRivalsScreen: React.FC = () => {
  const {
    save,
    rivalConfig,
    setRivalConfig,
    setScreen,
    startRivalRace,
    claimChampionshipReward,
  } = useGameStore();

  const [tab, setTab] = useState<RivalsTab>(
    rivalConfig.subMode === 'duel' || rivalConfig.subMode === 'championship'
      ? rivalConfig.subMode
      : 'quick_race'
  );
  const [selectedChampId, setSelectedChampId] = useState<string>(RIVAL_CHAMPIONSHIPS[0].id);
  const [selectedRivalId, setSelectedRivalId] = useState<string>(
    rivalConfig.rivalId ?? NAMED_RIVALS[0].id
  );
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  const rSave = save.rivals ?? createDefaultRivalSave();
  const equippedVeh = getVehicleById(save.selectedCarId);
  const equippedIsMoto = equippedVeh.kind !== 'car';
  const equippedClass = evaluateVehicleClass(equippedVeh);
  const equippedPi = getPerformanceIndex(equippedVeh);
  const activeRoute = RIVAL_ROUTES.find((r) => r.id === rivalConfig.routeId) ?? RIVAL_ROUTES[0];
  const activeDiff = AI_DIFFICULTIES[rivalConfig.difficulty];
  const selectedChamp =
    RIVAL_CHAMPIONSHIPS.find((c) => c.id === selectedChampId) ?? RIVAL_CHAMPIONSHIPS[0];
  const selectedRival =
    NAMED_RIVALS.find((r) => r.id === selectedRivalId) ?? NAMED_RIVALS[0];

  const rivalsAchievements = useMemo(
    () => ACHIEVEMENTS.filter((a) => a.id.startsWith('rivals_')),
    []
  );

  const previewGrid = useMemo(() => {
    const aiCount = rivalConfig.gridSize - 1;
    const cars = getCarsForClass(rivalConfig.vehicleClass);
    const names = pickAiRosterNames(aiCount, save.profile.driverName || 'DRIVER');
    return names.map((name, i) => ({
      slot: i + 1,
      name,
      car: cars[i % cars.length]?.name ?? 'Grand Tourer',
      personality: AI_PERSONALITIES[PERSONALITY_ORDER[i % PERSONALITY_ORDER.length]],
    }));
  }, [rivalConfig.gridSize, rivalConfig.vehicleClass, save.profile.driverName]);

  const click = (fn: () => void, pitch = 680) => {
    audioManager.unlock();
    audioManager.playUiClick(pitch);
    fn();
  };

  const launchQuickRace = () => {
    const cfg: RivalRaceConfig = {
      ...rivalConfig,
      subMode: 'quick_race',
      rivalId: undefined,
      championshipId: undefined,
      championshipEventIndex: undefined,
    };
    startRivalRace(cfg);
  };

  const launchDuel = (rivalId: string) => {
    const r = NAMED_RIVALS.find((x) => x.id === rivalId) ?? NAMED_RIVALS[0];
    const route =
      r.tier === 'legend'
        ? 'midnight_express'
        : r.tier === 'master'
          ? 'alpine_apex'
          : r.tier === 'elite'
            ? 'midnight_express'
            : r.tier === 'contender'
              ? 'azure_coast_sprint'
              : 'metropolitan_showdown';
    const vehClass = evaluateVehicleClass(getVehicleById(r.vehicleId));
    startRivalRace({
      subMode: 'duel',
      routeId: route,
      gridSize: 4,
      difficulty: r.difficulty,
      vehicleClass: vehClass,
      rivalId: r.id,
    });
  };

  const launchChampEvent = (champId: string, eventIdx: number) => {
    const champ = RIVAL_CHAMPIONSHIPS.find((c) => c.id === champId);
    const ev = champ?.events[eventIdx];
    if (!champ || !ev) return;
    startRivalRace({
      subMode: 'championship',
      routeId: ev.routeId,
      gridSize: ev.gridSize,
      difficulty: ev.difficulty,
      vehicleClass: ev.vehicleClass,
      weather: ev.weather,
      championshipId: champ.id,
      championshipEventIndex: eventIdx,
    });
  };

  const handleClaim = (champId: string) => {
    const ok = claimChampionshipReward(champId);
    if (ok) {
      audioManager.playAchievement();
      const def = RIVAL_CHAMPIONSHIPS.find((c) => c.id === champId);
      setClaimMsg(`Claimed ${def?.name ?? 'Championship'} reward (+${def?.completionCredits.toLocaleString() ?? 0} VC)!`);
      setTimeout(() => setClaimMsg(null), 3500);
    }
  };

  const champProg = rSave.championships[selectedChamp.id];
  const champStandings = Object.entries(champProg?.pointsByDriver ?? {}).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div
      className="e11-screen"
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        padding: 'max(10px, env(safe-area-inset-top, 10px)) max(12px, env(safe-area-inset-right, 12px)) max(12px, env(safe-area-inset-bottom, 12px)) max(12px, env(safe-area-inset-left, 12px))',
        overflow: 'hidden',
        background:
          'radial-gradient(ellipse 90% 60% at 75% 8%, rgba(212,188,145,0.14), transparent 62%), radial-gradient(ellipse 75% 55% at 15% 85%, rgba(99,135,255,0.12), transparent 60%), rgba(6,8,13,0.94)',
      }}
    >
      {/* Top Bar */}
      <div className="e11-topbar" style={{ flexShrink: 0, gap: 8, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
          <button
            type="button"
            className="ev-iconbtn"
            onClick={() => click(() => setScreen('modes'), 600)}
            aria-label="Back to modes"
          >
            <ArrowLeft size={16} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div className="e11-kicker" style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 1 }}>
              <Swords size={11} color="#D4BC91" /> MODE 08 · LOCAL AI COMPETITION
            </div>
            <h1
              className="e11-display"
              style={{ fontSize: 'clamp(17px, 2.3vw, 26px)', letterSpacing: '0.06em', lineHeight: 1.05, margin: 0 }}
            >
              HORIZON RIVALS
            </h1>
          </div>
        </div>

        {/* Sub-mode tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
          {(
            [
              { id: 'quick_race', label: 'QUICK RACE', icon: <Flag size={12} /> },
              { id: 'duel', label: 'RIVAL DUEL', icon: <Swords size={12} /> },
              { id: 'championship', label: 'CHAMPIONSHIPS', icon: <Trophy size={12} /> },
              { id: 'history', label: 'STATS & HISTORY', icon: <History size={12} /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`ev-btn ev-btn--sm ${tab === t.id ? 'ev-btn--gold' : 'ev-btn--slate'}`}
              onClick={() => click(() => setTab(t.id), 700)}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div className="e11-chip e11-chip--amber" title="Rivals Wins & Podiums">
            <Trophy size={12} /> {rSave.wins} WINS · {rSave.podiums} POD
          </div>
          <div className="e11-credits" style={{ padding: '5px 10px', fontSize: 12 }}>
            <Coins size={13} color="var(--e11-amber)" />
            {save.credits.toLocaleString()} <small>VC</small>
          </div>
        </div>
      </div>

      {/* Equipped Machine Notice */}
      <div
        className="e11-panel"
        style={{
          flexShrink: 0,
          padding: '7px 12px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          borderColor: equippedIsMoto ? 'rgba(245,158,11,0.55)' : 'rgba(140,228,236,0.22)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', fontSize: 11.5 }}>
          <span className="e11-chip e11-chip--ice">
            {equippedIsMoto ? 'CAR CLASS RACE' : `PI ${equippedPi}`}
          </span>
          <strong style={{ letterSpacing: '0.04em' }}>{equippedVeh.name}</strong>
          <span style={{ color: '#9BA6B8' }}>
            {equippedIsMoto
              ? 'Motorcycles are separated from car grids — your first unlocked car will be deployed automatically.'
              : `Class ${RIVAL_CLASSES[equippedClass].label}${
                  equippedClass !== rivalConfig.vehicleClass
                    ? ` (selected grid: ${RIVAL_CLASSES[rivalConfig.vehicleClass].label})`
                    : ' — exact class match'
                }`}
          </span>
        </div>
        <button
          type="button"
          className="ev-btn ev-btn--sm ev-btn--slate"
          onClick={() => click(() => setScreen('garage'))}
        >
          CHANGE CAR
        </button>
      </div>

      {claimMsg && (
        <div
          className="e11-panel e11-panel--accent"
          style={{ flexShrink: 0, padding: '8px 14px', fontSize: 12.5, color: '#FDE68A', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <Sparkles size={14} /> {claimMsg}
        </div>
      )}

      {/* Main Scrollable Content */}
      <div className="custom-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingBottom: 12 }}>
        {tab === 'quick_race' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 12,
              alignItems: 'start',
            }}
          >
            {/* Left: Route Cards */}
            <div className="e11-panel" style={{ padding: 12 }}>
              <div className="e11-kicker" style={{ marginBottom: 8 }}>
                01 · SELECT POINT-TO-POINT ROUTE
              </div>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))',
                  gap: 9,
                }}
              >
                {RIVAL_ROUTES.map((route) => {
                  const active = rivalConfig.routeId === route.id;
                  return (
                    <button
                      key={route.id}
                      type="button"
                      className={`ev-poster ${active ? 'is-active' : ''}`}
                      style={{
                        minHeight: 132,
                        textAlign: 'left',
                        borderColor: active ? '#D4BC91' : undefined,
                      }}
                      onClick={() =>
                        click(() =>
                          setRivalConfig({
                            routeId: route.id as RivalRouteId,
                            weather: route.weather,
                            timeOfDay: route.timeOfDay,
                          })
                        )
                      }
                    >
                      <img src={route.image} alt="" loading="lazy" />
                      <span className="ev-poster__num">{(route.lengthMeters / 1000).toFixed(1)} KM</span>
                      <div className="ev-poster__body">
                        <span className="ev-poster__name" style={{ fontSize: 13.5 }}>{route.name}</span>
                        <span className="ev-poster__meta" style={{ fontSize: 10 }}>
                          {route.expectedSeconds} · {route.weather.replace('_', ' ').toUpperCase()} · {route.timeOfDay.toUpperCase()}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div
                style={{
                  marginTop: 10,
                  padding: '9px 11px',
                  borderRadius: 10,
                  border: '1px solid rgba(255,255,255,0.08)',
                  background: 'rgba(8,12,20,0.65)',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  gap: 8,
                  fontSize: 11.5,
                }}
              >
                <div>
                  <strong style={{ color: '#D4BC91' }}>{activeRoute.name}</strong>
                  <div style={{ color: '#9BA6B8', fontSize: 11 }}>{activeRoute.subtitle}</div>
                </div>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                  <span className="e11-chip">{activeRoute.checkpointsMeters.length} CHECKPOINTS</span>
                  {activeRoute.hasBridges && <span className="e11-chip">BRIDGES</span>}
                  {activeRoute.hasTunnels && <span className="e11-chip">TUNNELS</span>}
                  {activeRoute.twoWayTraffic && <span className="e11-chip e11-chip--amber">TWO-WAY</span>}
                </div>
              </div>
            </div>

            {/* Right: Race Config + Opponent Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div className="e11-panel e11-panel--accent" style={{ padding: 13, display: 'flex', flexDirection: 'column', gap: 11 }}>
                <div className="e11-kicker">02 · EVENT RULES & AI CONFIGURATION</div>

                {/* Grid Size */}
                <div>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: '#9BA6B8', marginBottom: 5 }}>
                    <Users size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    PARTICIPANTS (YOU + AI OPPONENTS)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                    {GRID_OPTIONS.map((sz) => (
                      <button
                        key={sz}
                        type="button"
                        className={`ev-btn ev-btn--sm ${rivalConfig.gridSize === sz ? 'ev-btn--gold' : 'ev-btn--slate'}`}
                        onClick={() => click(() => setRivalConfig({ gridSize: sz }))}
                      >
                        {sz} CARS
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty */}
                <div>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: '#9BA6B8', marginBottom: 5 }}>
                    <Zap size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    AI DIFFICULTY · {activeDiff.rewardMultiplier}× REWARDS
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6 }}>
                    {DIFFICULTY_ORDER.map((diffId) => {
                      const d = AI_DIFFICULTIES[diffId];
                      return (
                        <button
                          key={diffId}
                          type="button"
                          className={`ev-btn ev-btn--sm ${rivalConfig.difficulty === diffId ? 'ev-btn--gold' : 'ev-btn--slate'}`}
                          onClick={() => click(() => setRivalConfig({ difficulty: diffId }))}
                        >
                          {d.label}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ fontSize: 11, color: '#9BA6B8', marginTop: 4 }}>{activeDiff.description}</div>
                </div>

                {/* Vehicle Class */}
                <div>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: '#9BA6B8', marginBottom: 5 }}>
                    <Shield size={11} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                    OPPONENT VEHICLE CLASS
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                    {CLASS_ORDER.map((cls) => (
                      <button
                        key={cls}
                        type="button"
                        className={`ev-btn ev-btn--sm ${rivalConfig.vehicleClass === cls ? 'ev-btn--gold' : 'ev-btn--slate'}`}
                        onClick={() => click(() => setRivalConfig({ vehicleClass: cls }))}
                      >
                        {RIVAL_CLASSES[cls].label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Weather & Time Override */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 10, color: '#9BA6B8', letterSpacing: '0.1em' }}>
                    WEATHER
                    <select
                      value={rivalConfig.weather ?? activeRoute.weather}
                      onChange={(e) =>
                        setRivalConfig({ weather: e.target.value as Exclude<WeatherType, 'auto'> })
                      }
                      style={{
                        background: 'rgba(10,14,22,0.9)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        color: '#F4F3EF',
                        borderRadius: 8,
                        padding: '7px 9px',
                        fontSize: 12,
                      }}
                    >
                      <option value="clear">Clear (Full Grip)</option>
                      <option value="light_fog">Mist / Light Fog</option>
                      <option value="heavy_fog">Heavy Fog</option>
                      <option value="rain">Rain (Reduced Grip)</option>
                    </select>
                  </label>
                  <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 10, color: '#9BA6B8', letterSpacing: '0.1em' }}>
                    TIME OF DAY
                    <select
                      value={rivalConfig.timeOfDay ?? activeRoute.timeOfDay}
                      onChange={(e) =>
                        setRivalConfig({ timeOfDay: e.target.value as Exclude<TimeOfDaySetting, 'cycle'> })
                      }
                      style={{
                        background: 'rgba(10,14,22,0.9)',
                        border: '1px solid rgba(255,255,255,0.16)',
                        color: '#F4F3EF',
                        borderRadius: 8,
                        padding: '7px 9px',
                        fontSize: 12,
                      }}
                    >
                      <option value="dawn">Dawn</option>
                      <option value="day">Daylight</option>
                      <option value="sunset">Sunset</option>
                      <option value="night">Night</option>
                    </select>
                  </label>
                </div>

                {/* Live Opponent Lineup */}
                <div>
                  <div style={{ fontSize: 10.5, letterSpacing: '0.12em', color: '#9BA6B8', marginBottom: 5 }}>
                    PROJECTED STARTING GRID ({rivalConfig.gridSize} PARTICIPANTS)
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 5 }}>
                    {previewGrid.map((op) => (
                      <div
                        key={op.slot}
                        style={{
                          padding: '6px 8px',
                          borderRadius: 8,
                          background: 'rgba(12,16,26,0.78)',
                          border: `1px solid ${op.personality.accentColor}44`,
                          fontSize: 11,
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <strong style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            P{op.slot} · {op.name}
                          </strong>
                        </div>
                        <div style={{ fontSize: 9.5, color: op.personality.accentColor, letterSpacing: '0.06em' }}>
                          {op.personality.label} · {op.car}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  className="ev-btn ev-btn--gold"
                  style={{ width: '100%', justifyContent: 'center', height: 46, fontSize: 13 }}
                  onClick={() => click(launchQuickRace, 820)}
                >
                  <Play size={15} fill="#0a0c0f" />
                  LAUNCH RACE · {activeRoute.name}
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          </div>
        )}

        {tab === 'duel' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: 12 }}>
            {NAMED_RIVALS.map((rival) => {
              const unlocked = rSave.wins >= rival.unlockWinsRequired;
              const rec = rSave.encounters[rival.id];
              const pCfg = AI_PERSONALITIES[rival.personality];
              const veh = getVehicleById(rival.vehicleId);
              const isSelected = selectedRival.id === rival.id;
              return (
                <div
                  key={rival.id}
                  className={`e11-panel ${isSelected ? 'e11-panel--accent' : ''}`}
                  style={{
                    padding: 13,
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                    opacity: unlocked ? 1 : 0.72,
                    borderColor: isSelected ? rival.accentColor : `${rival.accentColor}40`,
                    cursor: 'pointer',
                  }}
                  onClick={() => click(() => setSelectedRivalId(rival.id), 640)}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div>
                      <div style={{ fontSize: 9.5, letterSpacing: '0.16em', color: rival.accentColor, fontWeight: 700 }}>
                        {rival.tier.toUpperCase()} · {rival.callsign}
                      </div>
                      <h3 className="e11-display" style={{ margin: '2px 0 0', fontSize: 18 }}>
                        {rival.name}
                      </h3>
                    </div>
                    <span
                      className="e11-chip"
                      style={{ borderColor: `${pCfg.accentColor}66`, color: pCfg.accentColor }}
                    >
                      {pCfg.label}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 11.5, color: '#AEB7C5', lineHeight: 1.45 }}>{rival.bio}</p>

                  <div
                    style={{
                      padding: '8px 10px',
                      borderRadius: 8,
                      background: 'rgba(8,12,20,0.72)',
                      fontStyle: 'italic',
                      fontSize: 11.5,
                      color: '#E6E4DD',
                      borderLeft: `2px solid ${rival.accentColor}`,
                    }}
                  >
                    “{rival.preRaceQuote}”
                  </div>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: 10.5, color: '#AEB7C5' }}>
                    <span className="e11-chip">{veh.name}</span>
                    <span className="e11-chip">{AI_DIFFICULTIES[rival.difficulty].label}</span>
                    <span className="e11-chip e11-chip--amber">+{rival.rewardCredits.toLocaleString()} VC</span>
                  </div>

                  {rec && rec.encounters > 0 && (
                    <div style={{ fontSize: 10.5, color: '#8CE4EC', display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                      <span>RECORD: {rec.playerWins}W – {rec.rivalWins}L</span>
                      {rec.bestTimeSeconds != null && <span>BEST: {rec.bestTimeSeconds.toFixed(2)}s</span>}
                    </div>
                  )}

                  <div style={{ marginTop: 'auto', paddingTop: 4 }}>
                    {unlocked ? (
                      <button
                        type="button"
                        className="ev-btn ev-btn--gold ev-btn--sm"
                        style={{ width: '100%', justifyContent: 'center', height: 38 }}
                        onClick={(e) => {
                          e.stopPropagation();
                          click(() => launchDuel(rival.id), 820);
                        }}
                      >
                        <Swords size={13} /> CHALLENGE {rival.callsign}
                      </button>
                    ) : (
                      <div
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 6,
                          padding: '8px 10px',
                          borderRadius: 8,
                          border: '1px solid rgba(255,255,255,0.12)',
                          color: '#9BA6B8',
                          fontSize: 11,
                        }}
                      >
                        <Lock size={12} /> WIN {rival.unlockWinsRequired} RIVAL RACE{rival.unlockWinsRequired === 1 ? '' : 'S'} ({rSave.wins}/{rival.unlockWinsRequired})
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'championship' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 12, alignItems: 'start' }}>
            {/* Series Picker */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
              {RIVAL_CHAMPIONSHIPS.map((ch) => {
                const prog = rSave.championships[ch.id];
                const unlocked = rSave.racesCompleted >= ch.unlockRacesRequired;
                const active = selectedChamp.id === ch.id;
                const doneCount = prog?.completedEventIndices.length ?? 0;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`ev-poster ${active ? 'is-active' : ''}`}
                    style={{
                      minHeight: 112,
                      textAlign: 'left',
                      opacity: unlocked ? 1 : 0.72,
                      borderColor: active ? ch.accentColor : undefined,
                    }}
                    onClick={() => click(() => setSelectedChampId(ch.id), 660)}
                  >
                    <img src={ch.image} alt="" loading="lazy" />
                    <span className="ev-poster__num">
                      {prog?.rewardClaimed ? 'COMPLETE' : `${doneCount}/${ch.events.length}`}
                    </span>
                    <div className="ev-poster__body">
                      <span className="ev-poster__name">{ch.name}</span>
                      <span className="ev-poster__meta">
                        {unlocked
                          ? `${ch.subtitle} · +${ch.completionCredits.toLocaleString()} VC`
                          : `LOCKED — ${rSave.racesCompleted}/${ch.unlockRacesRequired} RACES`}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Active Series Details & Standings */}
            <div className="e11-panel e11-panel--accent" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
                <div>
                  <div className="e11-kicker" style={{ color: selectedChamp.accentColor }}>
                    {selectedChamp.subtitle}
                  </div>
                  <h2 className="e11-display" style={{ margin: '2px 0 0', fontSize: 22 }}>
                    {selectedChamp.name}
                  </h2>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: 10, color: '#9BA6B8' }}>SERIES BONUS</div>
                  <strong style={{ color: '#F5B53F', fontSize: 14 }}>
                    +{selectedChamp.completionCredits.toLocaleString()} VC · +{selectedChamp.completionXp} XP
                  </strong>
                </div>
              </div>

              {/* Event Checklist */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedChamp.events.map((ev) => {
                  const done = champProg?.completedEventIndices.includes(ev.eventIndex) ?? false;
                  const unlocked = rSave.racesCompleted >= selectedChamp.unlockRacesRequired;
                  const route = RIVAL_ROUTES.find((r) => r.id === ev.routeId) ?? RIVAL_ROUTES[0];
                  return (
                    <div
                      key={ev.eventIndex}
                      style={{
                        padding: '9px 11px',
                        borderRadius: 10,
                        border: done ? '1px solid rgba(16,185,129,0.5)' : '1px solid rgba(255,255,255,0.1)',
                        background: 'rgba(10,14,22,0.75)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 8,
                        flexWrap: 'wrap',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        {done ? (
                          <CheckCircle2 size={16} color="#10B981" />
                        ) : (
                          <span className="e11-chip">R{ev.eventIndex + 1}</span>
                        )}
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 12.5 }}>{ev.title}</div>
                          <div style={{ fontSize: 10.5, color: '#9BA6B8' }}>
                            {route.name} · {ev.gridSize} Cars · {AI_DIFFICULTIES[ev.difficulty].label} · {ev.weather.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        className={`ev-btn ev-btn--sm ${done ? 'ev-btn--slate' : 'ev-btn--gold'}`}
                        onClick={() => click(() => launchChampEvent(selectedChamp.id, ev.eventIndex), 800)}
                      >
                        <Play size={11} /> {done ? 'RE-RUN' : 'ENTER'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {champProg?.finished && !champProg.rewardClaimed && (
                <button
                  type="button"
                  className="ev-btn ev-btn--gold"
                  style={{ width: '100%', justifyContent: 'center', height: 42 }}
                  onClick={() => click(() => handleClaim(selectedChamp.id), 900)}
                >
                  <Trophy size={15} /> CLAIM CHAMPIONSHIP BONUS (+{selectedChamp.completionCredits.toLocaleString()} VC)
                </button>
              )}

              {/* Cumulative Standings */}
              <div>
                <div className="e11-kicker" style={{ marginBottom: 6 }}>
                  STANDINGS (POINTS: {selectedChamp.pointsTable.join(' / ')})
                </div>
                {champStandings.length === 0 ? (
                  <div style={{ fontSize: 11.5, color: '#9BA6B8' }}>
                    Complete Round 1 to record official championship standings.
                  </div>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {champStandings.slice(0, 8).map(([driver, pts], idx) => (
                      <div
                        key={driver}
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          padding: '6px 10px',
                          borderRadius: 7,
                          fontSize: 11.5,
                          background: driver === 'YOU' ? 'rgba(212,188,145,0.16)' : 'rgba(255,255,255,0.03)',
                          border: driver === 'YOU' ? '1px solid rgba(212,188,145,0.5)' : '1px solid rgba(255,255,255,0.05)',
                        }}
                      >
                        <span>
                          <strong style={{ color: '#D4BC91', marginRight: 8 }}>P{idx + 1}</strong>
                          {driver}
                        </span>
                        <strong className="tabular-nums">{pts} PTS</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {/* Summary Tiles */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 8 }}>
              {[
                { label: 'RACES', value: rSave.racesCompleted, accent: '#F4F3EF' },
                { label: 'WINS', value: rSave.wins, accent: '#D4BC91' },
                { label: 'PODIUMS', value: rSave.podiums, accent: '#8CE4EC' },
                { label: 'CLEAN RACES', value: rSave.cleanRaces, accent: '#10B981' },
                { label: 'LEGENDARY WINS', value: rSave.legendaryWins, accent: '#FF4D79' },
                { label: 'CHAMPIONSHIPS', value: rSave.championshipsCompleted, accent: '#F5B53F' },
              ].map((s) => (
                <div key={s.label} className="e11-panel" style={{ padding: '10px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 9.5, letterSpacing: '0.14em', color: '#9BA6B8' }}>{s.label}</div>
                  <div className="e11-display tabular-nums" style={{ fontSize: 24, color: s.accent, marginTop: 3 }}>
                    {s.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Rivals Milestones */}
            <div className="e11-panel" style={{ padding: 12 }}>
              <div className="e11-kicker" style={{ marginBottom: 8 }}>
                HORIZON RIVALS MILESTONES
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 7 }}>
                {rivalsAchievements.map((a) => {
                  const unlocked = save.unlockedAchievements.includes(a.id);
                  return (
                    <div
                      key={a.id}
                      style={{
                        padding: '8px 10px',
                        borderRadius: 8,
                        border: unlocked ? '1px solid rgba(212,188,145,0.55)' : '1px solid rgba(255,255,255,0.08)',
                        background: unlocked ? 'rgba(212,188,145,0.09)' : 'rgba(10,14,22,0.55)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 8,
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: 11.5, fontWeight: 700, color: unlocked ? '#F5E0B5' : '#AEB7C5' }}>
                          {a.title}
                        </div>
                        <div style={{ fontSize: 10, color: '#9BA6B8' }}>{a.description}</div>
                      </div>
                      <span className={`e11-chip ${unlocked ? 'e11-chip--amber' : ''}`}>
                        {unlocked ? <Award size={11} /> : `+${a.rewardCredits}`}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Results */}
            <div className="e11-panel" style={{ padding: 12 }}>
              <div className="e11-kicker" style={{ marginBottom: 8 }}>
                RECENT RACE LOG
              </div>
              {rSave.recentResults.length === 0 ? (
                <div style={{ fontSize: 12, color: '#9BA6B8' }}>
                  No Horizon Rivals races recorded yet. Launch a Quick Race or Rival Duel to begin.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {rSave.recentResults.map((res) => (
                    <div
                      key={res.sessionId}
                      style={{
                        padding: '8px 11px',
                        borderRadius: 9,
                        background: 'rgba(10,14,22,0.7)',
                        border: res.position === 1 ? '1px solid rgba(212,188,145,0.45)' : '1px solid rgba(255,255,255,0.07)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: 8,
                        fontSize: 11.5,
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                        <strong
                          className="e11-display"
                          style={{ fontSize: 16, color: res.position === 1 ? '#F5B53F' : res.position <= 3 ? '#8CE4EC' : '#AEB7C5' }}
                        >
                          P{res.position}/{res.totalParticipants}
                        </strong>
                        <div>
                          <strong>{res.routeName}</strong>
                          <div style={{ fontSize: 10, color: '#9BA6B8' }}>
                            {res.subMode.replace('_', ' ').toUpperCase()} · {AI_DIFFICULTIES[res.difficulty].label} · {getVehicleById(res.vehicleId).name}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11, color: '#AEB7C5' }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                          <Clock size={11} /> {res.raceTimeSec.toFixed(2)}s
                        </span>
                        {res.cleanDriving && <span className="e11-chip e11-chip--ice">CLEAN</span>}
                        <strong style={{ color: '#F5B53F' }}>+{res.creditsEarned.toLocaleString()} VC</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
