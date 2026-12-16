import React, { useEffect, useRef, useState } from 'react';
import { GameEngine } from '../engine/GameEngine';
import { AlertTriangle } from 'lucide-react';

interface GameCanvasProps {
  onEngineReady: (engine: GameEngine) => void;
}

export const GameCanvas: React.FC<GameCanvasProps> = ({ onEngineReady }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [webglError, setWebglError] = useState<string | null>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    try {
      const testCanvas = document.createElement('canvas');
      const gl =
        testCanvas.getContext('webgl2') ||
        testCanvas.getContext('webgl') ||
        testCanvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglError(
          'WebGL hardware acceleration is unavailable in this browser. Please enable WebGL or try a modern desktop/mobile browser.'
        );
        return;
      }

      const engine = new GameEngine(el);
      onEngineReady(engine);

      return () => {
        engine.dispose();
      };
    } catch (err) {
      setWebglError(
        err instanceof Error ? err.message : 'Unable to initialize 3D WebGL renderer.'
      );
    }
  }, [onEngineReady]);

  if (webglError) {
    return (
      <div
        style={{
          position: 'fixed',
          inset: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'radial-gradient(circle at center, #111827, #05070c)',
          padding: 24,
          zIndex: 1,
        }}
      >
        <div
          className="glass-panel"
          style={{ maxWidth: 460, padding: 28, borderRadius: 16, textAlign: 'center' }}
        >
          <AlertTriangle size={42} color="#ff6a00" style={{ margin: '0 auto 12px' }} />
          <h2 className="font-display" style={{ margin: '0 0 8px', fontSize: 20 }}>
            3D GRAPHICS UNAVAILABLE
          </h2>
          <p style={{ color: '#9fb0c8', fontSize: 14, lineHeight: 1.5 }}>{webglError}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        inset: 0,
        width: '100%',
        height: '100%',
        zIndex: 0,
      }}
    />
  );
};
