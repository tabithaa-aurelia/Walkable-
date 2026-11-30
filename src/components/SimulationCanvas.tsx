import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { soundEngine } from '../game/audio';
import {
  applyComfortDelta,
  canBoardBus,
  CCTV_ZONE_SPECS,
  CITRA_GROUP_X,
  CITRA_GROUP_Z,
  computeBusEtaSeconds,
  createInitialBollards,
  createInitialPelicans,
  evaluateBollardSensor,
  findNearestCctv,
  findNearestIdlePelicanButton,
  findNearestRvm,
  getJalanLayangPose,
  getLightingForTime,
  getNeGroundLaneOffset,
  HALTE_BUS_STOP_NE_U,
  HALTE_BUS_STOP_SW_U,
  HALTE_BYPASS_U,
  HALTE_NE_S,
  HALTE_NE_U,
  HALTE_SW_S,
  HALTE_SW_U,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_S_DECK_S,
  LAYANG_S_RAMP_N0,
  NE_HALTE_BYPASS_U,
  NE_TACTILE_WIDE_U,
  purchaseTicket,
  ROAD_HALF_WIDTH,
  ROAD_S_MAX,
  ROAD_S_MIN,
  ROLE_CONFIG,
  RVM_S,
  RVM_U,
  SCHOOL_GATE_S,
  stepBus,
  stepLitterItems,
  stepPelican,
  stepVehicles,
  suToWorld,
  TACTILE_GUIDE_U,
  triggerPelican,
  WIDE_MEDIAN_HALF_WIDTH,
  WIDE_MEDIAN_U,
  WIDEN_S_END,
  WIDEN_S_FLAT_END,
  WIDEN_S_FLAT_START,
  WIDEN_S_START,
  worldToSU,
  ZEBRA_1_S,
  ZEBRA_2_S,
} from '../game/simLogic';
import {
  buildTactileCornerGraph,
  computeRelativeSide,
  VoiceGuidanceController,
} from '../game/tactileGuidance';
import type {
  ActiveFineBadge,
  BollardClusterState,
  BusState,
  CctvState,
  GameState,
  HudSnapshot,
  InteractablePrompt,
  LitterItem,
  McRole,
  NpcKind,
  NpcLitterPhase,
  PelicanState,
  TactileVoiceCategory,
  TechNotification,
  TicketInfo,
  TimeOfDay,
  TunanetraVisionMode,
  VehicleState,
} from '../game/types';
import {
  buildBusMesh,
  buildCharacterMesh,
  buildLitterMesh,
  buildSekolahXWorld,
  buildVehicleMesh,
  type CharacterHandles,
  type PiezoTileVisual,
  type SmartTactileNode,
  type StreetLampVisual,
} from '../game/worldBuilder';

export interface SimulationApi {
  triggerInteract: () => void;
  buyTicket: (corridor: 'Koridor 1' | 'Koridor 2', payment: 'QRIS' | 'Kartu Pelajar' | 'Poin RVM') => {
    ok: boolean;
    error?: string;
  };
  applyOfficerComfort: (delta: number, message: string) => void;
  resetForNewTrip: () => void;
  setCameraPreset: (preset: 'follow' | 'overview') => void;
}

interface SimulationCanvasProps {
  gameState: GameState;
  role: McRole;
  visionMode: TunanetraVisionMode;
  timeOfDay: TimeOfDay;
  muted: boolean;
  voiceGuidanceEnabled: boolean;
  modalOpen: boolean;
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onOpenTicketModal: () => void;
  onOpenOfficerModal: (mode?: 'officer' | 'help_center') => void;
  onTripComplete: (summary: {
    corridor: string;
    routeName: string;
    comfort: number;
    rvmPoints: number;
    tripsCompleted: number;
  }) => void;
  onTogglePause: () => void;
  onToggleVoiceGuidance: () => void;
  onCycleVisionMode: () => void;
  onExitFirstPerson: () => void;
  apiRef: React.MutableRefObject<SimulationApi | null>;
}

interface NpcActor {
  id: string;
  kind: NpcKind;
  handles: CharacterHandles;
  s: number;
  u: number;
  dirSign: 1 | -1;
  speed: number;
  mode: 'sidewalk' | 'waiting_halte' | 'boarding';
  targetHalte?: 'halte_ne' | 'halte_sw';
  walkPhase: number;
  canLitter: boolean;
  litterPhase: NpcLitterPhase;
  litterCooldown: number;
  phaseTimer: number;
  droppedPos: { s: number; u: number } | null;
  targetRvm: { id: string; s: number; u: number } | null;
  lockedCctvId: string | null;
  bottleMesh?: THREE.Group;
}

