import {
  CITRA_Z_MIN,
  citraLocalToWorld,
  HALTE_NE_S,
  HALTE_NE_U,
  HALTE_SW_S,
  HALTE_SW_U,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_S_RAMP_N0,
  LAYANG_S_RAMP_S1,
  LAYANG_U,
  RVM_S,
  RVM_U,
  suToWorld,
  WIDE_MEDIAN_U,
  WIDEN_NE_INNER_U,
  WIDEN_NE_OUTER_U,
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

  // Sekolah X compound vertices (shifted +10m NE behind widened Halte sidewalk)
  const sA = suToWorld(-26.0, 24.75);
  const sB = suToWorld(35.0, 24.75);
  const sC = { x: 42.3, z: -49.5 };
  const rA = toRadar(sA.x, sA.z);
  const rB = toRadar(sB.x, sB.z);
  const rC = toRadar(sC.x, sC.z);
  const schoolCenter = toRadar((sA.x + sB.x + sC.x) / 3, (sA.z + sB.z + sC.z) / 3);

  // Roads & median (with limited concrete paving break at ZEBRA_2_S = 68.5)
  const pendA = toRadar(-75, -75);
  const pendB = toRadar(130, 130);
  const medWideN1A = toRadar(suToWorld(-106, WIDE_MEDIAN_U).x, suToWorld(-106, WIDE_MEDIAN_U).z);
  const medWideN1B = toRadar(suToWorld(ZEBRA_2_S - 2.6, WIDE_MEDIAN_U).x, suToWorld(ZEBRA_2_S - 2.6, WIDE_MEDIAN_U).z);
  const medWidePaveA = toRadar(suToWorld(ZEBRA_2_S - 2.6, WIDE_MEDIAN_U).x, suToWorld(ZEBRA_2_S - 2.6, WIDE_MEDIAN_U).z);
  const medWidePaveB = toRadar(suToWorld(ZEBRA_2_S + 2.6, WIDE_MEDIAN_U).x, suToWorld(ZEBRA_2_S + 2.6, WIDE_MEDIAN_U).z);
  const medWideN2A = toRadar(suToWorld(ZEBRA_2_S + 2.6, WIDE_MEDIAN_U).x, suToWorld(ZEBRA_2_S + 2.6, WIDE_MEDIAN_U).z);
  const medWideN2B = toRadar(suToWorld(83, WIDE_MEDIAN_U).x, suToWorld(83, WIDE_MEDIAN_U).z);
  const medWideSA = toRadar(suToWorld(105.6, WIDE_MEDIAN_U).x, suToWorld(105.6, WIDE_MEDIAN_U).z);
  const medWideSB = toRadar(suToWorld(180, WIDE_MEDIAN_U).x, suToWorld(180, WIDE_MEDIAN_U).z);
  const citraTopW = citraLocalToWorld(0, CITRA_Z_MIN * 0.35);
  const citraEndW = citraLocalToWorld(0, 0);
  const citraTop = toRadar(citraTopW.x, citraTopW.z);
  const citraEnd = toRadar(citraEndW.x, citraEndW.z);

  const pembY = toRadar(0, JALAN_PEMBANGUNAN_Z).rz;
  const layangNW = suToWorld(Math.max(LAYANG_S_RAMP_N0, -106), LAYANG_U);
  const layangSE = suToWorld(LAYANG_S_RAMP_S1, LAYANG_U);
  const layangA = toRadar(layangNW.x, layangNW.z);
  const layangB = toRadar(layangSE.x, layangSE.z);

  // Widened NE asphalt wing polygon & double-yellow center divider at u = 0 (continuous edge-to-edge)
  const widenWingPts = [
    suRadar(-106, 7.6),
    suRadar(-106, WIDEN_NE_INNER_U),
    suRadar(180, WIDEN_NE_INNER_U),
    suRadar(180, 7.6),
  ].join(' ');
  const divNA = toRadar(suToWorld(-106, 0).x, suToWorld(-106, 0).z);
  const divNB = toRadar(suToWorld(74, 0).x, suToWorld(74, 0).z);
  const divSA = toRadar(suToWorld(96, 0).x, suToWorld(96, 0).z);
  const divSB = toRadar(suToWorld(180, 0).x, suToWorld(180, 0).z);

  // Smart Sidewalks (SW standard u=-11; NE continuous u=21.05 edge-to-edge broken cleanly at Citra Bakti & Jalan Pembangunan)
  const neWideCenterU = (WIDEN_NE_INNER_U + WIDEN_NE_OUTER_U) / 2;
  const swNeN = [suRadar(-106, neWideCenterU), suRadar(43, neWideCenterU)].join(' ');
  const swNeMid = [suRadar(73, neWideCenterU), suRadar(86, neWideCenterU)].join(' ');
  const swNeS = [suRadar(122, neWideCenterU), suRadar(180, neWideCenterU)].join(' ');
  const swSwNorth = [suRadar(-106, -11), suRadar(56, -11)].join(' ');
  const swSwSouth = [suRadar(91, -11), suRadar(180, -11)].join(' ');

  // Zebras (Zebra 1 in front of school, Zebra 2 split cleanly across extended center median under bridge), Haltes, RVM
  const z1SwL = toRadar(suToWorld(ZEBRA_1_S, -6.8).x, suToWorld(ZEBRA_1_S, -6.8).z);
  const z1SwR = toRadar(suToWorld(ZEBRA_1_S, -1.6).x, suToWorld(ZEBRA_1_S, -1.6).z);
  const z1NeL = toRadar(suToWorld(ZEBRA_1_S, 1.6).x, suToWorld(ZEBRA_1_S, 1.6).z);
  const z1NeR = toRadar(suToWorld(ZEBRA_1_S, 16.8).x, suToWorld(ZEBRA_1_S, 16.8).z);
  const z2SwL = toRadar(suToWorld(ZEBRA_2_S, -7.2).x, suToWorld(ZEBRA_2_S, -7.2).z);
  const z2SwR = toRadar(suToWorld(ZEBRA_2_S, -1.0).x, suToWorld(ZEBRA_2_S, -1.0).z);
  const z2MedPaveL = toRadar(suToWorld(ZEBRA_2_S, -0.35).x, suToWorld(ZEBRA_2_S, -0.35).z);
  const z2MedPaveR = toRadar(suToWorld(ZEBRA_2_S, 10.69).x, suToWorld(ZEBRA_2_S, 10.69).z);
  const z2NeL = toRadar(suToWorld(ZEBRA_2_S, 11.2).x, suToWorld(ZEBRA_2_S, 11.2).z);
  const z2NeR = toRadar(suToWorld(ZEBRA_2_S, 17.2).x, suToWorld(ZEBRA_2_S, 17.2).z);

  const hNe = toRadar(suToWorld(HALTE_NE_S, HALTE_NE_U).x, suToWorld(HALTE_NE_S, HALTE_NE_U).z);
  const hSw = toRadar(suToWorld(HALTE_SW_S, HALTE_SW_U).x, suToWorld(HALTE_SW_S, HALTE_SW_U).z);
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

        {/* Jalan Citra Bakti (II) merging into widened NE bus-lane road */}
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

        {/* Jalan Pendidikan (I) Diagonal NW -> SE + Widened NE Wing */}
        <line x1={pendA.rx} y1={pendA.rz} x2={pendB.rx} y2={pendB.rz} stroke="#334155" strokeWidth="14" />
        <polygon points={widenWingPts} fill="#334155" />
        {/* Double-yellow center divider at u = 0 */}
        <line x1={divNA.rx} y1={divNA.rz} x2={divNB.rx} y2={divNB.rz} stroke="#facc15" strokeWidth="1.1" />
        <line x1={divSA.rx} y1={divSA.rz} x2={divSB.rx} y2={divSB.rz} stroke="#facc15" strokeWidth="1.1" />
        {/* Green Grass Median at u = 9.6 with extended concrete median island at Zebra 2 */}
        <line x1={medWideN1A.rx} y1={medWideN1A.rz} x2={medWideN1B.rx} y2={medWideN1B.rz} stroke="#4d8b31" strokeWidth="2.1" />
        <line x1={medWidePaveA.rx} y1={medWidePaveA.rz} x2={medWidePaveB.rx} y2={medWidePaveB.rz} stroke="#cbd5e1" strokeWidth="2.3" />
        <line x1={z2MedPaveL.rx} y1={z2MedPaveL.rz} x2={z2MedPaveR.rx} y2={z2MedPaveR.rz} stroke="#cbd5e1" strokeWidth="3.2" />
        <line x1={medWideN2A.rx} y1={medWideN2A.rz} x2={medWideN2B.rx} y2={medWideN2B.rz} stroke="#4d8b31" strokeWidth="2.1" />
        <line x1={medWideSA.rx} y1={medWideSA.rz} x2={medWideSB.rx} y2={medWideSB.rz} stroke="#4d8b31" strokeWidth="2.1" />

        {/* Smart Sidewalks */}
        <polyline points={swNeN} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swNeMid} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swNeS} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swSwNorth} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />
        <polyline points={swSwSouth} fill="none" stroke="#1d4ed8" strokeWidth="2.4" opacity="0.85" />

        {/* Zebra Crossings (Zebra 1 & Zebra 2 split across extended center median) */}
        <line x1={z1SwL.rx} y1={z1SwL.rz} x2={z1SwR.rx} y2={z1SwR.rz} stroke="#f8fafc" strokeWidth="3.0" strokeDasharray="1.5,1.3" />
        <line x1={z1NeL.rx} y1={z1NeL.rz} x2={z1NeR.rx} y2={z1NeR.rz} stroke="#f8fafc" strokeWidth="3.0" strokeDasharray="1.5,1.3" />
        <line x1={z2SwL.rx} y1={z2SwL.rz} x2={z2SwR.rx} y2={z2SwR.rz} stroke="#f8fafc" strokeWidth="3.0" strokeDasharray="1.5,1.3" />
        <line x1={z2NeL.rx} y1={z2NeL.rz} x2={z2NeR.rx} y2={z2NeR.rz} stroke="#f8fafc" strokeWidth="3.0" strokeDasharray="1.5,1.3" />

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

        {/* Jalan Layang (Elevated 2-lane overpass on left half of NE side beside green median) */}
        <line x1={layangA.rx} y1={layangA.rz} x2={layangB.rx} y2={layangB.rz} stroke="#94a3b8" strokeWidth="6.4" />
        <line x1={layangA.rx} y1={layangA.rz} x2={layangB.rx} y2={layangB.rz} stroke="#1e293b" strokeWidth="4.2" />
        <line x1={layangA.rx} y1={layangA.rz} x2={layangB.rx} y2={layangB.rz} stroke="#facc15" strokeWidth="0.9" />
        {/* Subtle concrete median island indicator under Jalan Layang */}
        <line x1={z2MedPaveL.rx} y1={z2MedPaveL.rz} x2={z2MedPaveR.rx} y2={z2MedPaveR.rz} stroke="#cbd5e1" strokeWidth="2.0" opacity="0.45" />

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
