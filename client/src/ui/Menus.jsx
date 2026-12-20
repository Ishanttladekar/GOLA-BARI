import React from 'react';
import { Snowflake, Users, Swords, Copy, Play, Bot, Trophy, RotateCcw, Home, Sparkles } from 'lucide-react';
import { CHARACTER_VARIANTS } from '../game/AnimeCharacter.jsx';
import { GAME_MODES } from '@shared/constants.js';

function SnowyBackdrop() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background:
          'radial-gradient(circle at 50% 10%, #b91c1c 0%, #6b0910 38%, #1c0507 78%, #0d0203 100%)',
        overflow: 'hidden',
        zIndex: 0,
      }}
    >
      {/* Subtle white holiday glow along top */}
      <div
        style={{
          position: 'absolute',
          top: -120,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '90vw',
          height: 260,
          background: 'radial-gradient(ellipse, rgba(255,255,255,0.22) 0%, transparent 72%)',
        }}
      />
      {/* Bottom white snowbank gradient */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: '18vh',
          background: 'linear-gradient(180deg, transparent 0%, rgba(255,241,242,0.16) 100%)',
        }}
      />
      {Array.from({ length: 34 }).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${(i * 29) % 100}%`,
            top: -20,
            width: 3 + (i % 5) * 2,
            height: 3 + (i % 5) * 2,
            borderRadius: '50%',
            background: i % 5 === 0 ? 'rgba(255, 224, 130, 0.85)' : 'rgba(255, 255, 255, 0.88)',
            boxShadow: '0 0 8px rgba(255,255,255,0.55)',
            animation: `snowfallBg ${5 + (i % 6)}s linear ${(i % 5) * 0.8}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

const candyStripe = {
  position: 'absolute',
  top: 0,
  left: 0,
  right: 0,
  height: 7,
  background: 'repeating-linear-gradient(45deg, #e50914 0px, #e50914 14px, #ffffff 14px, #ffffff 28px)',
};

const cardStyle = {
  position: 'relative',
  overflow: 'hidden',
  background: 'linear-gradient(165deg, rgba(255, 255, 255, 0.97) 0%, rgba(255, 241, 242, 0.96) 55%, rgba(254, 226, 226, 0.95) 100%)',
  border: '2px solid rgba(255, 255, 255, 0.9)',
  borderRadius: 22,
  padding: '34px 34px 30px',
  width: 'min(92vw, 560px)',
  color: '#1c0507',
  boxShadow: '0 28px 70px rgba(0, 0, 0, 0.65), 0 0 40px rgba(229, 9, 20, 0.25)',
  zIndex: 1,
};

const btnPrimary = {
  background: 'linear-gradient(135deg, #e50914 0%, #ff2e3a 55%, #b20710 100%)',
  color: '#ffffff',
  padding: '15px 24px',
  borderRadius: 12,
  fontWeight: 900,
  fontSize: 16,
  letterSpacing: 1.2,
  textTransform: 'uppercase',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 10,
  boxShadow: '0 10px 26px rgba(229, 9, 20, 0.45), inset 0 1px 0 rgba(255,255,255,0.3)',
};

const btnSecondary = {
  background: 'linear-gradient(135deg, #ffffff 0%, #fff1f2 100%)',
  color: '#b20710',
  padding: '13px 20px',
  borderRadius: 12,
  fontWeight: 800,
  fontSize: 14,
  letterSpacing: 0.6,
  textTransform: 'uppercase',
  border: '2px solid #fecdd3',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  boxShadow: '0 4px 12px rgba(178, 7, 16, 0.12)',
};

function HeroPoster({ src, alt, label, accent, glow }) {
  return (
    <div style={{ zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
      <div
        style={{
          width: 'clamp(135px, 17vw, 235px)',
          aspectRatio: '2 / 3',
          borderRadius: 16,
          overflow: 'hidden',
          border: `3px solid #ffffff`,
          boxShadow: `0 22px 48px rgba(0,0,0,0.65), 0 0 28px ${glow}`,
          background: '#1c0507',
          position: 'relative',
        }}
      >
        <img
          src={src}
          alt={alt}
          style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
        />
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'linear-gradient(180deg, transparent 62%, rgba(28,5,7,0.88) 100%)',
          }}
        />
        <div
          style={{
            position: 'absolute',
            bottom: 10,
            left: 0,
            right: 0,
            textAlign: 'center',
            fontSize: 13,
            fontWeight: 900,
            letterSpacing: 2,
            color: accent,
          }}
        >
          {label}
        </div>
      </div>
    </div>
  );
}

export function MainMenuScreen({ playerName, setPlayerName, onPlay }) {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, padding: '0 24px', overflow: 'hidden' }}>
      <SnowyBackdrop />

      <HeroPoster
        src="/avatars/blue_hero.jpg"
        alt="Blue Team Hero"
        label="❄ BLUE TEAM"
        accent="#bae6fd"
        glow="rgba(56,189,248,0.4)"
      />

      <div style={cardStyle}>
        <div style={candyStripe} />
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              background: 'linear-gradient(135deg, #e50914, #b20710)',
              color: '#ffffff',
              fontWeight: 900,
              fontSize: 11,
              letterSpacing: 2,
              padding: '5px 14px',
              borderRadius: 999,
              boxShadow: '0 4px 12px rgba(229,9,20,0.35)',
            }}
          >
            <Sparkles size={13} /> CHRISTMAS SPECIAL EDITION 🎄
          </div>
          <h1
            style={{
              fontSize: 54,
              fontWeight: 900,
              letterSpacing: 2.5,
              marginTop: 10,
              lineHeight: 1,
              background: 'linear-gradient(180deg, #e50914 15%, #990610 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              filter: 'drop-shadow(0 3px 0 rgba(255,255,255,0.9))',
            }}
          >
            GOLA BAARI
          </h1>
          <p style={{ color: '#7f1d1d', fontSize: 14, fontWeight: 700, marginTop: 8 }}>
            3D Snowball Combat • Headshot Finish • Holiday Arena
          </p>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 900, color: '#991b1b', letterSpacing: 1.2, marginBottom: 6 }}>
            FIGHTER NAME
          </label>
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={16}
            placeholder="Enter your name..."
            style={{
              width: '100%',
              padding: '13px 16px',
              borderRadius: 12,
              background: '#ffffff',
              border: '2px solid #fca5a5',
              color: '#1c0507',
              fontSize: 16,
              fontWeight: 800,
            }}
          />
        </div>

        <button onClick={onPlay} style={{ ...btnPrimary, width: '100%', animation: 'pulseGlow 2.4s ease-in-out infinite' }}>
          <Swords size={21} /> PLAY NOW
        </button>
      </div>

      <HeroPoster
        src="/avatars/red_hero.jpg"
        alt="Red Team Hero"
        label="🎄 RED TEAM"
        accent="#fecaca"
        glow="rgba(229,9,20,0.5)"
      />
    </div>
  );
}

