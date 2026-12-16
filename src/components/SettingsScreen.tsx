import React, { useState } from 'react';
import { ArrowLeft, Gamepad2, Gauge, Monitor, Shield, Trash2, User, Volume2 } from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';
import { audioManager } from '../audio/AudioManager';
import { LANGUAGE_LABELS, LanguageCode } from '../i18n/translations';
import { useTranslation } from '../i18n/useTranslation';
import { useGameStore } from '../state/useGameStore';
import { GraphicsQuality, TrafficDensity } from '../types/game';

interface ConsoleSwitchProps {
  label: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ConsoleSwitch: React.FC<ConsoleSwitchProps> = ({ label, checked, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, gap: 10 }}>
    <span style={{ color: '#C8D0DC' }}>{label}</span>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => {
        audioManager.playUiClick(checked ? 580 : 740);
        onChange(!checked);
      }}
      className={`aaa-switch ${checked ? 'is-on' : ''}`}
      aria-label={label}
    >
      <span className="aaa-switch-thumb" />
    </button>
  </div>
);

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

  const activeControlMode = s.mobileControlMode ?? (s.tiltSteering ? 'tilt' : 'wheel');
  const activeHudTheme = s.hudTheme ?? 'neon';

  return (
    <div
      className="safe-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        background: 'rgba(6, 9, 17, 0.94)',
        backdropFilter: 'blur(18px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(14px, 3vw, 28px)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <button
          className="aaa-btn-cyan"
          onClick={() => click(() => setScreen(runActive ? 'playing' : 'menu'))}
          style={{ padding: '10px 18px', display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}
        >
          <ArrowLeft size={16} />
          {t.game.back}
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display" style={{ fontSize: 10, letterSpacing: '0.22em', color: '#FF2A6D' }}>
            SYSTEM CONFIGURATION
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(18px, 3vw, 26px)' }}>
            {t.game.settings}
          </h2>
        </div>

        <div style={{ width: 92 }} />
      </div>

      <div
        className="custom-scroll"
        style={{
          flex: 1,
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
          gap: 14,
          alignContent: 'start',
        }}
      >
        {/* Driving, Mobile Controls & HUD Style */}
        <div className="aaa-frame" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Gamepad2 size={16} />
            CONTROLS & TELEMETRY HUD
          </h3>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>{t.game.languageLabel}</label>
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              style={{
                width: '100%',
                padding: '9px 12px',
                background: '#080C16',
                color: '#fff',
                border: '1px solid rgba(140,228,236,0.28)',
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span>Steering Sensitivity</span>
              <strong style={{ color: '#00E5FF' }}>{s.steeringSensitivity.toFixed(2)}x</strong>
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
            <label style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>Traffic Density</label>
            <select
              value={s.trafficDensity}
              onChange={(e) => updateSettings({ trafficDensity: e.target.value as TrafficDensity })}
              style={{
                width: '100%',
                padding: '9px 12px',
                background: '#080C16',
                color: '#fff',
                border: '1px solid rgba(140,228,236,0.28)',
              }}
            >
              <option value="low">Low (Open Highway)</option>
              <option value="medium">Medium (Balanced)</option>
              <option value="high">High (Dense Rush)</option>
              <option value="extreme">Extreme (Expert Weaving)</option>
            </select>
          </div>

          {/* 3-Style HUD Selector */}
          <div className="aaa-frame" style={{ padding: '10px 12px', borderColor: 'rgba(255,42,109,0.28)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#F59E0B', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <Gauge size={13} /> INSTRUMENT HUD STYLE
              </span>
              <span style={{ fontSize: 10, color: '#00E5FF' }}>{activeHudTheme.toUpperCase()}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              {([
                { id: 'neon', label: 'Arcade Neon' },
                { id: 'sim', label: 'Modern Sim' },
                { id: 'sport', label: 'Digital Sport' },
              ] as const).map((th) => {
                const active = activeHudTheme === th.id;
                return (
                  <button
                    key={th.id}
                    type="button"
                    onClick={() => updateSettings({ hudTheme: th.id })}
                    className={active ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                    style={{ padding: '8px 5px', fontSize: 10.5 }}
                  >
                    {th.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Mobile Touch Mode Selector */}
          <div className="aaa-frame" style={{ padding: '10px 12px', borderColor: 'rgba(140,228,236,0.24)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
              <span style={{ fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', color: '#D4BC91' }}>
                MOBILE STEERING INTERFACE
              </span>
              <span style={{ fontSize: 10, color: '#8CE4EC' }}>{activeControlMode.toUpperCase()}</span>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7 }}>
              {([
                { id: 'wheel', label: 'Steering Wheel' },
                { id: 'arrows', label: 'Split Arrows' },
                { id: 'tilt', label: 'Gyro Tilt' },
              ] as const).map((mode) => {
                const active = activeControlMode === mode.id;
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
                    className={active ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                    style={{ padding: '8px 5px', fontSize: 10.5 }}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>Mobile Touch Pad Visibility</label>
            <select
              value={s.touchControls}
              onChange={(e) =>
                updateSettings({ touchControls: e.target.value as 'auto' | 'on' | 'off' })
              }
              style={{
                width: '100%',
                padding: '9px 12px',
                background: '#080C16',
                color: '#fff',
                border: '1px solid rgba(140,228,236,0.28)',
              }}
            >
              <option value="auto">Auto-Detect Touch Device</option>
              <option value="on">Always Show Touch Pad</option>
              <option value="off">Off (Keyboard Only)</option>
            </select>
          </div>
        </div>

        {/* Graphics & Performance */}
        <div className="aaa-frame" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 16 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Monitor size={16} />
            GRAPHICS & RENDERING
          </h3>

          <div>
            <label style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>Graphics Quality</label>
            <select
              value={s.graphicsQuality}
              onChange={(e) => updateSettings({ graphicsQuality: e.target.value as GraphicsQuality })}
              style={{
                width: '100%',
                padding: '9px 12px',
                background: '#080C16',
                color: '#fff',
                border: '1px solid rgba(140,228,236,0.28)',
              }}
            >
              <option value="low">Low (Max Battery / Mobile FPS)</option>
              <option value="medium">Medium</option>
              <option value="high">High (Recommended)</option>
              <option value="ultra">Ultra (Max Resolution Scale)</option>
            </select>
          </div>

          <ConsoleSwitch
            label="Dynamic Shadows"
            checked={s.shadowsEnabled}
            onChange={(val) => updateSettings({ shadowsEnabled: val })}
          />
          <ConsoleSwitch
            label="High-Speed Radial Lines"
            checked={s.speedLines}
            onChange={(val) => updateSettings({ speedLines: val })}
          />
          <ConsoleSwitch
            label="Show FPS Counter"
            checked={s.showFps}
            onChange={(val) => updateSettings({ showFps: val })}
          />
          <ConsoleSwitch
            label="Gyroscope Tilt Steering"
            checked={s.tiltSteering}
            onChange={(val) =>
              updateSettings({
                tiltSteering: val,
                mobileControlMode: val ? 'tilt' : (s.mobileControlMode === 'tilt' ? 'wheel' : s.mobileControlMode),
              })
            }
          />
        </div>

        {/* Audio */}
        <div className="aaa-frame" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 15 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: '#00E5FF', display: 'flex', alignItems: 'center', gap: 7 }}>
            <Volume2 size={16} />
            AUDIO MIXER
          </h3>

          <ConsoleSwitch
            label="Mute All Audio"
            checked={s.muted}
            onChange={(val) => updateSettings({ muted: val })}
          />

          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span>Master Volume</span>
              <strong style={{ color: '#D4BC91' }}>{Math.round(s.masterVolume * 100)}%</strong>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span>Music Volume</span>
              <strong style={{ color: '#D4BC91' }}>{Math.round(s.musicVolume * 100)}%</strong>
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
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
              <span>SFX & Engine Acoustics</span>
              <strong style={{ color: '#D4BC91' }}>{Math.round(s.sfxVolume * 100)}%</strong>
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

        {/* Driver Profile & Save Data */}
        <div className="aaa-frame" style={{ padding: 18, display: 'flex', flexDirection: 'column', gap: 14 }}>
          <h3 className="font-display" style={{ margin: 0, fontSize: 14, color: '#F59E0B', display: 'flex', alignItems: 'center', gap: 7 }}>
            <User size={16} />
            DRIVER CALLSIGN & DATA
          </h3>

          <div>
            <label htmlFor="settings-driver-name" style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>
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
                  background: '#080C16',
                  color: '#fff',
                  border: '1px solid rgba(140,228,236,0.28)',
                  fontSize: 13.5,
                }}
              />
              <button
                className="aaa-btn-crimson"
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
                style={{ padding: '8px 14px', fontSize: 12 }}
              >
                SAVE
              </button>
            </div>
            {nameSavedMsg && <div style={{ fontSize: 12, color: '#00E5FF', marginTop: 5 }}>{nameSavedMsg}</div>}
          </div>

          <ConsoleSwitch
            label="Share Gameplay Analytics (Optional)"
            checked={save.profile.analyticsConsent === 'accepted'}
            onChange={(val) => {
              const next = val ? 'accepted' : 'declined';
              setAnalyticsConsent(next);
              if (next === 'accepted') {
                analyticsClient.onConsentGranted();
              } else {
                analyticsClient.onConsentWithdrawn();
              }
            }}
          />

          <button
            className="aaa-btn-cyan"
            onClick={async () => {
              setAnalyticsConsent('declined');
              const ok = await analyticsClient.requestDataDeletion();
              setDeleteMsg(
                ok
                  ? 'Analytics disabled and deletion request forwarded.'
                  : 'Analytics disabled locally. (Server deletion unavailable offline or unconfigured.)'
              );
            }}
            style={{ padding: '9px 12px', fontSize: 11, color: '#D4BC91', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            <Shield size={13} />
            DISABLE & REQUEST ANALYTICS DELETION
          </button>
          {deleteMsg && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{deleteMsg}</div>}

          <div style={{ borderTop: '1px solid rgba(174,183,197,0.14)', paddingTop: 12 }}>
            {!confirmReset ? (
              <button
                className="aaa-btn-cyan"
                onClick={() => setConfirmReset(true)}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  color: '#FF9BB8',
                  borderColor: 'rgba(255,42,109,0.45)',
                  fontSize: 11.5,
                }}
              >
                <Trash2 size={15} />
                RESET LOCAL PROGRESS
              </button>
            ) : (
              <div style={{ display: 'flex', gap: 8 }}>
                <button
                  className="aaa-btn-crimson"
                  onClick={() => {
                    resetProgress();
                    setConfirmReset(false);
                  }}
                  style={{ flex: 1, padding: 10, fontSize: 11.5 }}
                >
                  CONFIRM WIPE
                </button>
                <button
                  className="aaa-btn-cyan"
                  onClick={() => setConfirmReset(false)}
                  style={{ flex: 1, padding: 10, fontSize: 11.5 }}
                >
                  CANCEL
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
