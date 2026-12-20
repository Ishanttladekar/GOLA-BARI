import React, { useRef, useState, useEffect } from 'react';
import { Volume2, VolumeX, Crosshair, Zap, Skull, Shield, Pause, Settings } from 'lucide-react';
import { MATCH_CONFIG } from '@shared/constants.js';
import { DEFAULT_CUSTOM_HUD } from './SettingsModal.jsx';

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export default function GameHUD({
  scores,
  timeRemainingSec,
  localPlayer,
  killFeed,
  nearPowerup,
  isAiming,
  hitMarker,
  eliminatedBy,
  muted,
  onToggleMute,
  onPause,
  onPickup,
  onOpenSettings,
  controlLayout = 'classic',
  customHud = DEFAULT_CUSTOM_HUD,
  isCustomizing = false,
  onSaveCustomHud,
  onCancelCustomHud,
  touchInputRef,
  isTouchDevice,
}) {
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef(null);
  const joyTouchId = useRef(null);
  const lookOrigin = useRef(null);
  const lookTouchId = useRef(null);

  // Interactive drag-and-resize HUD editor state
  const [draftHud, setDraftHud] = useState(customHud || DEFAULT_CUSTOM_HUD);
  const [selectedKey, setSelectedKey] = useState('throwBtn');
  const dragStateRef = useRef(null);

  useEffect(() => {
    if (isCustomizing) {
      setDraftHud({
        joystick: { ...(customHud?.joystick || DEFAULT_CUSTOM_HUD.joystick) },
        aim: { ...(customHud?.aim || DEFAULT_CUSTOM_HUD.aim) },
        jump: { ...(customHud?.jump || DEFAULT_CUSTOM_HUD.jump) },
        throwBtn: { ...(customHud?.throwBtn || DEFAULT_CUSTOM_HUD.throwBtn) },
        clawThrow: { ...(customHud?.clawThrow || DEFAULT_CUSTOM_HUD.clawThrow) },
      });
    }
  }, [isCustomizing, customHud]);

  const startDrag = (key, clientX, clientY) => {
    setSelectedKey(key);
    dragStateRef.current = { key, startX: clientX, startY: clientY };
  };

  const handleEditorPointerMove = (e) => {
    const st = dragStateRef.current;
    if (!st) return;
    const pt = e.touches ? e.touches[0] : e;
    if (!pt) return;
    const x = Math.min(94, Math.max(6, (pt.clientX / window.innerWidth) * 100));
    const y = Math.min(92, Math.max(10, (pt.clientY / window.innerHeight) * 100));
    setDraftHud((prev) => ({
      ...prev,
      [st.key]: { ...prev[st.key], x, y },
    }));
  };

  const endDrag = () => {
    dragStateRef.current = null;
  };

  const health = Math.round((localPlayer?.health ?? 100) * 100) / 100;
  const ammo = localPlayer?.ammo ?? MATCH_CONFIG.MAX_SNOWBALLS;
  const isSkating = localPlayer?.isSkating;
  const skatingSec = Math.ceil((localPlayer?.skatingRemainingMs || 0) / 1000);
  const respawnSec = Math.ceil((localPlayer?.respawnInMs || 0) / 1000);

  const findTouchById = (touchList, id) => {
    for (let i = 0; i < touchList.length; i++) {
      if (touchList[i].identifier === id) return touchList[i];
    }
    return null;
  };

  // Multi-touch safe joystick: tracks ONLY its own finger identifier!
  const handleJoyStart = (e) => {
    if (joyTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    joyTouchId.current = t.identifier;
    joyOrigin.current = { x: t.clientX, y: t.clientY };
  };
  const handleJoyMove = (e) => {
    if (joyTouchId.current === null || !joyOrigin.current || !touchInputRef?.current) return;
    const t = findTouchById(e.touches, joyTouchId.current);
    if (!t) return;
    const dx = t.clientX - joyOrigin.current.x;
    const dy = t.clientY - joyOrigin.current.y;
    const maxR = 40;
    const dist = Math.min(maxR, Math.hypot(dx, dy));
    const angle = Math.atan2(dy, dx);
    const nx = (Math.cos(angle) * dist) / maxR;
    const ny = (Math.sin(angle) * dist) / maxR;
    setJoyPos({ x: nx * 28, y: ny * 28 });
    touchInputRef.current.moveX = nx;
    touchInputRef.current.moveY = -ny;
  };
  const handleJoyEnd = (e) => {
    if (joyTouchId.current === null) return;
    if (!findTouchById(e.changedTouches, joyTouchId.current)) return;
    joyTouchId.current = null;
    joyOrigin.current = null;
    setJoyPos({ x: 0, y: 0 });
    if (touchInputRef?.current) {
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
    }
  };

  // Multi-touch safe camera look: tracks ONLY its own finger identifier!
  const handleLookStart = (e) => {
    if (lookTouchId.current !== null) return;
    const t = e.changedTouches[0];
    if (!t) return;
    lookTouchId.current = t.identifier;
    lookOrigin.current = { x: t.clientX, y: t.clientY };
  };
  const handleLookMove = (e) => {
    if (lookTouchId.current === null || !lookOrigin.current || !touchInputRef?.current) return;
    const t = findTouchById(e.touches, lookTouchId.current);
    if (!t) return;
    touchInputRef.current.lookDeltaX += t.clientX - lookOrigin.current.x;
    touchInputRef.current.lookDeltaY += t.clientY - lookOrigin.current.y;
    lookOrigin.current = { x: t.clientX, y: t.clientY };
  };
  const handleLookEnd = (e) => {
    if (lookTouchId.current === null) return;
    if (!findTouchById(e.changedTouches, lookTouchId.current)) return;
    lookTouchId.current = null;
    lookOrigin.current = null;
  };

  return (
    <div
      style={{
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 10,
      }}
    >
      {/* Top Center: Netflix Christmas Red/White Scoreboard */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 16,
          background: 'linear-gradient(135deg, #b20710 0%, #e50914 50%, #990610 100%)',
          padding: '8px 26px',
          borderRadius: 14,
          border: '2px solid #ffffff',
          boxShadow: '0 8px 24px rgba(178, 7, 16, 0.45)',
        }}
      >
        <div style={{ textAlign: 'center', minWidth: 54 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: '#dbeafe', letterSpacing: 1.5 }}>BLUE</div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, color: '#ffffff' }}>
            {scores?.blue ?? 0}
          </div>
        </div>
        <div style={{ fontSize: 13, fontWeight: 900, color: '#fecaca', background: 'rgba(255,255,255,0.16)', padding: '3px 8px', borderRadius: 6 }}>
          🎄 {MATCH_CONFIG.WIN_SCORE}
        </div>
        <div style={{ textAlign: 'center', minWidth: 54 }}>
          <div style={{ fontSize: 10, fontWeight: 900, color: '#fee2e2', letterSpacing: 1.5 }}>RED</div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, color: '#ffffff' }}>
            {scores?.red ?? 0}
          </div>
        </div>
      </div>

      {/* Top Right: Timer, Sound & Pause */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          right: 16,
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: '#ffffff',
            color: '#b20710',
            padding: '8px 14px',
            borderRadius: 10,
            border: '2px solid #e50914',
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: 20,
            fontWeight: 900,
            letterSpacing: 1,
            boxShadow: '0 6px 16px rgba(0,0,0,0.22)',
          }}
        >
          {formatTime(timeRemainingSec)}
        </div>
        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute' : 'Mute'}
          style={{
            background: 'linear-gradient(135deg, #e50914, #b20710)',
            color: '#ffffff',
            padding: 9,
            borderRadius: 10,
            border: '2px solid #ffffff',
            boxShadow: '0 4px 12px rgba(229,9,20,0.35)',
          }}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          onClick={onOpenSettings}
          title="Settings (Sensitivity / Gyro / Controls)"
          style={{
            background: 'linear-gradient(135deg, #ffffff, #fff1f2)',
            color: '#b20710',
            padding: 9,
            borderRadius: 10,
            border: '2px solid #e50914',
            boxShadow: '0 4px 12px rgba(229,9,20,0.28)',
          }}
        >
          <Settings size={18} />
        </button>
        <button
          onClick={onPause}
          title="Pause (Esc)"
          style={{
            background: 'linear-gradient(135deg, #e50914, #b20710)',
            color: '#ffffff',
            padding: 9,
            borderRadius: 10,
            border: '2px solid #ffffff',
            boxShadow: '0 4px 12px rgba(229,9,20,0.35)',
          }}
        >
          <Pause size={18} />
        </button>
      </div>

      {/* Top Left: Player K/D */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: 16,
          background: '#ffffff',
          padding: '8px 16px',
          borderRadius: 10,
          border: '2px solid #e50914',
          display: 'flex',
          gap: 14,
          fontSize: 13,
          fontWeight: 900,
          boxShadow: '0 6px 16px rgba(0,0,0,0.2)',
        }}
      >
        <span style={{ color: '#1d4ed8' }}>KILLS: {localPlayer?.kills ?? 0}</span>
        <span style={{ color: '#e50914' }}>DEATHS: {localPlayer?.deaths ?? 0}</span>
      </div>

      {/* Right Side: Kill Feed */}
      <div
        style={{
          position: 'absolute',
          top: 70,
          right: 16,
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
          alignItems: 'flex-end',
        }}
      >
        {(killFeed || []).map((k) => (
          <div
            key={k.id}
            style={{
              background: 'rgba(15, 23, 42, 0.8)',
              padding: '5px 10px',
              borderRadius: 8,
              borderLeft: `3px solid ${k.attackerTeam === 'blue' ? '#38bdf8' : '#f87171'}`,
              fontSize: 12,
              fontWeight: 600,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
            }}
          >
            <span style={{ color: k.attackerTeam === 'blue' ? '#60a5fa' : '#f87171' }}>
              {k.attackerName}
            </span>
            <span style={{ color: '#94a3b8' }}>
              {k.isHeadshot ? '🎯 HEADSHOT' : '❄️'}
            </span>
            <span style={{ color: k.victimTeam === 'blue' ? '#60a5fa' : '#f87171' }}>
              {k.victimName}
            </span>
          </div>
        ))}
      </div>

      {/* Scope Vignette Overlay when aiming with Right Click */}
      {isAiming && localPlayer?.alive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(circle, transparent 28%, rgba(15, 23, 42, 0.58) 100%)',
            pointerEvents: 'none',
          }}
        />
      )}

      {/* Center Crosshair / Scope */}
      {localPlayer?.alive && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {isAiming && (
            <>
              <div style={{ position: 'absolute', width: 92, height: 1.5, background: 'rgba(56,189,248,0.85)' }} />
              <div style={{ position: 'absolute', width: 1.5, height: 92, background: 'rgba(56,189,248,0.85)' }} />
            </>
          )}
          <div
            style={{
              width: isAiming ? 54 : 26,
              height: isAiming ? 54 : 26,
              borderRadius: '50%',
              border: `2px solid ${
                hitMarker === 'head'
                  ? '#facc15'
                  : hitMarker === 'body'
                  ? '#fb923c'
                  : hitMarker === 'leg'
                  ? '#38bdf8'
                  : isAiming
                  ? '#38bdf8'
                  : 'rgba(255,255,255,0.88)'
              }`,
              transition: 'all 0.1s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: isAiming ? 5 : 4,
                height: isAiming ? 5 : 4,
                borderRadius: '50%',
                background:
                  hitMarker === 'head'
                    ? '#facc15'
                    : isAiming
                    ? '#ef4444'
                    : '#ffffff',
              }}
            />
          </div>
          {hitMarker && (
            <div
              style={{
                position: 'absolute',
                top: isAiming ? -46 : -28,
                color:
                  hitMarker === 'head'
                    ? '#facc15'
                    : hitMarker === 'body'
                    ? '#fdba74'
                    : '#7dd3fc',
                fontWeight: 900,
                fontSize: hitMarker === 'head' ? 15 : 12,
                textShadow: '0 2px 6px rgba(0,0,0,0.85)',
                whiteSpace: 'nowrap',
              }}
            >
              {hitMarker === 'head'
                ? 'HEADSHOT! FINISH (-100)'
                : hitMarker === 'body'
                ? 'BODY HIT (-50)'
                : 'LEG HIT (-33.33)'}
            </div>
          )}
        </div>
      )}

      {/* Skating Shoes Interaction Prompt */}
      {nearPowerup && localPlayer?.alive && (
        <div
          style={{
            position: 'absolute',
            top: '62%',
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(14, 165, 233, 0.9)',
            color: '#ffffff',
            padding: '8px 18px',
            borderRadius: 10,
            fontWeight: 800,
            fontSize: 14,
            boxShadow: '0 4px 18px rgba(56, 189, 248, 0.5)',
            pointerEvents: isTouchDevice ? 'auto' : 'none',
          }}
          onClick={isTouchDevice ? onPickup : undefined}
        >
          ⚡ Press [E] to Collect Skating Shoes
        </div>
      )}

      {/* Bottom Center: Thin Horizontal PUBG-style Health Monitor */}
      <div
        style={{
          position: 'absolute',
          bottom: 12,
          left: '50%',
          transform: 'translateX(-50%)',
          width: 'min(56vw, 320px)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 4,
          pointerEvents: 'none',
        }}
      >
        {(isSkating || localPlayer?.spawnProtected) && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {isSkating && (
              <div
                style={{
                  background: '#0284c7',
                  color: '#ffffff',
                  padding: '2px 8px',
                  borderRadius: 99,
                  fontSize: 10,
                  fontWeight: 900,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  border: '1px solid #ffffff',
                }}
              >
                <Zap size={11} /> SKATE {skatingSec}s
              </div>
            )}
            {localPlayer?.spawnProtected && (
              <div
                style={{
                  background: '#1e293b',
                  color: '#bae6fd',
                  padding: '2px 8px',
                  borderRadius: 99,
                  fontSize: 10,
                  fontWeight: 800,
                  display: 'flex',
                  alignItems: 'center',
                  gap: 4,
                  border: '1px solid #7dd3fc',
                }}
              >
                <Shield size={11} /> SHIELD
              </div>
            )}
          </div>
        )}
        <div
          style={{
            width: '100%',
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(28, 5, 7, 0.82)',
            border: '1.5px solid #ffffff',
            borderRadius: 99,
            padding: '4px 10px',
            boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          }}
        >
          <span style={{ fontSize: 10, fontWeight: 900, color: '#fecaca', letterSpacing: 1 }}>HP</span>
          <div
            style={{
              flex: 1,
              height: 8,
              background: 'rgba(255, 255, 255, 0.18)',
              borderRadius: 99,
              overflow: 'hidden',
            }}
          >
            <div
              style={{
                width: `${Math.max(0, health)}%`,
                height: '100%',
                background:
                  health > 50
                    ? 'linear-gradient(90deg, #ffffff 0%, #fecdd3 35%, #e50914 100%)'
                    : health > 25
                    ? '#f59e0b'
                    : '#ff1a24',
                transition: 'width 0.15s ease',
              }}
            />
          </div>
          <span
            style={{
              fontSize: 11,
              fontWeight: 900,
              color: health > 25 ? '#ffffff' : '#fde047',
              minWidth: 28,
              textAlign: 'right',
            }}
          >
            {Number.isInteger(health) ? health : health.toFixed(0)}
          </span>
        </div>
      </div>

      {/* Bottom Right: Snowball Weapon Indicator */}
      {!isTouchDevice && (
        <div
          style={{
            position: 'absolute',
            bottom: 18,
            right: 18,
            background: 'linear-gradient(135deg, #e50914 0%, #b20710 100%)',
            padding: '10px 18px',
            borderRadius: 14,
            border: '2px solid #ffffff',
            textAlign: 'right',
            boxShadow: '0 8px 22px rgba(178, 7, 16, 0.42)',
          }}
        >
          <div
            style={{
              fontSize: 22,
              fontWeight: 900,
              color: ammo <= 5 ? '#fde047' : '#ffffff',
            }}
          >
            ❄️ {ammo} / {MATCH_CONFIG.MAX_SNOWBALLS}
          </div>
          {ammo <= 0 && (
            <div style={{ fontSize: 11, fontWeight: 900, color: '#fef08a' }}>
              NO SNOWBALLS LEFT
            </div>
          )}
          <div style={{ fontSize: 11, color: '#fee2e2', fontWeight: 700, marginTop: 3 }}>
            LMB Throw • RMB Scope • C Crouch • Z Crawl • Shift Sprint • Space Jump
          </div>
        </div>
      )}

      {/* Respawn Overlay */}
      {!localPlayer?.alive && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.78)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 10,
          }}
        >
          <Skull size={48} color="#f87171" />
          <div style={{ fontSize: 28, fontWeight: 900, color: '#f8fafc' }}>ELIMINATED</div>
          {eliminatedBy && (
            <div style={{ fontSize: 16, color: '#cbd5e1' }}>
              Eliminated by <strong style={{ color: '#f87171' }}>{eliminatedBy.attackerName}</strong>
              {eliminatedBy.isHeadshot ? ' (HEADSHOT!)' : ''}
            </div>
          )}
          <div style={{ fontSize: 20, fontWeight: 800, color: '#38bdf8', marginTop: 6 }}>
            Respawning in {respawnSec}s...
          </div>
        </div>
      )}

      {/* Interactive Drag & Resize HUD Customizer Overlay */}
      {isCustomizing && (() => {
        const LABELS = {
          joystick: 'JOYSTICK',
          aim: 'AIM',
          jump: 'JUMP',
          throwBtn: 'THROW',
          clawThrow: 'CLAW THROW',
        };
        const sel = draftHud[selectedKey] || draftHud.throwBtn;
        const makeDragProps = (key) => ({
          onMouseDown: (e) => {
            e.preventDefault();
            e.stopPropagation();
            startDrag(key, e.clientX, e.clientY);
          },
          onTouchStart: (e) => {
            e.stopPropagation();
            const t = e.changedTouches[0];
            if (t) startDrag(key, t.clientX, t.clientY);
          },
        });

        return (
          <div
            onMouseMove={handleEditorPointerMove}
            onMouseUp={endDrag}
            onMouseLeave={endDrag}
            onTouchMove={handleEditorPointerMove}
            onTouchEnd={endDrag}
            onTouchCancel={endDrag}
            style={{
              position: 'fixed',
              inset: 0,
              background: 'rgba(28, 5, 7, 0.58)',
              pointerEvents: 'auto',
              touchAction: 'none',
              zIndex: 60,
            }}
          >
            {/* Top Editor Toolbar */}
            <div
              style={{
                position: 'absolute',
                top: 12,
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'linear-gradient(165deg, #ffffff 0%, #fff1f2 100%)',
                border: '2px solid #e50914',
                borderRadius: 14,
                padding: '10px 14px',
                display: 'flex',
                alignItems: 'center',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 10,
                color: '#1c0507',
                width: 'min(96vw, 620px)',
                boxShadow: '0 12px 30px rgba(0,0,0,0.5)',
              }}
            >
              <div style={{ fontSize: 12, fontWeight: 900, color: '#991b1b' }}>
                DRAG: <span style={{ color: '#e50914' }}>{LABELS[selectedKey]}</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 11, fontWeight: 800 }}>
                <span>SIZE</span>
                <input
                  type="range"
                  min="0.6"
                  max="1.5"
                  step="0.05"
                  value={sel.scale}
                  onChange={(e) => {
                    const val = parseFloat(e.target.value);
                    setDraftHud((prev) => ({
                      ...prev,
                      [selectedKey]: { ...prev[selectedKey], scale: val },
                    }));
                  }}
                  style={{ width: 92, accentColor: '#e50914' }}
                />
                <span>{Math.round(sel.scale * 100)}%</span>
              </div>
              <button
                onClick={() =>
                  setDraftHud((prev) => ({
                    ...prev,
                    clawThrow: { ...prev.clawThrow, visible: !prev.clawThrow.visible },
                  }))
                }
                style={{
                  padding: '6px 10px',
                  borderRadius: 8,
                  fontSize: 11,
                  fontWeight: 900,
                  background: draftHud.clawThrow.visible ? '#e50914' : '#ffffff',
                  color: draftHud.clawThrow.visible ? '#ffffff' : '#991b1b',
                  border: '1.5px solid #e50914',
                }}
              >
                {draftHud.clawThrow.visible ? 'CLAW: ON' : 'CLAW: OFF'}
              </button>
              <button
                onClick={() => setDraftHud({ ...DEFAULT_CUSTOM_HUD })}
                style={{ padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 900, background: '#fee2e2', color: '#991b1b' }}
              >
                RESET
              </button>
              <button
                onClick={onCancelCustomHud}
                style={{ padding: '6px 10px', borderRadius: 8, fontSize: 11, fontWeight: 900, background: '#ffffff', color: '#7f1d1d', border: '1.5px solid #fca5a5' }}
              >
                CANCEL
              </button>
              <button
                onClick={() => onSaveCustomHud?.(draftHud)}
                style={{ padding: '6px 14px', borderRadius: 8, fontSize: 11, fontWeight: 900, background: 'linear-gradient(135deg, #e50914, #b20710)', color: '#ffffff' }}
              >
                SAVE
              </button>
            </div>

            {/* Draggable Joystick */}
            <div
              {...makeDragProps('joystick')}
              style={{
                position: 'absolute',
                left: `${draftHud.joystick.x}%`,
                top: `${draftHud.joystick.y}%`,
                transform: `translate(-50%, -50%) scale(${draftHud.joystick.scale})`,
                width: 104,
                height: 104,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.2)',
                border: selectedKey === 'joystick' ? '3px dashed #fde047' : '2px dashed #ffffff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'grab',
              }}
            >
              <div style={{ width: 42, height: 42, borderRadius: '50%', background: '#e50914', fontSize: 9, fontWeight: 900, color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                MOVE
              </div>
            </div>

            {/* Draggable Buttons */}
            {[
              { key: 'aim', label: 'AIM', size: 56, bg: 'rgba(28,5,7,0.85)' },
              { key: 'jump', label: 'JUMP', size: 56, bg: 'rgba(28,5,7,0.85)' },
              { key: 'throwBtn', label: 'THROW', size: 74, bg: 'linear-gradient(135deg,#e50914,#b20710)' },
              ...(draftHud.clawThrow.visible
                ? [{ key: 'clawThrow', label: 'CLAW', size: 68, bg: 'linear-gradient(135deg,#e50914,#b20710)' }]
                : []),
            ].map((b) => (
              <div
                key={b.key}
                {...makeDragProps(b.key)}
                style={{
                  position: 'absolute',
                  left: `${draftHud[b.key].x}%`,
                  top: `${draftHud[b.key].y}%`,
                  transform: `translate(-50%, -50%) scale(${draftHud[b.key].scale})`,
                  width: b.size,
                  height: b.size,
                  borderRadius: '50%',
                  background: b.bg,
                  color: '#ffffff',
                  fontSize: 11,
                  fontWeight: 900,
                  border: selectedKey === b.key ? '3px dashed #fde047' : '2px dashed #ffffff',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  cursor: 'grab',
                }}
              >
                {b.label}
              </div>
            ))}
          </div>
        );
      })()}

      {/* Mobile Touch Controls — Classic, Swapped, 3-Finger Claw, Compact, & Custom! */}
      {isTouchDevice && localPlayer?.alive && !isCustomizing && (() => {
        const isCustom = controlLayout === 'custom' && customHud;
        const isLefty = controlLayout === 'lefty';
        const isClaw = controlLayout === 'claw';
        const isCompact = controlLayout === 'compact';
        const joySize = isCompact ? 86 : 104;
        const knobSize = isCompact ? 34 : 42;
        const throwSize = isCompact ? 58 : 74;
        const secSize = isCompact ? 46 : 56;
        const bottomGap = isCompact ? 18 : 28;

        const joyStyle = isCustom
          ? {
              left: `${customHud.joystick.x}%`,
              top: `${customHud.joystick.y}%`,
              transform: `translate(-50%, -50%) scale(${customHud.joystick.scale})`,
            }
          : {
              bottom: isCompact ? 64 : 84,
              [isLefty ? 'right' : 'left']: isCompact ? 18 : 26,
            };

        return (
          <>
            {/* Virtual Joystick */}
            <div
              onTouchStart={handleJoyStart}
              onTouchMove={handleJoyMove}
              onTouchEnd={handleJoyEnd}
              onTouchCancel={handleJoyEnd}
              style={{
                position: 'absolute',
                ...joyStyle,
                width: isCustom ? 104 : joySize,
                height: isCustom ? 104 : joySize,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.16)',
                border: '2px solid rgba(255,255,255,0.45)',
                pointerEvents: 'auto',
                touchAction: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <div
                style={{
                  width: isCustom ? 42 : knobSize,
                  height: isCustom ? 42 : knobSize,
                  borderRadius: '50%',
                  background: 'rgba(229, 9, 20, 0.85)',
                  transform: `translate(${joyPos.x}px, ${joyPos.y}px)`,
                }}
              />
            </div>

            {/* Camera Look / Aim Swipe Area */}
            <div
              onTouchStart={handleLookStart}
              onTouchMove={handleLookMove}
              onTouchEnd={handleLookEnd}
              onTouchCancel={handleLookEnd}
              style={{
                position: 'absolute',
                top: 60,
                bottom: 0,
                [isLefty ? 'left' : 'right']: 0,
                width: isCustom ? '100%' : '58%',
                pointerEvents: 'auto',
                touchAction: 'none',
                zIndex: 0,
              }}
            />

            {isCustom ? (
              <>
                <button
                  onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.setAim?.(true); }}
                  onTouchEnd={() => touchInputRef?.current?.setAim?.(false)}
                  onTouchCancel={() => touchInputRef?.current?.setAim?.(false)}
                  style={{
                    position: 'absolute',
                    left: `${customHud.aim.x}%`,
                    top: `${customHud.aim.y}%`,
                    transform: `translate(-50%, -50%) scale(${customHud.aim.scale})`,
                    width: 56, height: 56, borderRadius: '50%',
                    background: isAiming ? '#e50914' : 'rgba(28, 5, 7, 0.78)',
                    color: '#fff', fontWeight: 900, fontSize: 11,
                    border: '2px solid #ffffff', pointerEvents: 'auto', touchAction: 'none',
                  }}
                >AIM</button>
                <button
                  onTouchStart={(e) => { e.preventDefault(); if (touchInputRef?.current) touchInputRef.current.jump = true; }}
                  style={{
                    position: 'absolute',
                    left: `${customHud.jump.x}%`,
                    top: `${customHud.jump.y}%`,
                    transform: `translate(-50%, -50%) scale(${customHud.jump.scale})`,
                    width: 56, height: 56, borderRadius: '50%',
                    background: 'rgba(28, 5, 7, 0.78)',
                    color: '#fff', fontWeight: 900, fontSize: 11,
                    border: '2px solid #fca5a5', pointerEvents: 'auto', touchAction: 'none',
                  }}
                >JUMP</button>
                <button
                  onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.triggerThrow?.(); }}
                  style={{
                    position: 'absolute',
                    left: `${customHud.throwBtn.x}%`,
                    top: `${customHud.throwBtn.y}%`,
                    transform: `translate(-50%, -50%) scale(${customHud.throwBtn.scale})`,
                    width: 74, height: 74, borderRadius: '50%',
                    background: 'linear-gradient(135deg, #e50914, #b20710)',
                    color: '#fff', fontWeight: 900, fontSize: 13,
                    border: '2px solid #ffffff', pointerEvents: 'auto', touchAction: 'none',
                    boxShadow: '0 6px 18px rgba(229,9,20,0.45)',
                  }}
                >THROW</button>
                {customHud.clawThrow?.visible && (
                  <button
                    onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.triggerThrow?.(); }}
                    style={{
                      position: 'absolute',
                      left: `${customHud.clawThrow.x}%`,
                      top: `${customHud.clawThrow.y}%`,
                      transform: `translate(-50%, -50%) scale(${customHud.clawThrow.scale})`,
                      width: 68, height: 68, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #e50914, #b20710)',
                      color: '#fff', fontWeight: 900, fontSize: 12,
                      border: '2px solid #ffffff', pointerEvents: 'auto', touchAction: 'none',
                      boxShadow: '0 6px 18px rgba(229,9,20,0.5)',
                    }}
                  >THROW</button>
                )}
              </>
            ) : (
              <>
                {/* Extra Top-Left Claw Throw Button (3-Finger Claw layout!) */}
                {isClaw && (
                  <button
                    onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.triggerThrow?.(); }}
                    style={{
                      position: 'absolute', top: 72, left: 18, width: 68, height: 68, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #e50914, #b20710)', color: '#ffffff',
                      fontWeight: 900, fontSize: 12, border: '2px solid #ffffff',
                      pointerEvents: 'auto', touchAction: 'none',
                      boxShadow: '0 6px 18px rgba(229,9,20,0.5)',
                    }}
                  >THROW</button>
                )}
                <div
                  style={{
                    position: 'absolute',
                    bottom: bottomGap,
                    [isLefty ? 'left' : 'right']: isCompact ? 14 : 22,
                    display: 'flex',
                    alignItems: 'flex-end',
                    gap: isCompact ? 8 : 11,
                    pointerEvents: 'auto',
                  }}
                >
                  <button
                    onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.setAim?.(true); }}
                    onTouchEnd={() => touchInputRef?.current?.setAim?.(false)}
                    onTouchCancel={() => touchInputRef?.current?.setAim?.(false)}
                    style={{
                      width: secSize, height: secSize, borderRadius: '50%',
                      background: isAiming ? '#e50914' : 'rgba(28, 5, 7, 0.78)',
                      color: '#fff', fontWeight: 900, fontSize: isCompact ? 10 : 11,
                      border: '2px solid #ffffff', touchAction: 'none',
                    }}
                  >AIM</button>
                  <button
                    onTouchStart={(e) => { e.preventDefault(); if (touchInputRef?.current) touchInputRef.current.jump = true; }}
                    style={{
                      width: secSize, height: secSize, borderRadius: '50%',
                      background: 'rgba(28, 5, 7, 0.78)', color: '#fff', fontWeight: 900,
                      fontSize: isCompact ? 10 : 11, border: '2px solid #fca5a5', touchAction: 'none',
                    }}
                  >JUMP</button>
                  <button
                    onTouchStart={(e) => { e.preventDefault(); touchInputRef?.current?.triggerThrow?.(); }}
                    style={{
                      width: throwSize, height: throwSize, borderRadius: '50%',
                      background: 'linear-gradient(135deg, #e50914, #b20710)',
                      color: '#fff', fontWeight: 900, fontSize: isCompact ? 11 : 13,
                      border: '2px solid #ffffff', touchAction: 'none',
                      boxShadow: '0 6px 18px rgba(229,9,20,0.45)',
                    }}
                  >THROW</button>
                </div>
              </>
            )}
          </>
        );
      })()}
    </div>
  );
}
