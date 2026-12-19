import React, { useRef, useState } from 'react';
import { Volume2, VolumeX, Crosshair, Zap, Skull, Shield, Pause } from 'lucide-react';
import { MATCH_CONFIG } from '@shared/constants.js';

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
  touchInputRef,
  isTouchDevice,
}) {
  const [joyPos, setJoyPos] = useState({ x: 0, y: 0 });
  const joyOrigin = useRef(null);
  const lookOrigin = useRef(null);

  const health = Math.round((localPlayer?.health ?? 100) * 100) / 100;
  const ammo = localPlayer?.ammo ?? MATCH_CONFIG.MAX_SNOWBALLS;
  const isSkating = localPlayer?.isSkating;
  const skatingSec = Math.ceil((localPlayer?.skatingRemainingMs || 0) / 1000);
  const respawnSec = Math.ceil((localPlayer?.respawnInMs || 0) / 1000);

  const handleJoyStart = (e) => {
    const t = e.touches[0];
    joyOrigin.current = { x: t.clientX, y: t.clientY };
  };
  const handleJoyMove = (e) => {
    if (!joyOrigin.current || !touchInputRef?.current) return;
    const t = e.touches[0];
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
  const handleJoyEnd = () => {
    joyOrigin.current = null;
    setJoyPos({ x: 0, y: 0 });
    if (touchInputRef?.current) {
      touchInputRef.current.moveX = 0;
      touchInputRef.current.moveY = 0;
    }
  };

  const handleLookStart = (e) => {
    const t = e.touches[0];
    lookOrigin.current = { x: t.clientX, y: t.clientY };
  };
  const handleLookMove = (e) => {
    if (!lookOrigin.current || !touchInputRef?.current) return;
    const t = e.touches[0];
    touchInputRef.current.lookDeltaX += t.clientX - lookOrigin.current.x;
    touchInputRef.current.lookDeltaY += t.clientY - lookOrigin.current.y;
    lookOrigin.current = { x: t.clientX, y: t.clientY };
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

      {/* Bottom Left: Netflix Red/White Health Card */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          left: 18,
          width: 245,
          background: 'linear-gradient(145deg, #ffffff 0%, #fff1f2 100%)',
          color: '#1c0507',
          padding: '12px 16px',
          borderRadius: 14,
          border: '2px solid #e50914',
          boxShadow: '0 8px 22px rgba(178, 7, 16, 0.28)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, fontWeight: 900 }}>
          <span style={{ color: '#991b1b' }}>HEALTH</span>
          <span style={{ color: health > 50 ? '#b20710' : health > 25 ? '#d97706' : '#dc2626' }}>
            {Number.isInteger(health) ? health : health.toFixed(2)} / 100
          </span>
        </div>
        <div style={{ width: '100%', height: 12, background: '#fee2e2', borderRadius: 99, overflow: 'hidden', border: '1px solid #fca5a5' }}>
          <div
            style={{
              width: `${Math.max(0, health)}%`,
              height: '100%',
              background:
                health > 50
                  ? 'linear-gradient(90deg, #b20710, #e50914, #ff4d58)'
                  : health > 25
                  ? '#f59e0b'
                  : '#991b1b',
              transition: 'width 0.15s ease',
            }}
          />
        </div>

        {isSkating && (
          <div
            style={{
              marginTop: 8,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#38bdf8',
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            <Zap size={14} /> SKATING BOOST: {skatingSec}s
          </div>
        )}
        {localPlayer?.spawnProtected && (
          <div
            style={{
              marginTop: 6,
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              color: '#a5f3fc',
              fontSize: 11,
              fontWeight: 700,
            }}
          >
            <Shield size={13} /> SPAWN PROTECTED
          </div>
        )}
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

      {/* Mobile Touch Controls */}
      {isTouchDevice && localPlayer?.alive && (
        <>
          {/* Left Virtual Joystick */}
          <div
            onTouchStart={handleJoyStart}
            onTouchMove={handleJoyMove}
            onTouchEnd={handleJoyEnd}
            style={{
              position: 'absolute',
              bottom: 90,
              left: 26,
              width: 104,
              height: 104,
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.12)',
              border: '2px solid rgba(255,255,255,0.28)',
              pointerEvents: 'auto',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <div
              style={{
                width: 42,
                height: 42,
                borderRadius: '50%',
                background: 'rgba(56, 189, 248, 0.75)',
                transform: `translate(${joyPos.x}px, ${joyPos.y}px)`,
              }}
            />
          </div>

          {/* Right Look Area */}
          <div
            onTouchStart={handleLookStart}
            onTouchMove={handleLookMove}
            style={{
              position: 'absolute',
              top: 70,
              right: 0,
              width: '45%',
              height: '55%',
              pointerEvents: 'auto',
            }}
          />

          {/* Action Buttons */}
          <div
            style={{
              position: 'absolute',
              bottom: 30,
              right: 22,
              display: 'flex',
              gap: 12,
              pointerEvents: 'auto',
            }}
          >
            <button
              onTouchStart={() => {
                if (touchInputRef?.current) touchInputRef.current.jump = true;
              }}
              style={{
                width: 58,
                height: 58,
                borderRadius: '50%',
                background: 'rgba(15, 23, 42, 0.75)',
                color: '#fff',
                fontWeight: 800,
                border: '2px solid #94a3b8',
              }}
            >
              JUMP
            </button>
            <button
              onTouchStart={() => touchInputRef?.current?.triggerThrow?.()}
              style={{
                width: 72,
                height: 72,
                borderRadius: '50%',
                background: 'rgba(14, 165, 233, 0.85)',
                color: '#fff',
                fontWeight: 900,
                border: '2px solid #bae6fd',
              }}
            >
              THROW
            </button>
          </div>
        </>
      )}
    </div>
  );
}
