import React, { useEffect, useState } from 'react';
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

interface ConsoleSwitchProps {
  label: string;
  desc?: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ConsoleSwitch: React.FC<ConsoleSwitchProps> = ({ label, desc, checked, onChange }) => (
  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 13, gap: 12 }}>
    <div>
      <div style={{ color: '#E2E8F0', fontWeight: 600 }}>{label}</div>
      {desc && <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 1 }}>{desc}</div>}
    </div>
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
  const [isNarrow, setIsNarrow] = useState(
    typeof window !== 'undefined' ? window.innerWidth < 760 : false
  );

  useEffect(() => {
    const onResize = () => setIsNarrow(window.innerWidth < 760);
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onResize);
    };
  }, []);

  const click = (fn: () => void) => {
    audioManager.playUiClick(650);
    fn();
  };

  const activeControlMode = s.mobileControlMode ?? (s.tiltSteering ? 'tilt' : 'wheel');
  const activeHudTheme = s.hudTheme ?? 'neon';

  const tabs: { id: SettingsTab; label: string; icon: React.ReactNode }[] = [
    { id: 'graphics', label: 'GRAPHICS', icon: <Monitor size={15} /> },
    { id: 'audio', label: 'AUDIO', icon: <Volume2 size={15} /> },
    { id: 'controls', label: 'CONTROLS', icon: <Gamepad2 size={15} /> },
    { id: 'camera', label: 'CAMERA', icon: <Camera size={15} /> },
    { id: 'gameplay', label: 'GAMEPLAY', icon: <Gauge size={15} /> },
    { id: 'general', label: 'GENERAL', icon: <Sliders size={15} /> },
  ];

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

  return (
    <div
      className="safe-pad ec-landscape-compact-pad"
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 45,
        background: 'rgba(6, 9, 17, 0.95)',
        backdropFilter: 'blur(18px)',
        display: 'flex',
        flexDirection: 'column',
        padding: 'clamp(10px, 2.5vw, 24px)',
        gap: 12,
      }}
    >
      {/* Top Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10 }}>
        <button
          className="aaa-btn-cyan"
          onClick={() => click(() => setScreen(runActive ? 'playing' : 'menu'))}
          style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 7, fontSize: 12 }}
        >
          <ArrowLeft size={16} />
          {t.game.back}
        </button>

        <div style={{ textAlign: 'center' }}>
          <div className="font-display ec-landscape-hide" style={{ fontSize: 9.5, letterSpacing: '0.22em', color: '#FF2A6D' }}>
            SYSTEM CONFIGURATION
          </div>
          <h2 className="font-display" style={{ margin: 0, fontSize: 'clamp(17px, 2.8vw, 24px)' }}>
            {t.game.settings}
          </h2>
        </div>

        <button
          className="aaa-btn-cyan"
          onClick={() => click(() => resetSettings())}
          style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}
        >
          <RotateCcw size={13} />
          RESET
        </button>
      </div>

      {/* Console Two-Column Layout (Sidebar Categories + Structured Option Panel) */}
      <div
        style={{
          flex: 1,
          minHeight: 0,
          display: 'grid',
          gridTemplateColumns: isNarrow ? '1fr' : '210px minmax(0, 1fr)',
          gridTemplateRows: isNarrow ? 'auto minmax(0, 1fr)' : 'minmax(0, 1fr)',
          gap: 12,
        }}
      >
        {/* Left Navigation Tabs */}
        <div
          className="custom-scroll"
          style={{
            display: 'flex',
            flexDirection: isNarrow ? 'row' : 'column',
            gap: 6,
            overflowX: isNarrow ? 'auto' : 'hidden',
            overflowY: isNarrow ? 'hidden' : 'auto',
            paddingBottom: isNarrow ? 4 : 0,
          }}
        >
          {tabs.map((tb) => {
            const active = activeTab === tb.id;
            return (
              <button
                key={tb.id}
                onClick={() => click(() => setActiveTab(tb.id))}
                className={`aaa-nav-rail-btn ${active ? 'is-active' : ''}`}
                style={{
                  padding: isNarrow ? '8px 14px' : '11px 16px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 9,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                  fontSize: 12,
                  fontWeight: 800,
                }}
              >
                {tb.icon}
                <span className="font-display">{tb.label}</span>
              </button>
            );
          })}
        </div>

        {/* Right Options Area */}
        <div
          className="aaa-frame game-carbon-pattern custom-scroll"
          style={{ padding: 'clamp(14px, 2.5vw, 24px)', minHeight: 0 }}
        >
          {activeTab === 'graphics' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00E5FF' }}>
                GRAPHICS & RENDERING QUALITY
              </h3>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Render Preset
                </label>
                <select
                  value={s.graphicsQuality}
                  onChange={(e) => updateSettings({ graphicsQuality: e.target.value as GraphicsQuality })}
                  style={{ width: '100%', padding: '10px 12px', background: '#080C16', color: '#fff', border: '1px solid rgba(140,228,236,0.28)' }}
                >
                  <option value="low">Low (Max Mobile Battery / FPS)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="high">High (Recommended)</option>
                  <option value="ultra">Ultra (Maximum Fidelity)</option>
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span>Resolution Scale</span>
                  <strong style={{ color: '#00E5FF' }}>{Math.round((s.resolutionScale ?? 1) * 100)}%</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {([0.75, 1, 1.25] as const).map((scale) => (
                    <button
                      key={scale}
                      type="button"
                      onClick={() => updateSettings({ resolutionScale: scale })}
                      className={(s.resolutionScale ?? 1) === scale ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                      style={{ padding: '8px 10px', fontSize: 11.5 }}
                    >
                      {Math.round(scale * 100)}%
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span>Frame Rate Limit</span>
                  <strong style={{ color: '#F59E0B' }}>{s.fpsLimit ?? 60} FPS</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {([30, 60, 120] as const).map((limit) => (
                    <button
                      key={limit}
                      type="button"
                      onClick={() => updateSettings({ fpsLimit: limit })}
                      className={(s.fpsLimit ?? 60) === limit ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                      style={{ padding: '8px 10px', fontSize: 11.5 }}
                    >
                      {limit} FPS
                    </button>
                  ))}
                </div>
              </div>

              <ConsoleSwitch
                label="Dynamic Vehicle & World Shadows"
                checked={s.shadowsEnabled}
                onChange={(val) => updateSettings({ shadowsEnabled: val })}
              />
              <ConsoleSwitch
                label="PBR Studio Environment Reflections"
                checked={s.reflectionsEnabled ?? true}
                onChange={(val) => updateSettings({ reflectionsEnabled: val })}
              />
              <ConsoleSwitch
                label="High-Speed Nitro Warp Lines"
                checked={s.speedLines}
                onChange={(val) => updateSettings({ speedLines: val })}
              />
              <ConsoleSwitch
                label="Show Live FPS Counter"
                checked={s.showFps}
                onChange={(val) => updateSettings({ showFps: val })}
              />
            </div>
          )}

          {activeTab === 'audio' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00E5FF' }}>
                AUDIO MIXER & ACOUSTICS
              </h3>

              <ConsoleSwitch
                label="Mute All Game Audio"
                checked={s.muted}
                onChange={(val) => updateSettings({ muted: val })}
              />

              {[
                { key: 'masterVolume' as const, label: 'Master Volume', val: s.masterVolume },
                { key: 'engineVolume' as const, label: 'Engine & Exhaust Volume', val: s.engineVolume ?? 0.85 },
                { key: 'ambientVolume' as const, label: 'Road & Wind Ambience Volume', val: s.ambientVolume ?? 0.7 },
                { key: 'musicVolume' as const, label: 'Music Synth Volume', val: s.musicVolume },
                { key: 'sfxVolume' as const, label: 'UI, Tire & Overtake SFX Volume', val: s.sfxVolume },
              ].map((sl) => (
                <div key={sl.key}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                    <span>{sl.label}</span>
                    <strong style={{ color: '#F59E0B' }}>{Math.round(sl.val * 100)}%</strong>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={sl.val}
                    onChange={(e) => updateSettings({ [sl.key]: parseFloat(e.target.value) })}
                    className="vx-slider"
                    style={{ width: '100%' }}
                  />
                </div>
              ))}
            </div>
          )}

          {activeTab === 'controls' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00E5FF' }}>
                DRIVING & TOUCH CONTROLS
              </h3>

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
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Mobile Steering Mode
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {([
                    { id: 'wheel', label: 'Steering Wheel' },
                    { id: 'arrows', label: 'Split Arrows' },
                    { id: 'tilt', label: 'Gyro Tilt' },
                  ] as const).map((mode) => (
                    <button
                      key={mode.id}
                      type="button"
                      onClick={() =>
                        updateSettings({
                          mobileControlMode: mode.id,
                          tiltSteering: mode.id === 'tilt',
                        })
                      }
                      className={activeControlMode === mode.id ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                      style={{ padding: '9px 6px', fontSize: 11 }}
                    >
                      {mode.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Touch Control Overlay
                </label>
                <select
                  value={s.touchControls}
                  onChange={(e) => updateSettings({ touchControls: e.target.value as 'auto' | 'on' | 'off' })}
                  style={{ width: '100%', padding: '10px 12px', background: '#080C16', color: '#fff', border: '1px solid rgba(140,228,236,0.28)' }}
                >
                  <option value="auto">Auto-Detect Touch Device</option>
                  <option value="on">Always On (Phones / Tablets / Preview)</option>
                  <option value="off">Off (Keyboard / Gamepad Only)</option>
                </select>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span>Touch Control Scale</span>
                  <strong style={{ color: '#F59E0B' }}>{Math.round((s.controlScale ?? 1) * 100)}%</strong>
                </div>
                <input
                  type="range"
                  min={0.8}
                  max={1.25}
                  step={0.05}
                  value={s.controlScale ?? 1}
                  onChange={(e) => updateSettings({ controlScale: parseFloat(e.target.value) })}
                  className="vx-slider"
                  style={{ width: '100%' }}
                />
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span>Touch Control Opacity</span>
                  <strong style={{ color: '#00E5FF' }}>{Math.round((s.controlOpacity ?? 0.92) * 100)}%</strong>
                </div>
                <input
                  type="range"
                  min={0.45}
                  max={1.0}
                  step={0.05}
                  value={s.controlOpacity ?? 0.92}
                  onChange={(e) => updateSettings({ controlOpacity: parseFloat(e.target.value) })}
                  className="vx-slider"
                  style={{ width: '100%' }}
                />
              </div>

              <ConsoleSwitch
                label="Touch Haptic Vibration"
                checked={s.vibrationEnabled ?? true}
                onChange={(val) => updateSettings({ vibrationEnabled: val })}
              />
            </div>
          )}

          {activeTab === 'camera' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00E5FF' }}>
                CAMERA RIG & PERSPECTIVE
              </h3>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Default Starting Camera
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))', gap: 8 }}>
                  {([
                    { id: 0, label: 'Cockpit / Rider' },
                    { id: 1, label: 'Third-Person' },
                    { id: 2, label: 'Close Rear' },
                    { id: 3, label: 'Hood / Bonnet' },
                    { id: 4, label: 'Cinematic' },
                  ] as { id: CameraMode; label: string }[]).map((cm) => (
                    <button
                      key={cm.id}
                      type="button"
                      onClick={() => updateSettings({ defaultCameraMode: cm.id })}
                      className={(s.defaultCameraMode ?? 0) === cm.id ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                      style={{ padding: '9px 8px', fontSize: 11 }}
                    >
                      {cm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12.5, marginBottom: 6 }}>
                  <span>Field of View (FOV)</span>
                  <strong style={{ color: '#F59E0B' }}>{s.cameraFov ?? 64}°</strong>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {([55, 64, 75, 85] as const).map((fov) => (
                    <button
                      key={fov}
                      type="button"
                      onClick={() => updateSettings({ cameraFov: fov })}
                      className={(s.cameraFov ?? 64) === fov ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                      style={{ padding: '8px 6px', fontSize: 11.5 }}
                    >
                      {fov}°
                    </button>
                  ))}
                </div>
              </div>

              <ConsoleSwitch
                label="Dynamic High-Speed Camera Shake"
                checked={s.cameraShake ?? true}
                onChange={(val) => updateSettings({ cameraShake: val })}
              />
            </div>
          )}

          {activeTab === 'gameplay' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#00E5FF' }}>
                GAMEPLAY, TRAFFIC & HUD STYLE
              </h3>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Speed & Distance Units
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {([
                    { id: 'kmh', label: 'KM/H • METRIC' },
                    { id: 'mph', label: 'MPH • IMPERIAL' },
                  ] as const).map((u) => (
                    <button
                      key={u.id}
                      type="button"
                      onClick={() => updateSettings({ units: u.id })}
                      className={(s.units ?? 'kmh') === u.id ? 'aaa-btn-crimson' : 'aaa-btn-cyan'}
                      style={{ padding: '9px 10px', fontSize: 11.5 }}
                    >
                      {u.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Instrument Speedometer Style
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8 }}>
                  {([
                    { id: 'neon', label: 'Arcade Neon' },
                    { id: 'sim', label: 'Modern Sim' },
                    { id: 'sport', label: 'Digital Sport' },
                  ] as const).map((th) => (
                    <button
                      key={th.id}
                      type="button"
                      onClick={() => updateSettings({ hudTheme: th.id })}
                      className={activeHudTheme === th.id ? 'aaa-btn-gold' : 'aaa-btn-cyan'}
                      style={{ padding: '9px 6px', fontSize: 11 }}
                    >
                      {th.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  Highway Traffic Density
                </label>
                <select
                  value={s.trafficDensity}
                  onChange={(e) => updateSettings({ trafficDensity: e.target.value as TrafficDensity })}
                  style={{ width: '100%', padding: '10px 12px', background: '#080C16', color: '#fff', border: '1px solid rgba(140,228,236,0.28)' }}
                >
                  <option value="low">Low (Open Cruise)</option>
                  <option value="medium">Medium (Balanced)</option>
                  <option value="high">High (Dense Traffic)</option>
                  <option value="extreme">Extreme (Apex Weaving)</option>
                </select>
              </div>

              <ConsoleSwitch
                label="Show Driving Telemetry HUD"
                checked={s.hudVisible ?? true}
                onChange={(val) => updateSettings({ hudVisible: val })}
              />
              <ConsoleSwitch
                label="Show Open-World Minimap Radar"
                checked={s.minimapVisible ?? true}
                onChange={(val) => updateSettings({ minimapVisible: val })}
              />
            </div>
          )}

          {activeTab === 'general' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16, maxWidth: 680 }}>
              <h3 className="font-display" style={{ margin: 0, fontSize: 15, color: '#F59E0B' }}>
                GENERAL, DISPLAY & PROFILE
              </h3>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, color: '#AEB7C5', marginBottom: 6 }}>
                  <Globe size={13} style={{ verticalAlign: 'middle', marginRight: 5 }} />
                  {t.game.languageLabel}
                </label>
                <select
                  value={lang}
                  onChange={(e) => setLang(e.target.value as LanguageCode)}
                  style={{ width: '100%', padding: '10px 12px', background: '#080C16', color: '#fff', border: '1px solid rgba(140,228,236,0.28)' }}
                >
                  {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                    <option key={code} value={code}>
                      {LANGUAGE_LABELS[code]}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="aaa-btn-cyan"
                  onClick={handleLandscapeRequest}
                  style={{ padding: '9px 16px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Maximize2 size={14} color="#00E5FF" />
                  LANDSCAPE / FULLSCREEN
                </button>
                <button
                  type="button"
                  className="aaa-btn-cyan"
                  onClick={() => click(() => setCreditsOpen(true))}
                  style={{ padding: '9px 16px', fontSize: 11.5, display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Info size={14} color="#F59E0B" />
                  CREDITS & DEVELOPER INFO
                </button>
              </div>

              <div>
                <label htmlFor="settings-driver-name" style={{ display: 'block', fontSize: 12, color: '#AEB7C5', marginBottom: 6 }}>
                  Driver Callsign (max 24 chars)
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
                      padding: '9px 12px',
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
                    style={{ padding: '9px 16px', fontSize: 12 }}
                  >
                    SAVE
                  </button>
                </div>
                {nameSavedMsg && <div style={{ fontSize: 12, color: '#00E5FF', marginTop: 5 }}>{nameSavedMsg}</div>}
              </div>

              <ConsoleSwitch
                label="Optional Telemetry Sharing"
                desc="Share chosen callsign & driving stats with Sooban Talha Technologies"
                checked={save.profile.analyticsConsent === 'accepted'}
                onChange={(val) => {
                  const next = val ? 'accepted' : 'declined';
                  setAnalyticsConsent(next);
                  if (next === 'accepted') analyticsClient.onConsentGranted();
                  else analyticsClient.onConsentWithdrawn();
                }}
              />

              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                <button
                  className="aaa-btn-cyan"
                  onClick={async () => {
                    setAnalyticsConsent('declined');
                    const ok = await analyticsClient.requestDataDeletion();
                    setDeleteMsg(
                      ok
                        ? 'Analytics disabled and deletion request sent.'
                        : 'Analytics disabled locally.'
                    );
                  }}
                  style={{ padding: '9px 12px', fontSize: 11, color: '#D4BC91', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                >
                  <Shield size={13} />
                  DISABLE ANALYTICS
                </button>

                {!confirmReset ? (
                  <button
                    className="aaa-btn-cyan"
                    onClick={() => setConfirmReset(true)}
                    style={{
                      padding: '9px 14px',
                      fontSize: 11,
                      color: '#FF9BB8',
                      borderColor: 'rgba(255,42,109,0.45)',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <Trash2 size={13} />
                    RESET LOCAL PROGRESS
                  </button>
                ) : (
                  <div style={{ display: 'flex', gap: 6 }}>
                    <button
                      className="aaa-btn-crimson"
                      onClick={() => {
                        resetProgress();
                        setConfirmReset(false);
                      }}
                      style={{ padding: '9px 14px', fontSize: 11 }}
                    >
                      CONFIRM WIPE
                    </button>
                    <button
                      className="aaa-btn-cyan"
                      onClick={() => setConfirmReset(false)}
                      style={{ padding: '9px 14px', fontSize: 11 }}
                    >
                      CANCEL
                    </button>
                  </div>
                )}
              </div>
              {deleteMsg && <div style={{ fontSize: 11.5, color: '#94a3b8' }}>{deleteMsg}</div>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
