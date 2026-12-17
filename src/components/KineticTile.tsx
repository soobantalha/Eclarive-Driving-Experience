import React, { useRef, useState } from 'react';

interface KineticTileProps {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  style?: React.CSSProperties;
  accentColor?: string;
  tiltMax?: number;
}

/**
 * Interactive 8D cursor-reactive perspective tile with live specular spotlight
 * follow and spring-loaded hover physics.
 */
export const KineticTile: React.FC<KineticTileProps> = ({
  children,
  onClick,
  className = '',
  style,
  accentColor = 'rgba(212, 188, 145, 0.28)',
  tiltMax = 5,
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50, hovered: false });

  const handleMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || !ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const px = (e.clientX - rect.left) / Math.max(1, rect.width);
    const py = (e.clientY - rect.top) / Math.max(1, rect.height);
    setTilt({
      rx: (0.5 - py) * tiltMax * 2,
      ry: (px - 0.5) * tiltMax * 2,
      gx: px * 100,
      gy: py * 100,
      hovered: true,
    });
  };

  const reset = () => setTilt((t) => ({ ...t, rx: 0, ry: 0, hovered: false }));

  return (
    <div
      ref={ref}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={reset}
      className={`aaa-frame ${className}`}
      style={{
        position: 'relative',
        overflow: 'hidden',
        cursor: onClick ? 'pointer' : undefined,
        transform: tilt.hovered
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-3px) scale(1.01)`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px) scale(1)',
        transition: tilt.hovered
          ? 'transform 0.08s ease-out, border-color 0.2s ease, box-shadow 0.2s ease'
          : 'transform 0.42s cubic-bezier(0.22, 1, 0.36, 1), border-color 0.25s ease, box-shadow 0.25s ease',
        ...style,
      }}
    >
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          opacity: tilt.hovered ? 1 : 0,
          background: `radial-gradient(240px circle at ${tilt.gx}% ${tilt.gy}%, ${accentColor}, transparent 72%)`,
          transition: 'opacity 0.25s ease',
          zIndex: 1,
        }}
      />
      <div style={{ position: 'relative', zIndex: 2, height: '100%' }}>{children}</div>
    </div>
  );
};
