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
  const [error, setError] = useState<string | null>(null);

  const [share,setShare] = useState(false);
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
    setDriverEntry(cleaned, share ? 'accepted' : 'declined');
    if(!share) return;
    analyticsClient.onConsentGranted();
    analyticsClient.trackEvent('visitor_started_game');
  };

  return (
    <div className="e11-screen e11-screen--modal" style={{ zIndex: 70 }} role="dialog" aria-modal="true" aria-label="Driver sign in">
      <div className="e11-panel e11-panel--accent e11-panel--cut e11-modal e11-modal--sm">
        <div style={{ marginBottom: 18 }}>
          <EclariveLogo size="md" showVersion />
        </div>

        <div className="e11-kicker" style={{ marginBottom: 6 }}>
          DRIVER PROFILE
        </div>
        <h1 className="e11-title" style={{ fontSize: 'clamp(28px, 4.4vw, 38px)', marginBottom: 8 }}>
          WHAT SHOULD WE CALL YOU?
        </h1>

        <p style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--e11-mute)', margin: '0 0 20px' }}>
          Enter your driver callsign to launch straight into the cockpit. No email, password or account is needed.
        </p>

        <div style={{ marginBottom: 18 }}>
          <label
            htmlFor="driver-name-input"
            className="e11-display"
            style={{ display: 'block', fontSize: 11, letterSpacing: '0.2em', color: 'var(--e11-ice)', marginBottom: 8 }}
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
            className="e11-field-input"
            style={{
              padding: '13px 15px',
              fontSize: 16,
              borderColor: error ? 'var(--e11-red)' : 'rgba(111, 227, 238, 0.4)',
              fontFamily: 'var(--e11-display)',
              letterSpacing: '0.06em',
            }}
          />
          {error && (
            <div role="alert" style={{ marginTop: 8, fontSize: 12.5, color: '#ff9aa4' }}>
              {error}
            </div>
          )}
        </div>

        <label style={{display:"block",fontSize:13,marginBottom:16}}><input type="checkbox" checked={share} onChange={e=>setShare(e.target.checked)} /> Share my callsign, device details and gameplay analytics (optional)</label>
        <button type="button" className="e11-btn e11-btn--primary e11-btn--lg" onClick={handleEnter} style={{ width: '100%' }}>
          <Play size={17} fill="#0a0c0f" />
          ENTER THE COCKPIT
        </button>

        <p style={{ fontSize: 11, color: 'var(--e11-dim)', margin: '12px 0 0', textAlign: 'center', lineHeight: 1.45 }}>
          Change your analytics preference in Settings at any time.
        </p>
      </div>
    </div>
  );
};
