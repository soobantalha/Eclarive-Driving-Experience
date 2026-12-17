import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Car,
  Check,
  Compass,
  Crown,
  ExternalLink,
  Flag,
  Gauge,
  Layers,
  Mail,
  Play,
  Sliders,
  Sparkles,
  Zap,
} from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../../data/environments';
import { CAREER_CHAPTERS } from '../../data/levels';
import {
  CARS,
  getEffectiveVehicleStats,
  getEstimatedPowerPs,
  getEstimatedZeroToHundred,
  getFlagshipVehicle,
  getVehicleById,
  getVehicleHighlights,
  MOTORCYCLES,
  VEHICLES,
} from '../../data/vehicles';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { EnvironmentId, VehicleCategory } from '../../types/game';
import { GaragePreview3D } from '../GaragePreview3D';
import { HeroScene3D } from './HeroScene3D';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

const HERO_SHOWCASE_IDS = [
  { id: 'imperial_v16', label: 'Imperial V16 • 24M VC', tag: 'FLAGSHIP PINNACLE' },
  { id: 'solstice_apex', label: 'Solstice V12 • 18.5M VC', tag: 'BARCHETTA S+' },
  { id: 'audi_r8', label: 'Audi R8 V10 GT', tag: 'STARTER SUPERCAR' },
  { id: 'valkyrie_h2r', label: 'Valkyrie H2R Carbon', tag: 'SUPERBIKE S+' },
];

