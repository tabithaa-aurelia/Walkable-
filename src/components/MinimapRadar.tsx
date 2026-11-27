import {
  CITRA_Z_MIN,
  citraLocalToWorld,
  HALTE_NE_U,
  HALTE_S,
  HALTE_SW_U,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_S_RAMP_N0,
  LAYANG_S_RAMP_S1,
  LAYANG_U,
  RVM_S,
  RVM_U,
  suToWorld,
  WIDEN_S_END,
  WIDEN_S_FLAT_END,
  WIDEN_S_FLAT_START,
  WIDEN_S_START,
  WIDEN_SW_INNER_U,
  WIDEN_SW_OUTER_U,
  ZEBRA_1_S,
  ZEBRA_2_S,
} from '../game/simLogic';
import type { HudSnapshot } from '../game/types';

interface MinimapRadarProps {
  hud: HudSnapshot;
}

/**
 * Projects world (x, z) onto 160x160 SVG radar coordinates centered on (30, 28) with 170m span.
 */
function toRadar(x: number, z: number): { rx: number; rz: number } {
  const scale = 160 / 170;
  return {
    rx: 80 + (x - 30) * scale,
    rz: 80 + (z - 28) * scale,
  };
}

function suRadar(s: number, u: number): string {
  const w = suToWorld(s, u);
  const r = toRadar(w.x, w.z);
  return `${r.rx.toFixed(1)},${r.rz.toFixed(1)}`;
}

