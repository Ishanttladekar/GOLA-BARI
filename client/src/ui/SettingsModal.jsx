import React, { useState } from 'react';
import { X, Smartphone, LayoutGrid, Sliders, RotateCcw, Move } from 'lucide-react';

export const DEFAULT_CUSTOM_HUD = {
  joystick: { x: 14, y: 74, scale: 1.0 },
  aim: { x: 74, y: 84, scale: 1.0 },
  jump: { x: 83, y: 84, scale: 1.0 },
  throwBtn: { x: 92, y: 80, scale: 1.0 },
  clawThrow: { x: 10, y: 20, scale: 1.0, visible: false },
};

export const DEFAULT_SETTINGS = {
  look: 1.5,
  scope: 1.1,
  gyroEnabled: false,
  gyroSensitivity: 1.5,
  controlLayout: 'classic', // 'classic' | 'lefty' | 'claw' | 'compact' | 'custom'
  customHud: DEFAULT_CUSTOM_HUD,
};

function sanitizeHudItem(item, fallback) {
  if (!item || typeof item !== 'object') return { ...fallback };
  return {
    ...fallback,
    x: Number.isFinite(item.x) ? Math.min(94, Math.max(6, item.x)) : fallback.x,
    y: Number.isFinite(item.y) ? Math.min(92, Math.max(10, item.y)) : fallback.y,
    scale: Number.isFinite(item.scale) ? Math.min(1.5, Math.max(0.6, item.scale)) : fallback.scale,
    ...(typeof fallback.visible === 'boolean'
      ? { visible: typeof item.visible === 'boolean' ? item.visible : fallback.visible }
      : {}),
  };
}

export function loadSavedSettings() {
  try {
    const raw = JSON.parse(localStorage.getItem('gb_settings_v2') || '{}');
    const rawHud = raw.customHud || {};
    return {
      look: Number.isFinite(raw.look) ? Math.min(6, Math.max(0.5, raw.look)) : DEFAULT_SETTINGS.look,
      scope: Number.isFinite(raw.scope) ? Math.min(4, Math.max(0.3, raw.scope)) : DEFAULT_SETTINGS.scope,
      gyroEnabled: !!raw.gyroEnabled,
      gyroSensitivity: Number.isFinite(raw.gyroSensitivity)
        ? Math.min(5, Math.max(0.2, raw.gyroSensitivity))
        : DEFAULT_SETTINGS.gyroSensitivity,
      controlLayout: ['classic', 'lefty', 'claw', 'compact', 'custom'].includes(raw.controlLayout)
        ? raw.controlLayout
        : DEFAULT_SETTINGS.controlLayout,
      customHud: {
        joystick: sanitizeHudItem(rawHud.joystick, DEFAULT_CUSTOM_HUD.joystick),
        aim: sanitizeHudItem(rawHud.aim, DEFAULT_CUSTOM_HUD.aim),
        jump: sanitizeHudItem(rawHud.jump, DEFAULT_CUSTOM_HUD.jump),
        throwBtn: sanitizeHudItem(rawHud.throwBtn, DEFAULT_CUSTOM_HUD.throwBtn),
        clawThrow: sanitizeHudItem(rawHud.clawThrow, DEFAULT_CUSTOM_HUD.clawThrow),
      },
    };
  } catch {
    return { ...DEFAULT_SETTINGS, customHud: { ...DEFAULT_CUSTOM_HUD } };
  }
}

export function saveSettings(next) {
  try {
    localStorage.setItem('gb_settings_v2', JSON.stringify(next));
  } catch {}
}

