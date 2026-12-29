import React, { useState } from 'react';
import {
  ArrowLeft,
  Camera,
  Gamepad2,
  Gauge,
  Globe,
  Info,
  Maximize2,
  Monitor,
  RotateCcw,
  Shield,
  Sliders,
  Trash2,
  Volume2,
} from 'lucide-react';
import { analyticsClient } from '../analytics/AnalyticsClient';
import { sanitizeDisplayName } from '../analytics/visitorIdentity';
import { audioManager } from '../audio/AudioManager';
import { LANGUAGE_LABELS, LanguageCode } from '../i18n/translations';
import { useTranslation } from '../i18n/useTranslation';
import { useGameStore } from '../state/useGameStore';
import { CameraMode, GraphicsQuality, TrafficDensity } from '../types/game';
import { enterLandscapeFullscreen } from '../utils/mobileOrientation';

type SettingsTab = 'graphics' | 'audio' | 'controls' | 'camera' | 'gameplay' | 'general';

const TAB_ART: Record<SettingsTab, string> = {
  graphics: '/art/world-city.jpg',
  audio: '/art/mode-night.jpg',
  controls: '/art/mode-timeattack.jpg',
  camera: '/art/mode-highspeed.jpg',
  gameplay: '/art/mode-endless.jpg',
  general: '/art/mode-zen.jpg',
};

const Switch: React.FC<{
  label: string;
  desc?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}> = ({ label, desc, checked, onChange }) => (
  <div className="ev-switchrow">
    <div className="ev-switchrow__label">
      {label}
      {desc && <small>{desc}</small>}
    </div>
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => {
        audioManager.playUiClick(checked ? 580 : 740);
        onChange(!checked);
      }}
      className={`aaa-switch ${checked ? 'is-on' : ''}`}
    >
      <span className="aaa-switch-thumb" />
    </button>
  </div>
);

