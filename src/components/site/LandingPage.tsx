import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Car,
  ChevronDown,
  Compass,
  Crown,
  ExternalLink,
  Flag,
  Globe,
  Laptop,
  Layers,
  Mail,
  Monitor,
  Palette,
  Play,
  Sliders,
  Smartphone,
  Sparkles,
  Tablet,
  Timer,
  Trophy,
  Zap,
} from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../../data/environments';
import { CAREER_LEVELS } from '../../data/levels';
import {
  CARS,
  getEffectiveVehicleStats,
  getEstimatedPowerPs,
  getEstimatedZeroToHundred,
  getFlagshipVehicle,
  getVehicleById,
  getVehicleHighlights,
  MOTORCYCLES,
  PAINT_SWATCHES,
  VEHICLES,
} from '../../data/vehicles';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { EnvironmentId, VehicleCategory } from '../../types/game';
import { GaragePreview3D } from '../GaragePreview3D';
import { KineticTile } from '../KineticTile';
import { HeroScene3D } from './HeroScene3D';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

const FLEET_TABS: { id: 'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'; label: string }[] =
  ([
    ['hypercar', 'HYPERCARS'],
    ['supercar', 'SUPERCARS'],
    ['sports', 'SPORTS'],
    ['luxury', 'LUXURY'],
    ['offroad', 'OFF-ROAD'],
    ['motorcycles', 'BIKES'],
  ] as const).map(([id, label]) => ({
    id,
    label: `${label} (${id === 'motorcycles' ? MOTORCYCLES.length : VEHICLES.filter((v) => v.category === id).length})`,
  }));

const FEATURE_WORLDS: { id: EnvironmentId; label: string; grad: string; accent: string }[] = [
  { id: 'mountain', label: 'MOUNTAINS', grad: 'linear-gradient(150deg, #1E3A5F 0%, #0D1628 65%, #070A12 100%)', accent: '#8CE4EC' },
  { id: 'metropolitan', label: 'CITIES', grad: 'linear-gradient(150deg, #542B42 0%, #171F3A 65%, #070A12 100%)', accent: '#F59E0B' },
  { id: 'coastal', label: 'COASTLINES', grad: 'linear-gradient(150deg, #134E5E 0%, #0E1D33 65%, #070A12 100%)', accent: '#00E5FF' },
  { id: 'desert', label: 'DESERTS', grad: 'linear-gradient(150deg, #7C3D1A 0%, #24161A 65%, #070A12 100%)', accent: '#D4BC91' },
  { id: 'forest', label: 'FORESTS', grad: 'linear-gradient(150deg, #14452F 0%, #0C1A1C 65%, #070A12 100%)', accent: '#2DD4A8' },
];

