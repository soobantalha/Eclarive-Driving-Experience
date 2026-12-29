import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Cloud,
  CloudFog,
  CloudRain,
  Coins,
  Crown,
  Flame,
  Lock,
  Moon,
  Play,
  Shield,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Swords,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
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
const DIFFICULTY_ORDER: { id: RivalDifficulty; short: string; mult: string; stars: number }[] = [
  { id: 'rookie', short: 'ROOKIE', mult: '1×', stars: 1 },
  { id: 'professional', short: 'PRO', mult: '1.25×', stars: 2 },
  { id: 'expert', short: 'EXPERT', mult: '1.55×', stars: 3 },
  { id: 'legendary', short: 'LEGEND', mult: '2×', stars: 4 },
];
const CLASS_ORDER: { id: RivalVehicleClass; short: string }[] = [
  { id: 'street', short: 'STR' },
  { id: 'sport', short: 'SPT' },
  { id: 'super', short: 'SUP' },
  { id: 'hyper', short: 'HYP' },
];
const GRID_OPTIONS: (4 | 6 | 8)[] = [4, 6, 8];

const WEATHER_OPTS: { id: Exclude<WeatherType, 'auto'>; label: string; icon: React.ReactNode }[] = [
  { id: 'clear', label: 'CLEAR', icon: <Sun size={12} /> },
  { id: 'light_fog', label: 'MIST', icon: <Cloud size={12} /> },
  { id: 'heavy_fog', label: 'FOG', icon: <CloudFog size={12} /> },
  { id: 'rain', label: 'RAIN', icon: <CloudRain size={12} /> },
];

const TOD_OPTS: { id: Exclude<TimeOfDaySetting, 'cycle'>; label: string; icon: React.ReactNode }[] = [
  { id: 'dawn', label: 'DAWN', icon: <Sunrise size={12} /> },
  { id: 'day', label: 'DAY', icon: <Sun size={12} /> },
  { id: 'sunset', label: 'DUSK', icon: <Sunset size={12} /> },
  { id: 'night', label: 'NIGHT', icon: <Moon size={12} /> },
];

const RIVAL_ART: Record<string, string> = {
  rival_kaelen: '/art/world-city.jpg',
  rival_sienna: '/art/world-coast.jpg',
  rival_tariq: '/art/mode-endless.jpg',
  rival_mina: '/art/world-mountain.jpg',
  rival_lucas: '/art/mode-highspeed.jpg',
  rival_elena: '/art/mode-timeattack.jpg',
};