const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();
const _move = new THREE.Vector3();
const _camDelta = new THREE.Vector3();
const _targetFocus = new THREE.Vector3();
const _desiredCamPos = new THREE.Vector3();
const _projVec = new THREE.Vector3();
const _beamTargetVec = new THREE.Vector3();
const _piezoBaseEmissive = new THREE.Color(0xfde047);
const _piezoBoostEmissive = new THREE.Color(0xe0f2fe);

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function SimulationCanvas({
  gameState,
  role,
  visionMode,
  timeOfDay,
  muted,
  voiceGuidanceEnabled,
  modalOpen,
  onHudUpdate,
  onOpenTicketModal,
  onOpenOfficerModal,
  onTripComplete,
  onTogglePause,
  onToggleVoiceGuidance,
  onCycleVisionMode,
  onExitFirstPerson,
  apiRef,
}: SimulationCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  // Latest React props stored in refs so WebGL effect never tears down
  const gameStateRef = useRef(gameState);
  const roleRef = useRef(role);
  const visionModeRef = useRef(visionMode);
  const timeOfDayRef = useRef(timeOfDay);
  const voiceGuidanceEnabledRef = useRef(voiceGuidanceEnabled);
  const modalOpenRef = useRef(modalOpen);
  const callbacksRef = useRef({
    onHudUpdate,
    onOpenTicketModal,
    onOpenOfficerModal,
    onTripComplete,
    onTogglePause,
    onToggleVoiceGuidance,
    onCycleVisionMode,
    onExitFirstPerson,
  });

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    roleRef.current = role;
  }, [role]);

  useEffect(() => {
    visionModeRef.current = visionMode;
  }, [visionMode]);

  useEffect(() => {
    timeOfDayRef.current = timeOfDay;
  }, [timeOfDay]);

  useEffect(() => {
    modalOpenRef.current = modalOpen;
  }, [modalOpen]);

  useEffect(() => {
    soundEngine.muted = muted;
  }, [muted]);

  useEffect(() => {
    voiceGuidanceEnabledRef.current = voiceGuidanceEnabled;
    soundEngine.setVoiceGuidanceEnabled(voiceGuidanceEnabled);
  }, [voiceGuidanceEnabled]);

  useEffect(() => {
    callbacksRef.current = {
      onHudUpdate,
      onOpenTicketModal,
      onOpenOfficerModal,
      onTripComplete,
      onTogglePause,
      onToggleVoiceGuidance,
      onCycleVisionMode,
      onExitFirstPerson,
    };
  }, [
    onHudUpdate,
    onOpenTicketModal,
    onOpenOfficerModal,
    onTripComplete,
    onTogglePause,
    onToggleVoiceGuidance,
    onCycleVisionMode,
    onExitFirstPerson,
  ]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);

    const canvas = renderer.domElement;
    canvas.style.display = 'block';
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.setAttribute('data-testid', 'sim-canvas');
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const initLighting = getLightingForTime(timeOfDayRef.current);
    scene.background = new THREE.Color(initLighting.skyColor);
    scene.fog = new THREE.FogExp2(initLighting.fogColor, 0.0042);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    scene.environment = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(
      52,
      (container.clientWidth || window.innerWidth) / (container.clientHeight || window.innerHeight),
      0.6,
      920
    );
    camera.position.set(-22, 24, -20);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI / 2 - 0.07;
    controls.minDistance = 6;
    controls.maxDistance = 175;
    controls.enablePan = false;

    // 3-Point Warm/Cool Lighting Rig
    const hemiLight = new THREE.HemisphereLight(
      initLighting.hemiSky,
      initLighting.hemiGround,
      initLighting.hemiIntensity
    );
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(initLighting.sunColor, initLighting.sunIntensity);
    const sunOffset = new THREE.Vector3(32, 52, -22);
    sunLight.position.copy(sunOffset);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    sunLight.shadow.radius = 2.5;
    const d = 56;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 140;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.025;
    scene.add(sunLight);
    scene.add(sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.44);
    rimLight.position.set(-30, 18, 30);
    scene.add(rimLight);

    // Build Kawasan Sekolah X 3D World
    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const world = buildSekolahXWorld(maxAniso);
    scene.add(world.worldGroup);

    // Simulation Mutable State
    const spawnPos = suToWorld(SCHOOL_GATE_S, NE_TACTILE_WIDE_U + 0.8);
    const simState = {
      comfort: 74,
      rvmPoints: 10,
      litterRecycled: 0,
      tripsCompleted: 0,
      ticket: null as TicketInfo | null,
      playerX: spawnPos.x,
      playerZ: spawnPos.z,
      playerYaw: Math.PI / 4,
      playerWalkDist: 0,
      unsafeCrossCooldown: 0,
      activePrompt: null as InteractablePrompt | null,
      notifications: [] as TechNotification[],
      notifSeq: 1,
      lastTripSummary: null as HudSnapshot['lastTripSummary'],
      cameraPreset: 'follow' as 'follow' | 'overview',
      prevGameState: gameStateRef.current,
      prevRole: roleRef.current,
      pelicanChimeAccum: 0,
      totemRefreshAccum: 0,
      cctvSimTimer: 7.5,
      cctvRoundRobin: 0,
      hudEmitAccum: 0,
      titleOrbitAngle: 0.4,
      activeSmartWaves: [] as Array<{
        chainId: string;
        nextSeqIndex: number;
        dir: 1 | -1;
        remainingSteps: number;
        stepTimer: number;
        stepOffset: number;
      }>,
      playerPrevTactileId: -1,
      tactileChimeCooldown: 0,
      hasSteppedSmartTactile: false,
      tactileBannerTimer: 0,
      tactileBannerText: '',
      tactileBannerZone: 'sidewalk' as 'crosswalk' | 'halte' | 'sidewalk',
      voiceSubtitleTimer: 0,
      voiceSubtitleText: '',
      voiceSubtitleCategory: 'straight' as TactileVoiceCategory,
      fpvYaw: Math.PI / 4,
      fpvPitch: -0.1,
      prevFpv: false,
      prevCanvasFilter: '',
      caneTapTimer: 0,
      caneSweepSide: 1 as 1 | -1,
      trafficHumTimer: 0,
      busBeaconTimer: 0,
      lastDockedNotifiedId: '' as string,
      tunanetraOnTactile: true,
      tunanetraOnRoad: false,
      tunanetraOffPathDir: null as 'kiri' | 'kanan' | 'depan' | null,
      tunanetraTrafficDist: null as number | null,
      audioPulseSeq: 0,
      lastAudioLabel: 'Siap Menavigasi Jalur Pemandu',
    };

    const halteNeWorld = suToWorld(HALTE_NE_S, NE_TACTILE_WIDE_U);
    const halteSwWorld = suToWorld(HALTE_SW_S, -TACTILE_GUIDE_U);
    const halteLandmarks = [
      { id: 'halte_ne', x: halteNeWorld.x, z: halteNeWorld.z },
      { id: 'halte_sw', x: halteSwWorld.x, z: halteSwWorld.z },
    ];
    const tactileCorners = buildTactileCornerGraph(world.smartTactileNodes, halteLandmarks);
    const voiceController = new VoiceGuidanceController();

    const smartChainMap = new Map<string, SmartTactileNode[]>();
    for (const stNode of world.smartTactileNodes) {
      let arr = smartChainMap.get(stNode.chainId);
      if (!arr) {
        arr = [];
        smartChainMap.set(stNode.chainId, arr);
      }
      arr.push(stNode);
    }
    for (const arr of smartChainMap.values()) {
      arr.sort((a, b) => a.seqIndex - b.seqIndex);
    }

    const pushNotification = (title: string, detail: string, tone: 'positive' | 'warning' | 'info') => {
      simState.notifications = [
        {
          id: simState.notifSeq++,
          title,
          detail,
          tone,
          timestamp: Date.now(),
        },
        ...simState.notifications.slice(0, 2),
      ];
    };

    // Player Mesh (rebuild on role change)
    let playerChar = buildCharacterMesh(roleRef.current, world.contactShadowTex);
    playerChar.group.position.set(simState.playerX, 0.18, simState.playerZ);
    playerChar.group.rotation.y = simState.playerYaw;
    scene.add(playerChar.group);

    // First-person sweeping white cane (visible in Low Vision POV)
    const fpvCaneGroup = new THREE.Group();
    const fpvCaneShaftGeo = new THREE.CylinderGeometry(0.012, 0.014, 1.38, 10);
    const fpvCaneShaftMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      emissive: 0xe2e8f0,
      emissiveIntensity: 0.45,
      roughness: 0.3,
    });
    const fpvCaneShaft = new THREE.Mesh(fpvCaneShaftGeo, fpvCaneShaftMat);
    fpvCaneShaft.position.set(0, 0, 0.69);
    fpvCaneShaft.rotation.x = Math.PI / 2;
    fpvCaneGroup.add(fpvCaneShaft);
    const fpvCaneBandGeo = new THREE.CylinderGeometry(0.014, 0.015, 0.22, 10);
    const fpvCaneBandMat = new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 0.65,
      roughness: 0.3,
    });
    const fpvCaneBand = new THREE.Mesh(fpvCaneBandGeo, fpvCaneBandMat);
    fpvCaneBand.position.set(0, 0, 1.15);
    fpvCaneBand.rotation.x = Math.PI / 2;
    fpvCaneGroup.add(fpvCaneBand);
    const fpvCaneTipGeo = new THREE.SphereGeometry(0.024, 10, 10);
    const fpvCaneTipMat = new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xfde047,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    });
    const fpvCaneTip = new THREE.Mesh(fpvCaneTipGeo, fpvCaneTipMat);
    fpvCaneTip.position.set(0, 0, 1.38);
    fpvCaneGroup.add(fpvCaneTip);
    fpvCaneGroup.visible = false;
    scene.add(fpvCaneGroup);

    // Pelicans
    const pelicans: PelicanState[] = createInitialPelicans();

    // Dense Retractable Bollards along sidewalk curb edges
    const bollards: BollardClusterState[] = createInitialBollards();

    // 6 AI Litter Detection CCTVs
    const cctvs: CctvState[] = CCTV_ZONE_SPECS.map((z) => ({
      ...z,
      alertTimer: 0,
    }));

    // Litter collectibles near RVM & widened Sekolah X sidewalk
    const litterItems: LitterItem[] = [
      { id: 'lit-1', s: 14.5, u: 20.6, collected: false, respawnTimer: 0, kind: 'bottle' },
      { id: 'lit-2', s: 19.2, u: 20.1, collected: false, respawnTimer: 0, kind: 'can' },
      { id: 'lit-3', s: -12.0, u: 21.1, collected: false, respawnTimer: 0, kind: 'bottle' },
      { id: 'lit-4', s: 1.5, u: 20.8, collected: false, respawnTimer: 0, kind: 'can' },
    ];
    for (const item of litterItems) {
      const m = buildLitterMesh(item.kind);
      const wp = suToWorld(item.s, item.u);
      m.position.set(wp.x, 0.19, wp.z);
      world.litterMeshes.set(item.id, m);
      scene.add(m);
    }

    // Autonomous Vehicles (Left-hand traffic: +s forward on left NE ground road, -s toward camera on right SW road)
    const vehicles: VehicleState[] = [
      { id: 'car-1', kind: 'car', dirSign: -1, s: 44, u: -2.7, baseU: -2.7, speed: 9.5, maxSpeed: 10.0, colorHex: 0xf8fafc, isViolator: false, violatorState: 'cruising', violatorCooldown: 0, targetBollardId: null },
      { id: 'car-2', kind: 'car', dirSign: -1, s: 16, u: -2.7, baseU: -2.7, speed: 9.0, maxSpeed: 9.5, colorHex: 0x3b82f6, isViolator: false, violatorState: 'cruising', violatorCooldown: 0, targetBollardId: null },
      { id: 'car-3', kind: 'car', dirSign: 1, s: -24, u: 2.4 + getNeGroundLaneOffset(-24), baseU: 2.4, speed: 9.5, maxSpeed: 10.2, colorHex: 0xef4444, isViolator: false, violatorState: 'cruising', violatorCooldown: 0, targetBollardId: null },
      { id: 'car-4', kind: 'car', dirSign: 1, s: 14, u: 2.4 + getNeGroundLaneOffset(14), baseU: 2.4, speed: 8.8, maxSpeed: 9.4, colorHex: 0xeab308, isViolator: false, violatorState: 'cruising', violatorCooldown: 0, targetBollardId: null },
      { id: 'moto-v1', kind: 'motorcycle', dirSign: 1, s: -20, u: 5.8 + getNeGroundLaneOffset(-20), baseU: 5.8, speed: 9.5, maxSpeed: 10.0, colorHex: 0xdc2626, isViolator: true, violatorState: 'cruising', violatorCooldown: 3.5, targetBollardId: null },
      { id: 'moto-v2', kind: 'motorcycle', dirSign: 1, s: 12, u: 5.8 + getNeGroundLaneOffset(12), baseU: 5.8, speed: 9.2, maxSpeed: 9.8, colorHex: 0xf97316, isViolator: true, violatorState: 'cruising', violatorCooldown: 9.0, targetBollardId: null },
      { id: 'moto-3', kind: 'motorcycle', dirSign: -1, s: 28, u: -5.6, baseU: -5.6, speed: 9.0, maxSpeed: 9.8, colorHex: 0x0ea5e9, isViolator: false, violatorState: 'cruising', violatorCooldown: 0, targetBollardId: null },
    ];
    const vehicleMeshes = new Map<string, THREE.Group>();
    for (const v of vehicles) {
      const m = buildVehicleMesh(v.kind, v.colorHex, world.contactShadowTex, world.vehicleHeadBeamMat);
      vehicleMeshes.set(v.id, m);
      scene.add(m);
    }

    // Dedicated vehicles crossing the NE elevated Jalan Layang half (LAYANG_U = 4.5, continuous SE deck & NW Sekolah X ramp)
    const flyoverDespawnS = Math.min(LAYANG_S_DECK_S, 240);
    const flyoverVehicles: Array<{
      id: string;
      s: number;
      u: number;
      dirSign: 1 | -1;
      speed: number;
      mesh: THREE.Group;
    }> = [
      {
        id: 'flyover-car-1',
        s: 42,
        u: 2.8,
        dirSign: -1,
        speed: 10.5,
        mesh: buildVehicleMesh('car', 0xf8fafc, world.contactShadowTex, world.vehicleHeadBeamMat),
      },
      {
        id: 'flyover-car-2',
        s: 92,
        u: 6.2,
        dirSign: -1,
        speed: 10.0,
        mesh: buildVehicleMesh('car', 0x1e293b, world.contactShadowTex, world.vehicleHeadBeamMat),
      },
      {
        id: 'flyover-car-3',
        s: 148,
        u: 6.2,
        dirSign: -1,
        speed: 10.2,
        mesh: buildVehicleMesh('car', 0x94a3b8, world.contactShadowTex, world.vehicleHeadBeamMat),
      },
      {
        id: 'flyover-car-4',
        s: 204,
        u: 2.8,
        dirSign: -1,
        speed: 10.4,
        mesh: buildVehicleMesh('car', 0x3b82f6, world.contactShadowTex, world.vehicleHeadBeamMat),
      },
    ];
    for (const fv of flyoverVehicles) {
      scene.add(fv.mesh);
    }

    // Two Scheduled Public Transit BRT Buses (left-hand traffic: +s on NE Halte, -s on SW Halte)
    const buses: BusState[] = [
      {
        id: 'bus-1',
        corridor: 'Koridor 1',
        routeName: 'Sekolah X – Terminal Pusat',
        dirSign: -1,
        s: 78,
        u: HALTE_BUS_STOP_SW_U,
        speed: 8.5,
        maxSpeed: 9.0,
        phase: 'cruising',
        dockTimer: 0,
        doorOpenProgress: 0,
        targetHalteId: 'halte_sw',
      },
      {
        id: 'bus-2',
        corridor: 'Koridor 2',
        routeName: 'Sekolah X – Stasiun Kota',
        dirSign: 1,
        s: -28,
        u: HALTE_BUS_STOP_NE_U,
        speed: 8.5,
        maxSpeed: 9.0,
        phase: 'cruising',
        dockTimer: 0,
        doorOpenProgress: 0,
        targetHalteId: 'halte_ne',
      },
    ];
    const busVisuals = new Map<
      string,
      { group: THREE.Group; doorLeft: THREE.Mesh; doorRight: THREE.Mesh }
    >();
    const busHeadLight = new THREE.PointLight(0xfef9c3, 0, 20, 1.6);
    busHeadLight.position.set(0, 1.0, 5.6);
    for (const b of buses) {
      const bm = buildBusMesh(b.corridor, maxAniso, world.contactShadowTex, world.vehicleHeadBeamMat);
      if (b.id === 'bus-2') {
        bm.group.add(busHeadLight);
      }
      busVisuals.set(b.id, bm);
      scene.add(bm.group);
    }

    // Diverse Animated NPCs (Elderly, Child, Pregnant, Wheelchair, Blind, Student, Adult Male/Female, plus scripted Litter Offenders)
    const npcSpecs: Array<{
      id: string;
      kind: NpcKind;
      variantIndex: number;
      s: number;
      u: number;
      dirSign: 1 | -1;
      mode: 'sidewalk' | 'waiting_halte';
      targetHalte?: 'halte_ne' | 'halte_sw';
      canLitter?: boolean;
      litterCooldown?: number;
    }> = [
      { id: 'npc-offender', kind: 'student', variantIndex: 0, s: -12.0, u: 20.6, dirSign: 1, mode: 'sidewalk', canLitter: true, litterCooldown: 0.4 },
      { id: 'npc-1', kind: 'elderly', variantIndex: 0, s: -21, u: 19.4, dirSign: 1, mode: 'sidewalk' },
      { id: 'npc-2', kind: 'child', variantIndex: 1, s: 1.5, u: 21.4, dirSign: -1, mode: 'sidewalk', canLitter: true, litterCooldown: 14.5 },
      { id: 'npc-3', kind: 'pregnant', variantIndex: 0, s: 5.5, u: 19.6, dirSign: 1, mode: 'waiting_halte', targetHalte: 'halte_ne' },
      { id: 'npc-4', kind: 'wheelchair', variantIndex: 0, s: 4.2, u: 19.1, dirSign: 1, mode: 'waiting_halte', targetHalte: 'halte_ne' },
      { id: 'npc-5', kind: 'blind', variantIndex: 0, s: 12, u: -9.0, dirSign: -1, mode: 'sidewalk' },
      { id: 'npc-6', kind: 'student', variantIndex: 1, s: HALTE_SW_S - 1.5, u: -9.5, dirSign: -1, mode: 'waiting_halte', targetHalte: 'halte_sw' },
      { id: 'npc-7', kind: 'adult_male', variantIndex: 0, s: -6.0, u: 20.2, dirSign: 1, mode: 'sidewalk' },
      { id: 'npc-8', kind: 'adult_female', variantIndex: 1, s: 24.0, u: 20.4, dirSign: -1, mode: 'sidewalk' },
      { id: 'npc-9', kind: 'elderly', variantIndex: 1, s: -16.0, u: -10.5, dirSign: 1, mode: 'sidewalk' },
      { id: 'npc-10', kind: 'pregnant', variantIndex: 1, s: 28.0, u: -10.4, dirSign: -1, mode: 'sidewalk' },
      { id: 'npc-11', kind: 'child', variantIndex: 0, s: -30.0, u: 20.8, dirSign: 1, mode: 'sidewalk' },
      { id: 'npc-12', kind: 'wheelchair', variantIndex: 1, s: HALTE_SW_S + 0.8, u: -9.2, dirSign: -1, mode: 'waiting_halte', targetHalte: 'halte_sw' },
    ];
    const npcs: NpcActor[] = npcSpecs.map((spec) => {
      const handles = buildCharacterMesh(spec.kind, world.contactShadowTex, spec.variantIndex);
      scene.add(handles.group);
      let bottleMesh: THREE.Group | undefined;
      if (spec.canLitter) {
        bottleMesh = buildLitterMesh(spec.kind === 'student' ? 'bottle' : 'can');
        bottleMesh.visible = false;
        scene.add(bottleMesh);
      }
      return {
        id: spec.id,
        kind: spec.kind,
        handles,
        s: spec.s,
        u: spec.u,
        dirSign: spec.dirSign,
        speed:
          spec.kind === 'elderly'
            ? 1.35
            : spec.kind === 'pregnant'
              ? 1.5
              : spec.kind === 'child'
                ? 2.15
                : 1.85,
        mode: spec.mode,
        targetHalte: spec.targetHalte,
        walkPhase: Math.random() * Math.PI * 2,
        canLitter: Boolean(spec.canLitter),
        litterPhase: 'walking',
        litterCooldown: spec.litterCooldown ?? 18.0,
        phaseTimer: 0,
        droppedPos: null,
        targetRvm: null,
        lockedCctvId: null,
        bottleMesh,
      };
    });

    // Input Tracking (WASD + Arrows + E + Esc/P)
    const keysHeld = new Set<string>();

    const performInteract = () => {
      if (gameStateRef.current !== 'playing' || modalOpenRef.current) return;
      const prompt = simState.activePrompt;
      if (!prompt) return;

      if (prompt.kind === 'pelican') {
        const target = pelicans.find((p) => p.id === prompt.targetId);
        if (target && triggerPelican(target)) {
          soundEngine.playPelicanTrigger();
          simState.comfort = applyComfortDelta(simState.comfort, 7, roleRef.current);
          pushNotification(
            'Smart Pelican Crossing Aktif',
            'Lampu peringatan amber menyala, kendaraan mengerem di belakang garis henti.',
            'positive'
          );
        }
      } else if (prompt.kind === 'litter' || prompt.kind === 'rvm') {
        const playerSU = worldToSU(simState.playerX, simState.playerZ);
        let collectedCount = 0;
        for (const lit of litterItems) {
          if (lit.collected) continue;
          const dist = Math.hypot(lit.s - playerSU.s, lit.u - playerSU.u);
          if (dist < 4.5 || prompt.kind === 'rvm') {
            lit.collected = true;
            lit.respawnTimer = 24.0;
            const mesh = world.litterMeshes.get(lit.id);
            if (mesh) mesh.visible = false;
            collectedCount++;
            break;
          }
        }
        if (collectedCount > 0 || prompt.kind === 'rvm') {
          const pts = collectedCount > 0 ? 15 : 10;
          simState.rvmPoints += pts;
          simState.litterRecycled += 1;
          simState.comfort = applyComfortDelta(simState.comfort, 8, roleRef.current);
          soundEngine.playRvmDeposit();
          pushNotification(
            'Underground Smart RVM',
            `Sampah tersortir otomatis! +${pts} Poin RVM & kenyamanan meningkat.`,
            'positive'
          );
        }
      } else if (prompt.kind === 'ticket_machine') {
        soundEngine.playTicketChime();
        callbacksRef.current.onOpenTicketModal();
      } else if (prompt.kind === 'officer') {
        soundEngine.playOfficerGreeting();
        callbacksRef.current.onOpenOfficerModal('officer');
      } else if (prompt.kind === 'help_center') {
        soundEngine.playHelpCenterChime();
        callbacksRef.current.onOpenOfficerModal('help_center');
      } else if (prompt.kind === 'bus_board') {
        const bus = buses.find((b) => b.id === prompt.targetId);
        if (!bus) return;
        const check = canBoardBus(simState.ticket, bus);
        if (!check.allowed) {
          soundEngine.playHazardAlert();
          simState.comfort = applyComfortDelta(simState.comfort, -5, roleRef.current);
          pushNotification('Tiket Diperlukan', check.reason || 'Silakan beli tiket terlebih dahulu.', 'warning');
          return;
        }
        simState.comfort = applyComfortDelta(simState.comfort, 15, roleRef.current);
        simState.tripsCompleted += 1;
        const summary = {
          corridor: simState.ticket!.corridor,
          routeName: simState.ticket!.routeName,
          comfort: simState.comfort,
          rvmPoints: simState.rvmPoints,
          tripsCompleted: simState.tripsCompleted,
        };
        simState.lastTripSummary = summary;
        simState.ticket = null;
        soundEngine.playTicketChime('Selamat menikmati perjalanan bersama bus Sekolah X.');
        pushNotification(
          'Level Boarding Berhasil!',
          `Naik ${summary.corridor} tanpa celah peron dengan aman dan nyaman.`,
          'positive'
        );
        callbacksRef.current.onTripComplete(summary);
      }
    };

    // Expose API to React modals & HUD buttons
    apiRef.current = {
      triggerInteract: performInteract,
      buyTicket: (corridor, paymentMethod) => {
        const res = purchaseTicket({
          corridor,
          paymentMethod,
          rvmPoints: simState.rvmPoints,
          now: Date.now(),
        });
        if (!res.ok) {
          soundEngine.playHazardAlert();
          return { ok: false, error: res.error };
        }
        simState.rvmPoints = res.remainingRvmPoints;
        simState.ticket = res.ticket!;
        simState.comfort = applyComfortDelta(simState.comfort, 10, roleRef.current);
        soundEngine.playTicketChime(
          roleRef.current === 'tunanetra'
            ? `Tiket ${corridor} berhasil dicetak. Silakan menuju Pintu Peron Otomatis.`
            : undefined
        );
        pushNotification(
          'Mesin Tiket Inklusif',
          `Tiket ${corridor} (${paymentMethod}) aktif di inventaris.`,
          'positive'
        );
        return { ok: true };
      },
      applyOfficerComfort: (delta, message) => {
        simState.comfort = applyComfortDelta(simState.comfort, delta, roleRef.current);
        pushNotification('Petugas Halte Sekolah X', message, 'info');
      },
      resetForNewTrip: () => {
        const resetSpawn = suToWorld(SCHOOL_GATE_S, NE_TACTILE_WIDE_U + 0.8);
        simState.playerX = resetSpawn.x;
        simState.playerZ = resetSpawn.z;
        simState.playerYaw = Math.PI / 4;
        simState.cameraPreset = 'follow';
        voiceController.reset();
        simState.voiceSubtitleTimer = 0;
      },
      setCameraPreset: (preset) => {
        simState.cameraPreset = preset;
      },
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const code = e.code;
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
        if (gameStateRef.current === 'playing' && !modalOpenRef.current) {
          e.preventDefault();
        }
      }
      if (code === 'KeyE' && !e.repeat) {
        performInteract();
      }
      if (code === 'KeyV' && !e.repeat && gameStateRef.current === 'playing' && !modalOpenRef.current) {
        callbacksRef.current.onToggleVoiceGuidance();
      }
      if (
        code === 'KeyC' &&
        !e.repeat &&
        gameStateRef.current === 'playing' &&
        !modalOpenRef.current &&
        roleRef.current === 'tunanetra'
      ) {
        callbacksRef.current.onCycleVisionMode();
      }
      if (code === 'Escape' && !e.repeat && gameStateRef.current === 'playing') {
        if (!modalOpenRef.current && roleRef.current === 'tunanetra' && visionModeRef.current !== 'normal') {
          callbacksRef.current.onExitFirstPerson();
        } else {
          callbacksRef.current.onTogglePause();
        }
      }
      if (code === 'KeyP' && !e.repeat && gameStateRef.current === 'playing') {
        callbacksRef.current.onTogglePause();
      }
      keysHeld.add(code);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysHeld.delete(e.code);
    };
    const clearInputs = () => {
      keysHeld.clear();
    };

    // First-Person drag-to-look handler (when OrbitControls is disabled in Tunanetra POV)
    let fpvDragging = false;
    let fpvLastX = 0;
    let fpvLastY = 0;
    const onCanvasPointerDown = (e: PointerEvent) => {
      if (
        gameStateRef.current === 'playing' &&
        !modalOpenRef.current &&
        roleRef.current === 'tunanetra' &&
        visionModeRef.current !== 'normal'
      ) {
        fpvDragging = true;
        fpvLastX = e.clientX;
        fpvLastY = e.clientY;
      }
    };
    const onCanvasPointerMove = (e: PointerEvent) => {
      if (!fpvDragging) return;
      if (
        gameStateRef.current !== 'playing' ||
        modalOpenRef.current ||
        roleRef.current !== 'tunanetra' ||
        visionModeRef.current === 'normal'
      ) {
        fpvDragging = false;
        return;
      }
      const dx = e.clientX - fpvLastX;
      const dy = e.clientY - fpvLastY;
      fpvLastX = e.clientX;
      fpvLastY = e.clientY;
      simState.fpvYaw -= dx * 0.0045;
      simState.fpvPitch = THREE.MathUtils.clamp(simState.fpvPitch - dy * 0.0038, -0.68, 0.42);
    };
    const onCanvasPointerUp = () => {
      fpvDragging = false;
    };

    canvas.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointermove', onCanvasPointerMove);
    window.addEventListener('pointerup', onCanvasPointerUp);
    window.addEventListener('pointercancel', onCanvasPointerUp);

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearInputs);
    document.addEventListener('visibilitychange', clearInputs);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    // Pre-warm shaders on GPU
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    const emitHud = () => {
      const k1 = buses.find((b) => b.corridor === 'Koridor 1')!;
      const k2 = buses.find((b) => b.corridor === 'Koridor 2')!;
      const viewW = container.clientWidth || window.innerWidth;
      const viewH = container.clientHeight || window.innerHeight;
      const activeFines: ActiveFineBadge[] = [];
      for (const npc of npcs) {
        if (
          npc.litterPhase === 'fined_paused' ||
          npc.litterPhase === 'picking_up' ||
          npc.litterPhase === 'walking_to_rvm'
        ) {
          const wp = suToWorld(npc.s, npc.u);
          _projVec.set(wp.x, 2.35, wp.z).project(camera);
          const visible = _projVec.z >= -1 && _projVec.z <= 1;
          const screenX = (_projVec.x * 0.5 + 0.5) * viewW;
          const screenY = (-_projVec.y * 0.5 + 0.5) * viewH;
          activeFines.push({
            id: npc.id,
            screenX,
            screenY,
            visible,
            label: 'TERKENA DENDA / E-TILANG SAMPAH',
            sublabel:
              npc.litterPhase === 'walking_to_rvm'
                ? 'Menyetor sampah ke Smart RVM...'
                : 'Denda otomatis tercatat oleh CCTV AI',
          });
        }
      }

      callbacksRef.current.onHudUpdate({
        gameState: gameStateRef.current,
        role: roleRef.current,
        comfort: simState.comfort,
        rvmPoints: simState.rvmPoints,
        litterRecycled: simState.litterRecycled,
        tripsCompleted: simState.tripsCompleted,
        ticket: simState.ticket,
        timeOfDay: timeOfDayRef.current,
        activePrompt: simState.activePrompt,
        pelicans: pelicans.map((p) => ({ ...p })),
        buses: [
          {
            id: k1.id,
            corridor: k1.corridor,
            etaSeconds: computeBusEtaSeconds(k1),
            phase: k1.phase,
            doorOpenProgress: k1.doorOpenProgress,
          },
          {
            id: k2.id,
            corridor: k2.corridor,
            etaSeconds: computeBusEtaSeconds(k2),
            phase: k2.phase,
            doorOpenProgress: k2.doorOpenProgress,
          },
        ],
        playerX: simState.playerX,
        playerZ: simState.playerZ,
        playerYaw: simState.playerYaw,
        bollardAlarmActive: bollards.some((b) => b.alarmTimer > 0),
        activeFines,
        notifications: simState.notifications,
        tactileGuidanceBanner:
          simState.tactileBannerTimer > 0
            ? {
                text: simState.tactileBannerText,
                zone: simState.tactileBannerZone,
              }
            : null,
        voiceGuidanceEnabled: voiceGuidanceEnabledRef.current,
        voiceGuidanceSubtitle:
          voiceGuidanceEnabledRef.current && simState.voiceSubtitleTimer > 0
            ? {
                text: simState.voiceSubtitleText,
                category: simState.voiceSubtitleCategory,
              }
            : null,
        visionMode: roleRef.current === 'tunanetra' ? visionModeRef.current : 'normal',
        tunanetraStatus:
          roleRef.current === 'tunanetra' && visionModeRef.current !== 'normal'
            ? {
                onTactile: simState.tunanetraOnTactile,
                onRoad: simState.tunanetraOnRoad,
                offPathDirection: simState.tunanetraOffPathDir,
                nearbyTrafficDist: simState.tunanetraTrafficDist,
                audioPulseSeq: simState.audioPulseSeq,
                lastAudioLabel: simState.lastAudioLabel,
              }
            : null,
        muted: soundEngine.muted,
        lastTripSummary: simState.lastTripSummary,
      });
    };

    emitHud();

    // Piezo tile & Smart Tactile Guiding Block helper state
    let prevPlayerTileIdx = -1;
    const npcPrevPositions = new Map<string, { x: number; z: number }>();
    const findNearestSmartTactileNodeWithDist = (
      wx: number,
      wz: number
    ): { node: SmartTactileNode | null; dist: number } => {
      let best: SmartTactileNode | null = null;
      let bestD2 = Infinity;
      for (const n of world.smartTactileNodes) {
        const dx = wx - n.worldPos.x;
        const dz = wz - n.worldPos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          best = n;
        }
      }
      return { node: best, dist: best ? Math.sqrt(bestD2) : Infinity };
    };
    const findNearestSmartTactileNode = (wx: number, wz: number, maxDist = 0.92): SmartTactileNode | null => {
      const { node, dist } = findNearestSmartTactileNodeWithDist(wx, wz);
      return node && dist <= maxDist ? node : null;
    };
    const triggerSmartTactileStep = (
      node: SmartTactileNode,
      moveDx: number,
      moveDz: number,
      isPlayer: boolean
    ) => {
      node.activation = 1.0;
      const moveLenSq = moveDx * moveDx + moveDz * moveDz;
      const dirDot =
        moveLenSq > 1e-5
          ? moveDx * node.dirVec.x + moveDz * node.dirVec.z
          : isPlayer
            ? Math.sin(simState.playerYaw) * node.dirVec.x + Math.cos(simState.playerYaw) * node.dirVec.z
            : 1;
      const dir: 1 | -1 = dirDot >= 0 ? 1 : -1;

      if (node.cooldown <= 0 || (isPlayer && node.id !== simState.playerPrevTactileId)) {
        node.cooldown = isPlayer ? 0.26 : 0.45;
        if (simState.activeSmartWaves.length < 24) {
          simState.activeSmartWaves.push({
            chainId: node.chainId,
            nextSeqIndex: node.seqIndex + dir,
            dir,
            remainingSteps: 5,
            stepTimer: 0.04,
            stepOffset: 1,
          });
        }
      }

      if (isPlayer) {
        const isFirstTouch = !simState.hasSteppedSmartTactile;
        if (isFirstTouch) {
          simState.hasSteppedSmartTactile = true;
        }
        if (isFirstTouch || (node.isJunction && simState.tactileChimeCooldown <= 0)) {
          if (!voiceGuidanceEnabledRef.current) {
            soundEngine.playTactileGuidanceChime(node.isJunction);
          }
          simState.tactileChimeCooldown = 6.5;
          simState.tactileBannerTimer = 4.2;
          simState.tactileBannerZone = node.zoneLabel;
          simState.tactileBannerText =
            node.zoneLabel === 'crosswalk'
              ? 'Smart Guiding Block: LED & Audio Guidance Active (Crosswalk)'
              : node.zoneLabel === 'halte'
                ? 'Smart Guiding Block: LED & Audio Guidance Active (Halte)'
                : 'Smart Guiding Block: LED & Audio Guidance Active';
        }
      }
    };
    const isPointOnPiezoTile = (tile: PiezoTileVisual, px: number, pz: number): boolean => {
      const dx = px - tile.worldPos.x;
      const dz = pz - tile.worldPos.z;
      if (dx * dx + dz * dz > 42) return false;
      const projW = dx * tile.worldRight.x + dz * tile.worldRight.z;
      const projL = dx * tile.worldForward.x + dz * tile.worldForward.z;
      return Math.abs(projW) <= tile.halfW + 0.35 && Math.abs(projL) <= tile.halfL + 0.35;
    };
    const spawnEnergyPulse = (tile: PiezoTileVisual, startX: number, startZ: number) => {
      const lamp = world.streetLamps[tile.nearestLampIndex];
      if (!lamp) return;
      let slot = world.energyPulses.find((p) => !p.active);
      if (!slot) {
        slot = world.energyPulses.reduce(
          (best, cur) => (cur.progress > best.progress ? cur : best),
          world.energyPulses[0]
        );
      }
      if (!slot) return;
      slot.active = true;
      slot.progress = 0;
      slot.duration = 0.9;
      slot.boosted = false;
      slot.targetLampIndex = tile.nearestLampIndex;
      slot.startPos.set(startX, 0.23, startZ);
      slot.lampBasePos.copy(lamp.worldBasePos);
      slot.lampBulbPos.copy(lamp.worldBulbPos);
      slot.group.visible = true;

      const lx = lamp.worldBasePos.x;
      const lz = lamp.worldBasePos.z;
      const horizDist = Math.max(0.25, Math.hypot(lx - startX, lz - startZ));
      slot.groundConduit.position.set((startX + lx) * 0.5, 0.215, (startZ + lz) * 0.5);
      slot.groundConduit.scale.set(1, 1, horizDist);
      slot.groundConduit.lookAt(lx, 0.215, lz);

      const poleH = Math.max(1.0, lamp.worldBulbPos.y - 0.215);
      slot.poleRiser.position.set(lx, 0.215 + poleH * 0.5, lz);
      slot.poleRiser.scale.set(1, poleH, 1);
    };

    // Main Render & Simulation Loop
    let frameId = 0;
    let lastTime = performance.now();
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    const animatePlayerMesh = (handles: CharacterHandles, distDelta: number, nowSec: number) => {
      if (distDelta > 0.001) {
        simState.playerWalkDist += distDelta * 3.8;
        const swing = Math.sin(simState.playerWalkDist) * 0.56;
        const bob = Math.abs(Math.sin(simState.playerWalkDist)) * 0.025;
        if (handles.leftLeg) handles.leftLeg.rotation.x = swing;
        if (handles.rightLeg) handles.rightLeg.rotation.x = -swing;
        if (handles.leftShin) handles.leftShin.rotation.x = Math.max(0, -swing * 0.65);
        if (handles.rightShin) handles.rightShin.rotation.x = Math.max(0, swing * 0.65);
        if (handles.leftArm) handles.leftArm.rotation.x = -swing * 0.68;
        if (handles.leftForearm) handles.leftForearm.rotation.x = -0.18 - Math.max(0, swing * 0.28);
        if (handles.rightArm && !handles.cane) handles.rightArm.rotation.x = swing * 0.68;
        if (handles.rightForearm && !handles.cane) handles.rightForearm.rotation.x = -0.18 - Math.max(0, -swing * 0.28);
        if (handles.upperBody) handles.upperBody.position.y = 0.88 + bob;
        if (handles.torso) handles.torso.rotation.y = Math.sin(simState.playerWalkDist) * 0.06;
        if (handles.cane) handles.cane.rotation.y = Math.sin(simState.playerWalkDist * 0.72) * 0.28;
        if (handles.wheels) {
          handles.wheels.forEach((w) => {
            w.rotation.x += distDelta * 2.8;
          });
        }
      } else {
        // Smooth decay + subtle idle breathing
        const breath = Math.sin(nowSec * 2.4) * 0.012;
        if (handles.leftLeg) handles.leftLeg.rotation.x *= 0.85;
        if (handles.rightLeg) handles.rightLeg.rotation.x *= 0.85;
        if (handles.leftShin) handles.leftShin.rotation.x *= 0.85;
        if (handles.rightShin) handles.rightShin.rotation.x *= 0.85;
        if (handles.leftArm) handles.leftArm.rotation.x *= 0.85;
        if (handles.leftForearm) handles.leftForearm.rotation.x = THREE.MathUtils.lerp(handles.leftForearm.rotation.x, -0.06, 0.15);
        if (handles.rightArm && !handles.cane) handles.rightArm.rotation.x *= 0.85;
        if (handles.rightForearm && !handles.cane) handles.rightForearm.rotation.x = THREE.MathUtils.lerp(handles.rightForearm.rotation.x, -0.06, 0.15);
        if (handles.upperBody) handles.upperBody.position.y = 0.88 + breath;
        if (handles.torso) handles.torso.rotation.y *= 0.85;
        if (handles.head) handles.head.rotation.y = Math.sin(nowSec * 0.9) * 0.05;
        if (handles.cane) handles.cane.rotation.y *= 0.85;
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(rawDt, isSoftwareGl ? 0.14 : 0.05);

      // Rebuild MC mesh if user changed role
      if (simState.prevRole !== roleRef.current) {
        scene.remove(playerChar.group);
        playerChar = buildCharacterMesh(roleRef.current, world.contactShadowTex);
        playerChar.group.position.set(simState.playerX, 0.18, simState.playerZ);
        playerChar.group.rotation.y = simState.playerYaw;
        scene.add(playerChar.group);
        simState.prevRole = roleRef.current;
      }

      const activeVisionMode: TunanetraVisionMode =
        roleRef.current === 'tunanetra' &&
        (gameStateRef.current === 'playing' || gameStateRef.current === 'paused')
          ? visionModeRef.current
          : 'normal';
      const isFirstPersonPov =
        (gameStateRef.current === 'playing' || gameStateRef.current === 'paused') &&
        roleRef.current === 'tunanetra' &&
        activeVisionMode !== 'normal';
      const isLowVision = activeVisionMode === 'low_vision';

      const desiredCanvasFilter = isLowVision ? 'blur(2.6px) contrast(1.22) brightness(1.06)' : '';
      if (simState.prevCanvasFilter !== desiredCanvasFilter) {
        canvas.style.filter = desiredCanvasFilter;
        simState.prevCanvasFilter = desiredCanvasFilter;
      }

      if (simState.prevFpv !== isFirstPersonPov) {
        if (isFirstPersonPov) {
          controls.enabled = false;
          simState.fpvYaw = simState.playerYaw;
          simState.fpvPitch = -0.18;
          camera.near = 0.2;
          camera.updateProjectionMatrix();
        } else {
          controls.enabled = true;
          playerChar.group.visible = true;
          fpvCaneGroup.visible = false;
          camera.near = 0.6;
          camera.updateProjectionMatrix();
          if (simState.cameraPreset === 'follow') {
            const backX = simState.playerX - Math.sin(simState.playerYaw) * 8.5;
            const backZ = simState.playerZ - Math.cos(simState.playerYaw) * 8.5;
            camera.position.set(backX, 5.2, backZ);
            controls.target.set(simState.playerX, 1.35, simState.playerZ);
          }
        }
        simState.prevFpv = isFirstPersonPov;
      }

      // Snap camera smoothly when entering playing from title
      if (simState.prevGameState !== gameStateRef.current) {
        if (gameStateRef.current === 'playing' && simState.prevGameState === 'title') {
          if (isFirstPersonPov) {
            simState.fpvYaw = simState.playerYaw;
            simState.fpvPitch = -0.18;
            camera.position.set(simState.playerX, 1.75, simState.playerZ);
          } else {
            const camBehind = suToWorld(SCHOOL_GATE_S - 9.5, NE_TACTILE_WIDE_U - 0.8);
            camera.position.set(camBehind.x, 5.2, camBehind.z);
            controls.target.set(simState.playerX, 1.2, simState.playerZ);
          }
          keysHeld.clear();
        }
        simState.prevGameState = gameStateRef.current;
      }

      // Apply Time-of-Day lighting (and override with Low Vision high-contrast light-stimulus visibility)
      const lightPreset = getLightingForTime(timeOfDayRef.current);
      const targetSkyHex = isLowVision ? 0x050912 : lightPreset.skyColor;
      const targetFogHex = isLowVision ? 0x050912 : lightPreset.fogColor;
      const targetFogDensity = isLowVision ? 0.042 : 0.0042;
      const targetSunIntensity = isLowVision ? 0.16 : lightPreset.sunIntensity;
      const targetHemiIntensity = isLowVision ? 0.15 : lightPreset.hemiIntensity;
      const targetEnvIntensity = isLowVision ? 0.06 : lightPreset.environmentIntensity;
      const targetRimIntensity = isLowVision ? 0.08 : 0.44;
      const targetExposure = isLowVision ? 0.92 : 1.1;

      (scene.background as THREE.Color).setHex(targetSkyHex);
      if (scene.fog instanceof THREE.FogExp2) {
        scene.fog.color.setHex(targetFogHex);
        scene.fog.density = THREE.MathUtils.lerp(scene.fog.density, targetFogDensity, Math.min(1, dt * 14));
      }
      sunLight.color.setHex(lightPreset.sunColor);
      const lightAlpha = Math.min(1, dt * 16);
      sunLight.intensity = THREE.MathUtils.lerp(sunLight.intensity, targetSunIntensity, lightAlpha);
      hemiLight.color.setHex(lightPreset.hemiSky);
      hemiLight.groundColor.setHex(lightPreset.hemiGround);
      hemiLight.intensity = THREE.MathUtils.lerp(hemiLight.intensity, targetHemiIntensity, lightAlpha);
      scene.environmentIntensity = THREE.MathUtils.lerp(
        scene.environmentIntensity,
        targetEnvIntensity,
        lightAlpha
      );
      rimLight.intensity = THREE.MathUtils.lerp(rimLight.intensity, targetRimIntensity, lightAlpha);
      renderer.toneMappingExposure = THREE.MathUtils.lerp(
        renderer.toneMappingExposure,
        targetExposure,
        lightAlpha
      );

      const baseLampEmissive = isLowVision ? 4.2 : lightPreset.streetLightsOn ? 2.4 : 0.22;
      world.streetLightLampMat.emissiveIntensity = baseLampEmissive;
      world.streetPointLights.forEach((pl) => {
        pl.intensity = isLowVision ? 12 : lightPreset.streetLightsOn ? 22 : 0;
      });
      const isSimRunning = gameStateRef.current === 'playing' || gameStateRef.current === 'title';
      const topBoostedLamps: StreetLampVisual[] = [];
      for (const lamp of world.streetLamps) {
        if (isSimRunning && lamp.boostTimer > 0) {
          lamp.boostTimer = Math.max(0, lamp.boostTimer - dt);
        }
        lamp.glowStrength = lamp.boostTimer > 0 ? Math.min(1, lamp.boostTimer / 2.2) : 0;
        lamp.lampMat.emissive.copy(_piezoBaseEmissive).lerp(_piezoBoostEmissive, lamp.glowStrength * 0.65);
        lamp.lampMat.emissiveIntensity = baseLampEmissive + lamp.glowStrength * 5.2;
        if (lamp.glowStrength > 0.01) {
          lamp.haloMesh.visible = true;
          lamp.haloMat.opacity = lamp.glowStrength * 0.68;
          lamp.haloMesh.scale.setScalar(0.75 + lamp.glowStrength * 0.95);
          if (topBoostedLamps.length < world.energyBoostLights.length) {
            topBoostedLamps.push(lamp);
          } else {
            let minIdx = 0;
            for (let i = 1; i < topBoostedLamps.length; i++) {
              if (topBoostedLamps[i].glowStrength < topBoostedLamps[minIdx].glowStrength) minIdx = i;
            }
            if (lamp.glowStrength > topBoostedLamps[minIdx].glowStrength) {
              topBoostedLamps[minIdx] = lamp;
            }
          }
        } else {
          lamp.haloMesh.visible = false;
          lamp.haloMat.opacity = 0;
        }
      }
      for (let i = 0; i < world.energyBoostLights.length; i++) {
        const bLight = world.energyBoostLights[i];
        const target = topBoostedLamps[i];
        if (target) {
          bLight.position.set(target.worldBulbPos.x, target.worldBulbPos.y - 0.35, target.worldBulbPos.z);
          bLight.intensity = target.glowStrength * (lightPreset.streetLightsOn ? 36 : 26);
        } else {
          bLight.intensity = 0;
        }
      }
      world.vehicleHeadBeamMat.opacity = isLowVision
        ? 0.68
        : timeOfDayRef.current === 'malam'
          ? 0.58
          : timeOfDayRef.current === 'sore'
            ? 0.22
            : 0.0;
      busHeadLight.intensity = lightPreset.streetLightsOn || isLowVision ? 22 : 0;
      const isMalam = timeOfDayRef.current === 'malam';
      const isSore = timeOfDayRef.current === 'sore';
      const tactileEmissive = isLowVision
        ? 1.95
        : roleRef.current === 'tunanetra' || isMalam
          ? 0.72
          : isSore
            ? 0.34
            : 0.16;
      world.tactileGuideMat.emissiveIntensity = tactileEmissive;
      world.tactileDotsMat.emissiveIntensity = tactileEmissive + 0.15;
      world.smartTactileLedMat.emissiveIntensity = isLowVision
        ? 4.6
        : isMalam
          ? 1.85
          : isSore || roleRef.current === 'tunanetra'
            ? 1.3
            : 0.85;
      world.smartTactilePillarMat.emissiveIntensity = isLowVision
        ? 2.4
        : isMalam
          ? 1.15
          : isSore
            ? 0.85
            : 0.5;
      Object.values(world.haltes).forEach((h) => {
        h.roofLedMat.emissiveIntensity = isLowVision ? 3.8 : lightPreset.streetLightsOn ? 2.0 : 0.35;
      });

      if (isSimRunning) {
        // 1. Step Pelican Crossings
        let activeCrossingPelican: PelicanState | null = null;
        for (const p of pelicans) {
          const res = stepPelican(p, dt);
          if (res.enteredCrossing) {
            soundEngine.playPelicanCrossTick();
          }
          if (p.phase === 'crossing' && !activeCrossingPelican) activeCrossingPelican = p;

          // Update 3D Pelican visuals across ALL crosswalks on the map
          const vis = world.pelicans[p.id];
          if (!vis) continue;
          const flash = Math.sin(now * 0.012) > 0;
          const amberOn = p.phase === 'warning' || (p.phase === 'idle' && (isMalam || isLowVision));
          const stimMult = isLowVision ? 2.1 : 1.0;
          vis.amberBeaconMats.forEach((m) => {
            m.emissiveIntensity =
              (p.phase === 'warning' ? (flash ? 2.6 : 0.25) : amberOn ? 1.1 : 0.18) * stimMult;
          });
          vis.pedRedMats.forEach((m) => {
            m.emissiveIntensity = (p.phase === 'crossing' ? 0.1 : 1.5) * stimMult;
          });
          vis.pedGreenMats.forEach((m) => {
            m.emissiveIntensity =
              (p.phase === 'crossing' ? 2.0 : p.phase === 'cooldown' ? (flash ? 1.5 : 0.15) : 0.1) *
              stimMult;
          });
          vis.roadStudMats.forEach((m) => {
            m.emissiveIntensity =
              (p.phase === 'warning' || p.phase === 'crossing'
                ? 2.2
                : isMalam || isLowVision
                  ? 1.8
                  : 0.35) * stimMult;
          });
          vis.signEmissiveMat.emissiveIntensity =
            (p.phase === 'warning' || isMalam || isLowVision ? 0.85 : 0.15) * stimMult;
        }
        if (activeCrossingPelican) {
          simState.pelicanChimeAccum += dt;
          if (simState.pelicanChimeAccum >= 1.2) {
            simState.pelicanChimeAccum = 0;
            const pCenterWorld =
              activeCrossingPelican.road === 'jalan_pendidikan'
                ? suToWorld(activeCrossingPelican.sCenter, 0)
                : { x: simState.playerX, z: simState.playerZ };
            const pPan = isFirstPersonPov
              ? THREE.MathUtils.clamp(
                  ((pCenterWorld.x - simState.playerX) * -Math.cos(simState.fpvYaw) +
                    (pCenterWorld.z - simState.playerZ) * Math.sin(simState.fpvYaw)) /
                    Math.max(1, Math.hypot(pCenterWorld.x - simState.playerX, pCenterWorld.z - simState.playerZ)),
                  -1,
                  1
                )
              : 0;
            soundEngine.playPelicanCrossTick(pPan);
            if (isFirstPersonPov) {
              simState.audioPulseSeq += 1;
              simState.lastAudioLabel = 'Pelican Hijau · Aman Menyeberang';
            }
          }
        }

        // 2. Step Vehicles & Bollards
        const { newlyTriggeredBollards } = stepVehicles(vehicles, pelicans, bollards, dt);
        if (newlyTriggeredBollards.length > 0 && gameStateRef.current === 'playing') {
          soundEngine.playBollardBeep();
          simState.comfort = applyComfortDelta(simState.comfort, 7, roleRef.current);
          pushNotification(
            'BEEP WARNING! Bollard Hidrolik Aktif',
            'Sensor mendeteksi motor naik ke trotoar — bollard naik dan memaksa motor kembali ke jalan.',
            'positive'
          );
        }

        const playerSU = worldToSU(simState.playerX, simState.playerZ);
        for (const b of bollards) {
          const motoInZone = vehicles.some((v) => {
            const curbRef = ROAD_HALF_WIDTH + getNeGroundLaneOffset(v.s) - 0.5;
            return v.kind === 'motorcycle' && v.u >= curbRef && v.s >= b.sMin - 1.5 && v.s <= b.sMax + 1.5;
          });
          const pedCurbRef = ROAD_HALF_WIDTH + getNeGroundLaneOffset(playerSU.s);
          const pedInZone =
            (playerSU.u <= -7.6 || playerSU.u >= pedCurbRef) &&
            playerSU.s >= b.sMin - 1.5 &&
            playerSU.s <= b.sMax + 1.5;
          evaluateBollardSensor(b, motoInZone, pedInZone, dt);

          const vis = world.bollards[b.id];
          if (vis) {
            const yPos = -0.5 + b.raisedProgress * 0.69;
            if (vis.posts.length > 0 && Math.abs(vis.posts[0].position.y - yPos) > 0.002) {
              vis.posts.forEach((p) => {
                p.position.y = yPos;
              });
            }
            const alarmFlash = b.alarmTimer > 0 && Math.sin(now * 0.02) > 0;
            vis.ledRingMat.emissiveIntensity = b.alarmTimer > 0 ? (alarmFlash ? 2.8 : 0.7) : 0.3;
            vis.beaconMat.emissiveIntensity = b.alarmTimer > 0 ? (alarmFlash ? 3.2 : 0.4) : 0.12;
          }
        }

        // Sync vehicle meshes (ground traffic stays flat alongside the ramp)
        for (const v of vehicles) {
          const vm = vehicleMeshes.get(v.id);
          if (!vm) continue;
          const wp = suToWorld(v.s, v.u);
          const pose = getJalanLayangPose(v.s, v.u, v.dirSign);
          vm.position.set(wp.x, pose.y, wp.z);
          const yaw = v.dirSign === 1 ? Math.PI / 4 : -3 * Math.PI / 4;
          vm.rotation.set(pose.pitchX, yaw, 0, 'YXZ');
        }

        // Step & sync elevated Jalan Layang flyover vehicles along continuous SE deck & NW Sekolah X ramp
        for (const fv of flyoverVehicles) {
          fv.s += fv.dirSign * fv.speed * dt;
          if (fv.s > flyoverDespawnS) fv.s = LAYANG_S_RAMP_N0;
          if (fv.s < LAYANG_S_RAMP_N0) fv.s = flyoverDespawnS;
          const wp = suToWorld(fv.s, fv.u);
          const pose = getJalanLayangPose(fv.s, fv.u, fv.dirSign);
          fv.mesh.position.set(wp.x, pose.y, wp.z);
          const yaw = fv.dirSign === 1 ? Math.PI / 4 : -3 * Math.PI / 4;
          fv.mesh.rotation.set(pose.pitchX, yaw, 0, 'YXZ');
        }

        // 3. Step Buses & Halte Sekolah X Platform Screen Doors + Officer Supervision
        for (const b of buses) {
          const res = stepBus(b, pelicans, dt);
          if (res.justOpenedDoors && gameStateRef.current === 'playing') {
            soundEngine.playBusDoorChime();
          }

          const bv = busVisuals.get(b.id);
          if (bv) {
            const wp = suToWorld(b.s, b.u);
            const pose = getJalanLayangPose(b.s, b.u, b.dirSign);
            bv.group.position.set(wp.x, pose.y, wp.z);
            const yaw = b.dirSign === 1 ? Math.PI / 4 : -3 * Math.PI / 4;
            bv.group.rotation.set(pose.pitchX, yaw, 0, 'YXZ');
            bv.doorLeft.position.z = 0.55 + b.doorOpenProgress * 0.85;
            bv.doorRight.position.z = -0.55 - b.doorOpenProgress * 0.85;
          }

          const hh = world.haltes[b.targetHalteId];
          if (hh) {
            hh.psdLeftDoor.position.z = -2.55 + b.doorOpenProgress * 0.95;
            hh.psdRightDoor.position.z = -3.75 - b.doorOpenProgress * 0.95;
            // Officer walks closer to platform door edge and waves when bus docks!
            const targetZ = b.phase === 'docked' ? -1.85 : hh.officerBaseLocalPos.z;
            const targetX = b.phase === 'docked' ? -1.75 : hh.officerBaseLocalPos.x;
            hh.officerGroup.position.x = THREE.MathUtils.damp(hh.officerGroup.position.x, targetX, 4, dt);
            hh.officerGroup.position.z = THREE.MathUtils.damp(hh.officerGroup.position.z, targetZ, 4, dt);
            hh.officerRightArm.rotation.z =
              b.phase === 'docked' ? 2.3 + Math.sin(now * 0.008) * 0.45 : 0;
          }
        }

        // Periodically refresh Halte digital totem screens
        simState.totemRefreshAccum += dt;
        if (simState.totemRefreshAccum >= 0.8) {
          simState.totemRefreshAccum = 0;
          const k1 = buses.find((b) => b.corridor === 'Koridor 1')!;
          const k2 = buses.find((b) => b.corridor === 'Koridor 2')!;
          const eta1 = computeBusEtaSeconds(k1);
          const eta2 = computeBusEtaSeconds(k2);
          const clockStr =
            timeOfDayRef.current === 'siang'
              ? '10:15'
              : timeOfDayRef.current === 'sore'
                ? '17:20'
                : '20:30';
          world.haltes.halte_ne.totemUpdate(eta1, eta2, clockStr);
          world.haltes.halte_sw.totemUpdate(eta1, eta2, clockStr);
        }

        // 4. Step Litter & 11 AI Litter Detection CCTVs
        stepLitterItems(litterItems, dt);
        for (const lit of litterItems) {
          const m = world.litterMeshes.get(lit.id);
          if (m) {
            m.visible = !lit.collected;
            m.rotation.y += dt * 1.4;
          }
        }

        for (const c of cctvs) {
          if (c.alertTimer > 0) c.alertTimer = Math.max(0, c.alertTimer - dt);
          const coneMat = world.cctvCones[c.id];
          if (!coneMat) continue;
          const nearLitter = litterItems.some(
            (lit) => !lit.collected && Math.hypot(lit.s - c.s, lit.u - c.u) < 5.5
          );
          if (c.alertTimer > 0) {
            const flash = Math.sin(now * 0.016) > 0;
            coneMat.color.setHex(flash ? 0xf43f5e : 0x38bdf8);
            coneMat.opacity = 0.42;
          } else if (nearLitter) {
            coneMat.color.setHex(0x38bdf8);
            coneMat.opacity = 0.28 + Math.sin(now * 0.008) * 0.08;
          } else {
            coneMat.color.setHex(0x38bdf8);
            coneMat.opacity = 0.16;
          }
        }

        // Reset CCTV laser lock beams before updating locked NPCs
        Object.values(world.cctvVisuals).forEach((cv) => {
          cv.lockBeam.visible = false;
        });

        // 5. Step Diverse NPCs (with wide 4.08m rear pedestrian promenade & Active Littering E-Enforcement!)
        for (const npc of npcs) {
          if (npc.mode === 'sidewalk') {
            if (npc.canLitter && gameStateRef.current === 'playing') {
              if (npc.litterPhase === 'walking') {
                npc.litterCooldown -= dt;
                if (npc.litterCooldown <= 0 && Math.abs(npc.s) < 26) {
                  npc.litterPhase = 'dropping';
                  npc.phaseTimer = 0.25;
                  npc.droppedPos = { s: npc.s, u: npc.u };
                  if (npc.bottleMesh) {
                    const dp = suToWorld(npc.s, npc.u);
                    npc.bottleMesh.position.set(dp.x, 0.21, dp.z);
                    npc.bottleMesh.visible = true;
                  }
                }
              } else if (npc.litterPhase === 'dropping') {
                npc.phaseTimer -= dt;
                if (npc.phaseTimer <= 0) {
                  simState.comfort = applyComfortDelta(simState.comfort, -7, roleRef.current);
                  const cTarget = findNearestCctv(npc.s, npc.u);
                  const cObj = cctvs.find((c) => c.id === cTarget.id);
                  if (cObj) cObj.alertTimer = 6.5;
                  npc.lockedCctvId = cTarget.id;
                  soundEngine.playEEnforcementAnnouncement();
                  pushNotification(
                    `E-Tilang Sampah (${cTarget.label})`,
                    'CCTV AI mendeteksi pembuangan sampah sembarangan — denda otomatis dicatat!',
                    'warning'
                  );
                  npc.litterPhase = 'fined_paused';
                  npc.phaseTimer = 4.6;
                }
              } else if (npc.litterPhase === 'fined_paused') {
                npc.phaseTimer -= dt;
                if (npc.handles.leftArm) npc.handles.leftArm.rotation.x = -0.9;
                if (npc.handles.rightArm) npc.handles.rightArm.rotation.x = -0.9;
                if (npc.phaseTimer <= 0) {
                  npc.litterPhase = 'picking_up';
                  npc.phaseTimer = 0.65;
                }
              } else if (npc.litterPhase === 'picking_up') {
                npc.phaseTimer -= dt;
                if (npc.handles.leftArm) npc.handles.leftArm.rotation.x = -0.45;
                if (npc.handles.rightArm) npc.handles.rightArm.rotation.x = -0.45;
                if (npc.bottleMesh) {
                  const wp = suToWorld(npc.s, npc.u);
                  npc.bottleMesh.position.set(wp.x, 0.92, wp.z);
                }
                if (npc.phaseTimer <= 0) {
                  const rTarget = findNearestRvm(npc.s, npc.u);
                  npc.targetRvm = { id: rTarget.id, s: rTarget.s, u: rTarget.u };
                  npc.litterPhase = 'walking_to_rvm';
                }
              } else if (npc.litterPhase === 'walking_to_rvm' && npc.targetRvm) {
                const sideSign = npc.targetRvm.u >= 0 ? 1 : -1;
                const destU = sideSign * (Math.abs(npc.targetRvm.u) - 1.05);
                const ds = npc.targetRvm.s - npc.s;
                const halteS = sideSign === 1 ? HALTE_NE_S : HALTE_SW_S;
                const inHalteZone = npc.s >= halteS - 8.5 && npc.s <= halteS + 8.5;
                const bypassU = sideSign === 1 ? NE_HALTE_BYPASS_U : -HALTE_BYPASS_U;
                const desiredU = inHalteZone ? bypassU : destU;
                const du = desiredU - npc.u;
                const dist = Math.hypot(ds, du);
                if (dist > 0.75) {
                  const stepDist = Math.min(dist, npc.speed * 1.25 * dt);
                  npc.s += (ds / dist) * stepDist;
                  npc.u += (du / dist) * stepDist;
                  npc.dirSign = ds >= 0 ? 1 : -1;
                  npc.walkPhase += stepDist * 3.5;
                  if (npc.handles.leftLeg) npc.handles.leftLeg.rotation.x = Math.sin(npc.walkPhase) * 0.48;
                  if (npc.handles.rightLeg) npc.handles.rightLeg.rotation.x = -Math.sin(npc.walkPhase) * 0.48;
                  if (npc.handles.leftArm) npc.handles.leftArm.rotation.x = -0.25;
                  if (npc.handles.rightArm) npc.handles.rightArm.rotation.x = -0.25;
                  if (npc.bottleMesh) {
                    const bp = suToWorld(npc.s, npc.u);
                    npc.bottleMesh.position.set(bp.x, 0.98, bp.z);
                  }
                } else {
                  if (npc.bottleMesh) npc.bottleMesh.visible = false;
                  npc.lockedCctvId = null;
                  npc.droppedPos = null;
                  npc.targetRvm = null;
                  npc.litterPhase = 'walking';
                  npc.litterCooldown = 19.0;
                  soundEngine.playRvmDeposit();
                  simState.comfort = applyComfortDelta(simState.comfort, 10, roleRef.current);
                  simState.litterRecycled += 1;
                  pushNotification(
                    'Pelanggar Menyetor Sampah ke RVM',
                    'Sampah dimasukkan ke Underground Smart RVM — kenyamanan pulih (+10%).',
                    'positive'
                  );
                }
              }
            }

            if (npc.litterPhase === 'walking') {
              npc.s += npc.dirSign * npc.speed * dt;
              if (npc.s > 36) npc.dirSign = -1;
              if (npc.s < -36) npc.dirSign = 1;
              const sideSign = npc.u >= 0 ? 1 : -1;
              const halteS = sideSign === 1 ? HALTE_NE_S : HALTE_SW_S;
              const inHalteZone = npc.s >= halteS - 8.5 && npc.s <= halteS + 8.5;
              const desiredU =
                sideSign === 1
                  ? inHalteZone
                    ? NE_HALTE_BYPASS_U
                    : npc.kind === 'blind'
                      ? NE_TACTILE_WIDE_U
                      : 20.6
                  : inHalteZone
                    ? -HALTE_BYPASS_U
                    : -(npc.kind === 'blind' ? TACTILE_GUIDE_U : 10.6);
              npc.u = THREE.MathUtils.damp(npc.u, desiredU, 4.2, dt);

              npc.walkPhase += npc.speed * dt * 3.2;
              const nSwing = Math.sin(npc.walkPhase) * 0.48;
              if (npc.handles.leftLeg) npc.handles.leftLeg.rotation.x = nSwing;
              if (npc.handles.rightLeg) npc.handles.rightLeg.rotation.x = -nSwing;
              if (npc.handles.leftShin) npc.handles.leftShin.rotation.x = Math.max(0, -nSwing * 0.58);
              if (npc.handles.rightShin) npc.handles.rightShin.rotation.x = Math.max(0, nSwing * 0.58);
              if (npc.handles.leftArm) npc.handles.leftArm.rotation.x = -nSwing * 0.65;
              if (npc.handles.leftForearm) npc.handles.leftForearm.rotation.x = -0.14 - Math.max(0, nSwing * 0.22);
              if (npc.handles.rightArm && !npc.handles.cane) {
                npc.handles.rightArm.rotation.x = npc.kind === 'elderly' ? nSwing * 0.35 : nSwing * 0.65;
              }
              if (npc.handles.upperBody) {
                npc.handles.upperBody.position.y = 0.88 + Math.abs(nSwing) * 0.04;
              }
              if (npc.handles.torso) {
                npc.handles.torso.rotation.y = nSwing * 0.09;
              }
              if (npc.handles.cane) npc.handles.cane.rotation.y = Math.sin(npc.walkPhase * 0.72) * 0.26;
              if (npc.handles.wheels) npc.handles.wheels.forEach((w) => (w.rotation.x += dt * 3));
            }

            const wp = suToWorld(npc.s, npc.u);
            npc.handles.group.position.set(wp.x, 0.18, wp.z);
            npc.handles.group.rotation.y = npc.dirSign === 1 ? Math.PI / 4 : -3 * Math.PI / 4;

            // Lock CCTV laser cone onto offending NPC while fined
            if (npc.lockedCctvId) {
              const cv = world.cctvVisuals[npc.lockedCctvId];
              if (cv) {
                _beamTargetVec.set(wp.x, 1.25, wp.z);
                const beamDist = cv.worldPos.distanceTo(_beamTargetVec);
                cv.lockBeam.lookAt(_beamTargetVec);
                cv.lockBeam.scale.set(1, 1, beamDist);
                const flash = Math.sin(now * 0.018) > 0;
                cv.lockBeamMat.color.setHex(flash ? 0xf43f5e : 0x38bdf8);
                cv.lockBeam.visible = true;
              }
            }
          } else if (npc.mode === 'waiting_halte' && npc.targetHalte) {
            const bus = buses.find((b) => b.targetHalteId === npc.targetHalte);
            const halteS = npc.targetHalte === 'halte_ne' ? HALTE_NE_S : HALTE_SW_S;
            const targetS = bus && bus.phase === 'docked' && bus.doorOpenProgress > 0.6 ? halteS + 3.1 : halteS + 0.5;
            const targetU =
              bus && bus.phase === 'docked' && bus.doorOpenProgress > 0.6
                ? npc.targetHalte === 'halte_ne'
                  ? 17.8
                  : -7.8
                : npc.targetHalte === 'halte_ne'
                  ? 19.4
                  : -9.4;
            const ds = targetS - npc.s;
            const du = targetU - npc.u;
            const dist = Math.hypot(ds, du);
            if (dist > 0.15) {
              const stepDist = Math.min(dist, npc.speed * dt);
              npc.s += (ds / dist) * stepDist;
              npc.u += (du / dist) * stepDist;
              npc.walkPhase += stepDist * 3.4;
              const hSwing = Math.sin(npc.walkPhase) * 0.42;
              if (npc.handles.leftLeg) npc.handles.leftLeg.rotation.x = hSwing;
              if (npc.handles.rightLeg) npc.handles.rightLeg.rotation.x = -hSwing;
              if (npc.handles.leftShin) npc.handles.leftShin.rotation.x = Math.max(0, -hSwing * 0.5);
              if (npc.handles.rightShin) npc.handles.rightShin.rotation.x = Math.max(0, hSwing * 0.5);
              if (npc.handles.wheels) npc.handles.wheels.forEach((w) => (w.rotation.x += stepDist * 2.5));
            } else {
              const idleBreath = Math.sin(now * 0.0024 + npc.walkPhase) * 0.012;
              if (npc.handles.leftLeg) npc.handles.leftLeg.rotation.x *= 0.85;
              if (npc.handles.rightLeg) npc.handles.rightLeg.rotation.x *= 0.85;
              if (npc.handles.upperBody) npc.handles.upperBody.position.y = 0.88 + idleBreath;
              if (npc.handles.head) npc.handles.head.rotation.y = Math.sin(now * 0.001 + npc.walkPhase) * 0.12;
            }
            const wp = suToWorld(npc.s, npc.u);
            npc.handles.group.position.set(wp.x, 0.18, wp.z);
            npc.handles.group.rotation.y = npc.targetHalte === 'halte_ne' ? -Math.PI / 4 : (3 * Math.PI) / 4;
          }
        }

        // 6. Player Movement & Contextual Interactions (in 'playing')
        if (gameStateRef.current === 'playing' && !modalOpenRef.current) {
          let moveForward = 0;
          let moveRight = 0;
          if (keysHeld.has('KeyW') || keysHeld.has('ArrowUp')) moveForward += 1;
          if (keysHeld.has('KeyS') || keysHeld.has('ArrowDown')) moveForward -= 1;
          if (isFirstPersonPov) {
            if (keysHeld.has('KeyD')) moveRight += 1;
            if (keysHeld.has('KeyA')) moveRight -= 1;
            if (keysHeld.has('ArrowLeft')) simState.fpvYaw += 1.75 * dt;
            if (keysHeld.has('ArrowRight')) simState.fpvYaw -= 1.75 * dt;
          } else {
            if (keysHeld.has('KeyD') || keysHeld.has('ArrowRight')) moveRight += 1;
            if (keysHeld.has('KeyA') || keysHeld.has('ArrowLeft')) moveRight -= 1;
          }

          let distMoved = 0;
          if (moveForward !== 0 || moveRight !== 0) {
            if (isFirstPersonPov) {
              _fwd.set(Math.sin(simState.fpvYaw), 0, Math.cos(simState.fpvYaw));
            } else {
              camera.getWorldDirection(_fwd);
              _fwd.y = 0;
              if (_fwd.lengthSq() < 1e-4) _fwd.set(0, 0, 1);
              _fwd.normalize();
            }
            _right.crossVectors(_fwd, THREE.Object3D.DEFAULT_UP).normalize();

            _move.set(0, 0, 0);
            _move.addScaledVector(_fwd, moveForward);
            _move.addScaledVector(_right, moveRight);
            if (_move.lengthSq() > 0) _move.normalize();

            const speed = ROLE_CONFIG[roleRef.current].moveSpeed;
            const prevPlayerX = simState.playerX;
            const prevPlayerZ = simState.playerZ;
            const nextX = THREE.MathUtils.clamp(prevPlayerX + _move.x * speed * dt, -95, 140);
            const nextZ = THREE.MathUtils.clamp(prevPlayerZ + _move.z * speed * dt, -85, 120);

            distMoved = Math.hypot(nextX - prevPlayerX, nextZ - prevPlayerZ);
            simState.playerX = nextX;
            simState.playerZ = nextZ;
            if (!isFirstPersonPov) {
              simState.playerYaw = Math.atan2(_move.x, _move.z);
              // Keep OrbitControls anchored to player movement delta
              _camDelta.set(nextX - playerChar.group.position.x, 0, nextZ - playerChar.group.position.z);
              camera.position.add(_camDelta);
              controls.target.add(_camDelta);
            }
          }
          if (isFirstPersonPov) {
            simState.playerYaw = simState.fpvYaw;
          }

          const curSU = worldToSU(simState.playerX, simState.playerZ);
          const neRoadMaxU = ROAD_HALF_WIDTH + getNeGroundLaneOffset(curSU.s) - 0.3;
          const onWideMedian =
            Math.abs(curSU.u - WIDE_MEDIAN_U) < WIDE_MEDIAN_HALF_WIDTH + 0.15 &&
            Math.abs(curSU.s - ZEBRA_1_S) > 2.6 &&
            Math.abs(curSU.s - ZEBRA_2_S) > 2.6;
          const onRoad = curSU.u > -7.3 && curSU.u < neRoadMaxU && !onWideMedian;
          const surfaceY = onRoad ? 0.04 : 0.19;
          const pMoveDx = simState.playerX - playerChar.group.position.x;
          const pMoveDz = simState.playerZ - playerChar.group.position.z;
          playerChar.group.position.set(simState.playerX, surfaceY, simState.playerZ);
          playerChar.group.rotation.y = simState.playerYaw;
          playerChar.group.visible = !isFirstPersonPov;
          animatePlayerMesh(playerChar, distMoved, now / 1000);

          // Check player stepping on Smart Tactile Guiding Block + Directional Voice Guidance
          const { node: nearestTactileNode, dist: nearestTactileDist } = findNearestSmartTactileNodeWithDist(
            simState.playerX,
            simState.playerZ
          );
          const steppedPlayerNode =
            nearestTactileNode && nearestTactileDist <= 0.92 ? nearestTactileNode : null;
          if (steppedPlayerNode) {
            triggerSmartTactileStep(steppedPlayerNode, pMoveDx, pMoveDz, true);
            simState.playerPrevTactileId = steppedPlayerNode.id;
          } else {
            simState.playerPrevTactileId = -1;
          }

          const onPembRoad = Math.abs(simState.playerZ - JALAN_PEMBANGUNAN_Z) < 6.8;
          const onCitraRoad =
            Math.abs(simState.playerX - CITRA_GROUP_X) < 6.8 && simState.playerZ <= CITRA_GROUP_Z;
          const onAnyRoad = onRoad || onPembRoad || onCitraRoad;

          simState.tunanetraOnTactile = Boolean(steppedPlayerNode);
          simState.tunanetraOnRoad = onAnyRoad;
          simState.tunanetraOffPathDir =
            !steppedPlayerNode && !onAnyRoad && nearestTactileNode && nearestTactileDist > 1.05
              ? computeRelativeSide(
                  simState.playerX,
                  simState.playerZ,
                  simState.playerYaw,
                  nearestTactileNode.worldPos.x,
                  nearestTactileNode.worldPos.z
                )
              : null;

          const voiceCue = voiceController.evaluate({
            nowSec: now / 1000,
            dt,
            onRoad: onAnyRoad,
            isMoving: distMoved > 0.002,
            playerX: simState.playerX,
            playerZ: simState.playerZ,
            playerYaw: simState.playerYaw,
            steppedNode: steppedPlayerNode,
            nearestNodeDist: nearestTactileDist,
            tunanetraPov: isFirstPersonPov,
            nearestNodePos: nearestTactileNode?.worldPos ?? null,
            nodes: world.smartTactileNodes,
            corners: tactileCorners,
            halteLandmarks,
            rvmLandmarks: world.rvmLandmarks,
            pelicanButtons: world.pelicanButtons,
          });
          if (voiceCue) {
            if (voiceGuidanceEnabledRef.current) {
              soundEngine.playTactileDirectionCue(
                voiceCue.speakText,
                voiceCue.category,
                voiceCue.urgent
              );
              simState.voiceSubtitleText = voiceCue.subtitleText;
              simState.voiceSubtitleCategory = voiceCue.category;
              simState.voiceSubtitleTimer = 5.0;
            } else if (roleRef.current === 'tunanetra' && voiceCue.category === 'off_path') {
              soundEngine.playTactileVibrationAlert();
            }
            if (isFirstPersonPov) {
              simState.audioPulseSeq += 1;
              simState.lastAudioLabel =
                voiceCue.category === 'off_path'
                  ? 'Peringatan Haptik · Keluar Jalur Pemandu'
                  : voiceCue.subtitleText;
            }
          }

          // Enhanced White Cane Sweep/Tap & Environmental Spatial Audio in Tunanetra Mode
          if (roleRef.current === 'tunanetra') {
            if (distMoved > 0.002) {
              simState.caneTapTimer -= dt;
              if (simState.caneTapTimer <= 0) {
                simState.caneTapTimer = 0.38;
                simState.caneSweepSide = simState.caneSweepSide === 1 ? -1 : 1;
                const caneSurface: 'tactile' | 'sidewalk' | 'road' = steppedPlayerNode
                  ? 'tactile'
                  : onAnyRoad
                    ? 'road'
                    : 'sidewalk';
                soundEngine.playCaneTap(caneSurface, simState.caneSweepSide * 0.35);
                if (isFirstPersonPov) {
                  simState.audioPulseSeq += 1;
                  simState.lastAudioLabel =
                    caneSurface === 'tactile'
                      ? 'Ketukan Tongkat · Jalur Pemandu Kuning'
                      : caneSurface === 'road'
                        ? 'Ketukan Tongkat · Aspal Jalan Raya'
                        : 'Ketukan Tongkat · Trotoar Reguler';
                }
              }
            } else {
              simState.caneTapTimer = Math.min(simState.caneTapTimer, 0.08);
            }

            if (isFirstPersonPov) {
              const pFwdX = Math.sin(simState.fpvYaw);
              const pFwdZ = Math.cos(simState.fpvYaw);
              const pRightX = -pFwdZ;
              const pRightZ = pFwdX;

              // Spatial nearby traffic hum
              simState.trafficHumTimer -= dt;
              let closestVehDist = Infinity;
              let closestVehPan = 0;
              for (const v of vehicles) {
                if (v.speed < 0.8) continue;
                const vp = suToWorld(v.s, v.u);
                const dx = vp.x - simState.playerX;
                const dz = vp.z - simState.playerZ;
                const d = Math.hypot(dx, dz);
                if (d < closestVehDist) {
                  closestVehDist = d;
                  closestVehPan = d > 0.1 ? (dx * pRightX + dz * pRightZ) / d : 0;
                }
              }
              simState.tunanetraTrafficDist = closestVehDist < 22 ? Math.round(closestVehDist) : null;
              if (simState.trafficHumTimer <= 0 && closestVehDist < 22) {
                simState.trafficHumTimer = 0.9;
                const closeness = 1 - closestVehDist / 22;
                soundEngine.playTrafficHum(closestVehPan, closeness);
                if (closestVehDist < 11) {
                  simState.audioPulseSeq += 1;
                  simState.lastAudioLabel =
                    closestVehPan > 0.2
                      ? 'Lalu Lintas Dekat (Sebelah Kanan)'
                      : closestVehPan < -0.2
                        ? 'Lalu Lintas Dekat (Sebelah Kiri)'
                        : 'Lalu Lintas di Depan';
                }
              }

              // Spatial bus arrival / docked beacon chime
              simState.busBeaconTimer -= dt;
              let closestBus: BusState | null = null;
              let closestBusDist = Infinity;
              let closestBusPan = 0;
              for (const b of buses) {
                if (b.phase !== 'approaching' && b.phase !== 'docked') continue;
                const bp = suToWorld(b.s, b.u);
                const dx = bp.x - simState.playerX;
                const dz = bp.z - simState.playerZ;
                const d = Math.hypot(dx, dz);
                if (d < 26 && d < closestBusDist) {
                  closestBusDist = d;
                  closestBus = b;
                  closestBusPan = d > 0.1 ? (dx * pRightX + dz * pRightZ) / d : 0;
                }
              }
              if (closestBus) {
                if (
                  closestBus.phase === 'docked' &&
                  closestBus.doorOpenProgress > 0.45 &&
                  simState.lastDockedNotifiedId !== closestBus.id
                ) {
                  simState.lastDockedNotifiedId = closestBus.id;
                  simState.audioPulseSeq += 1;
                  simState.lastAudioLabel = `Bus ${closestBus.corridor} Tiba di Peron`;
                  if (voiceGuidanceEnabledRef.current) {
                    soundEngine.speakIndonesian(
                      `Bus ${closestBus.corridor} telah tiba di halte, pintu terbuka`,
                      false
                    );
                  }
                }
                if (simState.busBeaconTimer <= 0) {
                  simState.busBeaconTimer = 2.4;
                  soundEngine.playBusArrivalBeacon(closestBusPan, 1 - closestBusDist / 26);
                }
              } else {
                simState.lastDockedNotifiedId = '';
              }
            }
          }

          // Jaywalking safety check
          if (simState.unsafeCrossCooldown > 0) simState.unsafeCrossCooldown -= dt;
          const nearActiveZebra = pelicans.some(
            (p) =>
              p.road === 'jalan_pendidikan' &&
              Math.abs(curSU.s - p.sCenter) < 3.6 &&
              (p.phase === 'warning' || p.phase === 'crossing')
          );
          if (onRoad && !nearActiveZebra && simState.unsafeCrossCooldown <= 0) {
            simState.unsafeCrossCooldown = 5.0;
            simState.comfort = applyComfortDelta(simState.comfort, -6, roleRef.current);
            soundEngine.playHazardAlert();
            pushNotification(
              'Peringatan Keselamatan Jalan',
              'Gunakan tombol Smart Pelican Crossing [E] sebelum menyeberang jalan!',
              'warning'
            );
          }

          // Determine closest interactive prompt
          let bestPrompt: InteractablePrompt | null = null;
          let bestDist = Infinity;

          // A. Standardized proximity check across ALL registered Smart Pelican Crossing push-button poles on the map
          const nearestPelicanBtn = findNearestIdlePelicanButton(
            simState.playerX,
            simState.playerZ,
            world.pelicanButtons,
            pelicans,
            3.8
          );
          if (nearestPelicanBtn && nearestPelicanBtn.dist < bestDist) {
            bestDist = nearestPelicanBtn.dist;
            bestPrompt = {
              id: `pelican-${nearestPelicanBtn.button.id}`,
              kind: 'pelican',
              label: 'Tekan Tombol Smart Pelican Crossing',
              sublabel: 'Hentikan lalu lintas aman untuk menyeberang',
              targetId: nearestPelicanBtn.pelican.id,
            };
          }

          // B. Litter items & RVM
          for (const lit of litterItems) {
            if (lit.collected) continue;
            const dLit = Math.hypot(curSU.s - lit.s, curSU.u - lit.u);
            if (dLit < 3.2 && dLit < bestDist) {
              bestDist = dLit;
              bestPrompt = {
                id: `litter-${lit.id}`,
                kind: 'litter',
                label: 'Pungut & Setor ke Underground Smart RVM',
                sublabel: '+15 Poin RVM · Tingkatkan Kenyamanan',
                targetId: lit.id,
              };
            }
          }
          const dRvm = Math.hypot(curSU.s - RVM_S, curSU.u - RVM_U);
          if (dRvm < 3.2 && dRvm < bestDist) {
            bestDist = dRvm;
            bestPrompt = {
              id: 'rvm-kiosk',
              kind: 'rvm',
              label: 'Setor Kemasan ke Smart RVM',
              sublabel: 'Mesin daur ulang bawah tanah',
              targetId: 'rvm',
            };
          }

          // C. Ticket Machines at Halte NE & SW (local z = +3.85, x = -0.15)
          const ticketLocations: Array<{ id: string; s: number; u: number }> = [
            { id: 'tm-ne', s: HALTE_NE_S + 3.85, u: HALTE_NE_U - 0.15 },
            { id: 'tm-sw', s: HALTE_SW_S - 3.85, u: HALTE_SW_U + 0.15 },
          ];
          for (const tm of ticketLocations) {
            const dTm = Math.hypot(curSU.s - tm.s, curSU.u - tm.u);
            if (dTm < 3.0 && dTm < bestDist) {
              bestDist = dTm;
              bestPrompt = {
                id: tm.id,
                kind: 'ticket_machine',
                label: 'Gunakan Mesin Tiket Otomatis',
                sublabel: 'Panduan suara · Pilih rute & bayar (QRIS / Kartu Pelajar / Poin RVM)',
                targetId: tm.id,
              };
            }
          }

          // D. Bus Stop Officer & Mesin Pusat Bantuan at Halte NE & SW
          const officerLocations: Array<{ id: string; s: number; u: number }> = [
            { id: 'off-ne', s: HALTE_NE_S - 0.75, u: HALTE_NE_U - 0.88 },
            { id: 'off-sw', s: HALTE_SW_S + 0.75, u: HALTE_SW_U + 0.88 },
          ];
          for (const off of officerLocations) {
            const dOff = Math.hypot(curSU.s - off.s, curSU.u - off.u);
            if (dOff < 2.8 && dOff < bestDist) {
              bestDist = dOff;
              bestPrompt = {
                id: off.id,
                kind: 'officer',
                label: 'Bicara dengan Petugas Halte Sekolah X',
                sublabel: 'Tanya info rute, jadwal bus, atau cara beli tiket',
                targetId: off.id,
              };
            }
          }

          const helpCenterLocations: Array<{ id: string; s: number; u: number }> = [
            { id: 'help-ne', s: HALTE_NE_S - 2.05, u: HALTE_NE_U - 0.15 },
            { id: 'help-sw', s: HALTE_SW_S + 2.05, u: HALTE_SW_U + 0.15 },
          ];
          for (const hc of helpCenterLocations) {
            const dHc = Math.hypot(curSU.s - hc.s, curSU.u - hc.u);
            if (dHc < 2.8 && dHc < bestDist) {
              bestDist = dHc;
              bestPrompt = {
                id: hc.id,
                kind: 'help_center',
                label: 'Gunakan Mesin Pusat Bantuan (Info Suara)',
                sublabel: 'Dengarkan pengumuman jadwal bus & panduan suara ID',
                targetId: hc.id,
              };
            }
          }

          // E. Bus Level Boarding at Platform Screen Doors
          for (const b of buses) {
            if (b.phase !== 'docked' || b.doorOpenProgress < 0.55) continue;
            const doorS = b.targetHalteId === 'halte_ne' ? HALTE_NE_S - 3.1 : HALTE_SW_S + 3.1;
            const doorU = b.targetHalteId === 'halte_ne' ? 17.9 : -7.9;
            const dDoor = Math.hypot(curSU.s - doorS, curSU.u - doorU);
            if (dDoor < 3.6 && dDoor < bestDist) {
              bestDist = dDoor;
              bestPrompt = {
                id: `board-${b.id}`,
                kind: 'bus_board',
                label: `Naik Bus ${b.corridor} (${b.routeName})`,
                sublabel: simState.ticket ? 'Akses Zero-Gap · Tiket Siap' : 'Perlu tiket dari Mesin Tiket',
                targetId: b.id,
              };
            }
          }

          simState.activePrompt = bestPrompt;

          // Camera positioning: First-Person Tunanetra POV vs Third-Person Follow/Overview
          if (isFirstPersonPov) {
            const fpvFwdX = Math.sin(simState.fpvYaw);
            const fpvFwdZ = Math.cos(simState.fpvYaw);
            const fpvRightX = -fpvFwdZ;
            const fpvRightZ = fpvFwdX;
            const headBob = distMoved > 0.002 ? Math.abs(Math.sin(simState.playerWalkDist)) * 0.025 : 0;
            const eyeY = surfaceY + 1.56 + headBob;
            camera.position.set(simState.playerX, eyeY, simState.playerZ);
            const cosPitch = Math.cos(simState.fpvPitch);
            const sinPitch = Math.sin(simState.fpvPitch);
            camera.lookAt(
              simState.playerX + fpvFwdX * cosPitch * 8,
              eyeY + sinPitch * 8,
              simState.playerZ + fpvFwdZ * cosPitch * 8
            );
            controls.target.set(
              simState.playerX + fpvFwdX * 4,
              surfaceY + 1.2,
              simState.playerZ + fpvFwdZ * 4
            );

            // First-person sweeping white cane in Low Vision mode
            fpvCaneGroup.visible = isLowVision;
            if (isLowVision) {
              const sweepYaw = Math.sin(simState.playerWalkDist * 0.72) * 0.26;
              fpvCaneGroup.position.set(
                simState.playerX + fpvRightX * 0.22 + fpvFwdX * 0.42,
                surfaceY + 1.05,
                simState.playerZ + fpvRightZ * 0.22 + fpvFwdZ * 0.42
              );
              fpvCaneGroup.scale.set(1, 1, 1.35);
              fpvCaneGroup.rotation.set(0.48, simState.fpvYaw + 0.1 + sweepYaw, 0, 'YXZ');
            }
          } else {
            fpvCaneGroup.visible = false;
            if (simState.cameraPreset === 'overview') {
              _targetFocus.set(32, 1.5, 34);
              _desiredCamPos.set(-54, 72, -52);
              controls.target.lerp(_targetFocus, 1 - Math.exp(-3.5 * dt));
              camera.position.lerp(_desiredCamPos, 1 - Math.exp(-3.5 * dt));
            } else {
              _targetFocus.set(simState.playerX, 1.35, simState.playerZ);
              controls.target.lerp(_targetFocus, 1 - Math.exp(-8 * dt));
            }
            controls.update();
          }
        } else if (gameStateRef.current === 'title') {
          fpvCaneGroup.visible = false;
          // Scenic Live World Camera Tour around Kawasan Sekolah X
          simState.titleOrbitAngle += dt * 0.14;
          const r = 34;
          camera.position.set(
            Math.cos(simState.titleOrbitAngle) * r - 4,
            19,
            Math.sin(simState.titleOrbitAngle) * r + 2
          );
          controls.target.set(2, 1.5, 2);
          controls.update();
        }

        // Keep directional sun shadow frustum centered around active focus so shadows stay crisp across the map
        sunLight.target.position.set(
          Math.round(controls.target.x * 2) * 0.5,
          0,
          Math.round(controls.target.z * 2) * 0.5
        );
        sunLight.position.copy(sunLight.target.position).add(sunOffset);

        // 7. Interactive Piezoelectric Sidewalk Tiles & Energy Flow Pulses (Player + NPCs)
        for (const tile of world.piezoTiles) {
          if (tile.cooldown > 0) tile.cooldown = Math.max(0, tile.cooldown - dt);
          if (tile.glow > 0) tile.glow = Math.max(0, tile.glow - dt * 0.95);
        }

        if (gameStateRef.current === 'playing' && !modalOpenRef.current) {
          let activeTileIdx = -1;
          for (let ti = 0; ti < world.piezoTiles.length; ti++) {
            if (isPointOnPiezoTile(world.piezoTiles[ti], simState.playerX, simState.playerZ)) {
              activeTileIdx = ti;
              break;
            }
          }
          if (activeTileIdx !== -1) {
            const tile = world.piezoTiles[activeTileIdx];
            tile.glow = Math.max(tile.glow, 0.98);
            const movedSinceLastFrame =
              Math.hypot(simState.playerX - playerChar.group.position.x, simState.playerZ - playerChar.group.position.z) >= 0 &&
              (keysHeld.has('KeyW') ||
                keysHeld.has('KeyS') ||
                keysHeld.has('KeyA') ||
                keysHeld.has('KeyD') ||
                keysHeld.has('ArrowUp') ||
                keysHeld.has('ArrowDown') ||
                keysHeld.has('ArrowLeft') ||
                keysHeld.has('ArrowRight'));
            if ((activeTileIdx !== prevPlayerTileIdx || movedSinceLastFrame) && tile.cooldown <= 0) {
              tile.cooldown = 1.05;
              spawnEnergyPulse(tile, simState.playerX, simState.playerZ);
            }
          }
          prevPlayerTileIdx = activeTileIdx;
        }

        for (const npc of npcs) {
          if (npc.mode !== 'sidewalk' && npc.mode !== 'waiting_halte') continue;
          const np = npc.handles.group.position;
          for (let ti = 0; ti < world.piezoTiles.length; ti++) {
            const tile = world.piezoTiles[ti];
            if (isPointOnPiezoTile(tile, np.x, np.z)) {
              tile.glow = Math.max(tile.glow, 0.92);
              if (tile.cooldown <= 0) {
                tile.cooldown = 1.2;
                spawnEnergyPulse(tile, np.x, np.z);
              }
              break;
            }
          }
        }

        for (const tile of world.piezoTiles) {
          tile.tileMat.emissiveIntensity = tile.glow * 2.6;
          if (tile.glow > 0.01) {
            tile.highlightMesh.visible = true;
            tile.highlightMat.opacity = tile.glow * 0.58;
          } else {
            tile.highlightMesh.visible = false;
            tile.highlightMat.opacity = 0;
          }
        }

        for (const pulse of world.energyPulses) {
          if (!pulse.active) continue;
          pulse.progress += dt / pulse.duration;
          if (pulse.progress >= 1.15) {
            pulse.active = false;
            pulse.group.visible = false;
            continue;
          }
          const t = Math.min(1, pulse.progress);
          const fadeOut = pulse.progress > 1.0 ? 1 - (pulse.progress - 1.0) / 0.15 : 1;
          pulse.groundConduitMat.opacity = (0.35 + Math.sin(t * Math.PI) * 0.55) * fadeOut;
          pulse.poleRiserMat.opacity =
            (t > 0.42 ? Math.sin(Math.min(1, (t - 0.42) / 0.58) * Math.PI) * 0.88 : 0.15) * fadeOut;

          if (t >= 0.88 && !pulse.boosted) {
            pulse.boosted = true;
            const targetLamp = world.streetLamps[pulse.targetLampIndex];
            if (targetLamp) {
              targetLamp.boostTimer = 4.2;
            }
          }

          for (let oi = 0; oi < pulse.orbs.length; oi++) {
            const orb = pulse.orbs[oi];
            const u = Math.min(1, Math.max(0, t - oi * 0.08));
            if (u <= 0 || pulse.progress > 1.04) {
              orb.group.visible = false;
              continue;
            }
            orb.group.visible = true;
            if (u <= 0.54) {
              const seg = u / 0.54;
              orb.group.position.set(
                THREE.MathUtils.lerp(pulse.startPos.x, pulse.lampBasePos.x, seg),
                0.28 + Math.sin(seg * Math.PI) * 0.18,
                THREE.MathUtils.lerp(pulse.startPos.z, pulse.lampBasePos.z, seg)
              );
            } else if (u <= 0.88) {
              const seg = (u - 0.54) / 0.34;
              orb.group.position.set(
                pulse.lampBasePos.x,
                THREE.MathUtils.lerp(0.28, pulse.lampBulbPos.y + 0.05, seg),
                pulse.lampBasePos.z
              );
            } else {
              const seg = (u - 0.88) / 0.12;
              orb.group.position.set(
                THREE.MathUtils.lerp(pulse.lampBasePos.x, pulse.lampBulbPos.x, seg),
                THREE.MathUtils.lerp(pulse.lampBulbPos.y + 0.05, pulse.lampBulbPos.y, seg),
                THREE.MathUtils.lerp(pulse.lampBasePos.z, pulse.lampBulbPos.z, seg)
              );
            }
            const pulseScale = (1.0 - oi * 0.16) * (0.9 + Math.sin(now * 0.02 + oi) * 0.15) * fadeOut;
            orb.group.scale.setScalar(Math.max(0.05, pulseScale));
            orb.coreMat.opacity = 0.95 * fadeOut;
            orb.auraMat.opacity = 0.65 * fadeOut;
          }
        }

        // 8. Smart Tactile Guiding Blocks: Pressure Detection + Sequential Forward LED Wave + Dynamic Glow Pool
        if (simState.tactileChimeCooldown > 0) {
          simState.tactileChimeCooldown = Math.max(0, simState.tactileChimeCooldown - dt);
        }
        if (simState.tactileBannerTimer > 0) {
          simState.tactileBannerTimer = Math.max(0, simState.tactileBannerTimer - dt);
        }
        if (simState.voiceSubtitleTimer > 0) {
          simState.voiceSubtitleTimer = Math.max(0, simState.voiceSubtitleTimer - dt);
        }

        for (const node of world.smartTactileNodes) {
          if (node.cooldown > 0) node.cooldown = Math.max(0, node.cooldown - dt);
          if (node.activation > 0) node.activation = Math.max(0, node.activation - dt * 1.15);
        }

        for (const npc of npcs) {
          if (npc.mode !== 'sidewalk' && npc.mode !== 'waiting_halte') continue;
          const np = npc.handles.group.position;
          const prevPos = npcPrevPositions.get(npc.id);
          const nDx = prevPos ? np.x - prevPos.x : 0;
          const nDz = prevPos ? np.z - prevPos.z : 0;
          npcPrevPositions.set(npc.id, { x: np.x, z: np.z });
          if (Math.hypot(nDx, nDz) > 0.002) {
            const npcNode = findNearestSmartTactileNode(np.x, np.z, 0.85);
            if (npcNode) {
              triggerSmartTactileStep(npcNode, nDx, nDz, false);
            }
          }
        }

        for (let wi = simState.activeSmartWaves.length - 1; wi >= 0; wi--) {
          const wave = simState.activeSmartWaves[wi];
          wave.stepTimer -= dt;
          while (wave.stepTimer <= 0 && wave.remainingSteps > 0) {
            wave.stepTimer += 0.075;
            const chain = smartChainMap.get(wave.chainId);
            const target = chain?.[wave.nextSeqIndex];
            if (target) {
              target.activation = Math.max(target.activation, Math.max(0.35, 0.96 - wave.stepOffset * 0.1));
              wave.nextSeqIndex += wave.dir;
              wave.stepOffset += 1;
              wave.remainingSteps -= 1;
            } else {
              wave.remainingSteps = 0;
            }
          }
          if (wave.remainingSteps <= 0) {
            simState.activeSmartWaves.splice(wi, 1);
          }
        }

        const activeNodes: SmartTactileNode[] = [];
        for (const node of world.smartTactileNodes) {
          if (node.activation > 0.03) {
            activeNodes.push(node);
          }
        }
        if (activeNodes.length > world.smartTactileGlowSlots.length) {
          activeNodes.sort((a, b) => b.activation - a.activation);
        }

        for (let si = 0; si < world.smartTactileGlowSlots.length; si++) {
          const slot = world.smartTactileGlowSlots[si];
          const node = activeNodes[si];
          if (!node) {
            slot.group.visible = false;
            continue;
          }
          slot.group.visible = true;
          slot.group.position.copy(node.worldPos);
          slot.group.rotation.y = Math.atan2(node.dirVec.x, node.dirVec.z);
          slot.group.scale.set(node.tileWidth / 0.58, 1, node.tileLen / 1.24);
          slot.ledMat.emissiveIntensity =
            (isLowVision ? 1.5 : 0.8) + node.activation * (isLowVision ? 5.2 : isMalam ? 4.2 : 3.2);
          slot.haloMat.opacity = node.activation * (isLowVision ? 0.65 : isMalam ? 0.42 : 0.24);
        }

        let playerLightNode: SmartTactileNode | null = null;
        if (simState.playerPrevTactileId !== -1) {
          playerLightNode = world.smartTactileNodes[simState.playerPrevTactileId] ?? null;
        }
        const lightNodeA = playerLightNode ?? activeNodes[0] ?? null;
        const lightNodeB =
          activeNodes.find((n) => n !== lightNodeA && Math.hypot(n.worldPos.x - (lightNodeA?.worldPos.x ?? 0), n.worldPos.z - (lightNodeA?.worldPos.z ?? 0)) > 2.2) ??
          activeNodes[1] ??
          null;
        for (const [li, targetNode] of [lightNodeA, lightNodeB].entries()) {
          const stLight = world.smartTactileLights[li];
          if (!stLight) continue;
          if (targetNode && targetNode.activation > 0.05) {
            stLight.position.set(targetNode.worldPos.x, targetNode.worldPos.y + 0.55, targetNode.worldPos.z);
            stLight.intensity = targetNode.activation * (isLowVision ? 8.2 : isMalam ? 6.5 : 3.2);
          } else {
            stLight.intensity = 0;
          }
        }
      }

      renderer.render(scene, camera);

      simState.hudEmitAccum += dt;
      const hasActiveFine = npcs.some((n) => n.litterPhase !== 'walking');
      if (simState.hudEmitAccum >= (hasActiveFine ? 0.08 : 0.14)) {
        simState.hudEmitAccum = 0;
        emitHud();
      }

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      canvas.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointermove', onCanvasPointerMove);
      window.removeEventListener('pointerup', onCanvasPointerUp);
      window.removeEventListener('pointercancel', onCanvasPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearInputs);
      document.removeEventListener('visibilitychange', clearInputs);
      window.removeEventListener('resize', onResize);
      fpvCaneShaftGeo.dispose();
      fpvCaneShaftMat.dispose();
      fpvCaneBandGeo.dispose();
      fpvCaneBandMat.dispose();
      fpvCaneTipGeo.dispose();
      fpvCaneTipMat.dispose();
      controls.dispose();
      world.dispose();
      renderer.dispose();
      if (canvas.parentElement === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  return <div ref={mountRef} className="w-full h-full relative" />;
}
