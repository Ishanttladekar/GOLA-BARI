import React from 'react';
import { Snowflake, Users, Swords, Copy, Play, Bot, Trophy, RotateCcw, Home } from 'lucide-react';
import { CHARACTER_VARIANTS } from '../game/AnimeCharacter.jsx';
import { GAME_MODES } from '@shared/constants.js';

function SnowyBackdrop() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'radial-gradient(circle at 50% 20%, #1e3a5f 0%, #0b1628 70%, #060d19 100%)',
        overflow: 'hidden',
        zIndex: 0,
      }}
    >
      {Array.from({ length: 28 }).map((_, i) => (
        <div
          key={i}
          style={{
            position: 'absolute',
            left: `${(i * 37) % 100}%`,
            top: -20,
            width: 4 + (i % 5) * 2,
            height: 4 + (i % 5) * 2,
            borderRadius: '50%',
            background: 'rgba(224, 242, 254, 0.7)',
            animation: `snowfallBg ${5 + (i % 6)}s linear ${(i % 5) * 0.9}s infinite`,
          }}
        />
      ))}
    </div>
  );
}

const cardStyle = {
  background: 'rgba(15, 23, 42, 0.78)',
  backdropFilter: 'blur(16px)',
  border: '1px solid rgba(125, 211, 252, 0.3)',
  borderRadius: 20,
  padding: '30px 34px',
  width: 'min(92vw, 560px)',
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.55)',
  zIndex: 1,
};

const btnPrimary = {
  background: 'linear-gradient(135deg, #0284c7, #38bdf8)',
  color: '#ffffff',
  padding: '13px 22px',
  borderRadius: 12,
  fontWeight: 800,
  fontSize: 16,
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
  boxShadow: '0 8px 22px rgba(56, 189, 248, 0.35)',
};

const btnSecondary = {
  background: 'rgba(30, 41, 59, 0.9)',
  color: '#e2e8f0',
  padding: '12px 18px',
  borderRadius: 12,
  fontWeight: 700,
  fontSize: 15,
  border: '1px solid rgba(148, 163, 184, 0.3)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  gap: 8,
};

export function MainMenuScreen({ playerName, setPlayerName, onPlay }) {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, padding: '0 24px', overflow: 'hidden' }}>
      <SnowyBackdrop />
      {/* Blue Team Hero Showcase (Left) */}
      <div
        style={{
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            width: 'clamp(140px, 18vw, 240px)',
            aspectRatio: '2 / 3',
            borderRadius: 18,
            overflow: 'hidden',
            border: '2px solid rgba(56, 189, 248, 0.7)',
            boxShadow: '0 16px 40px rgba(56, 189, 248, 0.25)',
            background: '#0f172a',
          }}
        >
          <img
            src="/avatars/blue_hero.jpg"
            alt="Blue Team Hero"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
          />
        </div>
        <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 2, color: '#38bdf8' }}>BLUE TEAM</div>
      </div>

      <div style={cardStyle}>
        <div style={{ textAlign: 'center', marginBottom: 26 }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: '#38bdf8', fontWeight: 800, fontSize: 13, letterSpacing: 2 }}>
            <Snowflake size={18} /> WINTER ANIME TEAM DEATHMATCH
          </div>
          <h1
            style={{
              fontSize: 48,
              fontWeight: 900,
              letterSpacing: 2,
              marginTop: 6,
              background: 'linear-gradient(180deg, #ffffff 20%, #7dd3fc 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            GOLA BAARI
          </h1>
          <p style={{ color: '#94a3b8', fontSize: 14, marginTop: 6 }}>
            3D Snowball Combat • Headshot Eliminations • Skating Shoes Power-Up
          </p>
        </div>

        <div style={{ marginBottom: 20 }}>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, color: '#bae6fd', marginBottom: 6 }}>
            FIGHTER NAME
          </label>
          <input
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            maxLength={16}
            placeholder="Enter your name..."
            style={{
              width: '100%',
              padding: '12px 14px',
              borderRadius: 10,
              background: 'rgba(15, 23, 42, 0.9)',
              border: '1px solid rgba(125, 211, 252, 0.4)',
              color: '#f8fafc',
              fontSize: 16,
              fontWeight: 600,
            }}
          />
        </div>

        <button onClick={onPlay} style={{ ...btnPrimary, width: '100%' }}>
          <Swords size={20} /> ENTER ARENA
        </button>
      </div>

      {/* Red Team Hero Showcase (Right) */}
      <div
        style={{
          zIndex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 8,
        }}
      >
        <div
          style={{
            width: 'clamp(140px, 18vw, 240px)',
            aspectRatio: '2 / 3',
            borderRadius: 18,
            overflow: 'hidden',
            border: '2px solid rgba(251, 113, 133, 0.7)',
            boxShadow: '0 16px 40px rgba(244, 63, 94, 0.25)',
            background: '#0f172a',
          }}
        >
          <img
            src="/avatars/red_hero.jpg"
            alt="Red Team Hero"
            style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'top' }}
          />
        </div>
        <div style={{ fontSize: 12, fontWeight: 900, letterSpacing: 2, color: '#fb7185' }}>RED TEAM</div>
      </div>
    </div>
  );
}