const JOURNEY_MILESTONES = [
  { ch: 'CH.01', label: 'First Ignition', stages: '01–05' },
  { ch: 'CH.03', label: 'High Performance', stages: '11–15' },
  { ch: 'CH.06', label: 'Monsoon Protocol', stages: '26–30' },
  { ch: 'CH.08', label: 'Alpine Summit', stages: '36–40' },
  { ch: 'CH.10', label: 'Pinnacle Horizon', stages: '46–50', peak: true },
];

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { navigate, setScreen, setGarageFilter } = useGameStore();
  const flagship = getFlagshipVehicle();
  const [collectionId, setCollectionId] = useState(flagship.id);
  const [collectionColor, setCollectionColor] = useState(flagship.defaultColor);
  const [fleetTab, setFleetTab] = useState<'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'>('hypercar');
  const [activeEnvId, setActiveEnvId] = useState<EnvironmentId>('coastal');
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    const onScroll = () => setScrollY(window.scrollY || 0);
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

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

  const flagshipStats = getEffectiveVehicleStats(flagship);
  const flagshipPower = getEstimatedPowerPs(flagship);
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

  const heroParallaxY = Math.min(80, scrollY * 0.16);
  const heroOpacity = Math.max(0.25, 1 - scrollY / 680);

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100dvh', width: '100%', overflowX: 'hidden' }}>
      <SiteNavbar />

      {/* 1. APPLE/OPENAI-INSPIRED 8D SCROLL-DRIVEN 3D HERO */}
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
        <HeroScene3D heroVehicleId={flagship.id} />

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 62% 52% at 18% 42%, rgba(212,188,145,0.13) 0%, transparent 60%), radial-gradient(ellipse 46% 38% at 78% 22%, rgba(140,228,236,0.08) 0%, transparent 65%), linear-gradient(90deg, rgba(5,7,12,0.95) 0%, rgba(6,8,14,0.72) 38%, rgba(6,8,14,0.12) 66%, rgba(6,8,14,0.68) 100%), linear-gradient(180deg, rgba(5,7,12,0.62) 0%, rgba(6,8,14,0.12) 45%, transparent 72%, rgba(8,10,15,1) 100%)',
            pointerEvents: 'none',
          }}
        />
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: 1,
            background:
              'linear-gradient(90deg, transparent 0%, rgba(212,188,145,0.48) 28%, rgba(140,228,236,0.52) 50%, rgba(212,188,145,0.48) 72%, transparent 100%)',
            zIndex: 6,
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
            minHeight: 'clamp(480px, 75vh, 700px)',
            padding: 'clamp(28px, 4.5vw, 56px) clamp(16px, 3.8vw, 48px)',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 28,
            transform: `translateY(${-heroParallaxY}px)`,
            opacity: heroOpacity,
            transition: 'opacity 0.08s linear',
          }}
        >
          <div style={{ maxWidth: 580, flex: '1 1 320px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginBottom: 18 }}>
              <img
                src="/eclarive-logo.png"
                alt="ÉCLARIVE Official Crest"
                className="ec-float-slow"
                style={{
                  height: 'clamp(52px, 6.2vw, 76px)',
                  width: 'auto',
                  objectFit: 'contain',
                  filter: 'drop-shadow(0 8px 26px rgba(212, 188, 145, 0.34)) drop-shadow(0 0 14px rgba(140, 228, 236, 0.22))',
                  pointerEvents: 'none',
                  userSelect: 'none',
                }}
              />
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div
                  className="font-display"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 9.5,
                    fontWeight: 700,
                    letterSpacing: '0.24em',
                    color: '#D4BC91',
                  }}
                >
                  <Crown size={11} color="#D4BC91" />
                  SOOBAN TALHA TECHNOLOGIES
                </div>
                <span
                  className="font-display"
                  style={{
                    fontSize: 10.5,
                    fontWeight: 600,
                    letterSpacing: '0.28em',
                    color: '#8CE4EC',
                  }}
                >
                  PRESENTS • VERSION 1.1.0
                </span>
              </div>
            </div>

            <h1
              className="font-editorial ec-champagne-text"
              style={{
                fontSize: 'clamp(44px, 6.6vw, 88px)',
                fontWeight: 600,
                lineHeight: 0.92,
                letterSpacing: '0.015em',
                margin: '0 0 16px',
                filter: 'drop-shadow(0 12px 32px rgba(0, 0, 0, 0.65))',
              }}
            >
              BEYOND
              <br />
              EVERY HORIZON.
            </h1>

            <p
              style={{
                fontSize: 'clamp(14.5px, 1.45vw, 17px)',
                lineHeight: 1.58,
                color: '#CBD5E1',
                margin: '0 0 24px',
                maxWidth: 440,
              }}
            >
              Discover the machine. Master the road. Define your journey.
            </p>

            {/* Luxury Telemetry Micro-Bar */}
            <div
              className="font-display"
              style={{
                display: 'inline-flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                gap: '8px 16px',
                padding: '7px 14px',
                marginBottom: 24,
                borderRadius: 999,
                background: 'rgba(10, 14, 22, 0.62)',
                border: '1px solid rgba(212, 188, 145, 0.22)',
                backdropFilter: 'blur(16px)',
                fontSize: 9.5,
                fontWeight: 700,
                letterSpacing: '0.18em',
                color: '#AEB7C5',
              }}
            >
              <span><strong style={{ color: '#F4F3EF' }}>{VEHICLES.length}</strong> MACHINES</span>
              <span style={{ color: 'rgba(212,188,145,0.4)' }}>•</span>
              <span><strong style={{ color: '#F4F3EF' }}>10</strong> WORLDS</span>
              <span style={{ color: 'rgba(212,188,145,0.4)' }}>•</span>
              <span><strong style={{ color: '#F4F3EF' }}>{CAREER_LEVELS.length}</strong> STAGES</span>
              <span style={{ color: 'rgba(212,188,145,0.4)' }}>•</span>
              <span style={{ color: '#8CE4EC' }}>REAL-TIME 3D</span>
            </div>

            {/* Uncluttered 2 Primary Hero CTAs */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('menu')}
                style={{
                  padding: '14px 28px',
                  minHeight: 48,
                  fontSize: 12.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                <Play size={14} fill="#080A0F" />
                ENTER THE EXPERIENCE
              </button>

              <a
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="aaa-btn-slate"
                style={{
                  padding: '14px 22px',
                  minHeight: 48,
                  fontSize: 12,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 7,
                }}
              >
                EXPLORE THE COLLECTION
                <ArrowRight size={14} />
              </a>
            </div>
          </div>

          {/* Open 3D Stage Whisper Chip */}
          <div
            style={{
              flex: '1 1 320px',
              minHeight: 'clamp(160px, 26vh, 300px)',
              display: 'flex',
              alignItems: 'flex-end',
              justifyContent: 'flex-end',
              pointerEvents: 'none',
            }}
          >
            <div
              className="ec-float-slow"
              style={{
                pointerEvents: 'auto',
                padding: '10px 16px',
                borderRadius: 11,
                background: 'rgba(9, 12, 19, 0.72)',
                border: '1px solid rgba(212, 188, 145, 0.34)',
                backdropFilter: 'blur(14px)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 14,
              }}
            >
              <div>
                <div className="font-display" style={{ fontSize: 9.5, letterSpacing: '0.18em', color: '#D4BC91' }}>
                  FLAGSHIP • {flagship.price.toLocaleString()} VC
                </div>
                <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#F4F3EF' }}>
                  {flagship.name}
                </div>
              </div>
              <span className="font-display tabular-nums" style={{ fontSize: 12.5, fontWeight: 800, color: '#8CE4EC' }}>
                {flagshipPower} PS
              </span>
            </div>
          </div>
        </div>

        {/* Scroll Guidance Indicator */}
        <a
          href="#manifesto"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('manifesto')?.scrollIntoView({ behavior: 'smooth' });
          }}
          aria-label="Scroll Down"
          className="ec-float-slow"
          style={{
            position: 'absolute',
            bottom: 18,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 5,
            width: 34,
            height: 34,
            borderRadius: '50%',
            border: '1px solid rgba(212, 188, 145, 0.35)',
            background: 'rgba(8, 10, 16, 0.6)',
            display: 'grid',
            placeItems: 'center',
            color: '#D4BC91',
            textDecoration: 'none',
          }}
        >
          <ChevronDown size={16} />
        </a>
      </section>

      {/* 2. THE ÉCLARIVE MANIFESTO (Minimal Editorial Divider) */}
      <section
        id="manifesto"
        style={{
          padding: 'clamp(36px, 5vw, 68px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(212, 188, 145, 0.14)',
          background: 'linear-gradient(180deg, #080A0F 0%, #0D1322 100%)',
        }}
      >
        <div
          className="reveal"
          style={{
            maxWidth: 1380,
            margin: '0 auto',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 24,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 22, flexWrap: 'wrap' }}>
            <img
              src="/eclarive-logo.png"
              alt=""
              aria-hidden="true"
              style={{
                height: 52,
                width: 'auto',
                objectFit: 'contain',
                opacity: 0.92,
                filter: 'drop-shadow(0 4px 20px rgba(212, 188, 145, 0.25))',
              }}
            />
            <div>
              <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                THE ÉCLARIVE MANIFESTO
              </div>
              <h2 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(28px, 3.6vw, 44px)', margin: 0, lineHeight: 1.04 }}>
                A DRIVING EXPERIENCE WITHOUT LIMITS.
              </h2>
            </div>
          </div>
          <p style={{ maxWidth: 440, margin: 0, fontSize: 14, lineHeight: 1.6, color: '#94A3B8' }}>
            {VEHICLES.length} iconic cars &amp; motorcycles, 10 dynamic horizons, and {CAREER_LEVELS.length} progressive stages engineered for instant browser performance.
          </p>
        </div>
      </section>

      {/* 3. PINNACLE ATELIER 24,000,000 VC & INTERACTIVE 73-MACHINE 3D SHOWROOM */}
      <section
        id="collection"
        style={{
          padding: 'clamp(48px, 6vw, 88px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.12)',
          background: 'radial-gradient(ellipse 75% 55% at 75% 30%, rgba(212,188,145,0.09), transparent 65%), #080A0F',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          {/* Flagship Banner */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16, marginBottom: 22 }}>
            <div>
              <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                ICONIC MACHINES • {CARS.length} CARS + {MOTORCYCLES.length} MOTORCYCLES
              </div>
              <h2 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(30px, 4.2vw, 50px)', margin: 0, lineHeight: 1.02 }}>
                EXTRAORDINARY CONTROL.
              </h2>
            </div>

            <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
              <div className="aaa-frame" style={{ padding: '8px 16px', display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Crown size={15} color="#D4BC91" />
                <div>
                  <div style={{ fontSize: 9, color: '#94A3B8', letterSpacing: '0.14em' }}>PINNACLE TIER</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: '#D4BC91' }}>
                    {flagship.price.toLocaleString()} VC
                  </div>
                </div>
              </div>
              <button
                type="button"
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('garage')}
                style={{ padding: '11px 22px', fontSize: 11.5 }}
              >
                EXPLORE MACHINES →
              </button>
            </div>
          </div>

          {/* Interactive 3D Fleet Showroom Stage */}
          <div
            className="aaa-frame"
            style={{
              overflow: 'hidden',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              minHeight: 430,
              marginBottom: 20,
              borderColor: 'rgba(212, 188, 145, 0.34)',
            }}
          >
            <div style={{ position: 'relative', minHeight: 330, background: 'radial-gradient(circle at 50% 45%, #171D2B, #07090F)' }}>
              <GaragePreview3D
                carId={showcaseMachine.id}
                colorHex={collectionColor}
                rimStyle={showcaseMachine.defaultRim}
                decalStyle={showcaseMachine.id === flagship.id ? 'apex' : 'none'}
              />
              <div style={{ position: 'absolute', top: 16, left: 18, right: 18, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', pointerEvents: 'none' }}>
                <div>
                  <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#D4BC91' }}>
                    CLASS {showcaseMachine.performanceClass} • {showcaseMachine.categoryLabel.toUpperCase()}
                  </span>
                  <div className="font-display" style={{ fontSize: 22, fontWeight: 700 }}>{showcaseMachine.name}</div>
                </div>
                <span className="font-display tabular-nums" style={{ padding: '5px 11px', borderRadius: 7, background: 'rgba(8,10,15,0.82)', border: '1px solid rgba(212,188,145,0.5)', color: '#D4BC91', fontSize: 12, fontWeight: 800 }}>
                  {showcaseMachine.price === 0 ? 'STARTER' : `${showcaseMachine.price.toLocaleString()} VC`}
                </span>
              </div>
              <div style={{ position: 'absolute', bottom: 12, left: 18, fontSize: 10, letterSpacing: '0.16em', color: '#94A3B8', pointerEvents: 'none' }} className="font-display">
                DRAG 360° • PINCH / SCROLL ZOOM
              </div>
            </div>

            <div style={{ padding: 'clamp(18px, 2.8vw, 28px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 14 }}>
              <div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, marginBottom: 14 }}>
                  {[
                    { k: 'OUTPUT', v: `${showcasePower} PS`, c: '#F59E0B' },
                    { k: 'PEAK', v: `${showcaseStats.maxSpeedKmh} KM/H`, c: '#8CE4EC' },
                    { k: '0–100', v: `${showcaseZero100}s`, c: '#FF4D79' },
                    { k: 'MASS', v: `${showcaseMachine.stats.massKg} KG`, c: '#F4F3EF' },
                  ].map((st) => (
                    <div key={st.k} style={{ padding: '9px 10px', borderRadius: 8, background: 'rgba(8,10,16,0.72)', border: '1px solid rgba(174,183,197,0.12)' }}>
                      <div style={{ fontSize: 9, color: '#94A3B8', letterSpacing: '0.1em' }}>{st.k}</div>
                      <div className="font-display tabular-nums" style={{ fontSize: 15, fontWeight: 800, color: st.c, marginTop: 2 }}>{st.v}</div>
                    </div>
                  ))}
                </div>

                {/* Live Feature Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                  {(showcaseMachine.id === flagship.id ? flagshipFeatures : getVehicleHighlights(showcaseMachine)).slice(0, 3).map((hl) => (
                    <span
                      key={hl}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        borderRadius: 999,
                        background: 'rgba(212,188,145,0.08)',
                        border: '1px solid rgba(212,188,145,0.22)',
                        fontSize: 11,
                        color: '#E2E8F0',
                      }}
                    >
                      <Sparkles size={11} color="#D4BC91" />
                      {hl}
                    </span>
                  ))}
                </div>

                {/* Category Switch Tabs */}
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginBottom: 10 }}>
                  {FLEET_TABS.map((tb) => (
                    <button
                      key={tb.id}
                      type="button"
                      onClick={() => {
                        audioManager.playUiClick(660);
                        setFleetTab(tb.id);
                      }}
                      className={fleetTab === tb.id ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                      style={{ padding: '5px 10px', fontSize: 9.5 }}
                    >
                      {tb.label}
                    </button>
                  ))}
                </div>

                <div className="custom-scroll" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(165px, 1fr))', gap: 6, maxHeight: 162, overflowY: 'auto', paddingRight: 4 }}>
                  {fleetList.map((v) => {
                    const active = collectionId === v.id;
                    return (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => {
                          audioManager.playUiClick(680);
                          setCollectionId(v.id);
                          setCollectionColor(v.defaultColor);
                        }}
                        className={active ? 'aaa-btn-gold' : 'aaa-btn-slate'}
                        style={{
                          padding: '7px 10px',
                          fontSize: 10,
                          textAlign: 'left',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          gap: 6,
                        }}
                      >
                        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{v.name}</span>
                        <span className="tabular-nums" style={{ fontSize: 9, opacity: 0.85, flexShrink: 0 }}>
                          {v.price === 0 ? 'FREE' : v.price >= 1_000_000 ? `${(v.price / 1_000_000).toFixed(1)}M` : `${Math.round(v.price / 1000)}K`}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Kinetic Top Collector Fleet Valuations */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10 }}>
            {topExotics.map((v) => {
              const pwr = getEstimatedPowerPs(v);
              const s = getEffectiveVehicleStats(v);
              return (
                <KineticTile
                  key={v.id}
                  onClick={() => {
                    audioManager.playUiClick(700);
                    setCollectionId(v.id);
                    setCollectionColor(v.defaultColor);
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{ padding: '13px 15px', borderTop: '2px solid rgba(212,188,145,0.45)' }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                    <span className="font-display" style={{ fontSize: 9.5, color: '#D4BC91', letterSpacing: '0.14em' }}>
                      {v.categoryLabel.toUpperCase()}
                    </span>
                    <span className="font-display" style={{ fontSize: 10, color: '#8CE4EC', fontWeight: 700 }}>
                      {v.performanceClass}
                    </span>
                  </div>
                  <div className="font-display" style={{ fontSize: 14.5, fontWeight: 700, color: '#F4F3EF', marginBottom: 4 }}>
                    {v.name}
                  </div>
                  <div className="font-display tabular-nums" style={{ fontSize: 13.5, fontWeight: 800, color: '#F59E0B', marginBottom: 4 }}>
                    {v.price.toLocaleString()} VC
                  </div>
                  <div style={{ fontSize: 10.5, color: '#94A3B8' }}>
                    {pwr} PS • {s.maxSpeedKmh} KM/H • {getEstimatedZeroToHundred(v)}s
                  </div>
                </KineticTile>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4. DIVERSE WORLDS — 5 ICONIC KINETIC BIOME PORTALS + 10-ENVIRONMENT SWITCHER */}
      <section
        id="world"
        style={{
          padding: 'clamp(48px, 6vw, 84px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.12)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 22 }}>
            <div>
              <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                WORLDS • {ENVIRONMENT_ORDER.length} HORIZONS
              </div>
              <h2 className="font-editorial" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: 0 }}>
                DIVERSE ROADS. BREATHTAKING WORLDS.
              </h2>
            </div>

            <button
              type="button"
              className="aaa-btn-slate"
              onClick={() => handleEnterExperience('modes')}
              style={{ padding: '10px 18px', fontSize: 11 }}
            >
              SELECT ENVIRONMENT →
            </button>
          </div>

          {/* 5 Visual Vertical/Wide Kinetic World Portals */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 16 }}>
            {FEATURE_WORLDS.map((w) => {
              const active = activeEnvId === w.id;
              return (
                <KineticTile
                  key={w.id}
                  accentColor={`${w.accent}42`}
                  onClick={() => {
                    audioManager.playUiClick(700);
                    setActiveEnvId(w.id);
                  }}
                  style={{
                    minHeight: 155,
                    padding: '16px 18px',
                    background: w.grad,
                    border: active ? '2px solid #D4BC91' : '1px solid rgba(212,188,145,0.22)',
                  }}
                >
                  <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', height: '100%' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Compass size={18} color={w.accent} />
                      <ArrowRight size={14} color={w.accent} />
                    </div>
                    <div>
                      <div className="font-display" style={{ fontSize: 16, fontWeight: 700, color: '#F4F3EF', letterSpacing: '0.06em' }}>
                        {w.label}
                      </div>
                      <div style={{ fontSize: 10.5, color: '#94A3B8', marginTop: 2 }}>{ENVIRONMENTS[w.id].subtitle}</div>
                    </div>
                  </div>
                </KineticTile>
              );
            })}
          </div>

          {/* Quick All-10 Chip Strip + Active Stage Launch */}
          <div
            className="aaa-frame"
            style={{
              padding: '14px 18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 12,
              background: `linear-gradient(120deg, ${envCfg.skyTopDay}44 0%, rgba(10,14,24,0.88) 65%)`,
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              <span className="font-display" style={{ fontSize: 12.5, fontWeight: 700, color: '#F4F3EF' }}>{envCfg.name}</span>
              <span style={{ fontSize: 11.5, color: '#94A3B8' }}>
                {Math.round(envCfg.wetRoadFactor * 100)}% Wet Specular • Dynamic Day/Night
              </span>
            </div>
            <button
              type="button"
              className="aaa-btn-gold"
              onClick={() => handleEnterExperience('menu')}
              style={{ padding: '9px 18px', fontSize: 11 }}
            >
              DRIVE THIS HORIZON →
            </button>
          </div>
        </div>
      </section>

      {/* 5. EXPERIENCE — MULTIPLE WAYS TO DRIVE + THE ROAD, IN MOTION */}
      <section
        style={{
          padding: 'clamp(48px, 6vw, 84px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.12)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          <div style={{ marginBottom: 22 }}>
            <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
              EXPERIENCE
            </div>
            <h2 className="font-editorial" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: 0 }}>
              MULTIPLE WAYS TO DRIVE.
            </h2>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 10, marginBottom: 20 }}>
            {[
              { title: 'CAREER CHAPTERS', sub: `${CAREER_LEVELS.length} Stages`, icon: <Flag size={18} color="#D4BC91" />, action: () => handleEnterExperience('career') },
              { title: 'ENDLESS HIGHWAY', sub: 'Dynamic Biomes', icon: <Zap size={18} color="#8CE4EC" />, action: () => handleEnterExperience('modes') },
              { title: 'OPEN WORLD', sub: '7 Connected Regions', icon: <Globe size={18} color="#2DD4A8" />, action: () => handleEnterExperience('modes') },
              { title: 'TIME ATTACK', sub: 'Clock & Near-Misses', icon: <Timer size={18} color="#F59E0B" />, action: () => handleEnterExperience('modes') },
              { title: 'NIGHT DRIVE', sub: 'Midnight Reflections', icon: <Car size={18} color="#9271E8" />, action: () => handleEnterExperience('modes') },
            ].map((md) => (
              <KineticTile
                key={md.title}
                onClick={md.action}
                style={{ padding: '16px 18px', borderTop: '1px solid rgba(212,188,145,0.34)' }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
                  {md.icon}
                  <ArrowRight size={13} color="#D4BC91" />
                </div>
                <div className="font-display" style={{ fontSize: 14, fontWeight: 700, color: '#F4F3EF' }}>{md.title}</div>
                <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 2 }}>{md.sub}</div>
              </KineticTile>
            ))}
          </div>

          {/* Wide Gameplay Motion Preview Panel */}
          <KineticTile
            onClick={() => handleEnterExperience('menu')}
            style={{
              padding: 'clamp(22px, 3.2vw, 36px)',
              background: 'radial-gradient(ellipse 70% 100% at 75% 50%, rgba(212,188,145,0.16), rgba(9,13,22,0.92) 70%)',
              borderColor: 'rgba(212,188,145,0.36)',
            }}
          >
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20 }}>
              <div style={{ maxWidth: 460 }}>
                <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                  GAMEPLAY PREVIEW
                </div>
                <h3 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(26px, 3.2vw, 38px)', margin: '0 0 8px' }}>
                  THE ROAD, IN MOTION.
                </h3>
                <p style={{ margin: '0 0 18px', fontSize: 13.5, color: '#AEB7C5', lineHeight: 1.55 }}>
                  Chase cam, cockpit POV, superbike lean physics, dynamic weather, and nitro slipstream overtaking.
                </p>
                <button type="button" className="aaa-btn-gold" style={{ padding: '11px 22px', fontSize: 12 }}>
                  LAUNCH GAMEPLAY →
                </button>
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
                <div className="aaa-frame" style={{ padding: '12px 18px', textAlign: 'center' }}>
                  <div className="font-display tabular-nums" style={{ fontSize: 28, fontWeight: 800, color: '#F4F3EF', lineHeight: 1 }}>
                    {flagshipStats.maxSpeedKmh}
                  </div>
                  <div className="font-display" style={{ fontSize: 9.5, color: '#8CE4EC', letterSpacing: '0.16em', marginTop: 3 }}>
                    KM/H PEAK
                  </div>
                </div>
                <div
                  style={{
                    width: 60,
                    height: 60,
                    borderRadius: '50%',
                    background: 'linear-gradient(135deg, #FCE5AE, #D4BC91 55%, #9B7E4E)',
                    color: '#080A0F',
                    display: 'grid',
                    placeItems: 'center',
                    boxShadow: '0 0 32px rgba(212,188,145,0.45)',
                  }}
                >
                  <Play size={22} fill="#080A0F" style={{ marginLeft: 2 }} />
                </div>
              </div>
            </div>
          </KineticTile>
        </div>
      </section>

      {/* 6. CRAFTSMANSHIP (MAKE IT YOURS) + YOUR JOURNEY TIMELINE */}
      <section
        style={{
          padding: 'clamp(48px, 6vw, 84px) clamp(16px, 3.8vw, 48px)',
          borderBottom: '1px solid rgba(140, 228, 236, 0.12)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto' }}>
          {/* Craftsmanship Header + Interactive Swatches */}
          <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 20, marginBottom: 42 }}>
            <div>
              <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                CRAFTSMANSHIP
              </div>
              <h2 className="font-editorial" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: '0 0 10px' }}>
                MAKE IT YOURS.
              </h2>
              <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', fontSize: 12, color: '#CBD5E1' }}>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Palette size={13} color="#D4BC91" /> Paint &amp; Finish</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Layers size={13} color="#8CE4EC" /> Rims &amp; Decals</span>
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}><Sliders size={13} color="#F59E0B" /> Performance Tuning</span>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
              {PAINT_SWATCHES.slice(0, 7).map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  aria-label={sw.name}
                  onClick={() => {
                    audioManager.playUiClick(720);
                    setCollectionColor(sw.hex);
                    document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                  }}
                  style={{
                    width: 30,
                    height: 30,
                    borderRadius: '50%',
                    background: sw.hex,
                    border: collectionColor === sw.hex ? '2px solid #F6E2BC' : '1px solid rgba(255,255,255,0.28)',
                    boxShadow: collectionColor === sw.hex ? '0 0 16px rgba(212,188,145,0.65)' : 'none',
                    cursor: 'pointer',
                  }}
                />
              ))}
              <button
                type="button"
                className="aaa-btn-slate"
                onClick={() => handleEnterExperience('garage')}
                style={{ padding: '9px 18px', fontSize: 11, marginLeft: 6 }}
              >
                CUSTOMIZE IN 3D →
              </button>
            </div>
          </div>

          {/* 50-Stage Luminous Journey Timeline */}
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14, marginBottom: 18 }}>
              <div>
                <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                  YOUR JOURNEY • 10 CHAPTERS • {CAREER_LEVELS.length} STAGES
                </div>
                <h2 className="font-editorial" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: 0 }}>
                  PROGRESS, UNLOCK AND EXPLORE.
                </h2>
              </div>
              <button
                type="button"
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('career')}
                style={{ padding: '10px 20px', fontSize: 11.5 }}
              >
                <Trophy size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                VIEW ALL {CAREER_LEVELS.length} STAGES →
              </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(185px, 1fr))', gap: 10 }}>
              {JOURNEY_MILESTONES.map((ms) => (
                <KineticTile
                  key={ms.ch}
                  onClick={() => handleEnterExperience('career')}
                  style={{
                    padding: '14px 16px',
                    borderColor: ms.peak ? '#D4BC91' : 'rgba(212,188,145,0.22)',
                    background: ms.peak
                      ? 'linear-gradient(135deg, rgba(212,188,145,0.22), rgba(10,14,24,0.9))'
                      : 'rgba(10, 14, 24, 0.72)',
                  }}
                >
                  <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: ms.peak ? '#F6E2BC' : '#8CE4EC', fontWeight: 700 }}>
                    {ms.ch} • STAGES {ms.stages}
                  </div>
                  <div className="font-display" style={{ fontSize: 15, fontWeight: 700, color: '#F4F3EF', marginTop: 4 }}>
                    {ms.label}
                  </div>
                </KineticTile>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 7. PLAY ANYWHERE, FOUNDER MESSAGE & CONTACT */}
      <section style={{ padding: 'clamp(48px, 6vw, 84px) clamp(16px, 3.8vw, 48px)' }}>
        <div className="reveal" style={{ maxWidth: 1380, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 44 }}>
          {/* Multi-Platform Experience Row */}
          <div
            className="aaa-frame"
            style={{
              padding: 'clamp(20px, 3vw, 34px)',
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: 20,
              background: 'linear-gradient(125deg, rgba(16,22,38,0.88), rgba(8,10,16,0.94))',
            }}
          >
            <div style={{ maxWidth: 480 }}>
              <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 6 }}>
                PLAY ANYWHERE
              </div>
              <h2 className="font-editorial ec-champagne-text" style={{ fontSize: 'clamp(26px, 3.2vw, 38px)', margin: '0 0 8px' }}>
                ONE EXPERIENCE. ALL YOUR DEVICES.
              </h2>
              <p style={{ margin: 0, fontSize: 13.5, color: '#94A3B8', lineHeight: 1.55 }}>
                Seamless real-time 3D WebGL directly in desktop, laptop, tablet, and mobile browsers.
              </p>
            </div>

            <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', alignItems: 'center' }}>
              {[
                { icon: <Monitor size={20} color="#D4BC91" />, label: 'Desktop' },
                { icon: <Laptop size={20} color="#8CE4EC" />, label: 'Laptop' },
                { icon: <Tablet size={20} color="#D4BC91" />, label: 'Tablet' },
                { icon: <Smartphone size={20} color="#8CE4EC" />, label: 'Mobile' },
              ].map((dev) => (
                <div key={dev.label} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5, padding: '8px 12px' }}>
                  {dev.icon}
                  <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.12em', color: '#CBD5E1' }}>{dev.label}</span>
                </div>
              ))}
              <button
                type="button"
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('menu')}
                style={{ padding: '12px 24px', fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 7 }}
              >
                <Bike size={15} />
                PLAY NOW →
              </button>
            </div>
          </div>

          {/* Founder Message + Contact */}
          <div className="aaa-frame" style={{ padding: 'clamp(22px, 3.5vw, 38px)', borderLeft: '3px solid #D4BC91' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: 24, alignItems: 'flex-start' }}>
              <div style={{ flex: '1 1 420px' }}>
                <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
                  ABOUT ÉCLARIVE • FOUNDER MESSAGE
                </div>
                <p className="font-editorial" style={{ fontSize: 'clamp(18px, 2vw, 22px)', lineHeight: 1.55, color: '#F4F3EF', margin: '0 0 12px' }}>
                  {t.about.founderQuote1} {t.about.founderQuote2}
                </p>
                <div className="font-display" style={{ fontSize: 13, fontWeight: 700, color: '#D4BC91' }}>
                  {t.about.signatureRole} • {t.about.signatureCompany}
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 10, minWidth: 240 }}>
                <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.2em', color: '#8CE4EC' }}>
                  DIRECT CONTACT
                </div>
                <a href="mailto:soobantalhatechnologies@gmail.com" style={{ color: '#E2E8F0', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <Mail size={14} color="#D4BC91" /> soobantalhatechnologies@gmail.com
                </a>
                <a href="https://soobantalhatech.xyz" target="_blank" rel="noopener noreferrer" style={{ color: '#E2E8F0', textDecoration: 'none', fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                  <ExternalLink size={14} color="#8CE4EC" /> https://soobantalhatech.xyz
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};
