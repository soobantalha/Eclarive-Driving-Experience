import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  ChevronDown,
  Crown,
  Flag,
  Globe,
  Laptop,
  Monitor,
  Play,
  Smartphone,
  Sparkles,
  Tablet,
} from 'lucide-react';
import { audioManager } from '../../audio/AudioManager';
import { ENVIRONMENT_ORDER, ENVIRONMENTS } from '../../data/environments';
import {
  getEffectiveVehicleStats,
  getEstimatedPowerPs,
  getFlagshipVehicle,
  getVehicleById,
  MOTORCYCLES,
  PAINT_SWATCHES,
  VEHICLES,
} from '../../data/vehicles';
import { GAME_MODES } from '../../data/modes';
import { useGameStore } from '../../state/useGameStore';
import { EnvironmentId, VehicleCategory } from '../../types/game';
import { GaragePreview3D } from '../GaragePreview3D';
import { HeroScene3D } from './HeroScene3D';
import { SiteFooter } from './SiteFooter';
import { SiteNavbar } from './SiteNavbar';

const MODE_ART: Record<string, string> = {
  career: '/art/mode-career.jpg',
  endless: '/art/mode-endless.jpg',
  open_world: '/art/mode-openworld.jpg',
  time_attack: '/art/mode-timeattack.jpg',
  high_speed: '/art/mode-highspeed.jpg',
  zen: '/art/mode-zen.jpg',
  night_drive: '/art/mode-night.jpg',
  horizon_rivals: '/art/world-city.jpg',
};

const ENV_ART: Record<EnvironmentId, string> = {
  metropolitan: '/art/world-city.jpg',
  night_city: '/art/mode-night.jpg',
  coastal: '/art/world-coast.jpg',
  mountain: '/art/world-mountain.jpg',
  desert: '/art/world-desert.jpg',
  forest: '/art/world-forest.jpg',
  rainy: '/art/mode-timeattack.jpg',
  boulevard: '/art/mode-endless.jpg',
  industrial: '/art/mode-openworld.jpg',
  sunrise: '/art/mode-zen.jpg',
};

const CATEGORY_ART: Record<string, string> = {
  hypercar: '/art/mode-highspeed.jpg',
  supercar: '/art/mode-timeattack.jpg',
  sports: '/art/mode-endless.jpg',
  luxury: '/art/mode-night.jpg',
  offroad: '/art/world-mountain.jpg',
  motorcycle: '/art/world-forest.jpg',
};

const FLEET_TABS: { id: 'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'; label: string }[] = [
  { id: 'hypercar', label: 'HYPER' },
  { id: 'supercar', label: 'SUPER' },
  { id: 'sports', label: 'SPORTS' },
  { id: 'luxury', label: 'LUXURY' },
  { id: 'offroad', label: 'SUV' },
  { id: 'motorcycles', label: 'BIKES' },
];

