import React from 'react';
import { X, Mail, ExternalLink } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { audioManager } from '../audio/AudioManager';
import { EclariveLogo } from './site/EclariveLogo';

export const CreditsModal: React.FC = () => {
  const { creditsOpen, setCreditsOpen } = useGameStore();
  if (!creditsOpen) return null;

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 55,
        background: 'rgba(3, 5, 10, 0.86)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
      }}
    >
      <div
        className="glass-panel-aurora"
        style={{ width: '100%', maxWidth: 470, padding: 30, borderRadius: 22, position: 'relative', textAlign: 'center' }}
      >
        <button
          onClick={() => {
            audioManager.playUiClick(580);
            setCreditsOpen(false);
          }}
          style={{
            position: 'absolute',
            top: 16,
            right: 16,
            background: 'rgba(255,255,255,0.08)',
            border: 'none',
            borderRadius: 8,
            padding: 6,
            color: '#fff',
            cursor: 'pointer',
          }}
          aria-label="Close Credits"
        >
          <X size={18} />
        </button>

        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <EclariveLogo size="md" showVersion showTagline taglineText="BEYOND EVERY HORIZON." />
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: 'rgba(232, 213, 183, 0.08)',
            border: '1px solid rgba(232, 213, 183, 0.28)',
            marginBottom: 16,
          }}
        >
          <div className="font-display" style={{ fontSize: 10.5, letterSpacing: '0.2em', color: '#e8d5b7' }}>
            DEVELOPED & PUBLISHED BY
          </div>
          <div className="font-display" style={{ fontSize: 18, fontWeight: 700, marginTop: 4 }}>
            SOOBAN TALHA TECHNOLOGIES
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 14, marginTop: 10, flexWrap: 'wrap', fontSize: 12.5 }}>
            <a
              href="https://soobantalhatech.xyz"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: '#22d3ee', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <ExternalLink size={13} />
              soobantalhatech.xyz
            </a>
            <a
              href="mailto:soobantalhatechnologies@gmail.com"
              style={{ color: '#bae6fd', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 5 }}
            >
              <Mail size={13} />
              soobantalhatechnologies@gmail.com
            </a>
          </div>
        </div>

        <p style={{ fontSize: 13, color: '#AEB7C5', lineHeight: 1.6, margin: '0 0 12px' }}>
          Powered by a Three.js PBR driving universe featuring 19 sculpted cars and motorcycles, an architectural 3D showroom, curved highway splines across 10 environments, 25 progressive career levels, and multi-profile Web Audio synthesis.
        </p>

        <div className="font-display" style={{ fontSize: 11, color: '#64748b', letterSpacing: '0.16em' }}>
          ÉCLARIVE VERSION 1.0 • ALL RECORDS SAVED LOCALLY
        </div>
      </div>
    </div>
  );
};