export function ModeSelectScreen({ selectedMode, setSelectedMode, onNext, onBack }) {
  return (
    <div style={{ position: 'relative', width: '100vw', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <SnowyBackdrop />
      <div style={cardStyle}>
        <h2 style={{ fontSize: 26, fontWeight: 900, marginBottom: 6 }}>SELECT GAME MODE</h2>
        <p style={{ color: '#94a3b8', fontSize: 14, marginBottom: 20 }}>
          First team or player to 30 eliminations wins the match.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
          {Object.entries(GAME_MODES).map(([key, cfg]) => {
            const active = selectedMode === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedMode(key)}
                style={{
                  padding: '18px 10px',
                  borderRadius: 14,
                  background: active ? 'rgba(14, 165, 233, 0.25)' : 'rgba(30, 41, 59, 0.7)',
                  border: active ? '2px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.25)',
                  color: '#f8fafc',
                  textAlign: 'center',
                }}
              >
                <div style={{ fontSize: 26, fontWeight: 900, color: active ? '#38bdf8' : '#e2e8f0' }}>
                  {cfg.label}
                </div>
                <div style={{ fontSize: 12, color: '#94a3b8', marginTop: 4 }}>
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
        <h2 style={{ fontSize: 24, fontWeight: 900, marginBottom: 4 }}>
          {selectedMode.toUpperCase()} MATCHMAKING
        </h2>
        <p style={{ color: '#94a3b8', fontSize: 13, marginBottom: 20 }}>
          Join public matchmaking or play with friends in a private room.
        </p>

        {errorMsg && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fecaca', padding: '10px 14px', borderRadius: 10, marginBottom: 14, fontSize: 13 }}>
            {errorMsg}
          </div>
        )}

        {queueInfo ? (
          <div style={{ textAlign: 'center', padding: '24px 12px', background: 'rgba(30, 41, 59, 0.7)', borderRadius: 14, marginBottom: 16 }}>
            <div style={{ fontSize: 18, fontWeight: 800, color: '#38bdf8' }}>Searching for Players...</div>
            <div style={{ fontSize: 14, color: '#cbd5e1', marginTop: 6 }}>
              Queue ({queueInfo.mode}): {queueInfo.position} / {queueInfo.needed} players ready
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
                  padding: '11px 14px',
                  borderRadius: 10,
                  background: 'rgba(15, 23, 42, 0.9)',
                  border: '1px solid rgba(148, 163, 184, 0.35)',
                  color: '#f8fafc',
                  fontWeight: 800,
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
      <div style={{ ...cardStyle, width: 'min(94vw, 680px)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div>
            <div style={{ fontSize: 12, color: '#38bdf8', fontWeight: 800 }}>
              {room?.mode?.toUpperCase()} WAITING LOBBY ({room?.players?.length || 0}/{maxPlayers})
            </div>
            <div style={{ fontSize: 24, fontWeight: 900, display: 'flex', alignItems: 'center', gap: 10 }}>
              ROOM: {room?.code}
              <button onClick={copyCode} title="Copy Room Code" style={{ ...btnSecondary, padding: '5px 10px', fontSize: 12 }}>
                <Copy size={14} /> Copy
              </button>
            </div>
          </div>
          <button onClick={onLeaveRoom} style={btnSecondary}>Leave</button>
        </div>

        {errorMsg && (
          <div style={{ background: 'rgba(239, 68, 68, 0.2)', border: '1px solid #ef4444', color: '#fecaca', padding: '8px 12px', borderRadius: 8, marginBottom: 12, fontSize: 13 }}>
            {errorMsg}
          </div>
        )}

        {/* Teams Roster */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginBottom: 18 }}>
          <div style={{ background: 'rgba(37, 99, 235, 0.16)', border: '1px solid rgba(56, 189, 248, 0.4)', borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#60a5fa', marginBottom: 8 }}>BLUE TEAM</div>
            {bluePlayers.map((p) => (
              <div key={p.id} style={{ padding: '6px 8px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: 8, marginBottom: 6, fontSize: 13, fontWeight: 700 }}>
                {p.name} {p.id === myId ? '(You)' : ''} {p.isBot ? '🤖' : ''}
              </div>
            ))}
          </div>
          <div style={{ background: 'rgba(220, 38, 38, 0.16)', border: '1px solid rgba(248, 113, 113, 0.4)', borderRadius: 12, padding: 12 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#f87171', marginBottom: 8 }}>RED TEAM</div>
            {redPlayers.map((p) => (
              <div key={p.id} style={{ padding: '6px 8px', background: 'rgba(15, 23, 42, 0.6)', borderRadius: 8, marginBottom: 6, fontSize: 13, fontWeight: 700 }}>
                {p.name} {p.id === myId ? '(You)' : ''} {p.isBot ? '🤖' : ''}
              </div>
            ))}
          </div>
        </div>

        {/* Character Selection */}
        <div style={{ marginBottom: 18 }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: '#bae6fd', marginBottom: 8 }}>SELECT ANIME FIGHTER</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
            {CHARACTER_VARIANTS.map((c) => {
              const active = selectedVariant === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => onSelectVariant(c.id)}
                  style={{
                    padding: '10px 6px',
                    borderRadius: 10,
                    background: active ? 'rgba(56, 189, 248, 0.25)' : 'rgba(30, 41, 59, 0.7)',
                    border: active ? '2px solid #38bdf8' : '1px solid rgba(148, 163, 184, 0.2)',
                    color: '#f8fafc',
                    textAlign: 'center',
                  }}
                >
                  <div style={{ fontSize: 14, fontWeight: 800 }}>{c.name}</div>
                  <div style={{ fontSize: 10, color: '#94a3b8' }}>{c.title}</div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Host Controls */}
        <div style={{ display: 'flex', gap: 10 }}>
          {isHost && devTestMode && (room?.players?.length || 0) < maxPlayers && (
            <button onClick={onFillBots} style={{ ...btnSecondary, flex: 1 }}>
              <Bot size={18} /> Fill Bots (Dev)
            </button>
          )}
          {isHost ? (
            <button onClick={onStartMatch} style={{ ...btnPrimary, flex: 2 }}>
              <Play size={18} /> Start Match
            </button>
          ) : (
            <div style={{ flex: 1, textAlign: 'center', color: '#94a3b8', fontSize: 14, padding: 12 }}>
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
        <Snowflake size={48} color="#38bdf8" style={{ animation: 'floatSlow 2s ease-in-out infinite' }} />
        <h2 style={{ fontSize: 28, fontWeight: 900, marginTop: 14 }}>ENTERING WINTER ARENA...</h2>
        <p style={{ color: '#94a3b8', marginTop: 6 }}>Synchronizing players & snowballs</p>
      </div>
    </div>
  );
}

export function PauseModal({ onResume, onLeave }) {
  return (
    <div style={{ position: 'fixed', inset: 0, background: 'rgba(6, 13, 25, 0.72)', backdropFilter: 'blur(6px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 30 }}>
      <div style={{ ...cardStyle, width: 'min(90vw, 380px)', textAlign: 'center' }}>
        <h2 style={{ fontSize: 26, fontWeight: 900, marginBottom: 18 }}>GAME PAUSED</h2>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <button onClick={onResume} style={btnPrimary}>Resume Match</button>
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
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <Trophy size={44} color="#facc15" style={{ marginBottom: 6 }} />
          <h2 style={{ fontSize: 32, fontWeight: 900, color: results?.winner === 'red' ? '#f87171' : '#38bdf8' }}>
            {winnerText}
          </h2>
          <div style={{ fontSize: 18, fontWeight: 800, color: '#cbd5e1', marginTop: 4 }}>
            Blue {results?.scores?.blue ?? 0} — {results?.scores?.red ?? 0} Red
          </div>
        </div>

        <div style={{ maxHeight: 260, overflowY: 'auto', marginBottom: 20 }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr style={{ color: '#94a3b8', borderBottom: '1px solid rgba(148,163,184,0.25)', textAlign: 'left' }}>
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
                  <tr key={p.id} style={{ borderBottom: '1px solid rgba(148,163,184,0.12)' }}>
                    <td style={{ padding: '8px 6px', fontWeight: 700 }}>{p.name}</td>
                    <td style={{ padding: '8px 6px', color: p.team === 'blue' ? '#60a5fa' : '#f87171', fontWeight: 700 }}>
                      {p.team.toUpperCase()}
                    </td>
                    <td style={{ padding: '8px 6px', fontWeight: 800 }}>{p.kills}</td>
                    <td style={{ padding: '8px 6px' }}>{p.deaths}</td>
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
