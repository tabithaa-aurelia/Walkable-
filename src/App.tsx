import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import { OfficerModal } from './components/OfficerModal';
import { PauseModal, TripCompleteModal } from './components/PauseAndCompleteModals';
import { SimulationCanvas, type SimulationApi } from './components/SimulationCanvas';
import { TicketModal } from './components/TicketModal';
import { TitleScreen } from './components/TitleScreen';
import { TunanetraVisionOverlay } from './components/TunanetraVisionOverlay';
import { createInitialPelicans } from './game/simLogic';
import type { GameState, HudSnapshot, McRole, TimeOfDay, TunanetraVisionMode } from './game/types';

function getInitialAutoStart(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('autostart') === '1';
}

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() =>
    getInitialAutoStart() ? 'playing' : 'title'
  );
  const [role, setRole] = useState<McRole>('reguler');
  const [visionMode, setVisionMode] = useState<TunanetraVisionMode>('normal');
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>('siang');
  const [muted, setMuted] = useState(false);
  const [voiceGuidanceEnabled, setVoiceGuidanceEnabled] = useState(true);
  const [cameraPreset, setCameraPreset] = useState<'follow' | 'overview'>('follow');
  const [activeModal, setActiveModal] = useState<'none' | 'ticket' | 'officer' | 'help_center'>('none');

  const apiRef = useRef<SimulationApi | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(() => ({
    gameState: getInitialAutoStart() ? 'playing' : 'title',
    role: 'reguler',
    comfort: 74,
    rvmPoints: 10,
    litterRecycled: 0,
    tripsCompleted: 0,
    ticket: null,
    timeOfDay: 'siang',
    activePrompt: null,
    pelicans: createInitialPelicans(),
    buses: [
      { id: 'bus-1', corridor: 'Koridor 1', etaSeconds: 10, phase: 'cruising', doorOpenProgress: 0 },
      { id: 'bus-2', corridor: 'Koridor 2', etaSeconds: 8, phase: 'cruising', doorOpenProgress: 0 },
    ],
    playerX: 0,
    playerZ: 0,
    playerYaw: 0,
    bollardAlarmActive: false,
    activeFines: [],
    notifications: [],
    tactileGuidanceBanner: null,
    voiceGuidanceEnabled: true,
    voiceGuidanceSubtitle: null,
    visionMode: 'normal',
    tunanetraStatus: null,
    muted: false,
    lastTripSummary: null,
  }));

  useEffect(() => {
    document.body.dataset.state = gameState;
  }, [gameState]);

  const handleSelectRole = useCallback((nextRole: McRole) => {
    setRole(nextRole);
    if (nextRole === 'tunanetra') {
      setVisionMode((prev) => (prev === 'normal' ? 'low_vision' : prev));
    } else {
      setVisionMode('normal');
    }
  }, []);

  const handleSelectVisionMode = useCallback(
    (nextMode: TunanetraVisionMode) => {
      if (role !== 'tunanetra') return;
      setVisionMode(nextMode);
      if (nextMode !== 'normal') {
        setCameraPreset('follow');
        apiRef.current?.setCameraPreset('follow');
      }
    },
    [role]
  );

  const handleCycleVisionMode = useCallback(() => {
    if (role !== 'tunanetra') return;
    setVisionMode((prev) => (prev === 'low_vision' ? 'total_blindness' : 'low_vision'));
    setCameraPreset('follow');
    apiRef.current?.setCameraPreset('follow');
  }, [role]);

  const handleExitFirstPerson = useCallback(() => {
    setVisionMode('normal');
  }, []);

  const handleStart = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    setActiveModal('none');
    setGameState('playing');
  }, []);

  // Enter/Space shortcut on Title Screen
  useEffect(() => {
    if (gameState !== 'title') return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Enter' || e.code === 'Space') {
        e.preventDefault();
        handleStart();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [gameState, handleStart]);

  const handleTogglePause = useCallback(() => {
    if (activeModal !== 'none') {
      setActiveModal('none');
      return;
    }
    setGameState((prev) => (prev === 'playing' ? 'paused' : prev === 'paused' ? 'playing' : prev));
  }, [activeModal]);

  const handleToggleCamera = useCallback(() => {
    setCameraPreset((prev) => {
      const next = prev === 'follow' ? 'overview' : 'follow';
      if (next === 'overview') {
        setVisionMode('normal');
      }
      apiRef.current?.setCameraPreset(next);
      return next;
    });
  }, []);

  const handleTripComplete = useCallback(
    (summary: NonNullable<HudSnapshot['lastTripSummary']>) => {
      setActiveModal('none');
      setHud((prev) => ({ ...prev, lastTripSummary: summary }));
      setGameState('gameover');
    },
    []
  );

  const handleContinueAfterTrip = useCallback(() => {
    apiRef.current?.resetForNewTrip();
    setCameraPreset('follow');
    setGameState('playing');
  }, []);

  const handleReturnTitle = useCallback(() => {
    setActiveModal('none');
    apiRef.current?.resetForNewTrip();
    setCameraPreset('follow');
    setGameState('title');
  }, []);

  return (
    <main className="relative h-screen w-screen overflow-hidden bg-slate-950">
      {/* Isolated 3D WebGL Viewport */}
      <SimulationCanvas
        gameState={gameState}
        role={role}
        visionMode={role === 'tunanetra' ? visionMode : 'normal'}
        timeOfDay={timeOfDay}
        muted={muted}
        voiceGuidanceEnabled={voiceGuidanceEnabled}
        modalOpen={activeModal !== 'none'}
        onHudUpdate={setHud}
        onOpenTicketModal={() => setActiveModal('ticket')}
        onOpenOfficerModal={(mode = 'officer') => setActiveModal(mode)}
        onTripComplete={handleTripComplete}
        onTogglePause={handleTogglePause}
        onToggleVoiceGuidance={() => setVoiceGuidanceEnabled((v) => !v)}
        onCycleVisionMode={handleCycleVisionMode}
        onExitFirstPerson={handleExitFirstPerson}
        apiRef={apiRef}
      />

      {/* Tunanetra Vision Simulation Overlays (Low Vision Blur/Vignette & Total Blindness Audio Visualizer) */}
      {(gameState === 'playing' || gameState === 'paused') && (
        <TunanetraVisionOverlay hud={hud} />
      )}

      {/* Title Screen & Character Selector */}
      {gameState === 'title' && (
        <TitleScreen
          selectedRole={role}
          visionMode={visionMode}
          onSelectRole={handleSelectRole}
          onSelectVisionMode={handleSelectVisionMode}
          onStart={handleStart}
        />
      )}

      {/* Playing HUD */}
      {gameState === 'playing' && (
        <GameHud
          hud={hud}
          cameraPreset={cameraPreset}
          onChangeTime={setTimeOfDay}
          onToggleCamera={handleToggleCamera}
          onToggleVoiceGuidance={() => setVoiceGuidanceEnabled((v) => !v)}
          onSelectVisionMode={handleSelectVisionMode}
          onCycleVisionMode={handleCycleVisionMode}
          onToggleMute={() => setMuted((m) => !m)}
          onPause={() => setGameState('paused')}
          onTriggerInteract={() => apiRef.current?.triggerInteract()}
        />
      )}

      {/* Interactive Ticket Machine Modal */}
      {gameState === 'playing' && activeModal === 'ticket' && (
        <TicketModal
          rvmPoints={hud.rvmPoints}
          role={role}
          onBuy={(corridor, payment) =>
            apiRef.current?.buyTicket(corridor, payment) ?? { ok: false, error: 'Simulasi belum siap' }
          }
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Interactive Officer / Mesin Pusat Bantuan Modal */}
      {gameState === 'playing' && (activeModal === 'officer' || activeModal === 'help_center') && (
        <OfficerModal
          mode={activeModal}
          busesSnapshot={hud.buses}
          onApplyComfort={(delta, msg) => apiRef.current?.applyOfficerComfort(delta, msg)}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Pause Modal */}
      {gameState === 'paused' && (
        <PauseModal
          comfort={hud.comfort}
          rvmPoints={hud.rvmPoints}
          tripsCompleted={hud.tripsCompleted}
          onResume={() => setGameState('playing')}
          onReturnTitle={handleReturnTitle}
        />
      )}

      {/* Trip Complete Modal */}
      {gameState === 'gameover' && hud.lastTripSummary && (
        <TripCompleteModal
          summary={hud.lastTripSummary}
          onContinueExplore={handleContinueAfterTrip}
          onReturnTitle={handleReturnTitle}
        />
      )}
    </main>
  );
}
