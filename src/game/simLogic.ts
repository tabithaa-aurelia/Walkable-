import type {
  BollardClusterState,
  BusState,
  LitterItem,
  McRole,
  OfficerDialogueReply,
  PelicanButtonTarget,
  PelicanState,
  TicketInfo,
  TimeOfDay,
  VehicleState,
} from './types';

export const SQRT1_2 = Math.SQRT1_2;

/**
 * Kawasan Sekolah X coordinate constants matching Masterplan 2D:
 * Jalan Pendidikan runs diagonally from NW (-s) to SE (+s).
 * - Tangent (NW -> SE): (+SQRT1_2, +SQRT1_2)
 * - Normal (SW -> NE, toward Sekolah X): (+SQRT1_2, -SQRT1_2)
 */
export const ROAD_HALF_WIDTH = 7.6;
export const MEDIAN_HALF_WIDTH = 1.2;
export const WIDE_MEDIAN_U = 9.6;
export const WIDE_MEDIAN_HALF_WIDTH = 1.0;
export const SIDEWALK_INNER_U = 7.6;
export const SIDEWALK_OUTER_U = 14.5; // Expanded sidewalk leaves 4.08m clear promenade behind Halte!
export const TACTILE_GUIDE_U = 9.15;
export const HALTE_BYPASS_U = 12.45;
export const BOLLARD_U = 8.42; // Strictly on top of sidewalk edge, inside drainage grating

export const ZEBRA_1_S = -4.5;
export const ZEBRA_2_S = 68.5;
export const ZEBRA_HALF_LEN = 2.2;
export const STOP_LINE_OFFSET = 4.5; // stop line is 4.5m upstream of zebra center

export const WIDEN_S_START = -26.0;
export const WIDEN_S_FLAT_START = -14.0;
export const WIDEN_S_FLAT_END = 132.0;
export const WIDEN_S_END = 142.0;
export const WIDEN_NE_INNER_U = 17.6;
export const WIDEN_NE_OUTER_U = 24.5;
export const NE_TACTILE_WIDE_U = 19.15;
export const NE_BOLLARD_WIDE_U = 18.42;
export const NE_HALTE_BYPASS_U = 22.45;
export const SCHOOL_U_SHIFT = 10.0;

export const HALTE_NE_S = 7.5;
export const HALTE_S = HALTE_NE_S;
export const HALTE_SW_S = 44.5;
export const HALTE_NE_U = 20.2; // On widened NE sidewalk alongside flat bus lane
export const HALTE_SW_U = -10.2;
export const HALTE_BUS_STOP_NE_U = 16.25; // Flat right-side ground bus lane next to Halte Sekolah X
export const HALTE_BUS_STOP_SW_U = -6.25;

export const JALAN_PEMBANGUNAN_Z = 60.0;
export const OVERPASS_S = JALAN_PEMBANGUNAN_Z * Math.SQRT2; // ~84.85, intersects Jalan Pembangunan at (60, 60)

export const SCHOOL_GATE_S = -10.0;
export const RVM_S = 17.5;
export const RVM_U = 23.4;

export const ROAD_S_MIN = -110;
export const ROAD_S_MAX = 146;
export const ROAD_VISUAL_HALF_LEN = 480;

export function getNeGroundLaneOffset(_s: number): number {
  return SCHOOL_U_SHIFT;
}

/** Full-corridor dense bollard zones along both sides of Jalan Pendidikan (openings at crossings, halte bay, side roads, Citra Bakti & Jalan Pembangunan) */
export const BOLLARD_ZONE_SPECS: Array<{
  id: string;
  side: 'ne' | 'sw';
  sMin: number;
  sMax: number;
  u?: number;
}> = [
  { id: 'bollard_ne_north', side: 'ne', sMin: -46.0, sMax: -14.5, u: NE_BOLLARD_WIDE_U },
  { id: 'bollard_ne_gate_n', side: 'ne', sMin: -13.0, sMax: -7.5, u: NE_BOLLARD_WIDE_U },
  { id: 'bollard_ne_mid', side: 'ne', sMin: -1.5, sMax: 1.4, u: NE_BOLLARD_WIDE_U },
  { id: 'bollard_ne_south', side: 'ne', sMin: 13.6, sMax: 42.2, u: NE_BOLLARD_WIDE_U }, // Continuous along NE sidewalk up to Citra Bakti west sidewalk (s~43.0)
  { id: 'bollard_ne_gap', side: 'ne', sMin: 77.6, sMax: 84.5, u: NE_BOLLARD_WIDE_U }, // Clean corridor gap between Citra Bakti (76.96) & Jalan Pembangunan (85.48)
  { id: 'bollard_ne_overpass', side: 'ne', sMin: 120.2, sMax: 145.0, u: NE_BOLLARD_WIDE_U }, // Continues south of Jalan Pembangunan (119.42)
  { id: 'bollard_sw_far_north', side: 'sw', sMin: -54.0, sMax: -27.5 }, // Stops before sec_sw_cross (-26..-18)
  { id: 'bollard_sw_north', side: 'sw', sMin: -16.5, sMax: -7.5 }, // Resumes after sec_sw_cross
  { id: 'bollard_sw_mid', side: 'sw', sMin: -1.5, sMax: 37.5 }, // Continuous up to moved Halte Seberang north end (39.0)
  { id: 'bollard_sw_south', side: 'sw', sMin: 51.5, sMax: 59.0 }, // Resumes south of moved Halte Seberang, stops before Jalan Pembangunan / Zebra 2
  { id: 'bollard_sw_overpass', side: 'sw', sMin: 95.0, sMax: 118.0 }, // Resumes south of Jalan Pembangunan (93.40)
];

