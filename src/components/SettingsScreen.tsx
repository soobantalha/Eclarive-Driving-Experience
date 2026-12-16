import React, { useState } from 'react';
import { ArrowLeft, Shield, Trash2, User } from 'lucide-react';
import { useGameStore } from '../state/useGameStore';
import { GraphicsQuality, TrafficDensity } from '../types/game';
import { audioManager } from '../audio/AudioManager';
import { useTranslation } from '../i18n/useTranslation';
import { LANGUAGE_LABELS, LanguageCode } from '../i18n/translations';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';

export const SettingsScreen: React.FC = () => {
  const {
    save,
    updateSettings,
    updateDriverName,
    setAnalyticsConsent,
    resetProgress,
    setScreen,
    runActive,
  } = useGameStore();
  const { t, lang, setLang } = useTranslation();
  const s = save.settings;
  const [confirmReset, setConfirmReset] = useState(false);
  const [nameDraft, setNameDraft] = useState(save.profile.driverName || '');
  const [nameSavedMsg, setNameSavedMsg] = useState<string | null>(null);
  const [deleteMsg, setDeleteMsg] = useState<string | null>(null);

  const click = (fn: () => void) => {
    audioManager.playUiClick(650);
    fn();
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        background: 'rgba(6, 9, 15, 0.9)',
        backdropFilter: 'blur(14px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(16px, 3vw, 32px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
        <button
          className="btn-secondary"
          onClick={() => click(() => setScreen(runActive ? 'playing' : 'menu'))}
          style={{ padding: '10px 16px', borderRadius: 10, display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <ArrowLeft size={18} />
          {t.game.back}
        </button>

        <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
          {t.game.settings}
        </h2>

        <div style={{ width: 88 }} />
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
        {/* Driving & Controls */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#22d3ee' }}>
            DRIVING & CONTROLS
          </h3>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>{t.game.languageLabel}</label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                background: '#0d1422',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                <option key={code} value={code}>
                  {LANGUAGE_LABELS[code]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span>Steering Sensitivity</span>
              <strong style={{ color: '#00e5ff' }}>{s.steeringSensitivity.toFixed(2)}x</strong>
            </div>
            <input
              type="range"
              min={0.5}
              max={2.0}
              step={0.05}
              value={s.steeringSensitivity}
              onChange={(e) => updateSettings({ steeringSensitivity: parseFloat(e.target.value) })}
              className="vx-slider"
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Traffic Density</label>
            <select
              value={s.trafficDensity}
              onChange={(e) => updateSettings({ trafficDensity: e.target.value as TrafficDensity })}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                background: '#0d1422',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              <option value="low">Low (Open Highway)</option>
              <option value="medium">Medium (Balanced)</option>
              <option value="high">High (Dense Rush)</option>
              <option value="extreme">Extreme (Expert Weaving)</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Mobile Touch Controls</label>
            <select
              value={s.touchControls}
              onChange={(e) =>
                updateSettings({ touchControls: e.target.value as 'auto' | 'on' | 'off' })
              }
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                background: '#0d1422',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              <option value="auto">Auto-Detect Touch Device</option>
              <option value="on">Always Show Touch Pad</option>
              <option value="off">Off (Keyboard Only)</option>
            </select>
          </div>

          <div className="game-hud-pod" style={{ padding: '10px 12px', borderRadius: 4, borderColor: 'rgba(140,228,236,0.22)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#D4BC91' }}>
                Mobile Steering Interface
              </span>
              <span style={{ fontSize: 10, color: '#8CE4EC', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
                {(s.mobileControlMode ?? (s.tiltSteering ? 'tilt' : 'wheel')).toUpperCase()}
              </span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
              {([
                { id: 'wheel', label: 'Steering Wheel' },
                { id: 'arrows', label: 'Split Arrows' },
                { id: 'tilt', label: 'Gyro Tilt' },
              ] as const).map((mode) => {
                const active = (s.mobileControlMode ?? (s.tiltSteering ? 'tilt' : 'wheel')) === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() =>
                      updateSettings({
                        mobileControlMode: mode.id,
                        tiltSteering: mode.id === 'tilt',
                      })
                    }
                    className={`game-skew-btn ${active ? 'game-skew-btn-gold' : ''}`}
                    style={{
                      padding: '8px 6px',
                      fontSize: 11,
                      fontWeight: 800,
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      cursor: 'pointer',
                      border: active ? '1px solid #D4BC91' : '1px solid rgba(174,183,197,0.22)',
                      background: active ? undefined : 'rgba(17,21,29,0.85)',
                      color: active ? '#080A0F' : '#F4F3EF',
                    }}
                  >
                    <span>{mode.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <span>Tilt Steering (Mobile Gyroscope)</span>
            <input
              type="checkbox"
              checked={s.tiltSteering}
              onChange={(e) =>
                updateSettings({
                  tiltSteering: e.target.checked,
                  mobileControlMode: e.target.checked ? 'tilt' : (s.mobileControlMode === 'tilt' ? 'wheel' : s.mobileControlMode),
                })
              }
            />
          </label>
        </div>

        {/* Graphics & Performance */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00e5ff' }}>
            GRAPHICS & PERFORMANCE
          </h3>

          <div>
            <label style={{ display: 'block', fontSize: 13, marginBottom: 6 }}>Graphics Quality</label>
            <select
              value={s.graphicsQuality}
              onChange={(e) => updateSettings({ graphicsQuality: e.target.value as GraphicsQuality })}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 8,
                background: '#0d1422',
                color: '#fff',
                border: '1px solid rgba(255,255,255,0.18)',
              }}
            >
              <option value="low">Low (Max Battery / Mobile FPS)</option>
              <option value="medium">Medium</option>
              <option value="high">High (Recommended)</option>
              <option value="ultra">Ultra (Max Resolution Scale)</option>
            </select>
          </div>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <span>Dynamic Shadows</span>
            <input
              type="checkbox"
              checked={s.shadowsEnabled}
              onChange={(e) => updateSettings({ shadowsEnabled: e.target.checked })}
            />
          </label>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <span>High-Speed Radial Lines</span>
            <input
              type="checkbox"
              checked={s.speedLines}
              onChange={(e) => updateSettings({ speedLines: e.target.checked })}
            />
          </label>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <span>Show FPS Counter</span>
            <input
              type="checkbox"
              checked={s.showFps}
              onChange={(e) => updateSettings({ showFps: e.target.checked })}
            />
          </label>
        </div>

        {/* Audio */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00e5ff' }}>
            AUDIO MIXER
          </h3>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer' }}>
            <span>Mute All Audio</span>
            <input
              type="checkbox"
              checked={s.muted}
              onChange={(e) => updateSettings({ muted: e.target.checked })}
            />
          </label>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span>Master Volume</span>
              <strong>{Math.round(s.masterVolume * 100)}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.masterVolume}
              onChange={(e) => updateSettings({ masterVolume: parseFloat(e.target.value) })}
              className="vx-slider"
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span>Music Volume</span>
              <strong>{Math.round(s.musicVolume * 100)}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.musicVolume}
              onChange={(e) => updateSettings({ musicVolume: parseFloat(e.target.value) })}
              className="vx-slider"
              style={{ width: '100%' }}
            />
          </div>

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 6 }}>
              <span>SFX & Engine Volume</span>
              <strong>{Math.round(s.sfxVolume * 100)}%</strong>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={s.sfxVolume}
              onChange={(e) => updateSettings({ sfxVolume: parseFloat(e.target.value) })}
              className="vx-slider"
              style={{ width: '100%' }}
            />
          </div>
        </div>

        {/* Driver Profile & Privacy Analytics */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#22d3ee', display: 'flex', alignItems: 'center', gap: 7 }}>
            <User size={16} />
            DRIVER NAME & PRIVACY
          </h3>

          <div>
            <label htmlFor="settings-driver-name" style={{ display: 'block', fontSize: 12.5, color: '#cbd5e1', marginBottom: 6 }}>
              Display Name (Nickname, max 24 chars)
            </label>
            <div style={{ display: 'flex', gap: 8 }}>
              <input
                id="settings-driver-name"
                type="text"
                maxLength={24}
                value={nameDraft}
                onChange={(e) => {
                  setNameDraft(e.target.value);
                  setNameSavedMsg(null);
                }}
                style={{
                  flex: 1,
                  padding: '8px 11px',
                  borderRadius: 8,
                  background: '#0d1422',
                  color: '#fff',
                  border: '1px solid rgba(255,255,255,0.18)',
                  fontSize: 13.5,
                }}
              />
              <button
                className="btn-primary"
                onClick={() => {
                  const clean = sanitizeDisplayName(nameDraft);
                  if (!clean) {
                    setNameSavedMsg('Enter a valid non-empty name.');
                    return;
                  }
                  updateDriverName(clean);
                  setNameDraft(clean);
                  setNameSavedMsg('Driver name updated.');
                  if (save.profile.analyticsConsent === 'accepted') {
                    analyticsClient.onConsentGranted();
                  }
                }}
                style={{ padding: '8px 12px', borderRadius: 8, fontSize: 12 }}
              >
                SAVE
              </button>
            </div>
            {nameSavedMsg && <div style={{ fontSize: 12, color: '#22d3ee', marginTop: 5 }}>{nameSavedMsg}</div>}
          </div>

          <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, cursor: 'pointer', gap: 10 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Shield size={14} color="#22d3ee" />
              Share Gameplay Analytics with Sooban Talha Technologies
            </span>
            <input
              type="checkbox"
              checked={save.profile.analyticsConsent === 'accepted'}
              onChange={(e) => {
                const next = e.target.checked ? 'accepted' : 'declined';
                setAnalyticsConsent(next);
                if (next === 'accepted') {
                  analyticsClient.onConsentGranted();
                } else {
                  analyticsClient.onConsentWithdrawn();
                }
              }}
            />
          </label>

          <button
            className="btn-secondary"
            onClick={async () => {
              setAnalyticsConsent('declined');
              const ok = await analyticsClient.requestDataDeletion();
              setDeleteMsg(
                ok
                  ? 'Analytics disabled and deletion request forwarded.'
                  : 'Analytics disabled locally. (Server deletion unavailable offline or unconfigured.)'
              );
            }}
            style={{
              padding: '9px 12px',
              borderRadius: 9,
              fontSize: 12,
              color: '#e8d5b7',
              borderColor: 'rgba(232,213,183,0.3)',
            }}
          >
            DISABLE & REQUEST ANALYTICS DATA DELETION
          </button>
          {deleteMsg && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{deleteMsg}</div>}
        </div>

        {/* Save Data */}
        <div className="glass-panel" style={{ padding: 18, borderRadius: 14, display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#ff6a00' }}>
            SAVE DATA
          </h3>
          <p style={{ margin: 0, fontSize: 13, color: '#8ea0bc', lineHeight: 1.5 }}>
            All cars, upgrades, currency, and personal records are stored locally in your browser without requiring any account or login.
          </p>

          {!confirmReset ? (
            <button
              className="btn-secondary"
              onClick={() => setConfirmReset(true)}
              style={{
                padding: '10px 14px',
                borderRadius: 9,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                color: '#ff6680',
                borderColor: 'rgba(255,51,85,0.35)',
              }}
            >
              <Trash2 size={16} />
              RESET LOCAL PROGRESS
            </button>
          ) : (
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                className="btn-champagne"
                onClick={() => {
                  resetProgress();
                  setConfirmReset(false);
                }}
                style={{ flex: 1, padding: '10px', borderRadius: 8, fontSize: 12 }}
              >
                CONFIRM WIPE
              </button>
              <button
                className="btn-secondary"
                onClick={() => setConfirmReset(false)}
                style={{ flex: 1, padding: '10px', borderRadius: 8, fontSize: 12 }}
              >
                CANCEL
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