export const LandingPage: React.FC = () => {
  const { navigate, setScreen, setGarageFilter } = useGameStore();
  const flagship = getFlagshipVehicle();
  const [collectionId, setCollectionId] = useState(flagship.id);
  const [collectionColor, setCollectionColor] = useState(flagship.defaultColor);
  const [fleetTab, setFleetTab] = useState<'hypercar' | 'supercar' | 'sports' | 'luxury' | 'offroad' | 'motorcycles'>('hypercar');
  const [activeEnvId, setActiveEnvId] = useState<EnvironmentId>('metropolitan');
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
      { threshold: 0.06 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);

  const showcaseMachine = getVehicleById(collectionId);
  const showcaseStats = getEffectiveVehicleStats(showcaseMachine);
  const showcasePower = getEstimatedPowerPs(showcaseMachine);

  const fleetList =
    fleetTab === 'motorcycles'
      ? MOTORCYCLES
      : VEHICLES.filter((v) => v.category === (fleetTab as VehicleCategory));

  const topExotics = [...VEHICLES].sort((a, b) => b.price - a.price).slice(0, 6);

  const enter = (
    targetScreen?: 'menu' | 'garage' | 'career' | 'modes' | 'settings' | 'rivals',
    filter?: 'all' | 'car' | 'motorcycle'
  ) => {
    audioManager.unlock();
    audioManager.playUiClick(740);
    if (filter) setGarageFilter(filter);
    if (targetScreen) setScreen(targetScreen);
    navigate('/play');
  };

  const heroLift = Math.min(70, scrollY * 0.14);

  return (
    <div className="ev-land">
      <SiteNavbar />

      {/* HERO */}
      <section
        className="ev-land__hero"
        style={{
          background:
            'radial-gradient(ellipse 75% 58% at 74% 32%, rgba(255,77,121,0.16), transparent 64%), radial-gradient(ellipse 68% 55% at 18% 72%, rgba(245,181,63,0.14), transparent 64%), radial-gradient(ellipse 55% 45% at 50% 10%, rgba(140,228,236,0.08), transparent 65%), #05070B',
        }}
      >
        <HeroScene3D heroVehicleId={flagship.id} />
        <div className="ev-land__hero-scrim" aria-hidden="true" />

        <div className="ev-land__wrap ev-land__hero-inner" style={{ transform: `translateY(${-heroLift}px)` }}>
          <div className="ev-land__logo-badge">
            <img src="/eclarive-logo.png" alt="ÉCLARIVE crest" />
            <span>
              <Crown size={11} style={{ verticalAlign: 'middle', marginRight: 6 }} />
              SOOBAN TALHA TECHNOLOGIES
            </span>
          </div>

          <h1 className="ev-land__title">
            ÉCLARIVE
          </h1>
          <p className="ev-land__sub">BEYOND EVERY HORIZON</p>

          <div className="ev-land__chips">
            <span className="gx-live-badge">NEW · HORIZON RIVALS</span>
            <span className="ev-chip-static"><b>{VEHICLES.length}</b> MACHINES</span>
            <span className="ev-chip-static"><b>08</b> MODES</span>
            <span className="ev-chip-static"><b>10</b> WORLDS</span>
          </div>

          <div className="ev-land__ctas">
            <button type="button" className="gx-btn gx-btn--fire gx-btn--lg" onClick={() => enter('rivals')}>
              <Play size={16} fill="#080A0F" />
              PLAY HORIZON RIVALS
            </button>
            <button type="button" className="gx-btn gx-btn--lg" onClick={() => enter('menu')}>
              MAIN HUB
              <ArrowRight size={15} />
            </button>
          </div>
        </div>

        <a
          href="#modes"
          className="ev-scroll-cue"
          aria-label="Scroll down"
          onClick={(e) => {
            e.preventDefault();
            document.getElementById('modes')?.scrollIntoView({ behavior: 'smooth' });
          }}
          style={{
            position: 'absolute',
            left: '50%',
            bottom: 16,
            zIndex: 5,
            transform: 'translateX(-50%)',
            width: 36,
            height: 36,
            borderRadius: '50%',
            border: '1px solid rgba(245,181,63,0.45)',
            background: 'rgba(6,8,12,0.6)',
            display: 'grid',
            placeItems: 'center',
            color: '#F5B53F',
          }}
        >
          <ChevronDown size={16} />
        </a>
      </section>

      {/* MARQUEE */}
      <div className="ev-land__marquee" aria-hidden="true">
        <div>
          {Array.from({ length: 2 }).map((_, i) => (
            <React.Fragment key={i}>
              <b>ÉCLARIVE 1.2</b> · {VEHICLES.length} MACHINES · 8 MODES · HORIZON RIVALS · 10 WORLDS · 50 STAGES · BEYOND EVERY HORIZON ·{' '}
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* MODES */}
      <section id="modes" className="ev-land__section">
        <div className="ev-land__wrap reveal">
          <div className="ev-land__kicker">08 WAYS TO DRIVE</div>
          <h2 className="ev-land__h2">
            CHOOSE YOUR <em>MODE</em>
          </h2>

          <div className="ev-land__grid" style={{ marginTop: 22 }}>
            {GAME_MODES.map((m, i) => (
              <a
                key={m.id}
                href="#modes"
                className={`gx-poster ${i === 0 ? 'ev-poster--wide is-fire' : ''} ${m.id === 'night_drive' ? 'ev-poster--tall' : ''} ${m.id === 'open_world' ? 'ev-poster--tall' : ''}`}
                style={{ textDecoration: 'none' }}
                onClick={(e) => {
                  e.preventDefault();
                  enter(m.id === 'career' ? 'career' : m.id === 'horizon_rivals' ? 'rivals' : 'menu');
                }}
              >
                <img src={MODE_ART[m.id] ?? MODE_ART.endless} alt="" loading="lazy" />
                {m.id === 'horizon_rivals' && (
                  <span className="gx-live-badge" style={{ position: 'absolute', top: 12, left: 12 }}>
                    NEW • #1
                  </span>
                )}
                <span className="ev-poster__cta">
                  <Play size={14} fill="currentColor" />
                </span>
                <div className="ev-poster__body">
                  <span className="ev-poster__name">{m.name}</span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      {/* WORLDS */}
      <section id="world" className="ev-land__section" style={{ background: 'linear-gradient(180deg, #05070b, #080c14 50%, #05070b)' }}>
        <div className="ev-land__wrap reveal">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
            <div>
              <div className="ev-land__kicker">10 HORIZONS</div>
              <h2 className="ev-land__h2">
                DIVERSE <em>WORLDS</em>
              </h2>
            </div>
            <button type="button" className="ev-land__btn" onClick={() => enter('modes')}>
              ROUTES <ArrowRight size={15} />
            </button>
          </div>

          <div className="ev-land__worlds" style={{ marginTop: 22 }}>
            {ENVIRONMENT_ORDER.map((id, i) => {
              const env = ENVIRONMENTS[id];
              const heroClass = i === 0 ? 'ev-poster--hero' : '';
              const active = activeEnvId === id;
              return (
                <button
                  key={id}
                  type="button"
                  className={`ev-poster ${heroClass} ${active ? 'is-active' : ''}`}
                  onClick={() => {
                    audioManager.playUiClick(700);
                    setActiveEnvId(id);
                  }}
                >
                  <img src={ENV_ART[id]} alt="" loading="lazy" />
                  <div className="ev-poster__body">
                    <span className="ev-poster__name">{env.name}</span>
                  </div>
                </button>
              );
            })}
          </div>

          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: 10,
              marginTop: 14,
              padding: '12px 16px',
              borderRadius: 14,
              border: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(12,16,22,0.8)',
            }}
          >
            <span style={{ fontFamily: 'var(--e11-display)', fontWeight: 700, fontSize: 16, letterSpacing: '0.06em' }}>
              {ENVIRONMENTS[activeEnvId].name}
            </span>
            <button type="button" className="ev-land__btn ev-land__btn--gold" style={{ height: 38, fontSize: 11 }} onClick={() => enter('modes')}>
              DRIVE HERE <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </section>

      {/* 3D SHOWROOM */}
      <section id="collection" className="ev-land__section">
        <div className="ev-land__wrap reveal">
          <div className="ev-land__kicker">LIVE 3D SHOWROOM</div>
          <h2 className="ev-land__h2" style={{ marginBottom: 22 }}>
            THE <em>FLEET</em>
          </h2>

          <div className="ev-land__showcase">
            <div className="ev-land__stage">
              <GaragePreview3D
                carId={showcaseMachine.id}
                colorHex={collectionColor}
                rimStyle={showcaseMachine.defaultRim}
                decalStyle={showcaseMachine.id === flagship.id ? 'apex' : 'none'}
              />
              <div className="ev-land__stage-info">
                <span className="ev-tag">CLASS {showcaseMachine.performanceClass}</span>{' '}
                <span className="ev-tag ev-tag--ice">{showcaseMachine.categoryLabel}</span>
                <h3>{showcaseMachine.name}</h3>
              </div>
            </div>

            <div className="ev-land__stage-side">
              <div className="ev-stats">
                <div className="ev-stat">
                  <span>OUTPUT</span>
                  <strong style={{ color: '#F5B53F' }}>{showcasePower}</strong>
                </div>
                <div className="ev-stat">
                  <span>PEAK</span>
                  <strong style={{ color: '#6FE3EE' }}>{showcaseStats.maxSpeedKmh}</strong>
                </div>
                <div className="ev-stat">
                  <span>VC</span>
                  <strong>{showcaseMachine.price === 0 ? 'FREE' : `${(showcaseMachine.price / 1_000_000).toFixed(1)}M`}</strong>
                </div>
              </div>

              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                {PAINT_SWATCHES.slice(0, 8).map((sw) => (
                  <button
                    key={sw.hex}
                    type="button"
                    aria-label={sw.name}
                    className={`ev-dot ${collectionColor === sw.hex ? 'is-on' : ''}`}
                    style={{ background: sw.hex, width: 24, height: 24 }}
                    onClick={() => {
                      audioManager.playUiClick(720);
                      setCollectionColor(sw.hex);
                    }}
                  />
                ))}
              </div>

              <div className="ev-land__sidetabs">
                {FLEET_TABS.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    className={`ev-chip ${fleetTab === tb.id ? 'is-on' : ''}`}
                    onClick={() => {
                      audioManager.playUiClick(660);
                      setFleetTab(tb.id);
                    }}
                  >
                    {tb.label}
                  </button>
                ))}
              </div>

              <div className="custom-scroll" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 6, overflowY: 'auto', flex: 1, minHeight: 120, maxHeight: 240 }}>
                {fleetList.map((v) => {
                  const active = collectionId === v.id;
                  return (
                    <button
                      key={v.id}
                      type="button"
                      className={`ev-vehcard ${active ? 'is-on' : ''}`}
                      style={{ height: 62 }}
                      onClick={() => {
                        audioManager.playUiClick(680);
                        setCollectionId(v.id);
                        setCollectionColor(v.defaultColor);
                      }}
                    >
                      <img src={CATEGORY_ART[v.category] ?? '/art/mode-endless.jpg'} alt="" loading="lazy" />
                      <span className="ev-vehcard__body">
                        <strong>{v.name}</strong>
                        <span>{getEstimatedPowerPs(v)} PS</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              <button type="button" className="ev-land__btn ev-land__btn--gold" style={{ height: 40, fontSize: 11, justifyContent: 'center' }} onClick={() => enter('garage', 'all')}>
                <Sparkles size={13} /> OPEN GARAGE
              </button>
            </div>
          </div>

          <div className="ev-land__fleet" style={{ marginTop: 12 }}>
            {topExotics.map((v) => (
              <button
                key={v.id}
                type="button"
                className="ev-poster"
                onClick={() => {
                  audioManager.playUiClick(700);
                  setCollectionId(v.id);
                  setCollectionColor(v.defaultColor);
                  document.getElementById('collection')?.scrollIntoView({ behavior: 'smooth' });
                }}
              >
                <img src={CATEGORY_ART[v.category] ?? '/art/mode-endless.jpg'} alt="" loading="lazy" />
                <div className="ev-poster__body">
                  <span className="ev-poster__name">{v.name}</span>
                  <span className="ev-poster__meta">
                    {getEstimatedPowerPs(v)} PS · {(v.price / 1_000_000).toFixed(1)}M VC
                  </span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="ev-land__section" style={{ paddingTop: 0 }}>
        <div className="ev-land__wrap reveal">
          <div className="ev-land__cta">
            <div className="ev-land__kicker">ÉCLARIVE 1.1</div>
            <h2 className="ev-land__h2">
              BEYOND EVERY <em>HORIZON</em>
            </h2>
            <button type="button" className="ev-land__btn ev-land__btn--gold" style={{ height: 56, padding: '0 34px', fontSize: 14 }} onClick={() => enter('menu')}>
              <Flag size={16} />
              START YOUR ENGINE
            </button>

            <div className="ev-land__devices">
              <span><Monitor size={13} /> DESKTOP</span>
              <span><Laptop size={13} /> LAPTOP</span>
              <span><Tablet size={13} /> TABLET</span>
              <span><Smartphone size={13} /> MOBILE</span>
              <span><Globe size={13} /> BROWSER · NO INSTALL</span>
            </div>

            <div className="ev-land__inline-links">
              <a href="mailto:soobantalhatechnologies@gmail.com">soobantalhatechnologies@gmail.com</a>
              <a href="https://soobantalhatech.xyz" target="_blank" rel="noopener noreferrer">soobantalhatech.xyz</a>
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
};