export function ModeSelectScreen({ selectedMode, setSelectedMode, onNext, onBack }) {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={cardStyle}>
        <div style={candyStripe} />
        <h2 style={{ fontSize: 28, fontWeight: 900, color: '#991b1b', letterSpacing: 1, marginBottom: 6 }}>
          SELECT GAME MODE
        </h2>
        <p style={{ color: '#7f1d1d', fontSize: 14, fontWeight: 600, marginBottom: 22 }}>
          First team to 30 eliminations wins the Christmas Trophy!
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
          {Object.entries(GAME_MODES).map(([key, cfg]) => {
            const active = selectedMode === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedMode(key)}
                style={{
                  padding: '20px 10px',
                  borderRadius: 14,
                  background: active
                    ? 'linear-gradient(135deg, #e50914, #b20710)'
                    : '#ffffff',
                  border: active ? '2px solid #990610' : '2px solid #fecdd3',
                  color: active ? '#ffffff' : '#1c0507',
                  textAlign: 'center',
                  boxShadow: active ? '0 10px 24px rgba(229,9,20,0.38)' : '0 4px 10px rgba(0,0,0,0.06)',
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 900 }}>
                  {cfg.label}
                </div>
                <div style={{ fontSize: 12, fontWeight: 700, opacity: 0.85, marginTop: 4 }}>
                  {cfg.maxPlayers} Players
                </div>
              </button>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          <button onClick={onBack} style={{ ...btnSecondary, flex: 1 }}>Back</button>
          <button onClick={onNext} style={{ ...btnPrimary, flex: 2 }}>Continue</button>
        </div>
      </div>
    </div>
  );
}

export function RoomChoiceScreen({
  selectedMode,
  roomCodeInput,
  setRoomCodeInput,
  queueInfo,
  errorMsg,
  onCreateRoom,
  onJoinRoom,
  onJoinQueue,
  onCancelQueue,
  onBack,
}) {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={cardStyle}>
        <div style={candyStripe} />
        <h2 style={{ fontSize: 26, fontWeight: 900, color: '#991b1b', marginBottom: 4 }}>
          {selectedMode.toUpperCase()} MATCHMAKING
        </h2>
        <p style={{ color: '#7f1d1d', fontSize: 13, fontWeight: 600, marginBottom: 20 }}>
          Join public matchmaking or play with friends in a private room.
        </p>

        {errorMsg && (
          <div style={{ background: '#fee2e2', border: '2px solid #e50914', color: '#991b1b', padding: '10px 14px', borderRadius: 10, marginBottom: 14, fontSize: 13, fontWeight: 700 }}>
            {errorMsg}
          </div>
        )}

        {queueInfo ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', background: '#fff1f2', border: '2px solid #fda4af', borderRadius: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 19, fontWeight: 900, color: '#e50914' }}>Searching for Players...</div>
            <div style={{ fontSize: 14, fontWeight: 700, color: '#7f1d1d', marginTop: 6 }}>
              Queue ({queueInfo.mode}): {queueInfo.position} / {queueInfo.needed} ready
            </div>
            <button onClick={onCancelQueue} style={{ ...btnSecondary, margin: '16px auto 0' }}>
              Cancel Queue
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, marginBottom: 18 }}>
            <button onClick={onJoinQueue} style={btnPrimary}>
              <Users size={18} /> Public Matchmaking ({selectedMode})
            </button>
            <button onClick={onCreateRoom} style={btnSecondary}>
              Create Private Room
            </button>
            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
              <input
                value={roomCodeInput}
                onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                maxLength={8}
                style={{
                  flex: 1,
                  padding: '12px 14px',
                  borderRadius: 12,
                  background: '#ffffff',
                  border: '2px solid #fca5a5',
                  color: '#1c0507',
                  fontWeight: 900,
                  letterSpacing: 2,
                }}
              />
              <button onClick={onJoinRoom} style={btnSecondary}>Join Room</button>
            </div>
          </div>
        )}

        <button onClick={onBack} style={{ ...btnSecondary, width: '100%' }}>Back</button>
      </div>
    </div>
  );
}