const FLEET_TABS: { id: 'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'; label: string }[] = [
  { id: 'hypercar', label: 'HYPERCARS (12)' },
  { id: 'supercar', label: 'SUPERCARS (12)' },
  { id: 'sports', label: 'SPORTS (10)' },
  { id: 'luxury', label: 'LUXURY (9)' },
  { id: 'offroad', label: 'OFF-ROAD 4X4 (9)' },
  { id: 'motorcycles', label: 'MOTORCYCLES (12)' },
];

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { navigate, setScreen, setGarageFilter } = useGameStore();
  const flagship = getFlagshipVehicle();
  const [heroVehId, setHeroVehId] = useState(flagship.id);
  const [collectionId, setCollectionId] = useState(flagship.id);
  const [fleetTab, setFleetTab] = useState<'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'>('hypercar');
  const [activeEnvId, setActiveEnvId] = useState<EnvironmentId>('coastal');

  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    if (typeof IntersectionObserver === 'undefined') {
      els.forEach((el) => el.classList.add('is-visible'));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const heroMachine = getVehicleById(heroVehId);
  const heroStats = getEffectiveVehicleStats(heroMachine);
  const heroPowerPs = getEstimatedPowerPs(heroMachine);
  const heroZero100 = getEstimatedZeroToHundred(heroMachine);
  const heroFeatures = getVehicleHighlights(heroMachine);

  const flagshipStats = getEffectiveVehicleStats(flagship);
  const flagshipPower = getEstimatedPowerPs(flagship);
  const flagshipZero100 = getEstimatedZeroToHundred(flagship);
  const flagshipFeatures = getVehicleHighlights(flagship);

  const showcaseMachine = getVehicleById(collectionId);
  const showcaseStats = getEffectiveVehicleStats(showcaseMachine);
  const showcasePower = getEstimatedPowerPs(showcaseMachine);
  const showcaseZero100 = getEstimatedZeroToHundred(showcaseMachine);
  const envCfg = ENVIRONMENTS[activeEnvId];

  const fleetList =
    fleetTab === 'motorcycles'
      ? MOTORCYCLES
      : VEHICLES.filter((v) => v.category === (fleetTab as VehicleCategory));

  const topExotics = [...VEHICLES].sort((a, b) => b.price - a.price).slice(0, 6);

  const handleEnterExperience = (
    targetScreen?: 'menu' | 'garage' | 'career' | 'modes' | 'settings',
    filter?: 'all' | 'car' | 'motorcycle'
  ) => {
    audioManager.unlock();
    audioManager.playUiClick(740);
    if (filter) setGarageFilter(filter);
    if (targetScreen) setScreen(targetScreen);
    navigate('/play');
  };

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100dvh', width: '100%', overflowX: 'hidden' }}>
      <SiteNavbar />

      {/* 1. LUXURY EDITORIAL 3D HERO STAGE */}
      <section
        style={{
          position: 'relative',
          minHeight: 'calc(100dvh - 64px)',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          borderBottom: '1px solid rgba(212, 188, 145, 0.22)',
        }}
      >
        <HeroScene3D heroVehicleId={heroVehId} />

        {/* Atmospheric Asymmetric Studio Scrim (keeps left copy & right flagship pod crystal sharp while letting center 3D car breathe) */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(90deg, rgba(6,8,14,0.92) 0%, rgba(6,8,14,0.58) 38%, rgba(6,8,14,0.16) 58%, rgba(6,8,14,0.78) 100%), linear-gradient(180deg, rgba(6,8,14,0.38) 0%, transparent 28%, transparent 72%, rgba(8,10,15,0.96) 100%)',
            pointerEvents: 'none',
          }}
        />

        <div
          style={{
            position: 'relative',
            zIndex: 4,
            width: '100%',
            maxWidth: 1380,
            margin: '0 auto',
            padding: 'clamp(28px, 4.5vw, 56px) clamp(16px, 3.8vw, 48px)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 28,
          }}
        >
          {/* Left Couture Typography & Direct Launch Controls */}
          <div style={{ maxWidth: 590, flex: '1 1 320px' }}>
            <div
              className="font-display"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8,
                padding: '5px 14px',
                borderRadius: 999,
                background: 'rgba(12, 16, 26, 0.72)',
                border: '1px solid rgba(212, 188, 145, 0.36)',
                backdropFilter: 'blur(14px)',
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: '#D4BC91',
                marginBottom: 16,
              }}
            >
              <Crown size={12} color="#D4BC91" />
              SOOBAN TALHA TECHNOLOGIES • {CARS.length} CARS &amp; {MOTORCYCLES.length} BIKES
            </div>

            <h1
              className="font-editorial ec-champagne-text"
              style={{
                fontSize: 'clamp(44px, 6.2vw, 82px)',
                fontWeight: 600,
                lineHeight: 0.94,
                letterSpacing: '0.01em',
                margin: '0 0 16px',
              }}
            >
              BEYOND
              <br />
              EVERY HORIZON.
            </h1>

            <p
              style={{
                fontSize: 'clamp(14.5px, 1.45vw, 17px)',
                lineHeight: 1.65,
                color: '#CBD5E1',
                margin: '0 0 24px',
                maxWidth: 490,
              }}
            >
              Discover {VEHICLES.length} hand-sculpted performance machines—capped by the {flagship.price.toLocaleString()} VC {flagship.name}. Command wet sunset expressways directly in your browser.
            </p>

            {/* Primary High-Luxury CTAs */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <button
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('menu')}
                style={{
                  padding: '15px 30px',
                  minHeight: 50,
                  fontSize: 13.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <Play size={15} fill="#080A0F" />
                ENTER THE EXPERIENCE →
              </button>

              <a
                href="#flagship"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('flagship')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="aaa-btn-slate"
                style={{
                  padding: '15px 24px',
                  minHeight: 50,
                  fontSize: 12.5,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                DISCOVER THE PINNACLE
                <ArrowRight size={14} />
              </a>
            </div>

            {/* Direct Mode Shortcuts */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
              {(
                [
                  { label: 'CAREER (25)', target: 'career' as const },
                  { label: `GARAGE (${VEHICLES.length})`, target: 'garage' as const },
                  { label: 'GAME MODES', target: 'modes' as const },
                  { label: 'SETTINGS', target: 'settings' as const },
                ]
              ).map((q) => (
                <button
                  key={q.target}
                  type="button"
                  onClick={() => handleEnterExperience(q.target)}
                  className="aaa-btn-slate font-display"
                  style={{ minHeight: 36, padding: '6px 13px', fontSize: 10.5, letterSpacing: '0.12em' }}
                >
                  {q.label}
                </button>
              ))}
            </div>

            {/* Live Hero 3D Stage Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 7, flexWrap: 'wrap' }}>
              <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#8CE4EC', marginRight: 4 }}>
                3D STAGE
              </span>
              {HERO_SHOWCASE_IDS.map((item) => {
                const active = heroVehId === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      audioManager.playUiClick(710);
                      setHeroVehId(item.id);
                    }}
                    className={active ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                    style={{
                      padding: '6px 12px',
                      fontSize: 10.5,
                      borderRadius: 4,
                    }}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right: Flagship Price & Features Telemetry Monolith */}
          <div style={{ flex: '1 1 310px', maxWidth: 405, width: '100%' }}>
            <div
              className="aaa-frame"
              style={{
                padding: 'clamp(18px, 2.5vw, 24px)',
                background: 'linear-gradient(155deg, rgba(14,19,32,0.88) 0%, rgba(7,9,15,0.94) 100%)',
                borderColor: 'rgba(212, 188, 145, 0.34)',
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8, gap: 8 }}>
                <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#8CE4EC' }}>
                  {heroMachine.seriesLabel} • CLASS {heroMachine.performanceClass}
                </span>
                <span
                  className="font-display tabular-nums"
                  style={{
                    fontSize: 12,
                    padding: '4px 10px',
                    background: 'rgba(212, 188, 145, 0.16)',
                    border: '1px solid rgba(212, 188, 145, 0.55)',
                    color: '#F4E3C2',
                    fontWeight: 800,
                    letterSpacing: '0.06em',
                  }}
                >
                  {heroMachine.price === 0 ? 'STARTER EDITION' : `${heroMachine.price.toLocaleString()} VC`}
                </span>
              </div>

              <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#F4F3EF', marginBottom: 2 }}>
                {heroMachine.name}
              </div>
              <div style={{ fontSize: 12, color: '#94A3B8', marginBottom: 14 }}>
                {heroMachine.categoryLabel} • {heroMachine.drivetrain ?? (heroMachine.kind === 'motorcycle' ? '2WD' : 'AWD')} • {heroMachine.stats.massKg.toLocaleString()} KG
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 14 }}>
                <div style={{ padding: '9px 10px', background: 'rgba(8,10,16,0.75)', border: '1px solid rgba(140,228,236,0.2)' }}>
                  <div style={{ fontSize: 9, color: '#94A3B8', letterSpacing: '0.1em' }}>OUTPUT</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: '#F59E0B' }}>
                    {heroPowerPs} PS
                  </div>
                </div>
                <div style={{ padding: '9px 10px', background: 'rgba(8,10,16,0.75)', border: '1px solid rgba(0,229,255,0.22)' }}>
                  <div style={{ fontSize: 9, color: '#94A3B8', letterSpacing: '0.1em' }}>SIM. PEAK</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: '#00E5FF' }}>
                    {heroStats.maxSpeedKmh} KM/H
                  </div>
                </div>
                <div style={{ padding: '9px 10px', background: 'rgba(8,10,16,0.75)', border: '1px solid rgba(255,42,109,0.25)' }}>
                  <div style={{ fontSize: 9, color: '#94A3B8', letterSpacing: '0.1em' }}>0–100 KM/H</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800, color: '#FF2A6D' }}>
                    {heroZero100}s
                  </div>
                </div>
              </div>

              {/* Key Vehicle Features */}
              <div style={{ marginBottom: 14, paddingTop: 10, borderTop: '1px solid rgba(174,183,197,0.12)' }}>
                <div className="font-display" style={{ fontSize: 9.5, letterSpacing: '0.16em', color: '#D4BC91', marginBottom: 7 }}>
                  SIGNATURE ENGINEERING
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                  {heroFeatures.slice(0, 4).map((feat) => (
                    <div key={feat} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 12, color: '#CBD5E1' }}>
                      <Check size={12} color="#8CE4EC" style={{ flexShrink: 0 }} />
                      <span>{feat}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                <button
                  type="button"
                  className="aaa-btn-crimson"
                  onClick={() => handleEnterExperience('garage')}
                  style={{ padding: '10px 10px', fontSize: 11 }}
                >
                  3D SHOWROOM »
                </button>
                <button
                  type="button"
                  className="aaa-btn-cyan"
                  onClick={() => handleEnterExperience('menu')}
                  style={{ padding: '10px 10px', fontSize: 11 }}
                >
                  DRIVE EXPERIENCE
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 2. ASYMMETRIC GLASS PORTAL STRIP (Cars, Motorcycles, Worlds, Modes, Career, Customization) */}
      <section
        id="experience"
        style={{
          padding: '28px clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(174, 183, 197, 0.12)',
          background: 'rgba(8, 10, 15, 0.96)',
        }}
      >
        <div
          style={{
            maxWidth: 1380,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(195px, 1fr))',
            gap: 12,
          }}
        >
          {[
            {
              title: 'CARS',
              sub: `${CARS.length} EXOTIC & HYPER MODELS`,
              icon: <Car size={18} color="#D4BC91" />,
              accent: '#D4BC91',
              action: () => handleEnterExperience('garage', 'car'),
            },
            {
              title: 'MOTORCYCLES',
              sub: `${MOTORCYCLES.length} SUPERBIKES & CRUISERS`,
              icon: <Bike size={18} color="#00E5FF" />,
              accent: '#00E5FF',
              action: () => handleEnterExperience('garage', 'motorcycle'),
            },
            {
              title: 'WORLDS',
              sub: '10 DYNAMIC BIOMES & WEATHER',
              icon: <Compass size={18} color="#8CE4EC" />,
              accent: '#8CE4EC',
              action: () => document.getElementById('world')?.scrollIntoView({ behavior: 'smooth' }),
            },
            {
              title: 'GAME MODES',
              sub: 'CAREER, OPEN WORLD, TIME ATTACK',
              icon: <Zap size={18} color="#FF2A6D" />,
              accent: '#FF2A6D',
              action: () => handleEnterExperience('modes'),
            },
            {
              title: 'CAREER',
              sub: '5 CHAPTERS • 25 STAGES',
              icon: <Flag size={18} color="#F59E0B" />,
              accent: '#F59E0B',
              action: () => handleEnterExperience('career'),
            },
            {
              title: 'CUSTOMIZATION',
              sub: 'PAINT, RIMS, DECALS & TUNING',
              icon: <Sliders size={18} color="#9271E8" />,
              accent: '#9271E8',
              action: () => handleEnterExperience('garage'),
            },
          ].map((tile) => (
            <button
              key={tile.title}
              type="button"
              onClick={tile.action}
              className="ec-editorial-tile"
              style={{
                padding: '16px 18px',
                textAlign: 'left',
                borderRadius: 6,
                borderTop: `2px solid ${tile.accent}`,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                gap: 10,
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                {tile.icon}
                <ArrowRight size={14} color={tile.accent} />
              </div>
              <div>
                <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#F4F3EF', letterSpacing: '0.06em' }}>
                  {tile.title}
                </div>
                <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2, letterSpacing: '0.06em' }}>{tile.sub}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. PINNACLE ATELIER SPOTLIGHT — MOST EXPENSIVE & ADVANCED MACHINE + ULTRA-COSTLY TIER */}
      <section
        id="flagship"
        style={{
          padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.14)',
          background:
            'radial-gradient(ellipse 75% 55% at 80% 35%, rgba(212,188,145,0.11), transparent 65%), linear-gradient(180deg, rgba(12,16,26,0.9), rgba(8,10,15,1))',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 18, marginBottom: 28 }}>
            <div>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 8 }}>
                01 / THE PINNACLE MACHINE • {flagship.price.toLocaleString()} VC
              </div>
              <h2 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(34px, 4.6vw, 56px)', fontWeight: 600, margin: 0, lineHeight: 1.02 }}>
                {flagship.name}
              </h2>
            </div>

            <div className="aaa-frame" style={{ padding: '12px 20px', borderColor: '#D4BC91' }}>
              <div style={{ fontSize: 9.5, letterSpacing: '0.18em', color: '#94A3B8' }}>ATELIER ACQUISITION</div>
              <div className="font-display tabular-nums" style={{ fontSize: 26, fontWeight: 800, color: '#D4BC91' }}>
                {flagship.price.toLocaleString()} <span style={{ fontSize: 13, color: '#00E5FF' }}>VC</span>
              </div>
            </div>
          </div>

          <div
            className="aaa-frame"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              gap: 0,
              overflow: 'hidden',
              marginBottom: 24,
              borderColor: 'rgba(212, 188, 145, 0.34)',
            }}
          >
            <div style={{ padding: 'clamp(22px, 3vw, 36px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
              <div>
                <p style={{ fontSize: 15, lineHeight: 1.68, color: '#CBD5E1', margin: '0 0 20px' }}>
                  {flagship.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 10, marginBottom: 18 }}>
                  {[
                    { k: 'POWERTRAIN OUTPUT', v: `${flagshipPower} PS`, c: '#F59E0B' },
                    { k: 'SIMULATED TOP SPEED', v: `${flagshipStats.maxSpeedKmh} KM/H`, c: '#00E5FF' },
                    { k: '0–100 KM/H SPRINT', v: `${flagshipZero100} SEC`, c: '#FF2A6D' },
                    { k: 'MASS & DRIVETRAIN', v: `${flagship.stats.massKg} KG • ${flagship.drivetrain ?? 'AWD'}`, c: '#D4BC91' },
                  ].map((item) => (
                    <div key={item.k} style={{ padding: '12px 14px', background: 'rgba(8,10,16,0.78)', border: '1px solid rgba(174,183,197,0.14)' }}>
                      <div style={{ fontSize: 9.5, color: '#94A3B8', letterSpacing: '0.12em' }}>{item.k}</div>
                      <div className="font-display tabular-nums" style={{ fontSize: 19, fontWeight: 800, color: item.c, marginTop: 3 }}>
                        {item.v}
                      </div>
                    </div>
                  ))}
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 8 }}>
                  {flagshipFeatures.map((ft) => (
                    <div
                      key={ft}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        padding: '9px 12px',
                        background: 'rgba(212,188,145,0.06)',
                        border: '1px solid rgba(212,188,145,0.2)',
                        fontSize: 12.5,
                        color: '#F4F3EF',
                      }}
                    >
                      <Sparkles size={13} color="#D4BC91" style={{ flexShrink: 0 }} />
                      <span>{ft}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="aaa-btn-gold"
                  onClick={() => handleEnterExperience('garage')}
                  style={{ padding: '12px 22px', fontSize: 12.5 }}
                >
                  VIEW {flagship.name.toUpperCase()} IN 3D GARAGE »
                </button>
              </div>
            </div>

            <div style={{ position: 'relative', minHeight: 340, background: 'radial-gradient(circle at 50% 45%, #171D2B, #080A0F)' }}>
              <GaragePreview3D
                carId={flagship.id}
                colorHex={flagship.defaultColor}
                rimStyle={flagship.defaultRim}
                decalStyle="apex"
              />
              <div style={{ position: 'absolute', bottom: 14, left: 16, right: 16, display: 'flex', justifyContent: 'space-between', pointerEvents: 'none' }}>
                <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#D4BC91' }}>
                  DRAG TO ORBIT 360° • PINCH / SCROLL TO ZOOM
                </span>
                <span className="font-display" style={{ fontSize: 10, color: '#00E5FF' }}>CLASS S+ PINNACLE</span>
              </div>
            </div>
          </div>

          {/* Ultra-Costly Exotic Tier Row */}
          <div style={{ fontSize: 11, letterSpacing: '0.2em', color: '#8CE4EC', marginBottom: 12 }} className="font-display">
            TOP COLLECTOR FLEET VALUATIONS
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10 }}>
            {topExotics.map((v) => {
              const pwr = getEstimatedPowerPs(v);
              const s = getEffectiveVehicleStats(v);
              return (
                <button
                  key={v.id}
                  type="button"
                  onClick={() => {
                    audioManager.playUiClick(700);
                    setCollectionId(v.id);
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  className="ec-editorial-tile"
                  style={{ padding: '14px 16px', textAlign: 'left', borderRadius: 6, cursor: 'pointer' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                    <span className="font-display" style={{ fontSize: 9.5, color: '#D4BC91', letterSpacing: '0.14em' }}>
                      {v.categoryLabel.toUpperCase()}
                    </span>
                    <span className="font-display" style={{ fontSize: 10, color: '#FF2A6D', fontWeight: 700 }}>
                      {v.performanceClass}
                    </span>
                  </div>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#F4F3EF', marginBottom: 6 }}>
                    {v.name}
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 14, fontWeight: 800, color: '#F59E0B', marginBottom: 6 }}>
                    {v.price.toLocaleString()} VC
                  </div>
                  <div style={{ fontSize: 11, color: '#94A3B8' }}>
                    {pwr} PS • {s.maxSpeedKmh} KM/H • {getEstimatedZeroToHundred(v)}s 0–100
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. COMPLETE 73-MACHINE INTERACTIVE 3D COLLECTION */}
      <section
        id="collection"
        style={{
          padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 18, marginBottom: 24 }}>
            <div>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#00E5FF', marginBottom: 8 }}>
                02 / COMPLETE GARAGE UNIVERSE • {CARS.length} CARS + {MOTORCYCLES.length} MOTORCYCLES
              </div>
              <h2 className="font-editorial" style={{ fontSize: 'clamp(30px, 4vw, 48px)', fontWeight: 600, margin: 0 }}>
                {VEHICLES.length} Original Playable Machines.
              </h2>
            </div>

            <button
              className="aaa-btn-crimson"
              onClick={() => handleEnterExperience('garage')}
              style={{ padding: '12px 24px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              OPEN FULL 3D GARAGE »
            </button>
          </div>

          <div
            className="aaa-frame"
            style={{
              overflow: 'hidden',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
              minHeight: 450,
            }}
          >
            <div style={{ position: 'relative', minHeight: 340, background: 'radial-gradient(circle at 50% 45%, #171D2B, #080A0F)' }}>
              <GaragePreview3D
                carId={showcaseMachine.id}
                colorHex={showcaseMachine.defaultColor}
                rimStyle={showcaseMachine.defaultRim}
              />
              <div style={{ position: 'absolute', top: 18, left: 20, right: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', pointerEvents: 'none' }}>
                <div>
                  <span className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#D4BC91' }}>
                    {showcaseMachine.categoryLabel.toUpperCase()} • CLASS {showcaseMachine.performanceClass}
                  </span>
                  <div className="font-display" style={{ fontSize: 25, fontWeight: 700 }}>{showcaseMachine.name}</div>
                </div>
                <span className="font-display tabular-nums" style={{ padding: '5px 11px', background: 'rgba(8,10,15,0.82)', border: '1px solid #D4BC91', color: '#F59E0B', fontSize: 12, fontWeight: 800 }}>
                  {showcaseMachine.price === 0 ? 'STARTER (FREE)' : `${showcaseMachine.price.toLocaleString()} VC`}
                </span>
              </div>
            </div>

            <div style={{ padding: 'clamp(20px, 3vw, 32px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 16 }}>
              <div>
                <p style={{ fontSize: 13.5, lineHeight: 1.62, color: '#CBD5E1', margin: '0 0 14px' }}>
                  {showcaseMachine.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, borderTop: '1px solid rgba(174,183,197,0.14)', borderBottom: '1px solid rgba(174,183,197,0.14)', padding: '12px 0', marginBottom: 14 }}>
                  <div>
                    <div style={{ fontSize: 9.5, color: '#94A3B8' }}>POWER</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, color: '#F59E0B', fontWeight: 800 }}>{showcasePower} PS</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, color: '#94A3B8' }}>PEAK</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, color: '#00E5FF', fontWeight: 800 }}>{showcaseStats.maxSpeedKmh} KM/H</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, color: '#94A3B8' }}>0–100</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, color: '#FF2A6D', fontWeight: 800 }}>{showcaseZero100}s</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 9.5, color: '#94A3B8' }}>MASS</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 16, fontWeight: 800 }}>{showcaseMachine.stats.massKg} KG</div>
                  </div>
                </div>

                {/* Category Filter Tabs */}
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
                  {FLEET_TABS.map((tb) => (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => {
                        audioManager.playUiClick(660);
                        setFleetTab(tb.id);
                      }}
                      className={fleetTab === tb.id ? 'aaa-btn-crimson' : 'aaa-btn-slate'}
                      style={{ padding: '6px 11px', fontSize: 10 }}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>

                <div className="custom-scroll" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(175px, 1fr))', gap: 6, maxHeight: 158, overflowY: 'auto', paddingRight: 4 }}>
                  {fleetList.map((v) => {
                    const active = collectionId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          audioManager.playUiClick(680);
                          setCollectionId(v.id);
                        }}
                        className={active ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                        style={{
                          padding: '7px 10px',
                          fontSize: 10.5,
                          textAlign: 'left',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.name}</span>
                        <span className="tabular-nums" style={{ fontSize: 9.5, opacity: 0.85, flexShrink: 0 }}>
                          {v.price === 0 ? 'FREE' : v.price >= 1_000_000 ? `${(v.price / 1_000_000).toFixed(1)}M` : `${Math.round(v.price / 1000)}K`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE ART OF DRIVING & 25 CAREER LEVELS */}
      <section
        style={{
          padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 36 }}>
          <div>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#FF2A6D', marginBottom: 10 }}>
              03 / PROGRESSIVE HIGHWAY CAMPAIGN
            </div>
            <h2 className="font-editorial" style={{ fontSize: 'clamp(30px, 3.8vw, 46px)', fontWeight: 600, margin: '0 0 16px' }}>
              Traffic-Rider intensity across cockpit &amp; chase cameras.
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.7, color: '#AEB7C5', margin: '0 0 22px' }}>
              Weave through 9 traffic classes across curved expressways, mountain tunnels, bridges, and wet asphalt. Earn Bronze, Silver, and Gold medals across 25 progressive stages to finance your {flagship.price.toLocaleString()} VC flagship collection.
            </p>
            <button
              className="aaa-btn-crimson"
              onClick={() => handleEnterExperience('career')}
              style={{ padding: '12px 24px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              <Flag size={14} /> EXPLORE 25 CAREER STAGES »
            </button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 9 }}>
            {CAREER_CHAPTERS.map((ch) => (
              <div
                key={ch.chapter}
                className="aaa-frame"
                style={{
                  padding: '13px 18px',
                  borderLeft: '3px solid #D4BC91',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div className="font-display" style={{ fontSize: 12.5, color: '#F4F3EF', fontWeight: 700 }}>{ch.title}</div>
                  <div style={{ fontSize: 11.5, color: '#94A3B8', marginTop: 2 }}>{ch.subtitle}</div>
                </div>
                <span className="font-display" style={{ fontSize: 10.5, color: '#D4BC91', whiteSpace: 'nowrap', fontWeight: 700 }}>
                  5 LEVELS
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. THE WORLD — 10 ATMOSPHERES */}
      <section
        id="world"
        style={{
          padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 8 }}>
            04 / THE WORLD • TEN EVOLVING HORIZONS
          </div>
          <h2 className="font-editorial" style={{ fontSize: 'clamp(30px, 3.8vw, 46px)', fontWeight: 600, margin: '0 0 22px' }}>
            Every atmosphere engineered with live wet-road reflection.
          </h2>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 18 }}>
            {ENVIRONMENT_ORDER.map((id) => {
              const e = ENVIRONMENTS[id];
              const active = activeEnvId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => {
                    audioManager.playUiClick(690);
                    setActiveEnvId(id);
                  }}
                  className={active ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                  style={{ padding: '8px 15px', fontSize: 11 }}
                >
                  {e.name}
                </button>
              );
            })}
          </div>

          <div
            className="aaa-frame"
            style={{
              padding: 'clamp(22px, 3.8vw, 38px)',
              background: `linear-gradient(135deg, ${envCfg.skyTopDay}55 0%, rgba(12,16,26,0.92) 55%, ${envCfg.skyTopNight} 100%)`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 590 }}>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: envCfg.accentColor, marginBottom: 6 }}>
                <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {envCfg.subtitle.toUpperCase()}
              </div>
              <h3 className="font-display" style={{ fontSize: 'clamp(24px, 3.2vw, 34px)', margin: '0 0 8px' }}>
                {envCfg.name}
              </h3>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: '#CBD5E1' }}>
                Dynamic daylight-to-midnight cycles, atmospheric fog, wet specular road surfaces ({Math.round(envCfg.wetRoadFactor * 100)}% reflectivity), and 7 interconnected A* open-world regions.
              </p>
            </div>
            <button
              type="button"
              className="aaa-btn-crimson"
              onClick={() => handleEnterExperience('menu')}
              style={{ padding: '13px 26px', fontSize: 13 }}
            >
              DRIVE THIS HORIZON »
            </button>
          </div>
        </div>
      </section>

      {/* 7. VISION & FOUNDER SIGNATURE */}
      <section
        style={{
          padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 960, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            05 / FOUNDER MESSAGE
          </div>
          <div className="aaa-frame" style={{ padding: 'clamp(26px, 4.5vw, 48px)', borderLeft: '4px solid #D4BC91' }}>
            <div
              className="font-editorial"
              style={{
                fontSize: 'clamp(20px, 2.2vw, 25px)',
                lineHeight: 1.68,
                color: '#F4F3EF',
                display: 'flex',
                flexDirection: 'column',
                gap: 14,
              }}
            >
              <p style={{ margin: 0 }}>{t.about.founderQuote1}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote2}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote3}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote4}</p>
              <p style={{ margin: 0 }}>{t.about.founderQuote5}</p>
            </div>

            <div style={{ marginTop: 26, paddingTop: 18, borderTop: '1px solid rgba(174,183,197,0.14)' }}>
              <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#D4BC91' }}>
                {t.about.signatureRole}
              </div>
              <div style={{ fontSize: 13.5, color: '#AEB7C5', marginTop: 2 }}>{t.about.signatureCompany}</div>
            </div>
          </div>
        </div>
      </section>

      {/* 8. FINAL PLAY NOW & CONTACT */}
      <section style={{ padding: 'clamp(56px, 7vw, 100px) clamp(16px, 3.8vw, 48px)', textAlign: 'center' }}>
        <div className="reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 12 }}>
            <Gauge size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            VERSION 1.0 • {VEHICLES.length} MACHINES READY
          </div>
          <h2 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(36px, 5.2vw, 60px)', margin: '0 0 16px' }}>
            Beyond Every Horizon.
          </h2>
          <p style={{ fontSize: 16, lineHeight: 1.65, color: '#AEB7C5', margin: '0 0 28px' }}>
            Experience all {CARS.length} cars, {MOTORCYCLES.length} motorcycles, 25 career stages, and 10 driving environments on desktop or iPhone.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 32 }}>
            <button
              className="aaa-btn-gold"
              onClick={() => handleEnterExperience('menu')}
              style={{
                padding: '16px 36px',
                fontSize: 14.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
              }}
            >
              <Layers size={16} />
              START YOUR ENGINE »
            </button>
          </div>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 24, flexWrap: 'wrap', fontSize: 13.5, color: '#AEB7C5' }}>
            <a href="mailto:soobantalhatechnologies@gmail.com" style={{ color: '#AEB7C5', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Mail size={14} color="#D4BC91" /> soobantalhatechnologies@gmail.com
            </a>
            <a href="https://soobantalhatech.xyz" target="_blank" rel="noopener noreferrer" style={{ color: '#AEB7C5', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <ExternalLink size={14} color="#6387FF" /> https://soobantalhatech.xyz
            </a>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};
