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
      {/* Top Center: Blue vs Red Score */}
      <div
        style={{
          position: 'absolute',
          top: 14,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          alignItems: 'center',
          gap: 14,
          background: 'rgba(11, 22, 40, 0.78)',
          backdropFilter: 'blur(10px)',
          padding: '8px 22px',
          borderRadius: 14,
          border: '1px solid rgba(148, 163, 184, 0.35)',
          boxShadow: '0 8px 24px rgba(0,0,0,0.35)',
        }}
      >
        <div style={{ textAlign: 'center', minWidth: 54 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#38bdf8', letterSpacing: 1 }}>BLUE</div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, color: '#60a5fa' }}>
            {scores?.blue ?? 0}
          </div>
        </div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#94a3b8' }}>
          / {MATCH_CONFIG.WIN_SCORE}
        </div>
        <div style={{ textAlign: 'center', minWidth: 54 }}>
          <div style={{ fontSize: 10, fontWeight: 700, color: '#f87171', letterSpacing: 1 }}>RED</div>
          <div style={{ fontSize: 28, fontWeight: 900, lineHeight: 1, color: '#f87171' }}>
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
            background: 'rgba(11, 22, 40, 0.78)',
            backdropFilter: 'blur(10px)',
            padding: '8px 14px',
            borderRadius: 10,
            border: '1px solid rgba(148, 163, 184, 0.3)',
            fontFamily: 'Rajdhani, sans-serif',
            fontSize: 20,
            fontWeight: 700,
            letterSpacing: 1,
          }}
        >
          {formatTime(timeRemainingSec)}
        </div>
        <button
          onClick={onToggleMute}
          title={muted ? 'Unmute' : 'Mute'}
          style={{
            background: 'rgba(11, 22, 40, 0.78)',
            color: '#e2e8f0',
            padding: 9,
            borderRadius: 10,
            border: '1px solid rgba(148, 163, 184, 0.3)',
          }}
        >
          {muted ? <VolumeX size={18} /> : <Volume2 size={18} />}
        </button>
        <button
          onClick={onPause}
          title="Pause (Esc)"
          style={{
            background: 'rgba(11, 22, 40, 0.78)',
            color: '#e2e8f0',
            padding: 9,
            borderRadius: 10,
            border: '1px solid rgba(148, 163, 184, 0.3)',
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
          background: 'rgba(11, 22, 40, 0.78)',
          backdropFilter: 'blur(10px)',
          padding: '8px 14px',
          borderRadius: 10,
          border: '1px solid rgba(148, 163, 184, 0.3)',
          display: 'flex',
          gap: 14,
          fontSize: 13,
          fontWeight: 700,
        }}
      >
        <span style={{ color: '#38bdf8' }}>KILLS: {localPlayer?.kills ?? 0}</span>
        <span style={{ color: '#f87171' }}>DEATHS: {localPlayer?.deaths ?? 0}</span>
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

      {/* Bottom Left: Health & Active Buffs */}
      <div
        style={{
          position: 'absolute',
          bottom: 18,
          left: 18,
          width: 240,
          background: 'rgba(11, 22, 40, 0.8)',
          backdropFilter: 'blur(10px)',
          padding: '12px 14px',
          borderRadius: 12,
          border: '1px solid rgba(148, 163, 184, 0.3)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6, fontSize: 13, fontWeight: 700 }}>
          <span>HEALTH</span>
          <span style={{ color: health > 50 ? '#38bdf8' : health > 25 ? '#fbbf24' : '#ef4444' }}>
            {Number.isInteger(health) ? health : health.toFixed(2)} / 100
          </span>
        </div>
        <div style={{ width: '100%', height: 10, background: '#1e293b', borderRadius: 6, overflow: 'hidden' }}>
          <div
            style={{
              width: `${Math.max(0, health)}%`,
              height: '100%',
              background:
                health > 50
                  ? 'linear-gradient(90deg, #0284c7, #38bdf8)'
                  : health > 25
                  ? '#f59e0b'
                  : '#ef4444',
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
            background: 'rgba(11, 22, 40, 0.8)',
            backdropFilter: 'blur(10px)',
            padding: '10px 16px',
            borderRadius: 12,
            border: '1px solid rgba(148, 163, 184, 0.3)',
            textAlign: 'right',
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 900,
              color: ammo <= 5 ? '#f87171' : ammo <= 15 ? '#fbbf24' : '#e0f2fe',
            }}
          >
            ❄️ {ammo} / {MATCH_CONFIG.MAX_SNOWBALLS}
          </div>
          {ammo <= 0 && (
            <div style={{ fontSize: 11, fontWeight: 800, color: '#f87171' }}>
              NO SNOWBALLS LEFT
            </div>
          )}
          <div style={{ fontSize: 11, color: '#94a3b8', marginTop: 3 }}>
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
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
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