export default function SettingsModal({ settings, onChange, onStartCustomize, onClose }) {
  const [gyroStatus, setGyroStatus] = useState('');

  const handleToggleGyro = async () => {
    if (settings.gyroEnabled) {
      onChange({ ...settings, gyroEnabled: false });
      setGyroStatus('');
      return;
    }

    // Handle iOS 13+ permission prompt cleanly
    if (
      typeof window !== 'undefined' &&
      typeof window.DeviceOrientationEvent !== 'undefined' &&
      typeof window.DeviceOrientationEvent.requestPermission === 'function'
    ) {
      try {
        const res = await window.DeviceOrientationEvent.requestPermission();
        if (res === 'granted') {
          onChange({ ...settings, gyroEnabled: true });
          setGyroStatus('Gyroscope ON!');
        } else {
          setGyroStatus('Permission denied — allow motion access in browser settings.');
        }
      } catch {
        setGyroStatus('Could not enable gyroscope on this device.');
      }
      return;
    }

    if (typeof window !== 'undefined' && 'DeviceOrientationEvent' in window) {
      onChange({ ...settings, gyroEnabled: true });
      setGyroStatus('Gyroscope ON! Tilt your phone to aim.');
    } else {
      setGyroStatus('Gyroscope not supported on this device/browser.');
    }
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(28, 5, 7, 0.8)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        pointerEvents: 'auto',
        zIndex: 50,
        padding: 12,
      }}
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={{
          width: 'min(94vw, 440px)',
          maxHeight: '92vh',
          overflowY: 'auto',
          background: 'linear-gradient(165deg, #ffffff 0%, #fff1f2 100%)',
          color: '#1c0507',
          borderRadius: 20,
          border: '2px solid #e50914',
          padding: '20px 22px',
          boxShadow: '0 24px 60px rgba(0,0,0,0.65)',
          position: 'relative',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: 6,
            borderTopLeftRadius: 18,
            borderTopRightRadius: 18,
            background:
              'repeating-linear-gradient(45deg, #e50914 0px, #e50914 12px, #ffffff 12px, #ffffff 24px)',
          }}
        />

        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, marginTop: 4 }}>
          <div style={{ fontSize: 19, fontWeight: 900, color: '#991b1b', display: 'flex', alignItems: 'center', gap: 8 }}>
            <Sliders size={18} color="#e50914" /> GAME SETTINGS
          </div>
          <button
            onClick={onClose}
            style={{ background: '#fee2e2', color: '#b20710', borderRadius: 8, padding: 6 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Look Sensitivity */}
        <div style={{ marginBottom: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 900, marginBottom: 4 }}>
            <span>LOOK / CAMERA SENSITIVITY</span>
            <span style={{ color: '#e50914' }}>{settings.look.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.5"
            max="6.0"
            step="0.05"
            value={settings.look}
            onChange={(e) => onChange({ ...settings, look: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: '#e50914', cursor: 'pointer' }}
          />
        </div>

        {/* Scope Sensitivity */}
        <div style={{ marginBottom: 13 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, fontWeight: 900, marginBottom: 4 }}>
            <span>SCOPE / AIM SENSITIVITY</span>
            <span style={{ color: '#e50914' }}>{settings.scope.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.3"
            max="4.0"
            step="0.05"
            value={settings.scope}
            onChange={(e) => onChange({ ...settings, scope: parseFloat(e.target.value) })}
            style={{ width: '100%', accentColor: '#e50914', cursor: 'pointer' }}
          />
        </div>

        {/* High Sensitivity Quick Presets */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 7, marginBottom: 16 }}>
          {[
            { label: 'Low', look: 1.0, scope: 0.7 },
            { label: 'Med', look: 1.8, scope: 1.2 },
            { label: 'High', look: 3.0, scope: 2.0 },
            { label: 'Ultra', look: 5.0, scope: 3.4 },
          ].map((p) => {
            const active = Math.abs(settings.look - p.look) < 0.15;
            return (
              <button
                key={p.label}
                onClick={() => onChange({ ...settings, look: p.look, scope: p.scope })}
                style={{
                  padding: '7px 4px',
                  borderRadius: 9,
                  fontWeight: 900,
                  fontSize: 12,
                  background: active ? 'linear-gradient(135deg, #e50914, #b20710)' : '#ffffff',
                  color: active ? '#ffffff' : '#991b1b',
                  border: '2px solid #fca5a5',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Gyroscope Section */}
        <div
          style={{
            background: '#fff1f2',
            border: '2px solid #fecdd3',
            borderRadius: 14,
            padding: '12px 14px',
            marginBottom: 14,
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <div style={{ fontSize: 13, fontWeight: 900, color: '#991b1b', display: 'flex', alignItems: 'center', gap: 6 }}>
              <Smartphone size={16} color="#e50914" /> GYROSCOPE AIM
            </div>
            <button
              onClick={handleToggleGyro}
              style={{
                padding: '6px 14px',
                borderRadius: 99,
                fontSize: 12,
                fontWeight: 900,
                background: settings.gyroEnabled
                  ? 'linear-gradient(135deg, #e50914, #b20710)'
                  : '#ffffff',
                color: settings.gyroEnabled ? '#ffffff' : '#991b1b',
                border: '2px solid #e50914',
              }}
            >
              {settings.gyroEnabled ? 'ON' : 'OFF'}
            </button>
          </div>
          {gyroStatus && (
            <div style={{ fontSize: 11, fontWeight: 700, color: '#b91c1c', marginBottom: 6 }}>
              {gyroStatus}
            </div>
          )}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, fontWeight: 800, marginBottom: 3, opacity: settings.gyroEnabled ? 1 : 0.55 }}>
            <span>GYRO SENSITIVITY</span>
            <span style={{ color: '#e50914' }}>{settings.gyroSensitivity.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min="0.2"
            max="5.0"
            step="0.05"
            disabled={!settings.gyroEnabled}
            value={settings.gyroSensitivity}
            onChange={(e) =>
              onChange({ ...settings, gyroSensitivity: parseFloat(e.target.value) })
            }
            style={{ width: '100%', accentColor: '#e50914', cursor: 'pointer', opacity: settings.gyroEnabled ? 1 : 0.5 }}
          />
        </div>

        {/* Control Layout Selector */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#991b1b', marginBottom: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
            <LayoutGrid size={15} color="#e50914" /> MOBILE CONTROL LAYOUT
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {[
              { id: 'classic', title: 'Classic', desc: 'Move Left • Throw Right' },
              { id: 'lefty', title: 'Swapped', desc: 'Move Right • Throw Left' },
              { id: 'claw', title: '3-Finger Claw', desc: 'Extra Top-Left Throw' },
              { id: 'compact', title: 'Compact', desc: 'Small Corner Buttons' },
            ].map((lay) => {
              const active = settings.controlLayout === lay.id;
              return (
                <button
                  key={lay.id}
                  onClick={() => onChange({ ...settings, controlLayout: lay.id })}
                  style={{
                    padding: '9px 10px',
                    borderRadius: 11,
                    textAlign: 'left',
                    background: active ? 'linear-gradient(135deg, #e50914, #b20710)' : '#ffffff',
                    color: active ? '#ffffff' : '#1c0507',
                    border: active ? '2px solid #990610' : '2px solid #fecdd3',
                  }}
                >
                  <div style={{ fontSize: 13, fontWeight: 900 }}>{lay.title}</div>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>{lay.desc}</div>
                </button>
              );
            })}
          </div>
          {onStartCustomize && (
            <button
              onClick={onStartCustomize}
              style={{
                width: '100%',
                marginTop: 9,
                padding: '10px 12px',
                borderRadius: 11,
                background:
                  settings.controlLayout === 'custom'
                    ? 'linear-gradient(135deg, #e50914, #b20710)'
                    : '#fff1f2',
                color: settings.controlLayout === 'custom' ? '#ffffff' : '#991b1b',
                border: '2px dashed #e50914',
                fontWeight: 900,
                fontSize: 12,
                letterSpacing: 0.6,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 7,
              }}
            >
              <Move size={15} /> CUSTOMIZE LAYOUT (DRAG &amp; RESIZE)
            </button>
          )}
        </div>

        {/* Actions */}
        <div style={{ display: 'flex', gap: 10 }}>
          <button
            onClick={() => {
              onChange({ ...DEFAULT_SETTINGS });
              setGyroStatus('');
            }}
            style={{
              flex: 1,
              padding: '11px 12px',
              borderRadius: 12,
              background: '#ffffff',
              color: '#b20710',
              border: '2px solid #fecdd3',
              fontWeight: 800,
              fontSize: 13,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <RotateCcw size={15} /> RESET
          </button>
          <button
            onClick={onClose}
            style={{
              flex: 2,
              padding: '11px 14px',
              borderRadius: 12,
              background: 'linear-gradient(135deg, #e50914, #b20710)',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 14,
              letterSpacing: 1,
            }}
          >
            SAVE &amp; CLOSE
          </button>
        </div>
      </div>
    </div>
  );
}
