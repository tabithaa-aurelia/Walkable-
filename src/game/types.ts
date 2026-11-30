export type McRole = 'reguler' | 'kursi_roda' | 'tunanetra';

export type TunanetraVisionMode = 'normal' | 'low_vision' | 'total_blindness';

export type TimeOfDay = 'siang' | 'sore' | 'malam';

export type GameState = 'title' | 'playing' | 'paused' | 'gameover';

export type PelicanId =
  | 'zebra_1'
  | 'zebra_2'
  | 'zebra_citra'
  | 'zebra_pemb_w'
  | 'zebra_pemb_e';

export type PelicanRoadId = 'jalan_pendidikan' | 'jalan_citra_bakti' | 'jalan_pembangunan';

export type PelicanPhase = 'idle' | 'warning' | 'crossing' | 'cooldown';

export interface PelicanState {
  id: PelicanId;
  road: PelicanRoadId;
  sCenter: number;
  phase: PelicanPhase;
  timer: number;
  countdown: number;
}

export interface PelicanButtonTarget {
  id: string;
  pelicanId: PelicanId;
  x: number;
  z: number;
}

export type BusPhase = 'cruising' | 'approaching' | 'docked' | 'departing';

export interface BusState {
  id: string;
  corridor: 'Koridor 1' | 'Koridor 2';
  routeName: string;
  /** Direction along Jalan Pendidikan: +1 = SE (SW carriageway), -1 = NW (NE carriageway) */
  dirSign: 1 | -1;
  s: number;
  u: number;
  speed: number;
  maxSpeed: number;
  phase: BusPhase;
  dockTimer: number;
  doorOpenProgress: number; // 0 (closed) to 1 (open)
  targetHalteId: 'halte_ne' | 'halte_sw';
}

export type VehicleKind = 'car' | 'motorcycle';

export interface VehicleState {
  id: string;
  kind: VehicleKind;
  dirSign: 1 | -1;
  s: number;
  u: number;
  baseU: number;
  speed: number;
  maxSpeed: number;
  colorHex: number;
  /** Scripted sidewalk encroachment behavior for motorcycles */
  isViolator: boolean;
  violatorState: 'cruising' | 'encroaching' | 'repelled' | 'cooldown';
  violatorCooldown: number;
  targetBollardId: string | null;
}

export interface BollardClusterState {
  id: string;
  side: 'ne' | 'sw';
  s: number;
  sMin: number;
  sMax: number;
  u: number;
  raisedProgress: number; // 0 (retracted) to 1 (raised)
  alarmTimer: number;
  detectedType: 'none' | 'pedestrian' | 'vehicle';
}

export interface CctvState {
  id: string;
  side: 'ne' | 'sw';
  s: number;
  u: number;
  label: string;
  alertTimer: number;
}

export interface LitterItem {
  id: string;
  s: number;
  u: number;
  collected: boolean;
  respawnTimer: number;
  kind: 'bottle' | 'can';
}

export type NpcKind =
  | 'student'
  | 'elderly'
  | 'child'
  | 'pregnant'
  | 'wheelchair'
  | 'blind'
  | 'adult_male'
  | 'adult_female';

export interface TicketInfo {
  id: string;
  corridor: 'Koridor 1' | 'Koridor 2';
  routeName: string;
  paymentMethod: 'QRIS' | 'Kartu Pelajar' | 'Poin RVM';
  purchasedAt: number;
}

export interface TechNotification {
  id: number;
  title: string;
  detail: string;
  tone: 'positive' | 'warning' | 'info';
  timestamp: number;
}

export interface InteractablePrompt {
  id: string;
  kind: 'pelican' | 'ticket_machine' | 'rvm' | 'officer' | 'help_center' | 'bus_board' | 'litter';
  label: string;
  sublabel?: string;
  targetId: string;
}

export interface OfficerDialogueOption {
  id: 'route' | 'ticket_help' | 'thanks';
  label: string;
}

export interface OfficerDialogueReply {
  optionId: 'route' | 'ticket_help' | 'thanks';
  officerText: string;
  comfortDelta: number;
}

export type NpcLitterPhase =
  | 'walking'
  | 'dropping'
  | 'fined_paused'
  | 'picking_up'
  | 'walking_to_rvm'
  | 'depositing';

export interface ActiveFineBadge {
  id: string;
  screenX: number;
  screenY: number;
  visible: boolean;
  label: string;
  sublabel: string;
}

export type TactileVoiceCategory = 'straight' | 'turn' | 'crosswalk' | 'facility' | 'off_path';

export interface HudSnapshot {
  gameState: GameState;
  role: McRole;
  comfort: number;
  rvmPoints: number;
  litterRecycled: number;
  tripsCompleted: number;
  ticket: TicketInfo | null;
  timeOfDay: TimeOfDay;
  activePrompt: InteractablePrompt | null;
  pelicans: PelicanState[];
  buses: Array<{
    id: string;
    corridor: 'Koridor 1' | 'Koridor 2';
    etaSeconds: number;
    phase: BusPhase;
    doorOpenProgress: number;
  }>;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  bollardAlarmActive: boolean;
  activeFines: ActiveFineBadge[];
  notifications: TechNotification[];
  tactileGuidanceBanner?: {
    text: string;
    zone: 'crosswalk' | 'halte' | 'sidewalk';
  } | null;
  voiceGuidanceEnabled: boolean;
  voiceGuidanceSubtitle: {
    text: string;
    category: TactileVoiceCategory;
  } | null;
  visionMode: TunanetraVisionMode;
  tunanetraStatus?: {
    onTactile: boolean;
    onRoad: boolean;
    offPathDirection: 'kiri' | 'kanan' | 'depan' | null;
    nearbyTrafficDist: number | null;
    audioPulseSeq: number;
    lastAudioLabel: string;
  } | null;
  muted: boolean;
  lastTripSummary: {
    corridor: string;
    routeName: string;
    comfort: number;
    rvmPoints: number;
    tripsCompleted: number;
  } | null;
}