export const SettingsScreen: React.FC = () => {
  const {
    save,
    updateSettings,
    resetSettings,
    updateDriverName,
    setAnalyticsConsent,
    resetProgress,
    setCreditsOpen,
    setOrientationModal,
    setScreen,
    runActive,
  } = useGameStore();

  const { t, lang, setLang } = useTranslation();
  const s = save.settings;

  const [activeTab, setActiveTab] = useState<SettingsTab>('graphics');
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

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'graphics', label: 'GRAPHICS', icon: <Monitor size={14} /> },
    { id: 'audio', label: 'AUDIO', icon: <Volume2 size={14} /> },
    { id: 'controls', label: 'CONTROLS', icon: <Gamepad2 size={14} /> },
    { id: 'camera', label: 'CAMERA', icon: <Camera size={14} /> },
    { id: 'gameplay', label: 'GAMEPLAY', icon: <Gauge size={14} /> },
    { id: 'general', label: 'GENERAL', icon: <Sliders size={14} /> },
  ];
  const activeMeta = tabs.find((tb) => tb.id === activeTab)!;

  const handleLandscapeRequest = async () => {
    audioManager.playUiClick(700);
    const res = await enterLandscapeFullscreen();
    if (!res.locked && !res.fullscreen) {
      setOrientationModal(
        true,
        res.isLandscapeNow
          ? 'Landscape mode is active via device rotation; native browser orientation lock is not exposed here.'
          : 'This browser restricts JavaScript orientation locking. Turn your device sideways to enter landscape mode.'
      );
    }
  };

  const seg = <T extends string | number>(
    value: T,
    options: { v: T; label: string }[],
    onPick: (v: T) => void
  ) => (
    <div className="ev-seg">
      {options.map((o) => (
        <button
          key={String(o.v)}
          type="button"
          className={value === o.v ? 'is-on' : ''}
          onClick={() => click(() => onPick(o.v))}
        >
          {o.label}
        </button>
      ))}
    </div>
  );

  return (
    <div className="ev-shell ev-shell--settings">
      <div className="ev-garage__top">
        <button className="ev-iconbtn" onClick={() => click(() => setScreen(runActive ? 'playing' : 'menu'))} aria-label={t.game.back}>
          <ArrowLeft size={16} />
        </button>
        <div className="ev-shell__title">
          {t.game.settings}
          <small>V1.1</small>
        </div>
        <div className="ev-garage__spacer" />
        <button className="gx-btn gx-btn--fire gx-btn--sm" onClick={() => click(() => setScreen('rivals'))}>
          RIVALS
        </button>
        <button className="gx-btn gx-btn--sm" onClick={() => click(() => resetSettings())}>
          <RotateCcw size={12} /> RESET
        </button>
      </div>

      <div className="ev-body ev-body--row">
        <div className="ev-rail custom-scroll">
          {tabs.map((tb) => (
            <button
              key={tb.id}
              type="button"
              className={`ev-tab ${activeTab === tb.id ? 'is-on' : ''}`}
              onClick={() => click(() => setActiveTab(tb.id))}
            >
              {tb.icon}
              <span>{tb.label}</span>
            </button>
          ))}
        </div>

        <div className="ev-panelbox custom-scroll">
          <div className="ev-banner" style={{ minHeight: 86 }}>
            <img src={TAB_ART[activeTab]} alt="" />
            <div className="ev-banner__body">
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="ev-tag ev-tag--gold">{activeMeta.icon}</span>
                <div className="ev-banner__title" style={{ fontSize: 'clamp(16px, 2vw, 24px)', margin: 0 }}>
                  {activeMeta.label}
                </div>
              </div>
            </div>
          </div>

          <div className="ev-grid2">
            {activeTab === 'graphics' && (
              <>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>PRESET</span></div>
                  {seg<GraphicsQuality>(
                    s.graphicsQuality,
                    [
                      { v: 'low', label: 'LOW' },
                      { v: 'medium', label: 'MEDIUM' },
                      { v: 'high', label: 'HIGH' },
                      { v: 'ultra', label: 'ULTRA' },
                    ],
                    (v) => updateSettings({ graphicsQuality: v })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>RESOLUTION</span>
                    <b>{Math.round((s.resolutionScale ?? 1) * 100)}%</b>
                  </div>
                  {seg<number>(
                    s.resolutionScale ?? 1,
                    [
                      { v: 0.75, label: '75%' },
                      { v: 1, label: '100%' },
                      { v: 1.25, label: '125%' },
                    ],
                    (v) => updateSettings({ resolutionScale: v as 0.75 | 1 | 1.25 })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>FPS LIMIT</span>
                    <b>{s.fpsLimit ?? 60} FPS</b>
                  </div>
                  {seg<number>(
                    s.fpsLimit ?? 60,
                    [
                      { v: 30, label: '30' },
                      { v: 60, label: '60' },
                      { v: 120, label: '120' },
                    ],
                    (v) => updateSettings({ fpsLimit: v as 30 | 60 | 120 })
                  )}
                </div>
                <Switch label="SHADOWS" checked={s.shadowsEnabled} onChange={(val) => updateSettings({ shadowsEnabled: val })} />
                <Switch label="REFLECTIONS" checked={s.reflectionsEnabled ?? true} onChange={(val) => updateSettings({ reflectionsEnabled: val })} />
                <Switch label="NITRO LINES" checked={s.speedLines} onChange={(val) => updateSettings({ speedLines: val })} />
                <Switch label="FPS COUNTER" checked={s.showFps} onChange={(val) => updateSettings({ showFps: val })} />
              </>
            )}

            {activeTab === 'audio' && (
              <>
                <Switch label="MUTE ALL" checked={s.muted} onChange={(val) => updateSettings({ muted: val })} />
                {[
                  { key: 'masterVolume' as const, label: 'MASTER', val: s.masterVolume },
                  { key: 'engineVolume' as const, label: 'ENGINE', val: s.engineVolume ?? 0.85 },
                  { key: 'ambientVolume' as const, label: 'AMBIENCE', val: s.ambientVolume ?? 0.7 },
                  { key: 'musicVolume' as const, label: 'MUSIC', val: s.musicVolume },
                  { key: 'sfxVolume' as const, label: 'SFX', val: s.sfxVolume },
                ].map((sl) => (
                  <div key={sl.key} className="ev-setrow">
                    <div className="ev-setrow__head">
                      <span>{sl.label}</span>
                      <b>{Math.round(sl.val * 100)}%</b>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={1}
                      step={0.05}
                      value={sl.val}
                      onChange={(e) => updateSettings({ [sl.key]: parseFloat(e.target.value) })}
                      className="ev-range"
                    />
                  </div>
                ))}
              </>
            )}

            {activeTab === 'controls' && (
              <>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>SENSITIVITY</span>
                    <b>{s.steeringSensitivity.toFixed(2)}×</b>
                  </div>
                  <input
                    type="range"
                    min={0.5}
                    max={2.0}
                    step={0.05}
                    value={s.steeringSensitivity}
                    onChange={(e) => updateSettings({ steeringSensitivity: parseFloat(e.target.value) })}
                    className="ev-range"
                  />
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>MOBILE STEERING</span></div>
                  {seg<'wheel' | 'arrows' | 'tilt'>(
                    activeControlMode,
                    [
                      { v: 'wheel', label: 'WHEEL' },
                      { v: 'arrows', label: 'ARROWS' },
                      { v: 'tilt', label: 'TILT' },
                    ],
                    (v) => updateSettings({ mobileControlMode: v, tiltSteering: v === 'tilt' })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>TOUCH OVERLAY</span></div>
                  <select
                    className="ev-select"
                    value={s.touchControls}
                    onChange={(e) => updateSettings({ touchControls: e.target.value as 'auto' | 'on' | 'off' })}
                  >
                    <option value="auto">AUTO</option>
                    <option value="on">ALWAYS ON</option>
                    <option value="off">OFF</option>
                  </select>
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>CONTROL SIZE</span>
                    <b>{Math.round((s.controlScale ?? 1) * 100)}%</b>
                  </div>
                  <input
                    type="range"
                    min={0.8}
                    max={1.25}
                    step={0.05}
                    value={s.controlScale ?? 1}
                    onChange={(e) => updateSettings({ controlScale: parseFloat(e.target.value) })}
                    className="ev-range"
                  />
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>CONTROL OPACITY</span>
                    <b>{Math.round((s.controlOpacity ?? 0.92) * 100)}%</b>
                  </div>
                  <input
                    type="range"
                    min={0.45}
                    max={1.0}
                    step={0.05}
                    value={s.controlOpacity ?? 0.92}
                    onChange={(e) => updateSettings({ controlOpacity: parseFloat(e.target.value) })}
                    className="ev-range"
                  />
                </div>
                <Switch label="VIBRATION" checked={s.vibrationEnabled ?? true} onChange={(val) => updateSettings({ vibrationEnabled: val })} />
              </>
            )}

            {activeTab === 'camera' && (
              <>
                <div className="ev-setrow" style={{ gridColumn: '1 / -1' }}>
                  <div className="ev-setrow__head"><span>START CAMERA</span></div>
                  {seg<CameraMode>(
                    s.defaultCameraMode ?? 1,
                    [
                      { v: 0, label: 'COCKPIT' },
                      { v: 1, label: 'CHASE' },
                      { v: 2, label: 'CLOSE' },
                      { v: 3, label: 'HOOD' },
                      { v: 4, label: 'CINEMATIC' },
                    ],
                    (v) => updateSettings({ defaultCameraMode: v })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span>FIELD OF VIEW</span>
                    <b>{s.cameraFov ?? 64}°</b>
                  </div>
                  {seg<number>(
                    s.cameraFov ?? 64,
                    [
                      { v: 55, label: '55°' },
                      { v: 64, label: '64°' },
                      { v: 75, label: '75°' },
                      { v: 85, label: '85°' },
                    ],
                    (v) => updateSettings({ cameraFov: v as 55 | 64 | 75 | 85 })
                  )}
                </div>
                <Switch label="CAMERA SHAKE" checked={s.cameraShake ?? true} onChange={(val) => updateSettings({ cameraShake: val })} />
              </>
            )}

            {activeTab === 'gameplay' && (
              <>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>UNITS</span></div>
                  {seg<'kmh' | 'mph'>(
                    s.units ?? 'kmh',
                    [
                      { v: 'kmh', label: 'KM/H' },
                      { v: 'mph', label: 'MPH' },
                    ],
                    (v) => updateSettings({ units: v })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>HUD STYLE</span></div>
                  {seg<'neon' | 'sim' | 'sport'>(
                    activeHudTheme,
                    [
                      { v: 'neon', label: 'NEON' },
                      { v: 'sim', label: 'SIM' },
                      { v: 'sport', label: 'SPORT' },
                    ],
                    (v) => updateSettings({ hudTheme: v })
                  )}
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>TRAFFIC DENSITY</span></div>
                  <select
                    className="ev-select"
                    value={s.trafficDensity}
                    onChange={(e) => updateSettings({ trafficDensity: e.target.value as TrafficDensity })}
                  >
                    <option value="low">LOW</option>
                    <option value="medium">MEDIUM</option>
                    <option value="high">HIGH</option>
                    <option value="extreme">EXTREME</option>
                  </select>
                </div>
                <Switch label="TELEMETRY HUD" checked={s.hudVisible ?? true} onChange={(val) => updateSettings({ hudVisible: val })} />
                <Switch label="MINIMAP RADAR" checked={s.minimapVisible ?? true} onChange={(val) => updateSettings({ minimapVisible: val })} />
              </>
            )}

            {activeTab === 'general' && (
              <>
                <div className="ev-setrow">
                  <div className="ev-setrow__head">
                    <span><Globe size={12} style={{ verticalAlign: 'middle', marginRight: 4 }} />{t.game.languageLabel}</span>
                  </div>
                  <select className="ev-select" value={lang} onChange={(e) => setLang(e.target.value as LanguageCode)}>
                    {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                      <option key={code} value={code}>
                        {LANGUAGE_LABELS[code]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="ev-setrow">
                  <div className="ev-setrow__head"><span>DRIVER CALLSIGN</span></div>
                  <div style={{ display: 'flex', gap: 5 }}>
                    <input
                      id="settings-driver-name"
                      type="text"
                      maxLength={24}
                      className="ev-input"
                      value={nameDraft}
                      onChange={(e) => {
                        setNameDraft(e.target.value);
                        setNameSavedMsg(null);
                      }}
                    />
                    <button
                      type="button"
                      className="ev-btn ev-btn--gold ev-btn--sm"
                      onClick={() => {
                        const clean = sanitizeDisplayName(nameDraft);
                        if (!clean) {
                          setNameSavedMsg('Enter a valid name.');
                          return;
                        }
                        updateDriverName(clean);
                        setNameDraft(clean);
                        setNameSavedMsg('Saved.');
                        if (save.profile.analyticsConsent === 'accepted') analyticsClient.onConsentGranted();
                      }}
                    >
                      SAVE
                    </button>
                  </div>
                  {nameSavedMsg && <span style={{ fontSize: 10, color: 'var(--e11-ice)' }}>{nameSavedMsg}</span>}
                </div>
                <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
                  <button type="button" className="ev-btn ev-btn--sm" onClick={handleLandscapeRequest}>
                    <Maximize2 size={12} /> LANDSCAPE
                  </button>
                  <button type="button" className="ev-btn ev-btn--sm" onClick={() => click(() => setCreditsOpen(true))}>
                    <Info size={12} /> CREDITS
                  </button>
                  <button
                    type="button"
                    className="ev-btn ev-btn--sm"
                    onClick={async () => {
                      setAnalyticsConsent('declined');
                      const ok = await analyticsClient.requestDataDeletion();
                      setDeleteMsg(ok ? 'Analytics off. Deletion request sent.' : 'Analytics off locally.');
                    }}
                  >
                    <Shield size={12} /> ANALYTICS OFF
                  </button>
                  {!confirmReset ? (
                    <button type="button" className="ev-btn ev-btn--sm" onClick={() => setConfirmReset(true)}>
                      <Trash2 size={12} /> RESET PROGRESS
                    </button>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="ev-btn ev-btn--sm ev-btn--gold"
                        onClick={() => {
                          resetProgress();
                          setConfirmReset(false);
                        }}
                      >
                        CONFIRM WIPE
                      </button>
                      <button type="button" className="ev-btn ev-btn--sm" onClick={() => setConfirmReset(false)}>
                        CANCEL
                      </button>
                    </>
                  )}
                </div>
                <Switch
                  label="TELEMETRY SHARING"
                  desc={
                    save.profile.analyticsConsent === 'accepted'
                      ? 'ON — Callsign & gameplay stats shared with Sooban Talha Technologies'
                      : 'OFF — Private play (no data transmitted)'
                  }
                  checked={save.profile.analyticsConsent === 'accepted'}
                  onChange={(val) => {
                    const next = val ? 'accepted' : 'declined';
                    setAnalyticsConsent(next);
                    if (next === 'accepted') {
                      analyticsClient.onConsentGranted();
                      setDeleteMsg('Telemetry enabled.');
                    } else {
                      analyticsClient.onConsentWithdrawn();
                      setDeleteMsg('Telemetry turned off.');
                    }
                  }}
                />
                {deleteMsg && <span style={{ fontSize: 10, color: 'var(--e11-mute)' }}>{deleteMsg}</span>}
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
