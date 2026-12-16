import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Car,
  Compass,
  ExternalLink,
  Flag,
  Gauge,
  Layers,
  Mail,
  Play,
  Sparkles,
} from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../../data/environments';
import { CAREER_CHAPTERS } from '../../data/levels';
import {
  CARS,
  getEffectiveVehicleStats,
  getVehicleById,
  MOTORCYCLES,
  VEHICLES,
} from '../../data/vehicles';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { EnvironmentId } from '../../types/game';
import { GaragePreview3D } from '../GaragePreview3D';
import { EclariveLogo } from './EclariveLogo';
import { HeroScene3D } from './HeroScene3D';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

const HERO_SHOWCASE_IDS = [
  { id: 'audi_r8', label: 'Audi R8 V10 GT', tag: 'SUPERCAR • S' },
  { id: 'chronos_zero', label: 'Chronos Zero', tag: 'HYPERCAR • S+' },
  { id: 'zenith_rr', label: 'Zenith RR 1000', tag: 'SUPERBIKE • S+' },
];

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { navigate, setScreen } = useGameStore();
  const [heroVehId, setHeroVehId] = useState('audi_r8');
  const [collectionIdx, setCollectionIdx] = useState(0);
  const [activeEnvId, setActiveEnvId] = useState<EnvironmentId>('metropolitan');
  const [depthTilt, setDepthTilt] = useState({ rx: 0, ry: 0, tx: 0, ty: 0 });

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
      { threshold: 0.1 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const heroMachine = getVehicleById(heroVehId);
  const heroStats = getEffectiveVehicleStats(heroMachine);
  const showcaseMachine = VEHICLES[collectionIdx] ?? VEHICLES[0];
  const showcaseStats = getEffectiveVehicleStats(showcaseMachine);
  const envCfg = ENVIRONMENTS[activeEnvId];

  const handleEnterExperience = (targetScreen?: 'menu' | 'garage' | 'career' | 'modes' | 'settings') => {
    audioManager.unlock();
    audioManager.playUiClick(740);
    if (targetScreen) setScreen(targetScreen);
    navigate('/play');
  };

  const handleHeroPointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const ny = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;
    setDepthTilt({
      rx: -ny * 7,
      ry: nx * 9,
      tx: nx * 18,
      ty: ny * 12,
    });
  };

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>
      <SiteNavbar />

      {/* 1. 8D HYPER-DIMENSIONAL HERO STAGE */}
      <section
        className="stage-8d"
        onPointerMove={handleHeroPointerMove}
        onPointerLeave={() => setDepthTilt({ rx: 0, ry: 0, tx: 0, ty: 0 })}
        style={{
          position: 'relative',
          minHeight: 'calc(100vh - 60px)',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          padding: 'clamp(36px, 6vw, 78px) clamp(16px, 4vw, 52px)',
          background:
            'radial-gradient(circle at 72% 38%, rgba(255,42,109,0.12), transparent 48%), radial-gradient(circle at 26% 60%, rgba(0,229,255,0.1), transparent 52%), #080A0F',
        }}
      >
        <HeroScene3D heroVehicleId={heroVehId} />
        <div className="holo-grid-8d" aria-hidden="true" />

        {/* Atmospheric 8D Depth Veil */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(104deg, rgba(8,10,15,0.93) 0%, rgba(10,14,24,0.72) 48%, rgba(8,10,15,0.28) 100%)',
            pointerEvents: 'none',
          }}
        />

        {/* Multi-plane Z-depth Interactive Stage Container */}
        <div
          style={{
            position: 'relative',
            zIndex: 3,
            maxWidth: 1320,
            width: '100%',
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: 28,
            alignItems: 'center',
          }}
        >
          {/* Left Depth Plane */}
          <div
            className="layer-8d"
            style={{
              maxWidth: 620,
              transform: `rotateX(${depthTilt.rx * 0.45}deg) rotateY(${depthTilt.ry * 0.45}deg) translate3d(${-depthTilt.tx * 0.4}px, ${-depthTilt.ty * 0.4}px, 24px)`,
            }}
          >
            <div
              className="aaa-frame"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 10,
                padding: '6px 16px',
                marginBottom: 18,
                fontSize: 10.5,
                fontWeight: 700,
                letterSpacing: '0.2em',
                color: '#8CE4EC',
              }}
            >
              <Sparkles size={13} color="#FF2A6D" />
              SOOBAN TALHA TECHNOLOGIES • VERSION 1.0 • 8D ENGINE
            </div>

            <div style={{ marginBottom: 14 }}>
              <EclariveLogo size="xl" showVersion />
            </div>

            <h1
              className="font-display ec-gradient-text"
              style={{
                fontSize: 'clamp(34px, 5.1vw, 62px)',
                fontWeight: 700,
                lineHeight: 1.03,
                letterSpacing: '-0.01em',
                margin: '0 0 16px',
              }}
            >
              BEYOND EVERY HORIZON.
            </h1>

            <p style={{ fontSize: 'clamp(15px, 1.6vw, 18px)', lineHeight: 1.66, color: '#C8D0DC', margin: '0 0 28px', maxWidth: 540 }}>
              An extraordinary driving experience. Discover the machine. Master the road. Define your journey.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 16 }}>
              <button
                className="aaa-btn-crimson"
                onClick={() => handleEnterExperience('menu')}
                style={{
                  padding: '15px 30px',
                  fontSize: 13.5,
                  minHeight: 48,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <Play size={15} fill="#ffffff" />
                ENTER THE EXPERIENCE »
              </button>

              <a
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="aaa-btn-cyan"
                style={{
                  padding: '15px 24px',
                  fontSize: 13,
                  minHeight: 48,
                  textDecoration: 'none',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                }}
              >
                EXPLORE THE COLLECTION
                <ArrowRight size={15} />
              </a>
            </div>

            {/* Direct Game Launch Paths (Play, Career, Garage, Modes, Settings) */}
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
              {(
                [
                  { label: 'CAREER', target: 'career' as const },
                  { label: 'GARAGE', target: 'garage' as const },
                  { label: 'GAME MODES', target: 'modes' as const },
                  { label: 'SETTINGS', target: 'settings' as const },
                ]
              ).map((item) => (
                <button
                  key={item.target}
                  type="button"
                  onClick={() => handleEnterExperience(item.target)}
                  className="aaa-btn-slate font-display"
                  style={{
                    minHeight: 36,
                    padding: '6px 13px',
                    fontSize: 10.5,
                    letterSpacing: '0.12em',
                    color: '#E5EBF5',
                    cursor: 'pointer',
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Live Hero 3D Vehicle Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#D4BC91', marginRight: 4 }}>
                LIVE 3D STAGE
              </span>
              {HERO_SHOWCASE_IDS.map((hv) => {
                const active = heroVehId === hv.id;
                return (
                  <button
                    key={hv.id}
                    onClick={() => {
                      audioManager.playUiClick(700);
                      setHeroVehId(hv.id);
                    }}
                    className={active ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                    style={{
                      padding: '7px 14px',
                      fontSize: 11,
                    }}
                  >
                    {hv.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Right Z-Plane: Floating 8D Holographic HUD Telemetry Pod */}
          <div
            className="layer-8d"
            style={{
              justifySelf: 'end',
              width: '100%',
              maxWidth: 360,
              transform: `rotateX(${depthTilt.rx}deg) rotateY(${depthTilt.ry}deg) translate3d(${depthTilt.tx}px, ${depthTilt.ty}px, 52px)`,
            }}
          >
            <div className="aaa-frame-crimson ec-light-sweep" style={{ padding: '20px 22px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                <span className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#8CE4EC' }}>
                  HOLOGRAPHIC SPEC POD • CLASS {heroMachine.performanceClass}
                </span>
                <span
                  className="font-display"
                  style={{
                    fontSize: 10,
                    padding: '2px 8px',
                    background: 'rgba(255,42,109,0.24)',
                    border: '1px solid #FF2A6D',
                    color: '#FF9BB8',
                  }}
                >
                  {heroMachine.kind === 'motorcycle' ? '2-WHEEL' : '4-WHEEL'}
                </span>
              </div>

              <div className="font-display" style={{ fontSize: 22, fontWeight: 700, color: '#F4F3EF', marginBottom: 4 }}>
                {heroMachine.name}
              </div>
              <div style={{ fontSize: 12, color: '#AEB7C5', marginBottom: 16 }}>{heroMachine.categoryLabel}</div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 14 }}>
                <div style={{ padding: '10px 12px', background: 'rgba(8,10,15,0.72)', border: '1px solid rgba(140,228,236,0.2)' }}>
                  <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.12em' }}>SIM. PEAK</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 21, fontWeight: 800, color: '#00E5FF' }}>
                    {heroStats.maxSpeedKmh} <span style={{ fontSize: 11 }}>KM/H</span>
                  </div>
                </div>
                <div style={{ padding: '10px 12px', background: 'rgba(8,10,15,0.72)', border: '1px solid rgba(255,42,109,0.24)' }}>
                  <div style={{ fontSize: 9.5, color: '#AEB7C5', letterSpacing: '0.12em' }}>DRY MASS</div>
                  <div className="font-display tabular-nums" style={{ fontSize: 21, fontWeight: 800, color: '#D4BC91' }}>
                    {heroMachine.stats.massKg} <span style={{ fontSize: 11 }}>KG</span>
                  </div>
                </div>
              </div>

              {[
                { label: 'ACCELERATION', v: heroStats.accelRating, c: '#FF2A6D' },
                { label: 'HANDLING', v: heroStats.handlingRating, c: '#00E5FF' },
                { label: 'BRAKING', v: heroStats.brakingRating, c: '#F59E0B' },
              ].map((bar) => (
                <div key={bar.label} style={{ marginBottom: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 10, color: '#AEB7C5', marginBottom: 3 }}>
                    <span>{bar.label}</span>
                    <span className="font-display tabular-nums">{Math.round(bar.v)}</span>
                  </div>
                  <div style={{ height: 5, background: 'rgba(255,255,255,0.08)' }}>
                    <div style={{ width: `${Math.min(100, (bar.v / 115) * 100)}%`, height: '100%', background: bar.c }} />
                  </div>
                </div>
              ))}

              <button
                className="aaa-btn-gold"
                onClick={() => handleEnterExperience('garage')}
                style={{ width: '100%', marginTop: 10, padding: '10px 14px', fontSize: 11.5 }}
              >
                INSPECT IN 3D SHOWROOM »
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE EXPERIENCE — 8D CONSOLE TELEMETRY OVERVIEW */}
      <section
        id="experience"
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.16)',
        }}
      >
        <div
          className="reveal"
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 40,
            alignItems: 'center',
          }}
        >
          <div>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#FF2A6D', marginBottom: 12 }}>
              01 / THE EXPERIENCE
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(28px, 4vw, 44px)', lineHeight: 1.08, margin: '0 0 18px' }}>
              Architectural velocity across layered 8D visual depth.
            </h2>
            <p style={{ fontSize: 15.5, lineHeight: 1.72, color: '#AEB7C5', margin: 0 }}>
              ÉCLARIVE unites real-time Three.js PBR reflections, sculpted cars and motorcycles, multi-plane kinetic parallax, 3-style instrument HUDs, and curved highway simulation—launching directly in your browser with zero accounts.
            </p>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 12,
            }}
          >
            {[
              { val: '19', label: 'Original 3D Machines', accent: '#FF2A6D' },
              { val: '25', label: 'Career Highway Levels', accent: '#00E5FF' },
              { val: '10', label: 'Dynamic Environments', accent: '#F59E0B' },
              { val: '5', label: 'Driving Camera Views', accent: '#10B981' },
            ].map((m) => (
              <div
                key={m.label}
                className="aaa-frame ec-light-sweep"
                style={{
                  padding: '22px 20px',
                  borderLeft: `3px solid ${m.accent}`,
                }}
              >
                <div className="font-display tabular-nums" style={{ fontSize: 38, fontWeight: 800, color: m.accent }}>
                  {m.val}
                </div>
                <div style={{ fontSize: 12.5, color: '#C8D0DC', marginTop: 4, fontWeight: 600 }}>{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. THE COLLECTION — INTERACTIVE 3D ARCHITECTURAL SHOWROOM */}
      <section
        id="collection"
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
          background: 'linear-gradient(180deg, rgba(17,21,29,0.5), rgba(8,10,15,0.95))',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 28 }}>
            <div>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
                02 / THE COLLECTION
              </div>
              <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: 0 }}>
                Nineteen distinct silhouettes. Cars & Motorcycles.
              </h2>
            </div>

            <button
              className="aaa-btn-crimson"
              onClick={() => handleEnterExperience('garage')}
              style={{ padding: '12px 24px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              ENTER 3D SHOWROOM »
            </button>
          </div>

          <div
            className="aaa-frame"
            style={{
              overflow: 'hidden',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
              minHeight: 440,
            }}
          >
            <div style={{ position: 'relative', minHeight: 340, background: 'radial-gradient(circle at 50% 45%, #171D2B, #080A0F)' }}>
              <GaragePreview3D
                carId={showcaseMachine.id}
                colorHex={showcaseMachine.defaultColor}
                rimStyle={showcaseMachine.defaultRim}
              />
              <div style={{ position: 'absolute', top: 18, left: 20, pointerEvents: 'none' }}>
                <span className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#D4BC91' }}>
                  {showcaseMachine.categoryLabel.toUpperCase()} • CLASS {showcaseMachine.performanceClass}
                </span>
                <div className="font-display" style={{ fontSize: 26, fontWeight: 700 }}>{showcaseMachine.name}</div>
              </div>
            </div>

            <div style={{ padding: 'clamp(22px, 3.2vw, 36px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 18 }}>
              <div>
                <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: '#8CE4EC', marginBottom: 8 }}>
                  SIMULATED CHASSIS TELEMETRY
                </div>
                <p style={{ fontSize: 14, lineHeight: 1.65, color: '#AEB7C5', margin: '0 0 18px' }}>
                  {showcaseMachine.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10, borderTop: '1px solid rgba(174,183,197,0.14)', paddingTop: 14 }}>
                  <div>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>SIM. TOP SPEED</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 19, color: '#00E5FF', fontWeight: 700 }}>{showcaseStats.maxSpeedKmh} km/h</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>WEIGHT</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 19, fontWeight: 700 }}>{showcaseMachine.stats.massKg} kg</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10, color: '#AEB7C5' }}>PLATFORM</div>
                    <div className="font-display" style={{ fontSize: 17, color: '#D4BC91', fontWeight: 700 }}>
                      {showcaseMachine.kind === 'motorcycle' ? '2-Wheel' : '4-Wheel'}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#AEB7C5', marginBottom: 8 }}>
                  SELECT PREVIEW MACHINE
                </div>
                <div className="custom-scroll" style={{ display: 'flex', gap: 7, flexWrap: 'wrap', maxHeight: 132 }}>
                  {VEHICLES.map((v, idx) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        audioManager.playUiClick(680);
                        setCollectionIdx(idx);
                      }}
                      className={collectionIdx === idx ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                      style={{
                        padding: '6px 12px',
                        fontSize: 11,
                      }}
                    >
                      {v.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. THE MACHINES — CARS VS MOTORCYCLES */}
      <section
        id="machines"
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            03 / THE MACHINES — CARS & MOTORCYCLES
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: '0 0 30px', maxWidth: 740 }}>
            Purpose-built geometry, cockpit interiors, and category-specific handling.
          </h2>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 18 }}>
            <div className="aaa-frame" style={{ padding: '28px 28px', borderTop: '3px solid #00E5FF' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#8CE4EC', marginBottom: 12 }}>
                <Car size={20} />
                <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.18em' }}>
                  {CARS.length} AUTOMOBILES
                </span>
              </div>
              <h3 className="font-display" style={{ fontSize: 23, margin: '0 0 12px' }}>
                Supercars, Hypercars, Sports, Luxury & 4x4s
              </h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.7, color: '#AEB7C5', margin: '0 0 18px' }}>
                Sculpted two-stage silhouettes, radial wheel arches, clearcoat metallic paintwork, exposed mid-engine V10 glass bays on the Audi R8 V10 GT, and turning steering wheels in cockpit view.
              </p>
              <div style={{ fontSize: 12.5, color: '#D4BC91' }}>
                Supercars • Hypercars • Sports Coupes & Roadsters • Executive Sedans • Rally & SUVs
              </div>
            </div>

            <div className="aaa-frame-crimson" style={{ padding: '28px 28px', borderTop: '3px solid #FF2A6D' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#FF9BB8', marginBottom: 12 }}>
                <Bike size={20} />
                <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.18em' }}>
                  {MOTORCYCLES.length} MOTORCYCLES
                </span>
              </div>
              <h3 className="font-display" style={{ fontSize: 23, margin: '0 0 12px' }}>
                Superbikes, Streetfighters, Tourers, Adventure & Café Racers
              </h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.7, color: '#AEB7C5', margin: '0 0 18px' }}>
                Authentic motorcycle skeletons featuring inverted front forks, curved exhaust headers, rear mono-shocks, digital TFT dashes, lane-splitting agility, and dynamic lean angles up to 38°.
              </p>
              <div style={{ fontSize: 12.5, color: '#8CE4EC' }}>
                Superbike • Sport • Naked Street • Touring • Adventure • Café Racer • Sport-Touring
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE ART OF DRIVING & 25 CAREER LEVELS */}
      <section
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
          background: 'radial-gradient(ellipse 75% 55% at 50% 50%, rgba(255,42,109,0.08), transparent 70%)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 40 }}>
          <div>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#FF2A6D', marginBottom: 10 }}>
              04 / THE ART OF DRIVING
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(26px, 3.6vw, 40px)', margin: '0 0 16px' }}>
              Traffic-Rider precision from cockpit & handlebar cameras.
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.72, color: '#AEB7C5', margin: '0 0 22px' }}>
              Weave through 9 vehicle traffic archetypes across curved S-bends, mountain tunnels, suspension bridges, and wet midnight asphalt. Chain near-miss overtakes to charge nitro boost and earn Bronze, Silver, and Gold medals.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button
                className="aaa-btn-crimson"
                onClick={() => handleEnterExperience('career')}
                style={{ padding: '12px 22px', fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 7 }}
              >
                <Flag size={14} /> EXPLORE 25 CAREER LEVELS »
              </button>
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: '#8CE4EC', marginBottom: 4 }}>
              FIVE CAMPAIGN CHAPTERS
            </div>
            {CAREER_CHAPTERS.map((ch) => (
              <div
                key={ch.chapter}
                className="aaa-frame"
                style={{
                  padding: '13px 18px',
                  borderLeft: '3px solid #FF2A6D',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div className="font-display" style={{ fontSize: 12.5, color: '#F4F3EF', fontWeight: 700 }}>{ch.title}</div>
                  <div style={{ fontSize: 11.5, color: '#AEB7C5', marginTop: 2 }}>{ch.subtitle}</div>
                </div>
                <span className="font-display" style={{ fontSize: 11, color: '#D4BC91', whiteSpace: 'nowrap', fontWeight: 700 }}>5 LEVELS</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. THE WORLD — 10 DRIVING ENVIRONMENTS */}
      <section
        id="world"
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            05 / THE WORLD — TEN ATMOSPHERES
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: '0 0 24px' }}>
            Every horizon commands a distinct atmosphere.
          </h2>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 20 }}>
            {ENVIRONMENT_ORDER.map((id) => {
              const e = ENVIRONMENTS[id];
              const active = activeEnvId === id;
              return (
                <button
                  key={id}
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
              padding: 'clamp(24px, 4vw, 40px)',
              background: `linear-gradient(135deg, ${envCfg.skyTopDay}55 0%, rgba(12,16,26,0.92) 55%, ${envCfg.skyTopNight} 100%)`,
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: 20,
            }}
          >
            <div style={{ maxWidth: 580 }}>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: envCfg.accentColor, marginBottom: 6 }}>
                <Compass size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
                {envCfg.subtitle.toUpperCase()}
              </div>
              <h3 className="font-display" style={{ fontSize: 'clamp(24px, 3.4vw, 36px)', margin: '0 0 8px' }}>
                {envCfg.name}
              </h3>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.65, color: '#AEB7C5' }}>
                Dynamic daylight-to-midnight cycles, atmospheric fog, wet specular road surfaces ({Math.round(envCfg.wetRoadFactor * 100)}% surface reflectivity), and interconnected A* open-world highways.
              </p>
            </div>
            <button
              className="aaa-btn-crimson"
              onClick={() => handleEnterExperience('menu')}
              style={{ padding: '13px 26px', fontSize: 13 }}
            >
              DRIVE THIS ROUTE »
            </button>
          </div>
        </div>
      </section>

      {/* 7. OUR VISION & FOUNDER MESSAGE */}
      <section
        style={{
          padding: 'clamp(64px, 8vw, 112px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
          background: 'linear-gradient(180deg, rgba(17,21,29,0.35), rgba(8,10,15,0.9))',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1060, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            06 / OUR VISION & FOUNDER MESSAGE
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: '0 0 26px' }}>
            {t.about.visionText}
          </h2>

          <div
            className="aaa-frame"
            style={{
              padding: 'clamp(28px, 4.5vw, 46px)',
              borderColor: 'rgba(212, 188, 145, 0.36)',
            }}
          >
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

      {/* 8. CONTACT & FINAL PLAY NOW */}
      <section
        style={{
          padding: 'clamp(64px, 8vw, 116px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(140, 228, 236, 0.14)',
          textAlign: 'center',
        }}
      >
        <div className="reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#FF2A6D', marginBottom: 12 }}>
            <Gauge size={13} style={{ verticalAlign: 'middle', marginRight: 6 }} />
            VERSION 1.0 • PLAY NOW
          </div>
          <h2 className="font-display ec-gradient-text" style={{ fontSize: 'clamp(34px, 5vw, 56px)', margin: '0 0 18px' }}>
            Beyond Every Horizon.
          </h2>
          <p style={{ fontSize: 16.5, lineHeight: 1.65, color: '#AEB7C5', margin: '0 0 32px' }}>
            Experience all 19 machines, 25 career levels, and 10 driving worlds directly in your desktop or mobile browser.
          </p>

          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, flexWrap: 'wrap', marginBottom: 34 }}>
            <button
              className="aaa-btn-crimson"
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