export function MinimapRadar({ hud }: MinimapRadarProps) {
  const player = toRadar(hud.playerX, hud.playerZ);
  const yawDeg = (-hud.playerYaw * 180) / Math.PI + 180;

  // Sekolah X compound vertices
  const sA = suToWorld(-26, 14.75);
  const sB = suToWorld(37.0, 14.75);
  const sC = { x: 35.3, z: -34.0 };
  const rA = toRadar(sA.x, sA.z);
  const rB = toRadar(sB.x, sB.z);
  const rC = toRadar(sC.x, sC.z);
  const schoolCenter = toRadar((sA.x + sB.x + sC.x) / 3, (sA.z + sB.z + sC.z) / 3);

  // Roads
  const pendA = toRadar(-75, -75);
  const pendB = toRadar(130, 130);
  const medEnd = toRadar(suToWorld(30, 0).x, suToWorld(30, 0).z);
  const citraTopW = citraLocalToWorld(0, CITRA_Z_MIN * 0.35);
  const citraEndW = citraLocalToWorld(0, 0);
  const citraTop = toRadar(citraTopW.x, citraTopW.z);
  const citraEnd = toRadar(citraEndW.x, citraEndW.z);

  const pembY = toRadar(0, JALAN_PEMBANGUNAN_Z).rz;
  const layangNW = suToWorld(LAYANG_S_RAMP_N0, LAYANG_U);
  const layangSE = suToWorld(LAYANG_S_RAMP_S1, LAYANG_U);
  const layangA = toRadar(layangNW.x, layangNW.z);
  const layangB = toRadar(layangSE.x, layangSE.z);

  // Widened SW asphalt wing polygon & divider line
  const widenWingPts = [
    suRadar(WIDEN_S_START, -7.6),
    suRadar(WIDEN_S_FLAT_START, WIDEN_SW_INNER_U),
    suRadar(WIDEN_S_FLAT_END, WIDEN_SW_INNER_U),
    suRadar(WIDEN_S_END, -7.6),
  ].join(' ');
  const divA = toRadar(suToWorld(35, -8.0).x, suToWorld(35, -8.0).z);
  const divB = toRadar(suToWorld(121, -8.0).x, suToWorld(121, -8.0).z);

  // Smart Sidewalks (broken cleanly across Jalan Pembangunan & Citra Bakti)
  const swNeN = [suRadar(-106, 11), suRadar(52, 11)].join(' ');
  const swNeMid = [suRadar(73, 11), suRadar(84, 11)].join(' ');
  const swNeS = [suRadar(104, 11), suRadar(180, 11)].join(' ');
  const swSwNorth = [
    suRadar(-106, -11),
    suRadar(WIDEN_S_START, -11),
    suRadar(WIDEN_S_FLAT_START, (WIDEN_SW_INNER_U + WIDEN_SW_OUTER_U) / 2),
    suRadar(48, (WIDEN_SW_INNER_U + WIDEN_SW_OUTER_U) / 2),
  ].join(' ');
  const swSwSouth = [
    suRadar(84, (WIDEN_SW_INNER_U + WIDEN_SW_OUTER_U) / 2),
    suRadar(WIDEN_S_FLAT_END, (WIDEN_SW_INNER_U + WIDEN_SW_OUTER_U) / 2),
    suRadar(WIDEN_S_END, -11),
    suRadar(180, -11),
  ].join(' ');

  // Zebras, Haltes, RVM
  const z1L = toRadar(suToWorld(ZEBRA_1_S, -6.8).x, suToWorld(ZEBRA_1_S, -6.8).z);
  const z1R = toRadar(suToWorld(ZEBRA_1_S, 6.8).x, suToWorld(ZEBRA_1_S, 6.8).z);
  const z2L = toRadar(suToWorld(ZEBRA_2_S, -6.8).x, suToWorld(ZEBRA_2_S, -6.8).z);
  const z2R = toRadar(suToWorld(ZEBRA_2_S, 6.8).x, suToWorld(ZEBRA_2_S, 6.8).z);

  const hNe = toRadar(suToWorld(HALTE_S, HALTE_NE_U).x, suToWorld(HALTE_S, HALTE_NE_U).z);
  const hSw = toRadar(suToWorld(HALTE_S, HALTE_SW_U).x, suToWorld(HALTE_S, HALTE_SW_U).z);
  const rvm = toRadar(suToWorld(RVM_S, RVM_U).x, suToWorld(RVM_S, RVM_U).z);

  return (
    <div
      className="pointer-events-auto rounded-xl border border-slate-700/80 bg-slate-950/90 p-2 shadow-lg"
      aria-label="Peta Radar Kawasan Sekolah X"
    >
      <div className="mb-1 flex items-center justify-between px-1 text-[11px] font-medium text-slate-300">
        <span>Peta Sekolah X</span>
        <span className="font-mono-tabular text-sky-300">N ↑</span>
      </div>
      <svg
        viewBox="0 0 160 160"
        className="h-36 w-36 rounded-lg bg-[#203326]"
        role="img"
        aria-label="Radar tata letak Jalan Pendidikan, Jalan Citra Bakti, Jalan Pembangunan, Jalan Layang, Sekolah X, dan Halte"
      >
        {/* Sekolah X Triangular Compound */}
        <polygon
          points={`${rA.rx},${rA.rz} ${rB.rx},${rB.rz} ${rC.rx},${rC.rz}`}
          fill="#2d4f38"
          stroke="#f59e0b"
          strokeWidth="1.5"
        />
        <text
          x={schoolCenter.rx}
          y={schoolCenter.rz}
          fill="#fde047"
          fontSize="7.0"
          fontWeight="700"
          textAnchor="middle"
        >
          Sekolah X
        </text>

        {/* Jalan Citra Bakti (II) merging directly into Jalan Pendidikan */}
        <line
          x1={citraTop.rx}
          y1={citraTop.rz}
          x2={citraEnd.rx}
          y2={citraEnd.rz}
          stroke="#475569"
          strokeWidth="6"
        />

        {/* Jalan Pembangunan (III) horizontal road */}
        <line x1="0" y1={pembY} x2="160" y2={pembY} stroke="#334155" strokeWidth="9.5" />

        {/* Jalan Pendidikan (I) Diagonal NW -> SE + Widened SW Wing */}
        <line x1={pendA.rx} y1={pendA.rz} x2={pendB.rx} y2={pendB.rz} stroke="#334155" strokeWidth="14" />
        <polygon points={widenWingPts} fill="#334155" />
        {/* Yellow split divider between flat ground lanes and SW overpass half */}
        <line x1={divA.rx} y1={divA.rz} x2={divB.rx} y2={divB.rz} stroke="#facc15" strokeWidth="1.1" />
        {/* Green Central Median (stops cleanly before divided flyover/turning corridor) */}
        <line x1={pendA.rx} y1={pendA.rz} x2={medEnd.rx} y2={medEnd.rz} stroke="#4d8b31" strokeWidth="2.1" />

        {/* Smart Sidewalks */}
        <polyline points={swNeN} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swNeMid} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swNeS} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swSwNorth} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swSwSouth} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />

        {/* Zebra Crossings (Zebra 1 & Zebra 2) */}
        <line x1={z1L.rx} y1={z1L.rz} x2={z1R.rx} y2={z1R.rz} stroke="#f8fafc" strokeWidth="3.2" strokeDasharray="1.6,1.4" />
        <line x1={z2L.rx} y1={z2L.rz} x2={z2R.rx} y2={z2R.rz} stroke="#f8fafc" strokeWidth="3.2" strokeDasharray="1.6,1.4" />

        {/* Two Halte Sekolah X Stops */}
        <rect
          x={hNe.rx - 4.5}
          y={hNe.rz - 2.1}
          width="9"
          height="4.2"
          rx="1"
          fill="#0ea5e9"
          transform={`rotate(45 ${hNe.rx} ${hNe.rz})`}
        />
        <rect
          x={hSw.rx - 4.5}
          y={hSw.rz - 2.1}
          width="9"
          height="4.2"
          rx="1"
          fill="#0ea5e9"
          transform={`rotate(45 ${hSw.rx} ${hSw.rz})`}
        />

        {/* Jalan Layang (Overpass on widened SW outer half beside flat ground lanes) */}
        <line x1={layangA.rx} y1={layangA.rz} x2={layangB.rx} y2={layangB.rz} stroke="#94a3b8" strokeWidth="6.6" />
        <line x1={layangA.rx} y1={layangA.rz} x2={layangB.rx} y2={layangB.rz} stroke="#1e293b" strokeWidth="4.2" />

        {/* RVM Marker */}
        <circle cx={rvm.rx} cy={rvm.rz} r="2.3" fill="#22c55e" />

        {/* Player Position & Heading */}
        <g transform={`translate(${player.rx}, ${player.rz}) rotate(${yawDeg})`}>
          <circle cx="0" cy="0" r="4.0" fill="#facc15" stroke="#0f172a" strokeWidth="1.2" />
          <polygon points="0,-6.4 2.6,-1.8 -2.6,-1.8" fill="#ffffff" />
        </g>
      </svg>
    </div>
  );
}
