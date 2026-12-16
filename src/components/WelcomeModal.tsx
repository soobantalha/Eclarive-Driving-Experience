import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';
import { audioManager } from '../audio/AudioManager';
import { useGameStore } from '../state/useGameStore';
import { EclariveLogo } from './site/EclariveLogo';

export const WelcomeModal: React.FC = () => {
  const { save, setDriverEntry } = useGameStore();
  const [nameInput, setNameInput] = useState(save.profile.driverName || '');
  const [error, setError] = useState<string | null>(null);

  const needsEntry = !save.profile.driverName.trim();
  if (!needsEntry) return null;

  const handleEnter = () => {
    audioManager.unlock();
    const cleaned = sanitizeDisplayName(nameInput);
    if (!cleaned) {
      setError('Please enter your driver name (up to 24 characters).');
      return;
    }
    audioManager.playUiClick(760);
    audioManager.startMusic();
    // Directly enter the game without showing any secondary analytics screen
    setDriverEntry(cleaned, 'declined');
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background:
          'radial-gradient(circle at 28% 22%, rgba(99,135,255,0.18), transparent 55%), radial-gradient(circle at 75% 78%, rgba(212,188,145,0.14), transparent 55%), rgba(8,10,15,0.92)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="game-chamfer game-carbon-pattern"
        style={{
          width: '100%',
          maxWidth: 460,
          padding: 'clamp(26px, 4.5vw, 38px)',
          background: 'linear-gradient(155deg, rgba(22, 27, 38, 0.96), rgba(8, 10, 15, 0.98))',
          border: '1px solid rgba(212, 188, 145, 0.36)',
          boxShadow: '0 32px 80px rgba(0, 0, 0, 0.75), 0 0 45px rgba(99, 135, 255, 0.14)',
        }}
      >
        <div style={{ marginBottom: 20 }}>
          <EclariveLogo size="md" showVersion />
        </div>

        <h1 className="font-display ec-champagne-text" style={{ fontSize: 'clamp(24px, 4vw, 31px)', margin: '0 0 8px' }}>
          What should we call you?
        </h1>

        <p style={{ fontSize: 13.5, lineHeight: 1.55, color: '#AEB7C5', margin: '0 0 20px' }}>
          Enter your driver callsign to launch straight into the cockpit.
        </p>

        <div style={{ marginBottom: 20 }}>
          <label
            htmlFor="driver-name-input"
            className="font-display"
            style={{ display: 'block', fontSize: 10.5, letterSpacing: '0.2em', color: '#D4BC91', marginBottom: 8 }}
          >
            DRIVER CALLSIGN
          </label>
          <input
            id="driver-name-input"
            type="text"
            maxLength={24}
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') handleEnter();
            }}
            placeholder="Enter driver name..."
            autoFocus
            style={{
              width: '100%',
              padding: '13px 15px',
              background: 'rgba(8, 10, 15, 0.94)',
              border: `1px solid ${error ? '#E54865' : 'rgba(140, 228, 236, 0.38)'}`,
              color: '#F4F3EF',
              fontSize: 15.5,
              outline: 'none',
            }}
          />
          {error && (
            <div role="alert" style={{ marginTop: 8, fontSize: 12.5, color: '#fda4af' }}>
              {error}
            </div>
          )}
        </div>

        <button
          type="button"
          className="game-skew-btn-gold"
          onClick={handleEnter}
          style={{
            width: '100%',
            padding: '15px 22px',
            fontSize: 15,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <Play size={16} fill="#080A0F" />
          ENTER THE EXPERIENCE
        </button>
      </div>
    </div>
  );
};