export const RVM_ZONE_SPECS: Array<{
  id: string;
  side: 'ne' | 'sw';
  s: number;
  u: number;
  label: string;
}> = [
  { id: 'rvm-ne-north', side: 'ne', s: -28.5, u: RVM_U, label: 'RVM Koridor Utara' },
  { id: 'rvm-ne-main', side: 'ne', s: RVM_S, u: RVM_U, label: 'RVM Utama Sekolah X' },
  { id: 'rvm-ne-south', side: 'ne', s: 32.0, u: RVM_U, label: 'RVM Selatan Sekolah X' },
  { id: 'rvm-sw-north', side: 'sw', s: -34.0, u: -13.4, label: 'RVM Seberang Utara' },
  { id: 'rvm-sw-south', side: 'sw', s: 17.5, u: -13.4, label: 'RVM Seberang Halte' },
  { id: 'rvm-sw-far', side: 'sw', s: 100.0, u: -13.4, label: 'RVM Seberang Selatan' },
];

export const CCTV_ZONE_SPECS: Array<{
  id: string;
  side: 'ne' | 'sw';
  s: number;
  u: number;
  label: string;
}> = [
  { id: 'cctv-ne-far-n', side: 'ne', s: -38.0, u: 23.85, label: 'Koridor Utara' },
  { id: 'cctv-ne-north', side: 'ne', s: -28.0, u: 23.85, label: 'Area RVM Utara' },
  { id: 'cctv-gate', side: 'ne', s: -6.35, u: 23.85, label: 'Gerbang Sekolah X' },
  { id: 'cctv-mid', side: 'ne', s: -0.6, u: 23.85, label: 'Trotoar Tengah' },
  { id: 'cctv-halte-ne', side: 'ne', s: 12.6, u: 23.85, label: 'Halte Sekolah X (Utara)' },
  { id: 'cctv-rvm', side: 'ne', s: 17.5, u: 23.85, label: 'Area Smart RVM' },
  { id: 'cctv-ne-south', side: 'ne', s: 36.0, u: 23.85, label: 'Simpang Citra Bakti' },
  { id: 'cctv-sw-far-n', side: 'sw', s: -32.0, u: -13.85, label: 'Seberang Utara' },
  { id: 'cctv-zebra-sw', side: 'sw', s: -4.5, u: -13.85, label: 'Pelican Crossing Seberang' },
  { id: 'cctv-halte-sw', side: 'sw', s: 49.5, u: -13.85, label: 'Halte Sekolah X (Seberang)' },
  { id: 'cctv-sw-south', side: 'sw', s: 98.0, u: -13.85, label: 'Seberang Selatan' },
];

