import React, { useMemo, useRef, useState } from 'react';
import { CheckCircle2, Compass, Navigation, X, ZoomIn, ZoomOut } from 'lucide-react';
import { REGION_LIST, WORLD_LANDMARKS, WORLD_NODES } from '../data/worldMap';
import { roadGraph } from '../engine/openworld/RoadGraphRuntime';
import { useGameStore } from '../state/useGameStore';
import { audioManager } from '../audio/AudioManager';

export const WorldMapModal: React.FC = () => {
  const {
    worldMapOpen,
    setWorldMapOpen,
    hud,
    save,
    activeDestinationLandmarkId,
    setDestinationLandmark,
    selectedMode,
    startGame,
    runActive,
  } = useGameStore();

  const [zoom, setZoom] = useState(0.32);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [selectedId, setSelectedId] = useState<string | null>(
    activeDestinationLandmarkId ?? WORLD_LANDMARKS[0].id
  );
  const dragRef = useRef({ dragging: false, lastX: 0, lastY: 0 });

  const previewRoute = useMemo(() => {
    if (!selectedId) return null;
    const lm = WORLD_LANDMARKS.find((l) => l.id === selectedId);
    if (!lm) return null;
    const startNode = roadGraph.findNearestNode(hud.playerX, hud.playerZ);
    return roadGraph.findAStarRoute(startNode.id, lm.nodeId);
  }, [selectedId, hud.playerX, hud.playerZ]);

  if (!worldMapOpen) return null;

  const selectedLandmark = WORLD_LANDMARKS.find((l) => l.id === selectedId) ?? null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 60,
        background: 'rgba(3, 5, 12, 0.94)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(12px, 2.5vw, 24px)',
      }}
    >
      {/* Header */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          marginBottom: 14,
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div className="font-display" style={{ fontSize: 11, letterSpacing: '0.22em', color: '#22d3ee' }}>
            ÉCLARIVE OPEN-WORLD NAVIGATION • 7 CONNECTED REGIONS
          </div>
          <h2 className="font-display" style={{ margin: '2px 0 0', fontSize: 'clamp(18px, 3vw, 26px)' }}>
            INTERACTIVE WORLD MAP
          </h2>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            className="btn-secondary"
            onClick={() => setZoom((z) => Math.min(0.85, z + 0.08))}
            style={{ padding: 9, borderRadius: 9 }}
            aria-label="Zoom In"
          >
            <ZoomIn size={17} />
          </button>
          <button
            className="btn-secondary"
            onClick={() => setZoom((z) => Math.max(0.18, z - 0.08))}
            style={{ padding: 9, borderRadius: 9 }}
            aria-label="Zoom Out"
          >
            <ZoomOut size={17} />
          </button>
          <button
            className="btn-primary"
            onClick={() => {
              audioManager.playUiClick(620);
              setWorldMapOpen(false);
            }}
            style={{
              padding: '9px 16px',
              borderRadius: 10,
              fontSize: 13,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <X size={16} />
            {runActive ? 'RESUME DRIVE' : 'CLOSE'}
          </button>
        </div>
      </div>

      {/* Main Map + Inspector Split */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: 'minmax(0, 1fr) minmax(260px, 330px)',
          gap: 16,
        }}
        className="ec-map-grid"
      >
        {/* Interactive Pan/Zoom SVG Canvas */}
        <div
          className="glass-panel-aurora"
          onWheel={(e) => {
            e.preventDefault();
            setZoom((z) => Math.min(0.9, Math.max(0.16, z - e.deltaY * 0.0004)));
          }}
          onPointerDown={(e) => {
            dragRef.current = { dragging: true, lastX: e.clientX, lastY: e.clientY };
          }}
          onPointerMove={(e) => {
            if (!dragRef.current.dragging) return;
            const dx = e.clientX - dragRef.current.lastX;
            const dy = e.clientY - dragRef.current.lastY;
            dragRef.current.lastX = e.clientX;
            dragRef.current.lastY = e.clientY;
            setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
          }}
          onPointerUp={() => {
            dragRef.current.dragging = false;
          }}
          onPointerLeave={() => {
            dragRef.current.dragging = false;
          }}
          style={{
            borderRadius: 18,
            overflow: 'hidden',
            position: 'relative',
            cursor: 'grab',
            touchAction: 'none',
            background:
              'radial-gradient(circle at 50% 50%, #0d1630 0%, #040711 100%)',
          }}
        >
          <svg
            width="100%"
            height="100%"
            viewBox="-550 -420 1100 840"
            style={{ display: 'block' }}
          >
            <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
              {/* Region Territory Zones */}
              {REGION_LIST.map((r) => (
                <g key={r.id}>
                  <circle
                    cx={r.center.x}
                    cy={r.center.z}
                    r={r.radius}
                    fill={`${r.accentColor}12`}
                    stroke={`${r.accentColor}38`}
                    strokeWidth={3}
                    strokeDasharray="14 10"
                  />
                  <text
                    x={r.center.x}
                    y={r.center.z - r.radius + 54}
                    textAnchor="middle"
                    fill={r.accentColor}
                    fontSize={36}
                    fontWeight="700"
                    fontFamily="Space Grotesk, sans-serif"
                    letterSpacing={4}
                    opacity={0.78}
                  >
                    {r.name.toUpperCase()}
                  </text>
                </g>
              ))}

              {/* Curved Spline Roads */}
              {roadGraph.compiledEdges.map((ce) => {
                const pts = ce.samples.map((s) => `${s.x},${s.z}`).join(' ');
                return (
                  <polyline
                    key={ce.edge.id}
                    points={pts}
                    fill="none"
                    stroke={
                      ce.edge.isBridge
                        ? '#e8d5b7'
                        : ce.edge.isTunnel
                          ? '#a78bfa'
                          : '#64748b'
                    }
                    strokeWidth={ce.edge.width * 1.15}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    opacity={0.78}
                  />
                );
              })}

              {/* Intersection / Roundabout Nodes */}
              {WORLD_NODES.map((n) => (
                <circle
                  key={n.id}
                  cx={n.x}
                  cy={n.z}
                  r={n.deckRadius}
                  fill="#1e293b"
                  stroke="#94a3b8"
                  strokeWidth={3}
                />
              ))}

              {/* Active or Previewed A* GPS Route */}
              {previewRoute && previewRoute.points.length > 1 && (
                <polyline
                  points={previewRoute.points.map((p) => `${p.x},${p.z}`).join(' ')}
                  fill="none"
                  stroke="#22d3ee"
                  strokeWidth={14}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              )}

              {/* Landmarks & Destinations */}
              {WORLD_LANDMARKS.map((lm) => {
                const isSelected = selectedId === lm.id;
                const isActiveDest = activeDestinationLandmarkId === lm.id;
                const discovered = save.discoveredLandmarks.includes(lm.id);
                return (
                  <g
                    key={lm.id}
                    style={{ cursor: 'pointer' }}
                    onClick={(e) => {
                      e.stopPropagation();
                      audioManager.playUiClick(700);
                      setSelectedId(lm.id);
                    }}
                  >
                    <circle
                      cx={lm.x}
                      cy={lm.z}
                      r={isSelected || isActiveDest ? 32 : 22}
                      fill={isActiveDest ? '#22d3ee' : discovered ? '#10b981' : '#e8d5b7'}
                      stroke="#03050a"
                      strokeWidth={5}
                    />
                    <text
                      x={lm.x}
                      y={lm.z + 52}
                      textAnchor="middle"
                      fill="#f8fafc"
                      fontSize={28}
                      fontWeight="600"
                      fontFamily="Manrope, sans-serif"
                    >
                      {lm.name}
                    </text>
                  </g>
                );
              })}

              {/* Player Marker */}
              <g
                transform={`translate(${hud.playerX}, ${hud.playerZ}) rotate(${(-hud.playerHeading * 180) / Math.PI})`}
              >
                <circle r={34} fill="rgba(34,211,238,0.22)" />
                <polygon points="0,-28 20,22 0,12 -20,22" fill="#22d3ee" stroke="#ffffff" strokeWidth={4} />
              </g>
            </g>
          </svg>

          <div
            style={{
              position: 'absolute',
              bottom: 12,
              left: 14,
              fontSize: 12,
              color: '#94a3b8',
              background: 'rgba(3,5,10,0.75)',
              padding: '6px 12px',
              borderRadius: 9,
              pointerEvents: 'none',
            }}
          >
            Drag to pan • Scroll or +/- to zoom • Click any landmark to plot A* GPS route
          </div>
        </div>

        {/* Right Destination & Legend Panel */}
        <div
          className="glass-panel custom-scroll"
          style={{
            borderRadius: 18,
            padding: 18,
            display: 'flex',
            flexDirection: 'column',
            gap: 14,
          }}
        >
          {selectedLandmark && (
            <div
              style={{
                padding: 16,
                borderRadius: 14,
                background: 'rgba(34, 211, 238, 0.08)',
                border: '1px solid rgba(34, 211, 238, 0.3)',
              }}
            >
              <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.16em', color: '#22d3ee' }}>
                {selectedLandmark.category.toUpperCase()} • +{selectedLandmark.rewardVc} VC
              </div>
              <h3 className="font-display" style={{ margin: '4px 0 6px', fontSize: 17 }}>
                {selectedLandmark.name}
              </h3>
              <p style={{ margin: '0 0 12px', fontSize: 13, color: '#cbd5e1', lineHeight: 1.5 }}>
                {selectedLandmark.description}
              </p>

              {previewRoute && (
                <div style={{ fontSize: 12.5, color: '#e8d5b7', marginBottom: 12 }}>
                  A* Route Distance: <strong>{previewRoute.totalDistanceMeters.toLocaleString()} m</strong>
                </div>
              )}

              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="btn-primary"
                  onClick={() => {
                    audioManager.playUiClick(760);
                    setDestinationLandmark(selectedLandmark.id);
                    if (!runActive || selectedMode !== 'open_world') {
                      setWorldMapOpen(false);
                      startGame('open_world');
                    }
                  }}
                  style={{
                    flex: 1,
                    padding: '10px 12px',
                    borderRadius: 10,
                    fontSize: 12.5,
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 6,
                  }}
                >
                  <Navigation size={14} />
                  {activeDestinationLandmarkId === selectedLandmark.id ? 'ROUTE ACTIVE' : 'SET WAYPOINT'}
                </button>

                {activeDestinationLandmarkId && (
                  <button
                    className="btn-secondary"
                    onClick={() => {
                      audioManager.playUiClick(520);
                      setDestinationLandmark(null);
                    }}
                    style={{ padding: '10px 12px', borderRadius: 10, fontSize: 12 }}
                  >
                    CLEAR
                  </button>
                )}
              </div>
            </div>
          )}

          <div>
            <div className="font-display" style={{ fontSize: 11.5, letterSpacing: '0.16em', color: '#e8d5b7', marginBottom: 8 }}>
              WORLD DESTINATIONS ({save.discoveredLandmarks.length}/{WORLD_LANDMARKS.length} DISCOVERED)
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 7 }}>
              {WORLD_LANDMARKS.map((lm) => {
                const discovered = save.discoveredLandmarks.includes(lm.id);
                const active = selectedId === lm.id;
                return (
                  <button
                    key={lm.id}
                    onClick={() => setSelectedId(lm.id)}
                    style={{
                      padding: '9px 12px',
                      borderRadius: 10,
                      textAlign: 'left',
                      cursor: 'pointer',
                      background: active ? 'rgba(34,211,238,0.14)' : 'rgba(255,255,255,0.03)',
                      border: `1px solid ${active ? '#22d3ee' : 'rgba(255,255,255,0.08)'}`,
                      color: '#f8fafc',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: 13,
                    }}
                  >
                    <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                      <Compass size={14} color="#22d3ee" />
                      {lm.name}
                    </span>
                    {discovered && <CheckCircle2 size={15} color="#10b981" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <style>{`
        @media (max-width: 820px) {
          .ec-map-grid {
            grid-template-columns: 1fr !important;
            grid-template-rows: 1fr auto !important;
          }
        }
      `}</style>
    </div>
  );
};
