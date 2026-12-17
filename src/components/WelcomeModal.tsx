import React, { useState } from 'react';
import { Play } from 'lucide-react';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { audioManager } from '../audio/AudioManager';
import { useGameStore } from '../state/useGameStore';
import { EclariveLogo } from './site/EclariveLogo';

export const WelcomeModal: React.FC = () => {
  const { save, setDriverEntry } = useGameStore();
  const [nameInput, setNameInput] = useState(save.profile.driverName || '');
  const [shareTelemetry, setShareTelemetry] = useState(true);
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
    const consent = shareTelemetry ? 'accepted' : 'declined';
    // Directly enter the game without any secondary screen after entering driver name
    setDriverEntry(cleaned, consent);
    if (consent === 'accepted') {
      analyticsClient.onConsentGranted();
      analyticsClient.trackEvent('visitor_started_game');
    }
  };

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 70,
        background:
          'radial-gradient(circle at 28% 22%, rgba(255,42,109,0.16), transparent 55%), radial-gradient(circle at 75% 78%, rgba(0,229,255,0.14), transparent 55%), rgba(6,9,17,0.92)',
        backdropFilter: 'blur(20px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="aaa-frame-crimson game-carbon-pattern"
        style={{
          width: '100%',
          maxWidth: 460,
          padding: 'clamp(26px, 4.5vw, 38px)',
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
            style={{ display: 'block', fontSize: 10.5, letterSpacing: '0.2em', color: '#00E5FF', marginBottom: 8 }}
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
              background: 'rgba(6, 9, 17, 0.94)',
              border: `1px solid ${error ? '#FF2A6D' : 'rgba(0, 229, 255, 0.42)'}`,
              color: '#F4F3EF',
              fontSize: 15.5,
              outline: 'none',
            }}
          />
          {error && (
            <div role="alert" style={{ marginTop: 8, fontSize: 12.5, color: '#FF9BB8' }}>
              {error}
            </div>
          )}
        </div>

        <label
          style={{
            display: 'flex',
            alignItems: 'flex-start',
            gap: 9,
            marginBottom: 18,
            fontSize: 11.5,
            lineHeight: 1.45,
            color: '#94A3B8',
            cursor: 'pointer',
          }}
        >
          <input
            type="checkbox"
            checked={shareTelemetry}
            onChange={(e) => setShareTelemetry(e.target.checked)}
            style={{ marginTop: 2, accentColor: '#00E5FF', cursor: 'pointer', flexShrink: 0 }}
          />
          <span>
            Share chosen driver name &amp; driving activity with Sooban Talha Technologies (optional — turn off anytime in Settings).
          </span>
        </label>

        <button
          type="button"
          className="aaa-btn-crimson"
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
          <Play size={16} fill="#ffffff" />
          ENTER THE EXPERIENCE »
        </button>
      </div>
    </div>
  );
};