export function findNearestRvm(s: number, u: number): (typeof RVM_ZONE_SPECS)[number] {
  let best = RVM_ZONE_SPECS[0];
  let bestDist = Infinity;
  for (const r of RVM_ZONE_SPECS) {
    const d = Math.hypot(r.s - s, r.u - u);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

export function findNearestCctv(s: number, u: number): (typeof CCTV_ZONE_SPECS)[number] {
  let best = CCTV_ZONE_SPECS[0];
  let bestDist = Infinity;
  for (const c of CCTV_ZONE_SPECS) {
    const d = Math.hypot(c.s - s, c.u - u);
    if (d < bestDist) {
      bestDist = d;
      best = c;
    }
  }
  return best;
}

export function createInitialBollards(): BollardClusterState[] {
  return BOLLARD_ZONE_SPECS.map((z) => ({
    id: z.id,
    side: z.side,
    s: (z.sMin + z.sMax) / 2,
    sMin: z.sMin,
    sMax: z.sMax,
    u: z.u ?? (z.side === 'ne' ? BOLLARD_U : -BOLLARD_U),
    raisedProgress: 0,
    alarmTimer: 0,
    detectedType: 'none',
  }));
}

export function suToWorld(s: number, u: number): { x: number; z: number } {
  return {
    x: (s + u) * SQRT1_2,
    z: (s - u) * SQRT1_2,
  };
}

export function worldToSU(x: number, z: number): { s: number; u: number } {
  return {
    s: (x + z) * SQRT1_2,
    u: (x - z) * SQRT1_2,
  };
}

export interface RoadSegmentSpec {
  id: string;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  roadHalfWidth: number;
  sidewalkWidth: number;
}

// Jalan Citra Bakti merges directly into the widened NE flat bus-lane road (s = 60.0, u = 17.6 => (54.87, 29.98)),
// running continuously northward along the eastern boundary of Sekolah X all the way to lz = -480.
export const CITRA_JUNCTION_S = 60.0;
const citraOrigin = suToWorld(CITRA_JUNCTION_S, WIDEN_NE_INNER_U);
export const CITRA_GROUP_X = citraOrigin.x;
export const CITRA_GROUP_Z = citraOrigin.z;
export const CITRA_GROUP_ROT_Y = 0.0;
export const CITRA_Z_MIN = -480.0;
export const CITRA_Z_MAX = 0.0;

export function citraLocalToWorld(lx: number, lz: number): { x: number; z: number } {
  const c = Math.cos(CITRA_GROUP_ROT_Y);
  const s = Math.sin(CITRA_GROUP_ROT_Y);
  return {
    x: CITRA_GROUP_X + lx * c + lz * s,
    z: CITRA_GROUP_Z - lx * s + lz * c,
  };
}

const pendStart = suToWorld(-ROAD_VISUAL_HALF_LEN, 0);
const pendEnd = suToWorld(ROAD_VISUAL_HALF_LEN, 0);
const citraStart = citraLocalToWorld(0, CITRA_Z_MIN);
const citraEnd = citraLocalToWorld(0, CITRA_Z_MAX);

// Secondary neighborhood streets creating a complete edge-to-edge urban grid matching Gambar II.1
// Every side road extends cleanly up to the main road asphalt curb line (0 curb-wall blockages)
const swDiagA = suToWorld(-440, -48);
const swDiagB = suToWorld(440, -48);
const nwCrossA = suToWorld(-88, -320);
const nwCrossB = suToWorld(-88, -7.6);
const swCrossA = suToWorld(-22, -320);
const swCrossB = suToWorld(-22, -7.6);
const northWedgeEdge = suToWorld(WIDEN_NE_INNER_U - 56 * Math.SQRT2, WIDEN_NE_INNER_U); // z = -56 at extended Jalan Pendidikan NE curb
const northWedgeStart = { x: northWedgeEdge.x - 5.0, z: northWedgeEdge.z };
const northWedgeEnd = { x: CITRA_GROUP_X - 7.0, z: -56.0 };

export const SECONDARY_ROAD_SEGMENTS: RoadSegmentSpec[] = [
  // SW & NW parallel secondary avenue
  { id: 'sec_sw_diag', ax: swDiagA.x, az: swDiagA.z, bx: swDiagB.x, bz: swDiagB.z, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  // SW & NW cross connectors into Jalan Pendidikan (flush to u = -7.6 curb)
  { id: 'sec_nw_cross', ax: nwCrossA.x, az: nwCrossA.z, bx: nwCrossB.x, bz: nwCrossB.z, roadHalfWidth: 3.4, sidewalkWidth: 1.2 },
  { id: 'sec_sw_cross', ax: swCrossA.x, az: swCrossA.z, bx: swCrossB.x, bz: swCrossB.z, roadHalfWidth: 3.4, sidewalkWidth: 1.2 },
  // NE dense urban district grid east of Jalan Citra Bakti (flush to Jalan Citra Bakti east curb lx = +7.0)
  { id: 'sec_ne_ew_1', ax: CITRA_GROUP_X + 7.0, az: -12, bx: 460, bz: -12, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_ne_ew_2', ax: CITRA_GROUP_X + 7.0, az: -62, bx: 460, bz: -62, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_ne_ew_3', ax: CITRA_GROUP_X + 7.0, az: -122, bx: 460, bz: -122, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_ne_ns_1', ax: 118, az: -460, bx: 118, bz: JALAN_PEMBANGUNAN_Z - 7.0, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_ne_ns_2', ax: 178, az: -460, bx: 178, bz: JALAN_PEMBANGUNAN_Z - 7.0, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  // North wedge street north of Sekolah X connecting extended Jalan Pendidikan (NE curb) to Jalan Citra Bakti (west curb)
  { id: 'sec_north_wedge', ax: northWedgeStart.x, az: northWedgeStart.z, bx: northWedgeEnd.x, bz: northWedgeEnd.z, roadHalfWidth: 3.4, sidewalkWidth: 1.2 },
  // SE & SW southern neighborhood grid south of Jalan Pembangunan (tucked flush under Jalan Pendidikan diagonal curbs!)
  { id: 'sec_south_ew_1_w', ax: -460, az: 98, bx: (98 + 5.4) - 7.6 * Math.SQRT2, bz: 98, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_south_ew_1_e', ax: (98 - 5.4) + WIDEN_NE_INNER_U * Math.SQRT2, az: 98, bx: 460, bz: 98, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_south_ew_2_w', ax: -460, az: 158, bx: (158 + 5.4) - 7.6 * Math.SQRT2, bz: 158, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_south_ew_2_e', ax: (158 - 5.4) + WIDEN_NE_INNER_U * Math.SQRT2, az: 158, bx: 460, bz: 158, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_south_ns_w', ax: -62, az: JALAN_PEMBANGUNAN_Z + 7.0, bx: -62, bz: 460, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
  { id: 'sec_south_ns_e', ax: 122, az: JALAN_PEMBANGUNAN_Z + 7.0, bx: 122, bz: 460, roadHalfWidth: 3.6, sidewalkWidth: 1.4 },
];

export const LAYANG_U = 4.5; // Overpass half between u=0 center line and the u=9.6 green grass median
export const LAYANG_S_RAMP_N0 = 18.0;
export const LAYANG_S_DECK_N = 62.0;
export const LAYANG_S_DECK_S = ROAD_VISUAL_HALF_LEN;
export const LAYANG_S_RAMP_S1 = LAYANG_S_DECK_S;
export const LAYANG_DECK_Y = 6.67;

const layangStart = suToWorld(LAYANG_S_RAMP_N0, LAYANG_U);
const layangEnd = suToWorld(LAYANG_S_RAMP_S1, LAYANG_U);

export function getJalanLayangPose(
  s: number,
  u: number,
  dirSign: 1 | -1
): { y: number; pitchX: number } {
  // Only the Jalan Layang strip (u in [0.7, 8.3]) elevates;
  // Right-side Halte ground road (u in [10.7, 17.6]) and SW lanes stay 100% flat!
  if (u < 0.7 || u > 8.3) {
    return { y: 0.03, pitchX: 0 };
  }
  const rampLenN = LAYANG_S_DECK_N - LAYANG_S_RAMP_N0;
  const rampLenS = LAYANG_S_RAMP_S1 - LAYANG_S_DECK_S;
  if (s >= LAYANG_S_DECK_N && s <= LAYANG_S_DECK_S) {
    return { y: LAYANG_DECK_Y + 0.02, pitchX: 0 };
  }
  if (rampLenN > 0.01 && s > LAYANG_S_RAMP_N0 && s < LAYANG_S_DECK_N) {
    const t = (s - LAYANG_S_RAMP_N0) / rampLenN;
    const angle = Math.atan2(LAYANG_DECK_Y - 0.03, rampLenN);
    return {
      y: 0.03 + t * (LAYANG_DECK_Y - 0.01),
      pitchX: dirSign === 1 ? -angle : angle,
    };
  }
  if (rampLenS > 0.01 && s > LAYANG_S_DECK_S && s < LAYANG_S_RAMP_S1) {
    const t = (LAYANG_S_RAMP_S1 - s) / rampLenS;
    const angle = Math.atan2(LAYANG_DECK_Y - 0.03, rampLenS);
    return {
      y: 0.03 + t * (LAYANG_DECK_Y - 0.01),
      pitchX: dirSign === 1 ? angle : -angle,
    };
  }
  return { y: 0.03, pitchX: 0 };
}

export const ROAD_SEGMENTS: RoadSegmentSpec[] = [
  {
    id: 'jalan_pendidikan',
    ax: pendStart.x,
    az: pendStart.z,
    bx: pendEnd.x,
    bz: pendEnd.z,
    roadHalfWidth: ROAD_HALF_WIDTH,
    sidewalkWidth: SIDEWALK_OUTER_U - SIDEWALK_INNER_U,
  },
  {
    id: 'jalan_pembangunan',
    ax: -ROAD_VISUAL_HALF_LEN,
    az: JALAN_PEMBANGUNAN_Z,
    bx: ROAD_VISUAL_HALF_LEN,
    bz: JALAN_PEMBANGUNAN_Z,
    roadHalfWidth: 7.0,
    sidewalkWidth: 5.0,
  },
  {
    id: 'jalan_citra_bakti',
    ax: citraStart.x,
    az: citraStart.z,
    bx: citraEnd.x,
    bz: citraEnd.z,
    roadHalfWidth: 7.0,
    sidewalkWidth: 5.0,
  },
  {
    id: 'jalan_layang',
    ax: layangStart.x,
    az: layangStart.z,
    bx: layangEnd.x,
    bz: layangEnd.z,
    roadHalfWidth: 3.5,
    sidewalkWidth: 0,
  },
  ...SECONDARY_ROAD_SEGMENTS,
];

export function pointToSegmentDistance(
  px: number,
  pz: number,
  ax: number,
  az: number,
  bx: number,
  bz: number
): number {
  const abx = bx - ax;
  const abz = bz - az;
  const lenSq = abx * abx + abz * abz;
  if (lenSq < 1e-8) return Math.hypot(px - ax, pz - az);
  const t = Math.max(0, Math.min(1, ((px - ax) * abx + (pz - az) * abz) / lenSq));
  const cx = ax + t * abx;
  const cz = az + t * abz;
  return Math.hypot(px - cx, pz - cz);
}

export function isPointClearOfAllRoads(x: number, z: number, bufferRadius = 3.0): boolean {
  for (const seg of ROAD_SEGMENTS) {
    const dist = pointToSegmentDistance(x, z, seg.ax, seg.az, seg.bx, seg.bz);
    if (dist <= seg.roadHalfWidth + seg.sidewalkWidth + bufferRadius) {
      return false;
    }
  }
  const su = worldToSU(x, z);
  if (
    Math.abs(su.s) <= ROAD_VISUAL_HALF_LEN + bufferRadius &&
    su.u >= 0 &&
    su.u <= WIDEN_NE_OUTER_U + bufferRadius
  ) {
    return false;
  }
  return true;
}

export function isFootprintClearOfAllRoads(
  cx: number,
  cz: number,
  width: number,
  depth: number,
  rotY = 0,
  bufferRadius = 3.0
): boolean {
  const hw = width / 2;
  const hd = depth / 2;
  const c = Math.cos(rotY);
  const s = Math.sin(rotY);
  const localPts: Array<[number, number]> = [
    [0, 0],
    [-hw, -hd],
    [hw, -hd],
    [hw, hd],
    [-hw, hd],
    [0, -hd],
    [0, hd],
    [-hw, 0],
    [hw, 0],
  ];
  for (const [lx, lz] of localPts) {
    const wx = cx + lx * c + lz * s;
    const wz = cz - lx * s + lz * c;
    if (!isPointClearOfAllRoads(wx, wz, bufferRadius)) {
      return false;
    }
  }
  return true;
}

export function findClearPositionOutward(
  cx: number,
  cz: number,
  width: number,
  depth: number,
  rotY = 0,
  bufferRadius = 3.0
): { x: number; z: number } | null {
  if (isFootprintClearOfAllRoads(cx, cz, width, depth, rotY, bufferRadius)) {
    return { x: cx, z: cz };
  }
  // Try radially outward steps from nearest infringing road segment
  for (let step = 1; step <= 24; step++) {
    const r = step * 1.5;
    for (let a = 0; a < 8; a++) {
      const ang = (a * Math.PI) / 4;
      const nx = cx + Math.cos(ang) * r;
      const nz = cz + Math.sin(ang) * r;
      if (isFootprintClearOfAllRoads(nx, nz, width, depth, rotY, bufferRadius)) {
        return { x: nx, z: nz };
      }
    }
  }
  return null;
}

export const ROLE_CONFIG: Record<
  McRole,
  {
    label: string;
    shortLabel: string;
    description: string;
    moveSpeed: number;
    comfortBonusScale: number;
  }
> = {
  reguler: {
    label: 'Pelajar Reguler',
    shortLabel: 'Pelajar Reguler',
    description: 'Berjalan kaki normal dari gerbang Sekolah X menuju halte dan penyeberangan.',
    moveSpeed: 6.4,
    comfortBonusScale: 1.0,
  },
  kursi_roda: {
    label: 'Pelajar Pengguna Kursi Roda',
    shortLabel: 'Pengguna Kursi Roda',
    description: 'Mengandalkan trotoar rata, grating aman, mesin tiket rendah, dan bus akses zero-gap.',
    moveSpeed: 5.4,
    comfortBonusScale: 1.15,
  },
  tunanetra: {
    label: 'Pelajar Tunanetra',
    shortLabel: 'Pelajar Tunanetra',
    description: 'Menggunakan tongkat putih, guiding block kuning bercahaya, dan panduan audio.',
    moveSpeed: 5.0,
    comfortBonusScale: 1.2,
  },
};

export function clampComfort(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function applyComfortDelta(current: number, delta: number, role: McRole): number {
  const scaled = delta > 0 ? delta * ROLE_CONFIG[role].comfortBonusScale : delta;
  return clampComfort(current + scaled);
}

export function createInitialPelicans(): PelicanState[] {
  return [
    { id: 'zebra_1', road: 'jalan_pendidikan', sCenter: ZEBRA_1_S, phase: 'idle', timer: 0, countdown: 0 },
    { id: 'zebra_2', road: 'jalan_pendidikan', sCenter: ZEBRA_2_S, phase: 'idle', timer: 0, countdown: 0 },
    { id: 'zebra_citra', road: 'jalan_citra_bakti', sCenter: 0, phase: 'idle', timer: 0, countdown: 0 },
    { id: 'zebra_pemb_w', road: 'jalan_pembangunan', sCenter: 0, phase: 'idle', timer: 0, countdown: 0 },
    { id: 'zebra_pemb_e', road: 'jalan_pembangunan', sCenter: 0, phase: 'idle', timer: 0, countdown: 0 },
  ];
}

export function findNearestIdlePelicanButton(
  playerX: number,
  playerZ: number,
  buttons: PelicanButtonTarget[],
  pelicans: PelicanState[],
  maxDist = 3.8
): { button: PelicanButtonTarget; pelican: PelicanState; dist: number } | null {
  const byId = new Map(pelicans.map((p) => [p.id, p]));
  let best: { button: PelicanButtonTarget; pelican: PelicanState; dist: number } | null = null;
  for (const btn of buttons) {
    const pelican = byId.get(btn.pelicanId);
    if (!pelican || pelican.phase !== 'idle') continue;
    const dist = Math.hypot(playerX - btn.x, playerZ - btn.z);
    if (dist <= maxDist && (!best || dist < best.dist)) {
      best = { button: btn, pelican, dist };
    }
  }
  return best;
}

export function triggerPelican(pelican: PelicanState): boolean {
  if (pelican.phase !== 'idle') return false;
  pelican.phase = 'warning';
  pelican.timer = 2.0;
  pelican.countdown = 2;
  return true;
}

export function stepPelican(pelican: PelicanState, dt: number): { enteredCrossing: boolean; finished: boolean } {
  let enteredCrossing = false;
  let finished = false;
  if (pelican.phase === 'idle') return { enteredCrossing, finished };

  pelican.timer -= dt;
  if (pelican.phase === 'warning') {
    pelican.countdown = Math.max(1, Math.ceil(pelican.timer));
    if (pelican.timer <= 0) {
      pelican.phase = 'crossing';
      pelican.timer = 10.0;
      pelican.countdown = 10;
      enteredCrossing = true;
    }
  } else if (pelican.phase === 'crossing') {
    pelican.countdown = Math.max(0, Math.ceil(pelican.timer));
    if (pelican.timer <= 0) {
      pelican.phase = 'cooldown';
      pelican.timer = 2.5;
      pelican.countdown = 0;
    }
  } else if (pelican.phase === 'cooldown') {
    pelican.countdown = 0;
    if (pelican.timer <= 0) {
      pelican.phase = 'idle';
      pelican.timer = 0;
      finished = true;
    }
  }
  return { enteredCrossing, finished };
}

/**
 * Checks whether a Pelican Crossing requires vehicles to stop.
 */
export function isPelicanStoppingTraffic(pelican: PelicanState): boolean {
  return pelican.phase === 'warning' || pelican.phase === 'crossing';
}

/**
 * Computes the stop-line coordinate along `s` for a vehicle traveling in `dirSign` (+1 or -1)
 * approaching a zebra crossing centered at `zebraS`.
 * Vehicles heading +1 (SE) must stop strictly at s <= zebraS - STOP_LINE_OFFSET.
 * Vehicles heading -1 (NW) must stop strictly at s >= zebraS + STOP_LINE_OFFSET.
 */
export function getStopLineS(zebraS: number, dirSign: 1 | -1): number {
  return dirSign === 1 ? zebraS - STOP_LINE_OFFSET : zebraS + STOP_LINE_OFFSET;
}

/**
 * Computes desired target speed for a vehicle approaching active Pelican crossings or ahead vehicles.
 * Guarantees gradual deceleration and complete stop strictly behind the white stop line.
 */
export function computeVehicleTargetSpeed(
  s: number,
  dirSign: 1 | -1,
  maxSpeed: number,
  pelicans: PelicanState[],
  nearestAheadDist: number
): { targetSpeed: number; forceStopAtLine: number | null } {
  let targetSpeed = maxSpeed;
  let forceStopAtLine: number | null = null;

  for (const p of pelicans) {
    if (p.road && p.road !== 'jalan_pendidikan') continue;
    if (!isPelicanStoppingTraffic(p)) continue;
    const stopLineS = getStopLineS(p.sCenter, dirSign);
    // Positive distance from vehicle front bumper (~1.8m) to stop line in travel direction
    const bumperOffset = 1.8;
    const distToStopLine = (stopLineS - s) * dirSign - bumperOffset;

    // Only react if vehicle hasn't already passed the stop line
    if (distToStopLine >= -0.4 && distToStopLine < 24.0) {
      if (distToStopLine <= 0.35) {
        targetSpeed = 0;
        forceStopAtLine = stopLineS - dirSign * bumperOffset;
      } else {
        // Gradual braking curve proportional to sqrt(2 * decel * dist)
        const brakingDecel = 5.5;
        const safeSpeed = Math.sqrt(Math.max(0, 2 * brakingDecel * (distToStopLine - 0.15)));
        targetSpeed = Math.min(targetSpeed, safeSpeed);
      }
    }
  }

  // Vehicle-to-vehicle spacing
  if (nearestAheadDist < 12.0) {
    if (nearestAheadDist <= 4.8) {
      targetSpeed = 0;
    } else {
      const gapRatio = (nearestAheadDist - 4.8) / (12.0 - 4.8);
      targetSpeed = Math.min(targetSpeed, maxSpeed * gapRatio);
    }
  }

  return { targetSpeed, forceStopAtLine };
}

export function stepVehicles(
  vehicles: VehicleState[],
  pelicans: PelicanState[],
  bollards: BollardClusterState[],
  dt: number
): { newlyTriggeredBollards: string[] } {
  const newlyTriggeredBollards: string[] = [];

  for (const v of vehicles) {
    // Compute nearest vehicle ahead in the same lane/direction
    let nearestAhead = Infinity;
    for (const other of vehicles) {
      if (other.id === v.id || other.dirSign !== v.dirSign) continue;
      if (Math.abs(other.u - v.u) > 1.8) continue;
      const dist = (other.s - v.s) * v.dirSign;
      if (dist > 0 && dist < nearestAhead) {
        nearestAhead = dist;
      }
    }

    const { targetSpeed, forceStopAtLine } = computeVehicleTargetSpeed(
      v.s,
      v.dirSign,
      v.maxSpeed,
      pelicans,
      nearestAhead
    );

    const accel = targetSpeed < v.speed ? 10.5 : 4.2;
    if (v.speed < targetSpeed) {
      v.speed = Math.min(targetSpeed, v.speed + accel * dt);
    } else {
      v.speed = Math.max(targetSpeed, v.speed - accel * dt);
    }

    v.s += v.dirSign * v.speed * dt;

    // Strict stop-line clamp so cars never creep over the white line
    if (forceStopAtLine !== null) {
      if (v.dirSign === 1 && v.s > forceStopAtLine) {
        v.s = forceStopAtLine;
        v.speed = 0;
      } else if (v.dirSign === -1 && v.s < forceStopAtLine) {
        v.s = forceStopAtLine;
        v.speed = 0;
      }
    }

    // Wrap road bounds
    if (v.s > ROAD_S_MAX) v.s = ROAD_S_MIN;
    if (v.s < ROAD_S_MIN) v.s = ROAD_S_MAX;

    // NE ground lane tracking alongside the widened Halte Sekolah X corridor (avoiding Jalan Layang at u = 5.5)
    if (v.baseU > 0 && (!v.isViolator || v.violatorState === 'cruising' || v.violatorState === 'cooldown')) {
      v.u = v.baseU + getNeGroundLaneOffset(v.s);
    }

    // Motorcycle illegal sidewalk encroachment logic
    if (v.kind === 'motorcycle' && v.isViolator) {
      const curbTargetU = 17.6 + 1.0; // NE widened sidewalk curb around Halte Sekolah X
      const groundLaneU = v.baseU + getNeGroundLaneOffset(v.s);
      if (v.violatorState === 'cruising') {
        v.violatorCooldown -= dt;
        // Start encroaching near Sekolah X NE sidewalk bollards if moving and not near zebra stop
        if (v.violatorCooldown <= 0 && v.s > -12 && v.s < 28 && v.speed > 2.0) {
          const matchingBollard = bollards.find(
            (b) => b.side === 'ne' && v.s >= b.sMin - 1.5 && v.s <= b.sMax + 1.5
          );
          if (matchingBollard) {
            v.violatorState = 'encroaching';
            v.targetBollardId = matchingBollard.id;
          }
        }
      } else if (v.violatorState === 'encroaching') {
        // Veer toward widened NE sidewalk (u -> 18.6)
        v.u = Math.min(curbTargetU, v.u + 2.4 * dt);
        // Check sensor profile trigger against dense bollard zone
        for (const b of bollards) {
          if (b.side !== 'ne') continue;
          if (v.s >= b.sMin - 1.2 && v.s <= b.sMax + 1.2 && v.u >= b.u - 1.3) {
            if (b.alarmTimer <= 0.1) {
              newlyTriggeredBollards.push(b.id);
            }
            b.alarmTimer = 4.2;
            b.detectedType = 'vehicle';
            v.violatorState = 'repelled';
            v.speed = Math.min(v.speed, 2.5);
            break;
          }
        }
        if (v.u >= curbTargetU - 0.05 && v.violatorState === 'encroaching') {
          v.violatorState = 'repelled';
        }
      } else if (v.violatorState === 'repelled') {
        // Forced back onto flat NE ground carriageway lane
        v.u = Math.max(groundLaneU, v.u - 3.6 * dt);
        if (Math.abs(v.u - groundLaneU) < 0.08) {
          v.u = groundLaneU;
          v.violatorState = 'cooldown';
          v.violatorCooldown = 14.0;
          v.targetBollardId = null;
        }
      } else if (v.violatorState === 'cooldown') {
        v.violatorCooldown -= dt;
        if (v.violatorCooldown <= 0) {
          v.violatorState = 'cruising';
          v.violatorCooldown = 6.0;
        }
      }
    }
  }

  return { newlyTriggeredBollards };
}

/**
 * Sensor profile check: pedestrian (mass 30-100kg) never triggers vehicle alarm;
 * only motor vehicles trigger hydraulic bollards & warning buzzer.
 */
export function evaluateBollardSensor(
  bollard: BollardClusterState,
  nearbyMotorcycleInZone: boolean,
  nearbyPedestrianInZone: boolean,
  dt: number
): void {
  if (nearbyMotorcycleInZone) {
    bollard.alarmTimer = Math.max(bollard.alarmTimer, 3.8);
    bollard.detectedType = 'vehicle';
  } else if (bollard.alarmTimer > 0) {
    bollard.alarmTimer = Math.max(0, bollard.alarmTimer - dt);
  } else {
    bollard.detectedType = nearbyPedestrianInZone ? 'pedestrian' : 'none';
  }

  const targetRaise = bollard.alarmTimer > 0 ? 1 : 0;
  const raiseRate = 2.8;
  if (bollard.raisedProgress < targetRaise) {
    bollard.raisedProgress = Math.min(1, bollard.raisedProgress + raiseRate * dt);
  } else if (bollard.raisedProgress > targetRaise) {
    bollard.raisedProgress = Math.max(0, bollard.raisedProgress - 1.5 * dt);
  }
}

export function stepBus(
  bus: BusState,
  pelicans: PelicanState[],
  dt: number
): { justDocked: boolean; justOpenedDoors: boolean } {
  let justDocked = false;
  let justOpenedDoors = false;
  const targetS = bus.targetHalteId === 'halte_sw' ? HALTE_SW_S : HALTE_NE_S;
  const distToHalte = (targetS - bus.s) * bus.dirSign;

  if (bus.phase === 'cruising') {
    if (distToHalte > 0 && distToHalte < 20.0) {
      bus.phase = 'approaching';
    }
  }

  if (bus.phase === 'cruising' || bus.phase === 'departing') {
    const { targetSpeed, forceStopAtLine } = computeVehicleTargetSpeed(
      bus.s,
      bus.dirSign,
      bus.maxSpeed,
      pelicans,
      Infinity
    );
    const accel = targetSpeed < bus.speed ? 6.5 : 3.5;
    if (bus.speed < targetSpeed) bus.speed = Math.min(targetSpeed, bus.speed + accel * dt);
    else bus.speed = Math.max(targetSpeed, bus.speed - accel * dt);

    bus.s += bus.dirSign * bus.speed * dt;
    if (forceStopAtLine !== null) {
      if (bus.dirSign === 1 && bus.s > forceStopAtLine) {
        bus.s = forceStopAtLine;
        bus.speed = 0;
      } else if (bus.dirSign === -1 && bus.s < forceStopAtLine) {
        bus.s = forceStopAtLine;
        bus.speed = 0;
      }
    }

    if (bus.phase === 'departing' && Math.abs(bus.s - targetS) > 10.0) {
      bus.phase = 'cruising';
    }
  } else if (bus.phase === 'approaching') {
    if (distToHalte <= 0.25) {
      bus.s = targetS;
      bus.speed = 0;
      bus.phase = 'docked';
      bus.dockTimer = 12.0;
      justDocked = true;
    } else {
      const desiredSpeed = Math.max(1.6, Math.sqrt(2 * 3.8 * distToHalte));
      bus.speed = Math.min(bus.maxSpeed, desiredSpeed);
      bus.s += bus.dirSign * bus.speed * dt;
    }
  } else if (bus.phase === 'docked') {
    bus.s = targetS;
    bus.speed = 0;
    const prevDoor = bus.doorOpenProgress;
    if (bus.dockTimer > 1.4) {
      bus.doorOpenProgress = Math.min(1, bus.doorOpenProgress + dt * 1.6);
      if (prevDoor < 0.2 && bus.doorOpenProgress >= 0.2) {
        justOpenedDoors = true;
      }
    } else {
      // Close Platform Screen Doors & Bus Doors together before departure
      bus.doorOpenProgress = Math.max(0, bus.doorOpenProgress - dt * 1.8);
    }
    bus.dockTimer -= dt;
    if (bus.dockTimer <= 0 && bus.doorOpenProgress <= 0.01) {
      bus.doorOpenProgress = 0;
      bus.phase = 'departing';
    }
  }

  // Loop along Jalan Pendidikan and track widened NE bus lane at Halte Sekolah X
  if (bus.s > ROAD_S_MAX) bus.s = ROAD_S_MIN;
  if (bus.s < ROAD_S_MIN) bus.s = ROAD_S_MAX;
  if (bus.targetHalteId === 'halte_ne') {
    bus.u = 6.25 + getNeGroundLaneOffset(bus.s);
  }

  return { justDocked, justOpenedDoors };
}

export function computeBusEtaSeconds(bus: BusState): number {
  if (bus.phase === 'docked') return 0;
  const targetS = bus.targetHalteId === 'halte_sw' ? HALTE_SW_S : HALTE_NE_S;
  const span = ROAD_S_MAX - ROAD_S_MIN;
  let dist = (targetS - bus.s) * bus.dirSign;
  if (dist < 0) dist += span;
  const effectiveSpeed = Math.max(4.5, bus.speed || bus.maxSpeed * 0.8);
  return Math.max(1, Math.round(dist / effectiveSpeed));
}

export function purchaseTicket(params: {
  corridor: 'Koridor 1' | 'Koridor 2';
  paymentMethod: 'QRIS' | 'Kartu Pelajar' | 'Poin RVM';
  rvmPoints: number;
  now: number;
}): { ok: boolean; error?: string; ticket?: TicketInfo; remainingRvmPoints: number } {
  const costPoints = 15;
  if (params.paymentMethod === 'Poin RVM' && params.rvmPoints < costPoints) {
    return {
      ok: false,
      error: `Poin RVM tidak cukup (${params.rvmPoints}/${costPoints} poin). Kumpulkan sampah botol di RVM terlebih dahulu!`,
      remainingRvmPoints: params.rvmPoints,
    };
  }
  const routeName =
    params.corridor === 'Koridor 1'
      ? 'Sekolah X – Terminal Pusat'
      : 'Sekolah X – Stasiun Kota';
  return {
    ok: true,
    ticket: {
      id: `TKT-${Math.floor(1000 + (params.now % 9000))}`,
      corridor: params.corridor,
      routeName,
      paymentMethod: params.paymentMethod,
      purchasedAt: params.now,
    },
    remainingRvmPoints:
      params.paymentMethod === 'Poin RVM' ? params.rvmPoints - costPoints : params.rvmPoints,
  };
}

export function getOfficerReply(
  optionId: 'route' | 'ticket_help' | 'thanks',
  buses: BusState[]
): OfficerDialogueReply {
  if (optionId === 'route') {
    const k1 = buses.find((b) => b.corridor === 'Koridor 1');
    const k2 = buses.find((b) => b.corridor === 'Koridor 2');
    const eta1 = k1 ? (k1.phase === 'docked' ? 'Sedang tiba di peron' : `${computeBusEtaSeconds(k1)} dtk lagi`) : '4 menit';
    const eta2 = k2 ? (k2.phase === 'docked' ? 'Sedang tiba di peron' : `${computeBusEtaSeconds(k2)} dtk lagi`) : '6 menit';
    return {
      optionId,
      officerText:
        `Halo! Di Halte Sekolah X ini melayani dua rute aktif: Koridor 1 (Sekolah X – Terminal Pusat, halte sisi seberang: ${eta1}) dan Koridor 2 (Sekolah X – Stasiun Kota, halte sisi sekolah: ${eta2}). Kedua armada dilengkapi dek rendah zero-gap yang aman untuk kursi roda dan tunanetra.`,
      comfortDelta: 6,
    };
  }
  if (optionId === 'ticket_help') {
    return {
      optionId,
      officerText:
        'Caranya mudah sekali! Silakan dekati Mesin Tiket Otomatis di samping layar jadwal dan tekan [E]. Pilih koridor tujuan Anda, lalu pilih metode bayar (QRIS, Kartu Pelajar, atau tukar 15 Poin RVM hasil daur ulang). Setelah tiket terbit, tunggu di belakang Pintu Peron Otomatis hingga pintu bus dan peron terbuka bersamaan.',
      comfortDelta: 7,
    };
  }
  return {
    optionId,
    officerText:
      'Baik, silakan! Hati-hati di jalan ya, jika butuh bantuan menyeberang atau naik bus, saya selalu siap membantu di sini.',
    comfortDelta: 4,
  };
}

export function canBoardBus(ticket: TicketInfo | null, bus: BusState): { allowed: boolean; reason?: string } {
  if (bus.phase !== 'docked' || bus.doorOpenProgress < 0.6) {
    return { allowed: false, reason: 'Tunggu bus berhenti sempurna dan Pintu Peron Otomatis terbuka.' };
  }
  if (!ticket) {
    return { allowed: false, reason: 'Anda belum memiliki tiket. Beli tiket di Mesin Tiket Otomatis terlebih dahulu!' };
  }
  return { allowed: true };
}

export function stepLitterItems(items: LitterItem[], dt: number): void {
  for (const item of items) {
    if (item.collected) {
      item.respawnTimer -= dt;
      if (item.respawnTimer <= 0) {
        item.collected = false;
        item.respawnTimer = 0;
      }
    }
  }
}

export interface TimeLightingPreset {
  skyColor: number;
  fogColor: number;
  sunColor: number;
  sunIntensity: number;
  hemiSky: number;
  hemiGround: number;
  hemiIntensity: number;
  environmentIntensity: number;
  streetLightsOn: boolean;
  nightGlowIntensity: number;
}

export function getLightingForTime(time: TimeOfDay): TimeLightingPreset {
  if (time === 'siang') {
    return {
      skyColor: 0x8ecae6,
      fogColor: 0xaad8ec,
      sunColor: 0xfff5e0,
      sunIntensity: 1.85,
      hemiSky: 0x9bd7f5,
      hemiGround: 0x4f6344,
      hemiIntensity: 0.78,
      environmentIntensity: 0.95,
      streetLightsOn: false,
      nightGlowIntensity: 0.25,
    };
  }
  if (time === 'sore') {
    return {
      skyColor: 0xd98a5b,
      fogColor: 0xc97b52,
      sunColor: 0xffa65c,
      sunIntensity: 1.4,
      hemiSky: 0xf4a261,
      hemiGround: 0x3b3544,
      hemiIntensity: 0.58,
      environmentIntensity: 0.52,
      streetLightsOn: true,
      nightGlowIntensity: 1.2,
    };
  }
  return {
    skyColor: 0x091326,
    fogColor: 0x0b1830,
    sunColor: 0x6b96d6,
    sunIntensity: 0.35,
    hemiSky: 0x1d355e,
    hemiGround: 0x0b1220,
    hemiIntensity: 0.32,
    environmentIntensity: 0.14,
    streetLightsOn: true,
    nightGlowIntensity: 2.6,
  };
}