const TIER_POWER: Record<string, number> = {
  challenger: 62,
  contender: 74,
  elite: 84,
  master: 92,
  legend: 99,
};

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
  const [claimMsg, setClaimMsg] = useState<string | null>(null);

  useEffect(() => {
    analyticsClient.trackEvent('game_mode_selected', { mode: 'horizon_rivals' });
  }, []);

  const rSave = save.rivals ?? createDefaultRivalSave();
  const equippedVeh = getVehicleById(save.selectedCarId);
  const equippedIsMoto = equippedVeh.kind !== 'car';
  const equippedClass = evaluateVehicleClass(equippedVeh);
  const equippedPi = getPerformanceIndex(equippedVeh);
  const activeRoute = RIVAL_ROUTES.find((r) => r.id === rivalConfig.routeId) ?? RIVAL_ROUTES[0];
  const selectedChamp =
    RIVAL_CHAMPIONSHIPS.find((c) => c.id === selectedChampId) ?? RIVAL_CHAMPIONSHIPS[0];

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
      name: name.split(' ')[0].toUpperCase(),
      car: cars[i % cars.length]?.name.split(' ')[0] ?? 'GT',
      personality: AI_PERSONALITIES[PERSONALITY_ORDER[i % PERSONALITY_ORDER.length]],
    }));
  }, [rivalConfig.gridSize, rivalConfig.vehicleClass, save.profile.driverName]);

  const click = (fn: () => void, pitch = 700) => {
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
      r.tier === 'legend' || r.tier === 'elite'
        ? 'midnight_express'
        : r.tier === 'master'
          ? 'alpine_apex'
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
    const beforeAch = new Set(save.unlockedAchievements);
    const ok = claimChampionshipReward(champId);
    if (ok) {
      audioManager.playAchievement();
      const def = RIVAL_CHAMPIONSHIPS.find((c) => c.id === champId);
      analyticsClient.trackEvent('mission_completed', {
        kind: 'championship',
        championship: champId,
        credits: def?.completionCredits ?? 0,
      });
      const afterAch = useGameStore.getState().save.unlockedAchievements;
      for (const achId of afterAch) {
        if (!beforeAch.has(achId)) {
          analyticsClient.trackEvent('achievement_unlocked', { achievement: achId });
        }
      }
      setClaimMsg(`+${def?.completionCredits.toLocaleString() ?? 0} VC`);
      setTimeout(() => setClaimMsg(null), 3200);
    }
  };

  const champProg = rSave.championships[selectedChamp.id];
  const champStandings = Object.entries(champProg?.pointsByDriver ?? {}).sort(
    (a, b) => b[1] - a[1]
  );

  return (
    <div className="gx-screen">
      {/* Compact Arcade Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: 8,
          flexShrink: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button
            type="button"
            className="gx-btn gx-btn--sm"
            style={{ padding: '0 10px' }}
            onClick={() => click(() => setScreen('menu'), 600)}
            aria-label="Back"
          >
            <ArrowLeft size={15} />
          </button>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <span className="gx-live-badge">
                <Flame size={10} /> #1 MODE
              </span>
              <span
                className="font-display"
                style={{ fontSize: 'clamp(17px, 2.3vw, 25px)', fontWeight: 800, letterSpacing: '0.07em' }}
              >
                HORIZON <span style={{ color: '#F5B53F' }}>RIVALS</span>
              </span>
            </div>
          </div>
        </div>

        {/* Mode Tabs */}
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {(
            [
              { id: 'quick_race', label: 'RACE', icon: <Flame size={12} /> },
              { id: 'duel', label: 'DUELS', icon: <Swords size={12} /> },
              { id: 'championship', label: 'CUPS', icon: <Trophy size={12} /> },
              { id: 'history', label: 'STATS', icon: <Award size={12} /> },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              className={`gx-btn gx-btn--sm ${tab === t.id ? 'gx-btn--fire' : ''}`}
              onClick={() => click(() => setTab(t.id), 720)}
            >
              {t.icon} {t.label}
            </button>
          ))}
        </div>

        {/* Equipped Car Pill + VC */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            className="gx-pill"
            onClick={() => click(() => setScreen('garage'))}
            title="Switch Car"
          >
            <span style={{ color: '#8CE4EC' }}>PI {equippedPi}</span>
            <span>{equippedIsMoto ? 'AUTO CAR' : equippedVeh.name.split(' ')[0]}</span>
          </button>
          <div
            className="gx-pill is-on"
            style={{ cursor: 'default', pointerEvents: 'none', minHeight: 33 }}
          >
            <Trophy size={11} /> {rSave.wins}W
          </div>
          <div
            className="gx-pill"
            style={{ cursor: 'default', pointerEvents: 'none', color: '#F5B53F', borderColor: 'rgba(245,181,63,0.45)', minHeight: 33 }}
          >
            <Coins size={12} /> {save.credits.toLocaleString()}
          </div>
        </div>
      </div>

      {claimMsg && (
        <div
          className="gx-card gx-podium-pop"
          style={{
            flexShrink: 0,
            padding: '7px 14px',
            borderColor: '#F5B53F',
            color: '#FFE08A',
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            fontSize: 12.5,
          }}
        >
          <Sparkles size={14} /> REWARD CLAIMED {claimMsg}
        </div>
      )}

      {/* Main Content */}
      <div className="custom-scroll" style={{ flex: 1, minHeight: 0, overflowY: 'auto', paddingBottom: 8 }}>
        {tab === 'quick_race' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))',
              gap: 12,
              alignItems: 'stretch',
            }}
          >
            {/* LEFT: 4 Visual Route Posters */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 10 }}>
              {RIVAL_ROUTES.map((route, idx) => {
                const active = rivalConfig.routeId === route.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    className={`gx-poster ${active ? 'is-fire' : ''}`}
                    style={{
                      minHeight: 'clamp(145px, 26vh, 235px)',
                      textAlign: 'left',
                      animationDelay: `${idx * 65}ms`,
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
                    <div
                      style={{
                        position: 'absolute',
                        top: 10,
                        left: 10,
                        right: 10,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <span
                        className="gx-pill"
                        style={{
                          minHeight: 22,
                          padding: '1px 8px',
                          fontSize: 9.5,
                          color: active ? '#fff' : '#F5B53F',
                          borderColor: active ? '#FF4D79' : 'rgba(245,181,63,0.45)',
                          background: active ? 'rgba(255,42,109,0.75)' : 'rgba(6,8,14,0.78)',
                        }}
                      >
                        {(route.lengthMeters / 1000).toFixed(1)} KM
                      </span>
                      {active && (
                        <span className="gx-live-badge" style={{ fontSize: 8.5, padding: '1px 6px' }}>
                          LOCK
                        </span>
                      )}
                    </div>
                    <div>
                      <div
                        className="font-display"
                        style={{
                          fontSize: 'clamp(13px, 1.55vw, 18px)',
                          fontWeight: 800,
                          letterSpacing: '0.04em',
                          color: '#fff',
                          lineHeight: 1.05,
                        }}
                      >
                        {route.name}
                      </div>
                      <div style={{ display: 'flex', gap: 5, marginTop: 5, flexWrap: 'wrap' }}>
                        <span style={{ fontSize: 9.5, color: '#8CE4EC', fontWeight: 700, letterSpacing: '0.08em' }}>
                          {route.expectedSeconds}
                        </span>
                        <span style={{ fontSize: 9.5, color: '#F5B53F', fontWeight: 700 }}>
                          • {route.timeOfDay.toUpperCase()}
                        </span>
                        {route.weather === 'rain' && (
                          <span style={{ fontSize: 9.5, color: '#FF6B91', fontWeight: 700 }}>• WET</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* RIGHT: Sleek Zero-Dropdown Control Deck */}
            <div
              className="gx-card"
              style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11, animationDelay: '120ms' }}
            >
              <div className="gx-scanline" aria-hidden="true" />

              {/* GRID SIZE */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '0.16em', color: '#8CE4EC', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Users size={11} /> GRID
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
                  {GRID_OPTIONS.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      className={`gx-pill ${rivalConfig.gridSize === sz ? 'is-on--fire' : ''}`}
                      onClick={() => click(() => setRivalConfig({ gridSize: sz }))}
                    >
                      {sz} CARS
                    </button>
                  ))}
                </div>
              </div>

              {/* AI LEVEL */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '0.16em', color: '#F5B53F', display: 'flex', alignItems: 'center', gap: 5 }}>
                  <Zap size={11} /> AI TIER
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {DIFFICULTY_ORDER.map((d) => (
                    <button
                      key={d.id}
                      type="button"
                      className={`gx-pill ${rivalConfig.difficulty === d.id ? 'is-on' : ''}`}
                      style={{ flexDirection: 'column', gap: 1, padding: '5px 4px' }}
                      onClick={() => click(() => setRivalConfig({ difficulty: d.id }))}
                    >
                      <span>{d.short}</span>
                      <span style={{ fontSize: 8.5, opacity: 0.78 }}>{d.mult}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* CLASS */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ fontSize: 9.5, fontWeight: 800, letterSpacing: '0.16em', color: '#AEB7C5', display: 'flex', justifyContent: 'space-between' }}>
                  <span><Shield size={11} style={{ verticalAlign: 'middle', marginRight: 4 }} />CLASS</span>
                  <span style={{ color: equippedClass === rivalConfig.vehicleClass ? '#10B981' : '#F5B53F' }}>
                    {RIVAL_CLASSES[equippedClass].label}
                  </span>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                  {CLASS_ORDER.map((cls) => (
                    <button
                      key={cls.id}
                      type="button"
                      className={`gx-pill ${rivalConfig.vehicleClass === cls.id ? 'is-on' : ''}`}
                      onClick={() => click(() => setRivalConfig({ vehicleClass: cls.id }))}
                    >
                      {cls.short}
                    </button>
                  ))}
                </div>
              </div>

              {/* WEATHER & TIME CHIPS (NO HTML <select>!) */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 5 }}>
                {WEATHER_OPTS.map((w) => {
                  const curW = rivalConfig.weather ?? activeRoute.weather;
                  return (
                    <button
                      key={w.id}
                      type="button"
                      className={`gx-pill ${curW === w.id ? 'is-on' : ''}`}
                      style={{ minHeight: 31, fontSize: 9.5 }}
                      onClick={() => click(() => setRivalConfig({ weather: w.id }))}
                    >
                      {w.icon} {w.label}
                    </button>
                  );
                })}
                {TOD_OPTS.map((td) => {
                  const curT = rivalConfig.timeOfDay ?? activeRoute.timeOfDay;
                  return (
                    <button
                      key={td.id}
                      type="button"
                      className={`gx-pill ${curT === td.id ? 'is-on--fire' : ''}`}
                      style={{ minHeight: 31, fontSize: 9.5 }}
                      onClick={() => click(() => setRivalConfig({ timeOfDay: td.id }))}
                    >
                      {td.icon} {td.label}
                    </button>
                  );
                })}
              </div>

              {/* Compact Rival Lineup Chips */}
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                {previewGrid.map((op) => (
                  <span
                    key={op.slot}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      padding: '4px 8px',
                      fontSize: 9.5,
                      fontWeight: 700,
                      background: 'rgba(10,14,24,0.85)',
                      border: `1px solid ${op.personality.accentColor}70`,
                      clipPath: 'polygon(5px 0, 100% 0, calc(100% - 5px) 100%, 0 100%)',
                    }}
                  >
                    <span style={{ color: op.personality.accentColor }}>P{op.slot}</span>
                    <span>{op.name}</span>
                  </span>
                ))}
              </div>

              <button
                type="button"
                className="gx-btn gx-btn--fire gx-btn--lg"
                style={{ width: '100%', marginTop: 'auto' }}
                onClick={() => click(launchQuickRace, 840)}
              >
                <Play size={16} fill="#080A0F" />
                RACE NOW · {activeRoute.name.split(' ')[0]}
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        )}

        {tab === 'duel' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', gap: 12 }}>
            {NAMED_RIVALS.map((rival, idx) => {
              const unlocked = rSave.wins >= rival.unlockWinsRequired;
              const rec = rSave.encounters[rival.id];
              const pCfg = AI_PERSONALITIES[rival.personality];
              const veh = getVehicleById(rival.vehicleId);
              const powerPct = TIER_POWER[rival.tier] ?? 75;
              return (
                <div
                  key={rival.id}
                  className={`gx-poster ${unlocked ? 'is-fire' : ''}`}
                  style={{
                    minHeight: 220,
                    opacity: unlocked ? 1 : 0.68,
                    animationDelay: `${idx * 60}ms`,
                    cursor: unlocked ? 'pointer' : 'default',
                  }}
                  onClick={() => {
                    if (unlocked) click(() => launchDuel(rival.id), 820);
                  }}
                >
                  <img src={RIVAL_ART[rival.id] ?? '/art/world-city.jpg'} alt="" loading="lazy" />

                  <div
                    style={{
                      position: 'absolute',
                      top: 10,
                      left: 10,
                      right: 10,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <span
                      className="gx-pill"
                      style={{
                        minHeight: 22,
                        padding: '1px 8px',
                        fontSize: 9,
                        color: rival.accentColor,
                        borderColor: `${rival.accentColor}90`,
                        background: 'rgba(6,8,14,0.82)',
                      }}
                    >
                      <Crown size={10} /> {rival.tier.toUpperCase()}
                    </span>
                    <span
                      className="gx-pill"
                      style={{
                        minHeight: 22,
                        padding: '1px 7px',
                        fontSize: 8.5,
                        color: pCfg.accentColor,
                        borderColor: `${pCfg.accentColor}80`,
                        background: 'rgba(6,8,14,0.82)',
                      }}
                    >
                      {pCfg.label}
                    </span>
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                    <div>
                      <div style={{ fontSize: 10, letterSpacing: '0.18em', color: rival.accentColor, fontWeight: 800 }}>
                        {rival.callsign}
                      </div>
                      <div className="font-display" style={{ fontSize: 21, fontWeight: 800, lineHeight: 1.05, color: '#fff' }}>
                        {rival.name}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#C8D0DC', marginTop: 2 }}>
                        {veh.name} • {AI_DIFFICULTIES[rival.difficulty].label}
                        {rec && rec.encounters > 0 ? ` • ${rec.playerWins}W-${rec.rivalWins}L` : ''}
                      </div>
                    </div>

                    {/* Visual Threat Meter */}
                    <div className="gx-bar">
                      <i style={{ width: `${powerPct}%` }} />
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
                      <span style={{ fontSize: 11.5, fontWeight: 800, color: '#FFE08A' }}>
                        +{rival.rewardCredits.toLocaleString()} VC
                      </span>
                      {unlocked ? (
                        <button
                          type="button"
                          className="gx-btn gx-btn--fire gx-btn--sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            click(() => launchDuel(rival.id), 820);
                          }}
                        >
                          <Swords size={12} /> DUEL
                        </button>
                      ) : (
                        <span className="gx-pill" style={{ minHeight: 28, fontSize: 9.5 }}>
                          <Lock size={11} /> {rSave.wins}/{rival.unlockWinsRequired} WINS
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 'championship' && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 330px), 1fr))', gap: 12, alignItems: 'start' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 9 }}>
              {RIVAL_CHAMPIONSHIPS.map((ch, idx) => {
                const prog = rSave.championships[ch.id];
                const unlocked = rSave.racesCompleted >= ch.unlockRacesRequired;
                const active = selectedChamp.id === ch.id;
                const doneCount = prog?.completedEventIndices.length ?? 0;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    className={`gx-poster ${active ? 'is-on' : ''}`}
                    style={{
                      minHeight: 148,
                      textAlign: 'left',
                      opacity: unlocked ? 1 : 0.65,
                      animationDelay: `${idx * 65}ms`,
                    }}
                    onClick={() => click(() => setSelectedChampId(ch.id), 680)}
                  >
                    <img src={ch.image} alt="" loading="lazy" />
                    <div style={{ position: 'absolute', top: 9, left: 9, right: 9, display: 'flex', justifyContent: 'space-between' }}>
                      <span className="gx-pill" style={{ minHeight: 20, padding: '1px 7px', fontSize: 9, color: ch.accentColor }}>
                        {prog?.rewardClaimed ? 'WON' : `${doneCount}/${ch.events.length}`}
                      </span>
                      {!unlocked && <Lock size={13} color="#AEB7C5" />}
                    </div>
                    <div>
                      <div className="font-display" style={{ fontSize: 15, fontWeight: 800, color: '#fff', lineHeight: 1.1 }}>
                        {ch.name}
                      </div>
                      <div style={{ fontSize: 10, color: '#FFE08A', fontWeight: 700, marginTop: 3 }}>
                        {unlocked
                          ? `+${ch.completionCredits.toLocaleString()} VC`
                          : `${rSave.racesCompleted}/${ch.unlockRacesRequired} RACES`}
                      </div>
                      <div className="gx-bar" style={{ marginTop: 6 }}>
                        <i style={{ width: `${(doneCount / ch.events.length) * 100}%` }} />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="gx-card" style={{ padding: 14, display: 'flex', flexDirection: 'column', gap: 11 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 8 }}>
                <div className="font-display" style={{ fontSize: 21, fontWeight: 800, color: selectedChamp.accentColor }}>
                  {selectedChamp.name}
                </div>
                <span className="gx-pill is-on">
                  <Trophy size={11} /> +{selectedChamp.completionCredits.toLocaleString()} VC
                </span>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
                {selectedChamp.events.map((ev) => {
                  const done = champProg?.completedEventIndices.includes(ev.eventIndex) ?? false;
                  const unlocked = rSave.racesCompleted >= selectedChamp.unlockRacesRequired;
                  const route = RIVAL_ROUTES.find((r) => r.id === ev.routeId) ?? RIVAL_ROUTES[0];
                  return (
                    <div
                      key={ev.eventIndex}
                      className="gx-poster"
                      style={{
                        minHeight: 74,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        padding: '8px 12px',
                      }}
                    >
                      <img src={route.image} alt="" loading="lazy" />
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        {done ? (
                          <CheckCircle2 size={18} color="#10B981" />
                        ) : (
                          <span className="gx-pill is-on" style={{ minHeight: 24, padding: '0 8px' }}>
                            R{ev.eventIndex + 1}
                          </span>
                        )}
                        <div>
                          <div className="font-display" style={{ fontWeight: 800, fontSize: 13.5, color: '#fff' }}>
                            {ev.title.toUpperCase()}
                          </div>
                          <div style={{ fontSize: 9.5, color: '#C8D0DC' }}>
                            {ev.gridSize}C • {AI_DIFFICULTIES[ev.difficulty].label} • {ev.weather.replace('_', ' ').toUpperCase()}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked}
                        className={`gx-btn gx-btn--sm ${done ? 'gx-btn--cyan' : 'gx-btn--fire'}`}
                        onClick={() => click(() => launchChampEvent(selectedChamp.id, ev.eventIndex), 820)}
                      >
                        <Play size={11} /> {done ? 'REPLAY' : 'RACE'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {champProg?.finished && !champProg.rewardClaimed && (
                <button
                  type="button"
                  className="gx-btn gx-btn--gold gx-btn--lg"
                  style={{ width: '100%' }}
                  onClick={() => click(() => handleClaim(selectedChamp.id), 920)}
                >
                  <Trophy size={16} /> CLAIM +{selectedChamp.completionCredits.toLocaleString()} VC
                </button>
              )}

              {champStandings.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 5 }}>
                  {champStandings.slice(0, 8).map(([driver, pts], idx) => (
                    <div
                      key={driver}
                      className="gx-pill"
                      style={{
                        justifyContent: 'space-between',
                        color: driver === 'YOU' ? '#FFE08A' : '#E6E4DD',
                        borderColor: driver === 'YOU' ? '#F5B53F' : 'rgba(255,255,255,0.12)',
                      }}
                    >
                      <span>P{idx + 1} {driver.split(' ')[0]}</span>
                      <strong>{pts}</strong>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'history' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 11 }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 8 }}>
              {[
                { label: 'RACES', val: rSave.racesCompleted, col: '#F4F3EF' },
                { label: 'WINS', val: rSave.wins, col: '#F5B53F' },
                { label: 'PODIUMS', val: rSave.podiums, col: '#8CE4EC' },
                { label: 'CLEAN', val: rSave.cleanRaces, col: '#10B981' },
                { label: 'LEGEND', val: rSave.legendaryWins, col: '#FF4D79' },
                { label: 'CUPS', val: rSave.championshipsCompleted, col: '#FFE08A' },
              ].map((s, i) => (
                <div key={s.label} className="gx-card" style={{ padding: '12px 10px', textAlign: 'center', animationDelay: `${i * 45}ms` }}>
                  <div style={{ fontSize: 9, letterSpacing: '0.16em', color: '#9BA6B8' }}>{s.label}</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 28, fontWeight: 800, color: s.col, marginTop: 2 }}>
                    {s.val}
                  </div>
                </div>
              ))}
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 7 }}>
              {rivalsAchievements.map((a) => {
                const unlocked = save.unlockedAchievements.includes(a.id);
                return (
                  <div
                    key={a.id}
                    className="gx-card"
                    style={{
                      padding: '9px 11px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      borderColor: unlocked ? 'rgba(245,181,63,0.68)' : 'rgba(255,255,255,0.09)',
                    }}
                  >
                    <span style={{ fontSize: 11, fontWeight: 800, color: unlocked ? '#FFE08A' : '#AEB7C5' }}>
                      {a.title.toUpperCase()}
                    </span>
                    <span className={`gx-pill ${unlocked ? 'is-on' : ''}`} style={{ minHeight: 22, padding: '0 7px', fontSize: 9 }}>
                      {unlocked ? <Award size={10} /> : `+${a.rewardCredits}`}
                    </span>
                  </div>
                );
              })}
            </div>

            {rSave.recentResults.length > 0 && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                {rSave.recentResults.slice(0, 8).map((res) => (
                  <div
                    key={res.sessionId}
                    className="gx-card"
                    style={{
                      padding: '8px 12px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 8,
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <strong className="font-display" style={{ fontSize: 17, color: res.position === 1 ? '#F5B53F' : '#8CE4EC' }}>
                        P{res.position}/{res.totalParticipants}
                      </strong>
                      <span style={{ fontSize: 12, fontWeight: 700 }}>{res.routeName}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 11 }}>
                      <span style={{ color: '#AEB7C5', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                        <Clock size={11} /> {res.raceTimeSec.toFixed(1)}s
                      </span>
                      <strong style={{ color: '#FFE08A' }}>+{res.creditsEarned.toLocaleString()} VC</strong>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
