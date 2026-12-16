import React from 'react';
import { CheckCircle2, Compass, Navigation, Sparkles, X } from 'lucide-react';
import { EXPLORATION_MISSIONS } from '../data/missions';
import { REGION_LIST, WORLD_LANDMARKS } from '../data/worldMap';
import { useGameStore } from '../state/useGameStore';
import { audioManager } from '../audio/AudioManager';

export const MissionsModal: React.FC = () => {
  const {
    missionsOpen,
    setMissionsOpen,
    save,
    hud,
    setDestinationLandmark,
    setWorldMapOpen,
    runActive,
    startGame,
  } = useGameStore();

  if (!missionsOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(3, 5, 12, 0.9)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(14px, 3vw, 28px)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.2em', color: '#e8d5b7' }}>
            ÉCLARIVE EXPLORATION LOG
          </div>
          <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 'clamp(19px, 3vw, 26px)' }}>
            MISSIONS, REGIONS & LANDMARKS
          </h2>
        </div>

        <button
          className="btn-primary"
          onClick={() => {
            audioManager.playUiClick(620);
            setMissionsOpen(false);
          }}
          style={{ padding: '9px 16px', borderRadius: 10, fontSize: 13, display: 'inline-flex', alignItems: 'center', gap: 6 }}
        >
          <X size={16} />
          CLOSE
        </button>
      </div>

      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 16,
          alignContent: 'start',
        }}
      >
        {/* Active & Upcoming Driving Missions */}
        <div className="glass-panel-aurora" style={{ padding: 20, borderRadius: 16 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#22d3ee', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sparkles size={17} />
            DRIVING CHALLENGES
          </h3>
          {hud.activeMission && (
            <div
              style={{
                padding: 12,
                borderRadius: 11,
                background: 'rgba(34,211,238,0.1)',
                border: '1px solid rgba(34,211,238,0.35)',
                marginBottom: 12,
              }}
            >
              <div style={{ fontSize: 10.5, color: '#22d3ee', fontWeight: 700 }}>CURRENTLY ACTIVE</div>
              <div className="font-display" style={{ fontSize: 15, marginTop: 2 }}>{hud.activeMission.title}</div>
              <div style={{ fontSize: 12.5, color: '#cbd5e1', marginTop: 4 }}>
                Progress: {hud.activeMission.progress} / {hud.activeMission.target} {hud.activeMission.unit} (+{hud.activeMission.rewardVc} VC)
              </div>
            </div>
          )}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {EXPLORATION_MISSIONS.map((m) => (
              <div
                key={m.id}
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,255,255,0.04)',
                  display: 'flex',
                  justifyContent: 'space-between',
                  fontSize: 13,
                }}
              >
                <span>{m.title} ({m.target} {m.unit})</span>
                <strong style={{ color: '#e8d5b7' }}>+{m.rewardVc} VC</strong>
              </div>
            ))}
          </div>
        </div>

        {/* 7 Regions Visited */}
        <div className="glass-panel" style={{ padding: 20, borderRadius: 16 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#e8d5b7', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Compass size={17} />
            REGIONS EXPLORED ({save.visitedRegions.length} / {REGION_LIST.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {REGION_LIST.map((r) => {
              const visited = save.visitedRegions.includes(r.id);
              return (
                <div
                  key={r.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: visited ? 'rgba(16,185,129,0.09)' : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${visited ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.07)'}`,
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontSize: 13.5, color: r.accentColor }}>{r.name}</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{r.subtitle}</div>
                  </div>
                  {visited && <CheckCircle2 size={17} color="#10b981" />}
                </div>
              );
            })}
          </div>
        </div>

        {/* Landmarks & Scenic Viewpoints */}
        <div className="glass-panel" style={{ padding: 20, borderRadius: 16 }}>
          <h3 className="font-display" style={{ margin: '0 0 12px', fontSize: 15, color: '#22d3ee' }}>
            SCENIC LANDMARKS ({save.discoveredLandmarks.length} / {WORLD_LANDMARKS.length})
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {WORLD_LANDMARKS.map((lm) => {
              const discovered = save.discoveredLandmarks.includes(lm.id);
              return (
                <div
                  key={lm.id}
                  style={{
                    padding: '10px 12px',
                    borderRadius: 10,
                    background: 'rgba(255,255,255,0.04)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <div>
                    <div className="font-display" style={{ fontSize: 13 }}>{lm.name}</div>
                    <div style={{ fontSize: 11.5, color: '#94a3b8' }}>+{lm.rewardVc} VC • {lm.category}</div>
                  </div>
                  <button
                    className={discovered ? 'btn-secondary' : 'btn-primary'}
                    onClick={() => {
                      audioManager.playUiClick(720);
                      setDestinationLandmark(lm.id);
                      setMissionsOpen(false);
                      if (!runActive) {
                        startGame('open_world');
                      } else {
                        setWorldMapOpen(true);
                      }
                    }}
                    style={{
                      padding: '7px 10px',
                      borderRadius: 8,
                      fontSize: 11,
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 5,
                      whiteSpace: 'nowrap',
                    }}
                  >
                    <Navigation size={12} />
                    {discovered ? 'REVISIT' : 'ROUTE'}
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
