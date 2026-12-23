import React from 'react';
import { Maximize2, Minimize2, RotateCw, X } from 'lucide-react';
import { audioManager } from '../audio/AudioManager';
import { useGameStore } from '../state/useGameStore';
import {
  exitLandscapeFullscreen,
  isDeviceLandscape,
  isOrientationLockSupported,
} from '../utils/mobileOrientation';

/**
 * Honest cross-browser orientation & fullscreen controller modal.
 * Displayed cleanly when pressing LANDSCAPE on browsers that restrict
 * screen.orientation.lock (e.g., iOS Safari) or desktop windows.
 */
export const OrientationModal: React.FC = () => {
  const { orientationModalOpen, orientationModalMessage, setOrientationModal } = useGameStore();
  if (!orientationModalOpen) return null;

  const isLand = isDeviceLandscape();
  const supportsLock = isOrientationLockSupported();

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        background: 'rgba(4, 7, 14, 0.86)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="aaa-frame-crimson game-carbon-pattern ec-modal-scroll"
        style={{
          width: '100%',
          maxWidth: 440,
          maxHeight: '90vh',
          overflowY: 'auto',
          padding: 'clamp(18px, 4vw, 28px)',
          textAlign: 'center',
        }}
      >
        <div
          style={{
            width: 52,
            height: 52,
            margin: '0 auto 12px',
            border: '1px solid rgba(0,229,255,0.45)',
            background: 'rgba(0,229,255,0.1)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#6FE3EE',
          }}
        >
          <RotateCw size={24} />
        </div>

        <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.22em', color: '#6FE3EE' }}>
          DISPLAY & ORIENTATION
        </div>
        <h3 className="font-display" style={{ margin: '6px 0 8px', fontSize: 20 }}>
          {isLand ? 'LANDSCAPE VIEW ACTIVE' : 'ROTATE TO LANDSCAPE'}
        </h3>

        <p style={{ fontSize: 13, lineHeight: 1.58, color: '#C8D0DC', margin: '0 0 16px' }}>
          {orientationModalMessage ||
            (supportsLock
              ? 'Fullscreen orientation lock was declined by the browser. Rotate your device horizontally for full-width racing.'
              : 'Your browser (such as iOS Safari) does not permit forced JavaScript screen rotation. Turn your device sideways with Portrait Lock disabled for full-width landscape play.')}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button
            className="aaa-btn-crimson"
            onClick={() => {
              audioManager.playUiClick(700);
              setOrientationModal(false, null);
            }}
            style={{ padding: '11px 18px', fontSize: 13, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
          >
            <Maximize2 size={14} />
            {isLand ? 'CONTINUE DRIVING »' : 'CONTINUE IN PORTRAIT »'}
          </button>

          {typeof document !== 'undefined' && document.fullscreenElement && (
            <button
              className="aaa-btn-cyan"
              onClick={async () => {
                audioManager.playUiClick(620);
                await exitLandscapeFullscreen();
                setOrientationModal(false, null);
              }}
              style={{ padding: '10px 16px', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
            >
              <Minimize2 size={14} />
              EXIT FULLSCREEN / RETURN
            </button>
          )}

          <button
            className="aaa-btn-cyan"
            onClick={() => {
              audioManager.playUiClick(600);
              setOrientationModal(false, null);
            }}
            style={{ padding: '9px 16px', fontSize: 12, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <X size={14} />
            CLOSE
          </button>
        </div>
      </div>
    </div>
  );
};
