import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Bike,
  Car,
  Compass,
  ExternalLink,
  Flag,
  Layers,
  Mail,
  Play,
} from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../../data/environments';
import { CAREER_CHAPTERS } from '../../data/levels';
import { CARS, getEffectiveVehicleStats, MOTORCYCLES, VEHICLES } from '../../data/vehicles';
import { useTranslation } from '../../i18n/useTranslation';
import { useGameStore } from '../../state/useGameStore';
import { EnvironmentId } from '../../types/game';
import { GaragePreview3D } from '../GaragePreview3D';
import { EclariveLogo } from './EclariveLogo';
import { HeroScene3D } from './HeroScene3D';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

const HERO_SHOWCASE_IDS = [
  { id: 'audi_r8', label: 'Audi R8 V10 GT' },
  { id: 'chronos_zero', label: 'Chronos Zero' },
  { id: 'zenith_rr', label: 'Zenith RR 1000' },
];

export const LandingPage: React.FC = () => {
  const { t } = useTranslation();
  const { navigate, setScreen } = useGameStore();
  const [heroVehId, setHeroVehId] = useState('audi_r8');
  const [collectionIdx, setCollectionIdx] = useState(0);
  const [activeEnvId, setActiveEnvId] = useState<EnvironmentId>('metropolitan');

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

  const showcaseMachine = VEHICLES[collectionIdx] ?? VEHICLES[0];
  const showcaseStats = getEffectiveVehicleStats(showcaseMachine);
  const envCfg = ENVIRONMENTS[activeEnvId];

  const handleEnterExperience = (targetScreen?: 'menu' | 'garage' | 'career') => {
    audioManager.unlock();
    audioManager.playUiClick(740);
    if (targetScreen) setScreen(targetScreen);
    navigate('/play');
  };

  return (
    <div className="ec-mesh-bg" style={{ minHeight: '100vh', width: '100%', overflowX: 'hidden' }}>
      <SiteNavbar />

      {/* 1. HERO — ÉCLARIVE / BEYOND EVERY HORIZON */}
      <section
        style={{
          position: 'relative',
          minHeight: 'calc(100vh - 60px)',
          display: 'flex',
          alignItems: 'center',
          overflow: 'hidden',
          padding: 'clamp(44px, 7vw, 88px) clamp(16px, 4vw, 52px)',
        }}
      >
        <HeroScene3D heroVehicleId={heroVehId} />

        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'linear-gradient(102deg, rgba(8,10,15,0.94) 0%, rgba(11,14,22,0.72) 48%, rgba(8,10,15,0.28) 100%)',
            pointerEvents: 'none',
          }}
        />

        <div style={{ position: 'relative', zIndex: 2, maxWidth: 1320, width: '100%', margin: '0 auto' }}>
          <div style={{ maxWidth: 640 }}>
            <div className="font-display" style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 18 }}>
              SOOBAN TALHA TECHNOLOGIES • VERSION 1.0
            </div>

            <div style={{ marginBottom: 18 }}>
              <EclariveLogo size="xl" showVersion />
            </div>

            <h1
              className="font-display ec-gradient-text"
              style={{
                fontSize: 'clamp(34px, 5.2vw, 62px)',
                fontWeight: 700,
                lineHeight: 1.04,
                letterSpacing: '-0.01em',
                margin: '0 0 18px',
              }}
            >
              BEYOND EVERY HORIZON.
            </h1>

            <p style={{ fontSize: 'clamp(16px, 1.7vw, 19px)', lineHeight: 1.68, color: '#AEB7C5', margin: '0 0 32px', maxWidth: 550 }}>
              An extraordinary driving experience. Discover the machine. Master the road. Define your journey.
            </p>

            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginBottom: 32 }}>
              <button
                className="btn-primary"
                onClick={() => handleEnterExperience('menu')}
                style={{
                  padding: '15px 28px',
                  borderRadius: 10,
                  fontSize: 13.5,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 9,
                }}
              >
                <Play size={15} fill="#080A0F" />
                ENTER THE EXPERIENCE
              </button>

              <a
                href="#collection"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="btn-secondary"
                style={{
                  padding: '15px 24px',
                  borderRadius: 10,
                  fontSize: 13.5,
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

            {/* Live Hero 3D Vehicle Switcher */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              <span className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.18em', color: '#AEB7C5', marginRight: 6 }}>
                LIVE HERO STAGE
              </span>
              {HERO_SHOWCASE_IDS.map((hv) => (
                <button
                  key={hv.id}
                  onClick={() => setHeroVehId(hv.id)}
                  style={{
                    padding: '6px 12px',
                    borderRadius: 999,
                    fontSize: 11.5,
                    cursor: 'pointer',
                    background: heroVehId === hv.id ? 'rgba(212, 188, 145, 0.16)' : 'rgba(17, 21, 29, 0.72)',
                    border: `1px solid ${heroVehId === hv.id ? '#D4BC91' : 'rgba(174, 183, 197, 0.18)'}`,
                    color: heroVehId === hv.id ? '#D4BC91' : '#AEB7C5',
                  }}
                >
                  {hv.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 2. THE EXPERIENCE — 4D DIMENSIONAL ARCHITECTURE */}
      <section
        id="experience"
        style={{
          padding: 'clamp(72px, 9vw, 128px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
        }}
      >
        <div
          className="reveal"
          style={{
            maxWidth: 1320,
            margin: '0 auto',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))',
            gap: 48,
            alignItems: 'end',
          }}
        >
          <div>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 14 }}>
              01 / THE EXPERIENCE
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(28px, 4vw, 46px)', lineHeight: 1.08, margin: '0 0 20px' }}>
              Architectural velocity in four visual dimensions.
            </h2>
            <p style={{ fontSize: 16, lineHeight: 1.75, color: '#AEB7C5', margin: 0 }}>
              ÉCLARIVE unites real-time Three.js PBR reflections, sculpted cars and motorcycles, multi-layered parallax depth, dynamic camera transitions, and curved highway simulation—launching instantly in your browser with zero accounts.
            </p>
          </div>

          <div
            className="ec-light-sweep"
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              borderTop: '1px solid rgba(174, 183, 197, 0.18)',
              borderLeft: '1px solid rgba(174, 183, 197, 0.18)',
            }}
          >
            {[
              { val: '19', label: 'Original 3D Machines' },
              { val: '25', label: 'Career Highway Levels' },
              { val: '10', label: 'Dynamic Environments' },
              { val: '5', label: 'Driving Camera Views' },
            ].map((m) => (
              <div
                key={m.label}
                style={{
                  padding: '26px 22px',
                  borderRight: '1px solid rgba(174, 183, 197, 0.18)',
                  borderBottom: '1px solid rgba(174, 183, 197, 0.18)',
                  background: 'rgba(17, 21, 29, 0.45)',
                }}
              >
                <div className="font-display ec-champagne-text tabular-nums" style={{ fontSize: 38, fontWeight: 700 }}>{m.val}</div>
                <div style={{ fontSize: 13, color: '#AEB7C5', marginTop: 4 }}>{m.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 3. THE COLLECTION — INTERACTIVE 3D ARCHITECTURAL SHOWROOM */}
      <section
        id="collection"
        style={{
          padding: 'clamp(72px, 9vw, 124px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
          background: 'linear-gradient(180deg, rgba(17,21,29,0.5), rgba(8,10,15,0.95))',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 20, marginBottom: 30 }}>
            <div>
              <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
                02 / THE COLLECTION
              </div>
              <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: 0 }}>
                Nineteen distinct silhouettes. Cars & Motorcycles.
              </h2>
            </div>

            <button
              className="btn-primary"
              onClick={() => handleEnterExperience('garage')}
              style={{ padding: '12px 22px', borderRadius: 10, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 8 }}
            >
              ENTER 3D SHOWROOM
              <ArrowRight size={15} />
            </button>
          </div>

          <div
            className="glass-panel-aurora"
            style={{
              borderRadius: 20,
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

            <div style={{ padding: 'clamp(24px, 3.5vw, 38px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 20 }}>
              <div>
                <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.18em', color: '#8CE4EC', marginBottom: 8 }}>
                  SIMULATED CHASSIS TELEMETRY
                </div>
                <p style={{ fontSize: 14.5, lineHeight: 1.65, color: '#AEB7C5', margin: '0 0 22px' }}>
                  {showcaseMachine.description}
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, borderTop: '1px solid rgba(174,183,197,0.14)', paddingTop: 18 }}>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>SIM. TOP SPEED</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 20, color: '#8CE4EC' }}>{showcaseStats.maxSpeedKmh} km/h</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>WEIGHT</div>
                    <div className="font-display tabular-nums" style={{ fontSize: 20 }}>{showcaseMachine.stats.massKg} kg</div>
                  </div>
                  <div>
                    <div style={{ fontSize: 10.5, color: '#AEB7C5' }}>PLATFORM</div>
                    <div className="font-display" style={{ fontSize: 18, color: '#D4BC91' }}>
                      {showcaseMachine.kind === 'motorcycle' ? '2-Wheel' : '4-Wheel'}
                    </div>
                  </div>
                </div>
              </div>

              <div>
                <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.18em', color: '#AEB7C5', marginBottom: 10 }}>
                  SELECT PREVIEW MACHINE
                </div>
                <div className="custom-scroll" style={{ display: 'flex', gap: 7, flexWrap: 'wrap', maxHeight: 120 }}>
                  {VEHICLES.map((v, idx) => (
                    <button
                      key={v.id}
                      onClick={() => setCollectionIdx(idx)}
                      style={{
                        padding: '6px 11px',
                        borderRadius: 8,
                        fontSize: 11.5,
                        cursor: 'pointer',
                        background: collectionIdx === idx ? 'rgba(212, 188, 145, 0.18)' : 'rgba(255,255,255,0.03)',
                        border: `1px solid ${collectionIdx === idx ? '#D4BC91' : 'rgba(174,183,197,0.14)'}`,
                        color: collectionIdx === idx ? '#F4F3EF' : '#AEB7C5',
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

      {/* 4. THE MACHINES & CARS VS MOTORCYCLES */}
      <section
        id="machines"
        style={{
          padding: 'clamp(72px, 9vw, 120px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            03 / THE MACHINES — CARS & MOTORCYCLES
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: '0 0 34px', maxWidth: 740 }}>
            Purpose-built geometry, cockpit interiors, and category-specific handling.
          </h2>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
              borderTop: '1px solid rgba(174,183,197,0.16)',
              borderBottom: '1px solid rgba(174,183,197,0.16)',
            }}
          >
            <div style={{ padding: '32px 28px 32px 0', borderRight: '1px solid rgba(174,183,197,0.12)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#8CE4EC', marginBottom: 12 }}>
                <Car size={20} />
                <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.18em' }}>
                  {CARS.length} AUTOMOBILES
                </span>
              </div>
              <h3 className="font-display" style={{ fontSize: 24, margin: '0 0 12px' }}>
                Supercars, Hypercars, Sports, Luxury & 4x4s
              </h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.7, color: '#AEB7C5', margin: '0 0 18px' }}>
                Sculpted side silhouettes, forged multi-spoke alloys with stationary calipers, clearcoat metallic paintwork, exposed mid-engine V10 glass bays on the Audi R8 V10 GT, and turning steering wheels visible from first-person cockpit view.
              </p>
              <div style={{ fontSize: 12.5, color: '#D4BC91' }}>
                Supercars • Hypercars • Sports Coupes & Roadsters • Executive Sedans • Rally & SUVs
              </div>
            </div>

            <div style={{ padding: '32px 0 32px 28px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, color: '#9271E8', marginBottom: 12 }}>
                <Bike size={20} />
                <span className="font-display" style={{ fontSize: 12, letterSpacing: '0.18em' }}>
                  {MOTORCYCLES.length} MOTORCYCLES
                </span>
              </div>
              <h3 className="font-display" style={{ fontSize: 24, margin: '0 0 12px' }}>
                Superbikes, Streetfighters, Tourers, Adventure & Café Racers
              </h3>
              <p style={{ fontSize: 14.5, lineHeight: 1.7, color: '#AEB7C5', margin: '0 0 18px' }}>
                Authentic motorcycle skeletons featuring inverted front forks, curved exhaust headers, rear mono-shocks, digital TFT dashes, lane-splitting agility, and dynamic lean angles up to 38° through sweeping highway curves.
              </p>
              <div style={{ fontSize: 12.5, color: '#8CE4EC' }}>
                Superbike • Sport • Naked Street • Touring • Adventure • Café Racer • Sport-Touring
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 5. THE ART OF DRIVING & LEVELS PROGRESSION */}
      <section
        style={{
          padding: 'clamp(72px, 9vw, 120px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
          background: 'radial-gradient(ellipse 75% 55% at 50% 50%, rgba(99,135,255,0.08), transparent 70%)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: 44 }}>
          <div>
            <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
              04 / THE ART OF DRIVING
            </div>
            <h2 className="font-display" style={{ fontSize: 'clamp(26px, 3.6vw, 40px)', margin: '0 0 16px' }}>
              Traffic-Rider precision from cockpit & handlebar cameras.
            </h2>
            <p style={{ fontSize: 15, lineHeight: 1.72, color: '#AEB7C5', margin: '0 0 22px' }}>
              Weave through 9 vehicle traffic archetypes across curved S-bends, mountain tunnels, suspension bridges, and wet midnight asphalt. Chain near-miss overtakes to charge reserve boost and unlock Bronze, Silver, and Gold medals.
            </p>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              <button className="btn-primary" onClick={() => handleEnterExperience('career')} style={{ padding: '12px 20px', borderRadius: 10, fontSize: 12.5, display: 'inline-flex', alignItems: 'center', gap: 7 }}>
                <Flag size={14} /> EXPLORE 25 CAREER LEVELS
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
                style={{
                  padding: '13px 16px',
                  borderLeft: '2px solid rgba(212, 188, 145, 0.55)',
                  background: 'rgba(17, 21, 29, 0.6)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 12,
                }}
              >
                <div>
                  <div className="font-display" style={{ fontSize: 12.5, color: '#F4F3EF' }}>{ch.title}</div>
                  <div style={{ fontSize: 11.5, color: '#AEB7C5', marginTop: 2 }}>{ch.subtitle}</div>
                </div>
                <span className="font-display" style={{ fontSize: 11, color: '#D4BC91', whiteSpace: 'nowrap' }}>5 LEVELS</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 6. THE WORLD — 10 DRIVING ENVIRONMENTS */}
      <section
        id="world"
        style={{
          padding: 'clamp(72px, 9vw, 120px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1320, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            05 / THE WORLD — TEN ATMOSPHERES
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 44px)', margin: '0 0 26px' }}>
            Every horizon commands a distinct atmosphere.
          </h2>

          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 22 }}>
            {ENVIRONMENT_ORDER.map((id) => {
              const e = ENVIRONMENTS[id];
              const active = activeEnvId === id;
              return (
                <button
                  key={id}
                  onClick={() => setActiveEnvId(id)}
                  className={active ? 'btn-champagne' : 'btn-secondary'}
                  style={{ padding: '8px 14px', borderRadius: 9, fontSize: 11.5 }}
                >
                  {e.name}
                </button>
              );
            })}
          </div>

          <div
            className="glass-panel-aurora"
            style={{
              padding: 'clamp(24px, 4vw, 42px)',
              borderRadius: 18,
              background: `linear-gradient(135deg, ${envCfg.skyTopDay}55 0%, rgba(17,21,29,0.92) 55%, ${envCfg.skyTopNight} 100%)`,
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
              className="btn-primary"
              onClick={() => handleEnterExperience('menu')}
              style={{ padding: '13px 24px', borderRadius: 10, fontSize: 13 }}
            >
              DRIVE THIS ROUTE
            </button>
          </div>
        </div>
      </section>

      {/* 7. OUR VISION & FOUNDER MESSAGE */}
      <section
        style={{
          padding: 'clamp(72px, 9vw, 120px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
          background: 'linear-gradient(180deg, rgba(17,21,29,0.35), rgba(8,10,15,0.9))',
        }}
      >
        <div className="reveal" style={{ maxWidth: 1060, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 10 }}>
            06 / OUR VISION & FOUNDER MESSAGE
          </div>
          <h2 className="font-display" style={{ fontSize: 'clamp(28px, 3.8vw, 42px)', margin: '0 0 28px' }}>
            {t.about.visionText}
          </h2>

          <div
            className="glass-panel-aurora"
            style={{
              padding: 'clamp(28px, 4.5vw, 48px)',
              borderRadius: 20,
              borderColor: 'rgba(212, 188, 145, 0.34)',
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
          padding: 'clamp(72px, 9vw, 128px) clamp(16px, 4vw, 52px)',
          borderTop: '1px solid rgba(174, 183, 197, 0.12)',
          textAlign: 'center',
        }}
      >
        <div className="reveal" style={{ maxWidth: 760, margin: '0 auto' }}>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.24em', color: '#D4BC91', marginBottom: 12 }}>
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
              className="btn-primary"
              onClick={() => handleEnterExperience('menu')}
              style={{
                padding: '16px 34px',
                borderRadius: 11,
                fontSize: 14.5,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 9,
              }}
            >
              <Layers size={16} />
              START YOUR ENGINE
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
