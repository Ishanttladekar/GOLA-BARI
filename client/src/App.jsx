import React, { useEffect, useRef, useState, useCallback } from 'react';
import { socket, getSessionId, SERVER_URL } from './network/socketClient.js';
import GameScene from './game/GameScene.jsx';
import GameHUD from './ui/GameHUD.jsx';
import SettingsModal, { loadSavedSettings, saveSettings } from './ui/SettingsModal.jsx';
import {
  MainMenuScreen,
  ModeSelectScreen,
  RoomChoiceScreen,
  LobbyScreen,
  LoadingScreen,
  PauseModal,
  ResultsScreen,
} from './ui/Menus.jsx';
import { soundEngine } from './audio/soundEngine.js';
import { MATCH_CONFIG, WEAPON_CONFIG } from '@shared/constants.js';

export default function App() {
  const [screen, setScreen] = useState('menu'); // menu | mode | room | lobby | loading | playing | results
  const [playerName, setPlayerName] = useState('SnowNinja');
  const [selectedMode, setSelectedMode] = useState('1v1');
  const [selectedVariant, setSelectedVariant] = useState('yuki');
  const [roomCodeInput, setRoomCodeInput] = useState('');
  const [room, setRoom] = useState(null);
  const [queueInfo, setQueueInfo] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [devTestMode, setDevTestMode] = useState(false);

  // Match state
  const [matchState, setMatchState] = useState(null);
  const [spawnPos, setSpawnPos] = useState({ x: 0, y: 1, z: -32, yaw: 0 });
  const [isPaused, setIsPaused] = useState(false);
  const [isAiming, setIsAiming] = useState(false);
  const [muted, setMuted] = useState(false);
  const [hitMarker, setHitMarker] = useState(null); // 'head' | 'body' | null
  const [eliminatedBy, setEliminatedBy] = useState(null);
  const [results, setResults] = useState(null);
  const [impacts, setImpacts] = useState([]);
  const [nearPowerup, setNearPowerup] = useState(false);

  // Persistent game settings: sensitivity (up to 6x), gyroscope, & mobile control layout
  const [settings, setSettings] = useState(() => loadSavedSettings());
  const [showSettings, setShowSettings] = useState(false);
  const [isCustomizingHud, setIsCustomizingHud] = useState(false);

  const handleUpdateSettings = useCallback((next) => {
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleSaveCustomHud = useCallback((nextHud) => {
    setSettings((prev) => {
      const updated = { ...prev, controlLayout: 'custom', customHud: nextHud };
      saveSettings(updated);
      return updated;
    });
    setIsCustomizingHud(false);
  }, []);

  const projectilesRef = useRef([]);
  const lastNetSendRef = useRef(0);
  const lastMatchUiUpdateRef = useRef(0);
  const matchStateRef = useRef(null);
  const nearPowerupRef = useRef(false);
  const touchInputRef = useRef({
    moveX: 0,
    moveY: 0,
    lookDeltaX: 0,
    lookDeltaY: 0,
    jump: false,
    sprint: false,
    triggerThrow: null,
    setAim: null,
    lookSensitivity: settings.look,
    scopeSensitivity: settings.scope,
    gyroEnabled: settings.gyroEnabled,
    gyroSensitivity: settings.gyroSensitivity,
  });
  touchInputRef.current.lookSensitivity = settings.look;
  touchInputRef.current.scopeSensitivity = settings.scope;
  touchInputRef.current.gyroEnabled = settings.gyroEnabled;
  touchInputRef.current.gyroSensitivity = settings.gyroSensitivity;

  const isTouchDevice =
    typeof window !== 'undefined' &&
    ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  const addImpact = useCallback((position, color = '#ffffff') => {
    const id = `imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setImpacts((prev) => [...prev.slice(-16), { id, position, color }]);
    setTimeout(() => {
      setImpacts((prev) => prev.filter((item) => item.id !== id));
    }, 450);
  }, []);

  // Check server devTestMode
  useEffect(() => {
    fetch(`${SERVER_URL}/health`)
      .then((r) => r.json())
      .then((d) => setDevTestMode(!!d.devTestMode))
      .catch(() => {});
  }, []);

  // Connect Socket.IO & bind listeners
  useEffect(() => {
    socket.connect();

    socket.on('room_updated', (data) => {
      setRoom(data);
    });

    socket.on('queue_joined', (info) => {
      setQueueInfo(info);
    });

    socket.on('match_started', (state) => {
      setQueueInfo(null);
      setErrorMsg('');
      setResults(null);
      setEliminatedBy(null);
      setIsPaused(false);
      projectilesRef.current = [];
      matchStateRef.current = state;
      setMatchState(state);
      const me = state.players.find((p) => p.id === socket.id);
      if (me) {
        setSpawnPos({ x: me.x, y: me.y, z: me.z, yaw: me.yaw || 0 });
      }
      setScreen('loading');
      setTimeout(() => setScreen('playing'), 900);
    });

    socket.on('match_state', (state) => {
      matchStateRef.current = state;
      const now = performance.now();
      // Throttle full-app React re-renders to ~8 Hz for zero-stutter 120 FPS
      if (now - lastMatchUiUpdateRef.current >= 120) {
        lastMatchUiUpdateRef.current = now;
        setMatchState(state);
      }
    });

    socket.on('snowball_spawned', (sb) => {
      if (sb.ownerId === socket.id) return;
      projectilesRef.current.push({
        ...sb,
        createdAt: performance.now(),
      });
    });

    socket.on('snowball_hit', (hit) => {
      const zone = hit.hitZone || (hit.isHeadshot ? 'head' : 'body');
      const burstColor = zone === 'head' ? '#facc15' : zone === 'leg' ? '#38bdf8' : '#fb923c';
      addImpact({ x: hit.x, y: hit.y, z: hit.z }, burstColor);
      if (hit.attackerId === socket.id) {
        soundEngine.playHit(hit.isHeadshot);
        setHitMarker(zone);
        setTimeout(() => setHitMarker(null), 550);
      } else if (hit.targetId === socket.id) {
        soundEngine.playHit(false);
      }
    });

    socket.on('player_eliminated', (ev) => {
      if (ev.victimId === socket.id) {
        setEliminatedBy(ev);
        soundEngine.playElimination();
      } else if (ev.attackerId === socket.id) {
        soundEngine.playElimination();
      }
    });

    socket.on('player_respawned', (sp) => {
      setEliminatedBy(null);
      setSpawnPos({ x: sp.x, y: sp.y, z: sp.z, yaw: sp.yaw || 0 });
    });

    socket.on('powerup_collected', (ev) => {
      if (ev.playerId === socket.id) {
        soundEngine.playPickup();
      }
    });

    socket.on('match_ended', (res) => {
      if (document.pointerLockElement) {
        document.exitPointerLock?.();
      }
      setResults(res);
      setScreen('results');
    });

    return () => {
      socket.off('room_updated');
      socket.off('queue_joined');
      socket.off('match_started');
      socket.off('match_state');
      socket.off('snowball_spawned');
      socket.off('snowball_hit');
      socket.off('player_eliminated');
      socket.off('player_respawned');
      socket.off('powerup_collected');
      socket.off('match_ended');
      socket.disconnect();
    };
  }, [addImpact]);

  // Esc key for Pause Menu during gameplay
  useEffect(() => {
    const onKey = (e) => {
      if (e.code === 'Escape' && screen === 'playing') {
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [screen]);

  const handleCreateRoom = () => {
    setErrorMsg('');
    socket.emit(
      'create_room',
      { playerName, mode: selectedMode, variant: selectedVariant, sessionId: getSessionId() },
      (res) => {
        if (res?.error) setErrorMsg(res.error);
        else setScreen('lobby');
      }
    );
  };

  const handleJoinRoom = () => {
    if (!roomCodeInput.trim()) {
      setErrorMsg('Please enter a room code.');
      return;
    }
    setErrorMsg('');
    socket.emit(
      'join_room',
      { code: roomCodeInput, playerName, variant: selectedVariant, sessionId: getSessionId() },
      (res) => {
        if (res?.error) setErrorMsg(res.error);
        else setScreen('lobby');
      }
    );
  };

  const handleJoinQueue = () => {
    setErrorMsg('');
    socket.emit(
      'join_queue',
      { playerName, mode: selectedMode, variant: selectedVariant, sessionId: getSessionId() },
      (res) => {
        if (res?.error) setErrorMsg(res.error);
      }
    );
  };

  const handleCancelQueue = () => {
    socket.emit('leave_queue');
    setQueueInfo(null);
  };

  const handleSelectVariant = (v) => {
    setSelectedVariant(v);
    socket.emit('update_variant', v);
  };

  const handleStartMatch = () => {
    setErrorMsg('');
    socket.emit('start_match', room?.code, (res) => {
      if (res?.error) setErrorMsg(res.error);
    });
  };

  const handleLeaveRoom = () => {
    socket.emit('leave_room');
    setRoom(null);
    setMatchState(null);
    setIsPaused(false);
    setScreen('mode');
  };

  const handleThrowSnowball = useCallback((origin, dir) => {
    const latest = matchStateRef.current;
    const me = latest?.players?.find((p) => p.id === socket.id);
    if (me && typeof me.ammo === 'number' && me.ammo <= 0) return;

    soundEngine.playThrow();
    const localTeam = me?.team || 'blue';
    projectilesRef.current.push({
      id: `local_${Date.now()}_${Math.random()}`,
      ownerId: socket.id,
      team: localTeam,
      x: origin.x,
      y: origin.y,
      z: origin.z,
      vx: dir.x * WEAPON_CONFIG.SNOWBALL_SPEED,
      vy: dir.y * WEAPON_CONFIG.SNOWBALL_SPEED,
      vz: dir.z * WEAPON_CONFIG.SNOWBALL_SPEED,
      createdAt: performance.now(),
    });
    socket.emit('throw_snowball', { origin, dir });
  }, []);

  const handlePositionUpdate = useCallback((data) => {
    const latest = matchStateRef.current;
    const me = latest?.players?.find((p) => p.id === socket.id);
    const stepInterval = me?.isSkating
      ? 260
      : data.isAiming
      ? 560
      : data.isSprinting
      ? 290
      : 460;
    if (data.isMoving && data.isGrounded && data.now - data.lastFootstepTime.current > stepInterval) {
      data.lastFootstepTime.current = data.now;
      const intensity = data.isAiming ? 0.65 : data.isSprinting ? 1.15 : 0.95;
      soundEngine.playFootstep(!!me?.isSkating, intensity);
    }

    const nextNear = !!(
      latest?.powerup?.active &&
      Math.hypot(data.x - latest.powerup.x, data.z - latest.powerup.z) <=
        MATCH_CONFIG.SKATING_PICKUP_RADIUS
    );
    if (nearPowerupRef.current !== nextNear) {
      nearPowerupRef.current = nextNear;
      setNearPowerup(nextNear);
    }

    if (data.now - lastNetSendRef.current >= 45) {
      lastNetSendRef.current = data.now;
      socket.emit('player_state', {
        x: data.x,
        y: data.y,
        z: data.z,
        yaw: data.yaw,
        pitch: data.pitch,
        isMoving: data.isMoving,
        isSprinting: data.isSprinting,
        isGrounded: data.isGrounded,
        isAiming: !!data.isAiming,
        moveForward: data.moveForward || 0,
        moveRight: data.moveRight || 0,
      });
    }
  }, []);

  const handleInteractPickup = useCallback(() => {
    socket.emit('pickup_powerup');
  }, []);

  const toggleMute = () => {
    setMuted((m) => {
      const next = !m;
      soundEngine.setMuted(next);
      return next;
    });
  };

  if (screen === 'menu') {
    return (
      <MainMenuScreen
        playerName={playerName}
        setPlayerName={setPlayerName}
        onPlay={() => setScreen('mode')}
      />
    );
  }

  if (screen === 'mode') {
    return (
      <ModeSelectScreen
        selectedMode={selectedMode}
        setSelectedMode={setSelectedMode}
        onNext={() => setScreen('room')}
        onBack={() => setScreen('menu')}
      />
    );
  }

  if (screen === 'room') {
    return (
      <RoomChoiceScreen
        selectedMode={selectedMode}
        roomCodeInput={roomCodeInput}
        setRoomCodeInput={setRoomCodeInput}
        queueInfo={queueInfo}
        errorMsg={errorMsg}
        onCreateRoom={handleCreateRoom}
        onJoinRoom={handleJoinRoom}
        onJoinQueue={handleJoinQueue}
        onCancelQueue={handleCancelQueue}
        onBack={() => setScreen('mode')}
      />
    );
  }

  if (screen === 'lobby') {
    return (
      <LobbyScreen
        room={room}
        myId={socket.id}
        selectedVariant={selectedVariant}
        onSelectVariant={handleSelectVariant}
        devTestMode={devTestMode}
        onFillBots={() => socket.emit('dev_fill_bots', room?.code)}
        onStartMatch={handleStartMatch}
        onLeaveRoom={handleLeaveRoom}
        errorMsg={errorMsg}
      />
    );
  }

  if (screen === 'loading') {
    return <LoadingScreen />;
  }

  if (screen === 'results') {
    return (
      <ResultsScreen
        results={results}
        isHost={room?.hostId === socket.id}
        onRematch={() => socket.emit('rematch', room?.code)}
        onReturnLobby={handleLeaveRoom}
      />
    );
  }

  const localPlayer = matchState?.players?.find((p) => p.id === socket.id);
  const remotePlayers = (matchState?.players || []).filter((p) => p.id !== socket.id);

  return (
    <div style={{ width: '100vw', height: '100vh', position: 'relative' }}>
      <GameScene
        localPlayer={localPlayer}
        remotePlayers={remotePlayers}
        spawnPos={spawnPos}
        powerup={matchState?.powerup}
        projectilesRef={projectilesRef}
        impacts={impacts}
        onAddImpact={addImpact}
        isPaused={isPaused}
        onThrowSnowball={handleThrowSnowball}
        onPositionUpdate={handlePositionUpdate}
        onInteractPickup={handleInteractPickup}
        touchInputRef={touchInputRef}
        onAimChange={setIsAiming}
      />

      <GameHUD
        scores={matchState?.scores}
        timeRemainingSec={matchState?.timeRemainingSec}
        localPlayer={localPlayer}
        killFeed={matchState?.killFeed}
        nearPowerup={nearPowerup}
        isAiming={isAiming}
        hitMarker={hitMarker}
        eliminatedBy={eliminatedBy}
        muted={muted}
        onToggleMute={toggleMute}
        onPause={() => setIsPaused(true)}
        onPickup={handleInteractPickup}
        onOpenSettings={() => setShowSettings(true)}
        controlLayout={settings.controlLayout}
        customHud={settings.customHud}
        isCustomizing={isCustomizingHud}
        onSaveCustomHud={handleSaveCustomHud}
        onCancelCustomHud={() => setIsCustomizingHud(false)}
        touchInputRef={touchInputRef}
        isTouchDevice={isTouchDevice}
      />

      {isPaused && !showSettings && !isCustomizingHud && (
        <PauseModal
          onResume={() => setIsPaused(false)}
          onOpenSettings={() => setShowSettings(true)}
          onLeave={handleLeaveRoom}
        />
      )}

      {showSettings && !isCustomizingHud && (
        <SettingsModal
          settings={settings}
          onChange={handleUpdateSettings}
          onStartCustomize={() => {
            setShowSettings(false);
            setIsCustomizingHud(true);
          }}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  );
}