export function LobbyScreen({
  room,
  myId,
  selectedVariant,
  onSelectVariant,
  devTestMode,
  onFillBots,
  onStartMatch,
  onLeaveRoom,
  errorMsg,
}) {
  const isHost = room?.hostId === myId;
  const maxPlayers = GAME_MODES[room?.mode]?.maxPlayers || 2;
  const bluePlayers = (room?.players || []).filter((p) => p.team === 'blue');
  const redPlayers = (room?.players || []).filter((p) => p.team === 'red');

  const copyCode = () => {
    navigator.clipboard?.writeText(room?.code || '');
  };

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={{ ...cardStyle, width: 'min(94vw, 700px)' }}>
        <div style={candyStripe} />
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, color: '#e50914', fontWeight: 900, letterSpacing: 1.4 }}>
              🎄 {room?.mode?.toUpperCase()} WAITING LOBBY ({room?.players?.length || 0}/{maxPlayers})
            </div>
            <div style={{ fontSize: 26, fontWeight: 900, color: '#1c0507', display: 'flex', alignItems: 'center', gap: 10 }}>
              ROOM: {room?.code}
              <button onClick={copyCode} title="Copy Room Code" style={{ ...btnSecondary, padding: '6px 12px', fontSize: 12 }}>
                <Copy size={14} /> Copy
              </button>
            </div>
          </div>
          <button onClick={onLeaveRoom} style={btnSecondary}>Leave</button>
        </div>

        {errorMsg && (
          <div style={{ background: '#fee2e2', border: '2px solid #e50914', color: '#991b1b', padding: '8px 12px', borderRadius: 10, marginBottom: 12, fontSize: 13, fontWeight: 700 }}>
            {errorMsg}
          </div>
        )}

        {/* Teams Roster */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
          <div style={{ background: '#eff6ff', border: '2px solid #60a5fa', borderRadius: 14, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#1d4ed8', marginBottom: 8 }}>❄ BLUE TEAM</div>
            {bluePlayers.map((p) => (
              <div key={p.id} style={{ padding: '7px 10px', background: '#ffffff', borderRadius: 9, marginBottom: 6, fontSize: 13, fontWeight: 800, color: '#1e3a8a', boxShadow: '0 2px 6px rgba(0,0,0,0.06)' }}>
                {p.name} {p.id === myId ? '(You)' : ''} {p.isBot ? '🤖' : ''}
              </div>
            ))}
          </div>
          <div style={{ background: '#fef2f2', border: '2px solid #f87171', borderRadius: 14, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 900, color: '#b91c1c', marginBottom: 8 }}>🎄 RED TEAM</div>
            {redPlayers.map((p) => (
              <div key={p.id} style={{ padding: '7px 10px', background: '#ffffff', borderRadius: 9, marginBottom: 6, fontSize: 13, fontWeight: 800, color: '#991b1b', boxShadow: '0 2px 6px rgba(0,0,0,0.06)' }}>
                {p.name} {p.id === myId ? '(You)' : ''} {p.isBot ? '🤖' : ''}
              </div>
            ))}
          </div>
        </div>

        {/* Character Selection */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 900, color: '#991b1b', letterSpacing: 1, marginBottom: 8 }}>
            SELECT FIGHTER
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {CHARACTER_VARIANTS.map((c) => {
              const active = selectedVariant === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectVariant(c.id)}
                  style={{
                    padding: '11px 6px',
                    borderRadius: 12,
                    background: active ? 'linear-gradient(135deg, #e50914, #b20710)' : '#ffffff',
                    border: active ? '2px solid #990610' : '2px solid #fecdd3',
                    color: active ? '#ffffff' : '#1c0507',
                    textAlign: 'center',
                    boxShadow: active ? '0 8px 18px rgba(229,9,20,0.35)' : 'none',
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 900 }}>{c.name}</div>
                  <div style={{ fontSize: 10, fontWeight: 700, opacity: 0.85 }}>{c.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Host Controls */}
        <div style={{ display: 'flex', gap: 10 }}>
          {isHost && devTestMode && (room?.players?.length || 0) < maxPlayers && (
            <button onClick={onFillBots} style={{ ...btnSecondary, flex: 1 }}>
              <Bot size={18} /> Fill Bots
            </button>
          )}
          {isHost ? (
            <button onClick={onStartMatch} style={{ ...btnPrimary, flex: 2 }}>
              <Play size={18} /> Start Match
            </button>
          ) : (
            <div style={{ flex: 1, textAlign: 'center', color: '#7f1d1d', fontWeight: 700, fontSize: 14, padding: 12 }}>
              Waiting for host to start the match...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function LoadingScreen() {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={{ zIndex: 1, textAlign: 'center' }}>
        <Snowflake size={56} color="#ffffff" style={{ animation: 'floatSlow 2s ease-in-out infinite', filter: 'drop-shadow(0 0 18px rgba(229,9,20,0.75))' }} />
        <h2 style={{ fontSize: 32, fontWeight: 900, letterSpacing: 2, color: '#ffffff', marginTop: 14 }}>
          ENTERING CHRISTMAS ARENA...
        </h2>
        <p style={{ color: '#fecaca', fontWeight: 700, marginTop: 6 }}>
          Packing fresh snowballs & warming up fighters
        </p>
      </div>
    </div>
  );
}

export function PauseModal({ onResume, onOpenSettings, onLeave }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(28, 5, 7, 0.78)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 30 }}>
      <div style={{ ...cardStyle, width: 'min(90vw, 390px)', textAlign: 'center' }}>
        <div style={candyStripe} />
        <h2 style={{ fontSize: 28, fontWeight: 900, color: '#991b1b', marginBottom: 18 }}>
          GAME PAUSED
        </h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button onClick={onResume} style={btnPrimary}>Resume Match</button>
          <button onClick={onOpenSettings} style={btnSecondary}>⚙ Settings (Sensitivity / Gyro / Controls)</button>
          <button onClick={onLeave} style={btnSecondary}>Return to Lobby</button>
        </div>
      </div>
    </div>
  );
}

export function ResultsScreen({ results, isHost, onRematch, onReturnLobby }) {
  const winnerText =
    results?.winner === 'blue'
      ? 'BLUE TEAM VICTORY!'
      : results?.winner === 'red'
      ? 'RED TEAM VICTORY!'
      : 'MATCH DRAW!';

  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={{ ...cardStyle, width: 'min(94vw, 660px)' }}>
        <div style={candyStripe} />
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Trophy size={48} color="#e50914" style={{ marginBottom: 6 }} />
          <h2 style={{ fontSize: 34, fontWeight: 900, color: results?.winner === 'blue' ? '#1d4ed8' : '#e50914' }}>
            {winnerText}
          </h2>
          <div style={{ fontSize: 18, fontWeight: 900, color: '#7f1d1d', marginTop: 4 }}>
            Blue {results?.scores?.blue ?? 0} — {results?.scores?.red ?? 0} Red
          </div>
        </div>

        <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ color: '#991b1b', borderBottom: '2px solid #fecdd3', textAlign: 'left' }}>
                <th style={{ padding: '8px 6px' }}>Player</th>
                <th style={{ padding: '8px 6px' }}>Team</th>
                <th style={{ padding: '8px 6px' }}>Kills</th>
                <th style={{ padding: '8px 6px' }}>Deaths</th>
              </tr>
            </thead>
            <tbody>
              {(results?.players || [])
                .slice()
                .sort((a, b) => b.kills - a.kills)
                .map((p) => (
                  <tr key={p.id} style={{ borderBottom: '1px solid #fee2e2' }}>
                    <td style={{ padding: '8px 6px', fontWeight: 800, color: '#1c0507' }}>{p.name}</td>
                    <td style={{ padding: '8px 6px', color: p.team === 'blue' ? '#1d4ed8' : '#b91c1c', fontWeight: 800 }}>
                      {p.team.toUpperCase()}
                    </td>
                    <td style={{ padding: '8px 6px', fontWeight: 900, color: '#e50914' }}>{p.kills}</td>
                    <td style={{ padding: '8px 6px', fontWeight: 700, color: '#7f1d1d' }}>{p.deaths}</td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>

        <div style={{ display: 'flex', gap: 12 }}>
          {isHost && (
            <button onClick={onRematch} style={{ ...btnPrimary, flex: 1 }}>
              <RotateCcw size={18} /> Play Again
            </button>
          )}
          <button onClick={onReturnLobby} style={{ ...btnSecondary, flex: 1 }}>
            <Home size={18} /> Return to Lobby
          </button>
        </div>
      </div>
    </div>
  );
}
