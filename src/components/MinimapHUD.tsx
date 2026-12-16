import React from 'react';
import { MapPin } from 'lucide-react';
import { WORLD_LANDMARKS } from '../data/worldMap';
import { roadGraph } from '../engine/openworld/RoadGraphRuntime';
import { useGameStore } from '../state/useGameStore';

interface MinimapHUDProps {
  onOpenMap: () => void;
}

export const MinimapHUD: React.FC<MinimapHUDProps> = ({ onOpenMap }) => {
  const hud = useGameStore((s) => s.hud);
  if (!hud.isOpenWorld) return null;

  const size = 152;
  const half = size / 2;
  const scale = 0.23; // 152px covers ~660m diameter around player

  // Transform world (wx, wz) relative to player & rotated so player heading faces UP
  const cos = Math.cos(-hud.playerHeading);
  const sin = Math.sin(-hud.playerHeading);

  const toMini = (wx: number, wz: number) => {
    const dx = wx - hud.playerX;
    const dz = wz - hud.playerZ;
    const rx = dx * cos - dz * sin;
    const rz = dx * sin + dz * cos;
    return {
      x: half + rx * scale,
      y: half + rz * scale,
    };
  };

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'flex-start',
        gap: 6,
        pointerEvents: 'auto',
      }}
    >
      <div
        onClick={onOpenMap}
        title="Open World Map (M)"
        className="glass-panel-aurora"
        style={{
          width: size,
          height: size,
          borderRadius: 20,
          overflow: 'hidden',
          position: 'relative',
          cursor: 'pointer',
          background: 'rgba(5, 9, 22, 0.86)',
        }}
      >
        <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {/* Nearby Curved Roads */}
          {roadGraph.compiledEdges.map((ce) => {
            const pts = ce.samples
              .filter((_, idx) => idx % 3 === 0 || idx === ce.samples.length - 1)
              .map((s) => {
                const p = toMini(s.x, s.z);
                return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
              })
              .join(' ');
            return (
              <polyline
                key={ce.edge.id}
                points={pts}
                fill="none"
                stroke="rgba(148, 163, 184, 0.42)"
                strokeWidth={Math.max(2, ce.edge.width * scale * 0.85)}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            );
          })}

          {/* A* GPS Route Line */}
          {hud.gpsRoutePoints.length > 1 && (
            <polyline
              points={hud.gpsRoutePoints
                .map((pt) => {
                  const p = toMini(pt.x, pt.z);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(' ')}
              fill="none"
              stroke="#22d3ee"
              strokeWidth={3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {/* Landmark Pins */}
          {WORLD_LANDMARKS.map((lm) => {
            const p = toMini(lm.x, lm.z);
            const isDest = hud.activeDestination?.id === lm.id;
            if (p.x < -12 || p.x > size + 12 || p.y < -12 || p.y > size + 12) return null;
            return (
              <circle
                key={lm.id}
                cx={p.x}
                cy={p.y}
                r={isDest ? 5 : 3}
                fill={isDest ? '#22d3ee' : '#e8d5b7'}
                stroke="#03050a"
                strokeWidth={1.2}
              />
            );
          })}

          {/* Player Directional Arrow (Always centered facing UP) */}
          <polygon
            points={`${half},${half - 8} ${half + 6},${half + 6} ${half},${half + 3} ${half - 6},${half + 6}`}
            fill="#f8fafc"
            stroke="#22d3ee"
            strokeWidth={1.5}
          />
        </svg>

        <div
          className="font-display"
          style={{
            position: 'absolute',
            bottom: 5,
            right: 8,
            fontSize: 9.5,
            color: '#22d3ee',
            letterSpacing: '0.12em',
            background: 'rgba(3,5,10,0.75)',
            padding: '2px 6px',
            borderRadius: 6,
          }}
        >
          MAP (M)
        </div>
      </div>

      {/* Road & Active Destination Pill */}
      <div
        className="glass-panel"
        style={{
          padding: '6px 11px',
          borderRadius: 10,
          maxWidth: 210,
          fontSize: 11.5,
        }}
      >
        <div className="font-display" style={{ color: '#f8fafc', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {hud.roadName}
        </div>
        {hud.activeDestination && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: '#22d3ee', marginTop: 2 }}>
            <MapPin size={11} />
            <span style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {hud.activeDestination.name} ({hud.activeDestination.distanceMeters}m)
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
