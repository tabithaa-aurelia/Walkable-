import type { PelicanButtonTarget, TactileVoiceCategory } from './types';

export interface GuidanceNodeLike {
  id: number;
  chainId: string;
  seqIndex: number;
  worldPos: { x: number; z: number };
  dirVec: { x: number; z: number };
  isJunction: boolean;
  zoneLabel: 'crosswalk' | 'halte' | 'sidewalk';
}

export interface TactileLandmarkPoint {
  id: string;
  x: number;
  z: number;
}

export interface TactileCornerPoint {
  id: string;
  x: number;
  z: number;
  /** Direction along the source chain approaching this corner (points toward the corner) */
  approachDirX: number;
  approachDirZ: number;
  /** A point ~3.2m down the continuing perpendicular branch */
  turnTargetX: number;
  turnTargetZ: number;
  nearHalte: boolean;
}

export interface TactileVoiceCue {
  cueKey: string;
  category: TactileVoiceCategory;
  speakText: string;
  subtitleText: string;
  urgent: boolean;
}

export interface TactileGuidanceEvaluationInput {
  nowSec: number;
  dt: number;
  onRoad: boolean;
  isMoving: boolean;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  steppedNode: GuidanceNodeLike | null;
  nearestNodeDist: number;
  tunanetraPov?: boolean;
  nearestNodePos?: { x: number; z: number } | null;
  nodes: GuidanceNodeLike[];
  corners: TactileCornerPoint[];
  halteLandmarks: TactileLandmarkPoint[];
  rvmLandmarks: TactileLandmarkPoint[];
  pelicanButtons: PelicanButtonTarget[];
}

export function computeRelativeSide(
  playerX: number,
  playerZ: number,
  playerYaw: number,
  targetX: number,
  targetZ: number
): 'kiri' | 'kanan' | 'depan' {
  const fwdX = Math.sin(playerYaw);
  const fwdZ = Math.cos(playerYaw);
  // In Three.js XZ plane (+Y up), right = fwd x (0, 1, 0) = (-fwdZ, fwdX)
  const rightX = -fwdZ;
  const rightZ = fwdX;
  const dx = targetX - playerX;
  const dz = targetZ - playerZ;
  const dist = Math.hypot(dx, dz);
  if (dist < 1e-4) return 'depan';
  const sideDot = (dx * rightX + dz * rightZ) / dist;
  if (sideDot > 0.22) return 'kanan';
  if (sideDot < -0.22) return 'kiri';
  return 'depan';
}

export function buildTactileCornerGraph(
  nodes: GuidanceNodeLike[],
  halteLandmarks: TactileLandmarkPoint[]
): TactileCornerPoint[] {
  const chainMap = new Map<string, GuidanceNodeLike[]>();
  for (const n of nodes) {
    let arr = chainMap.get(n.chainId);
    if (!arr) {
      arr = [];
      chainMap.set(n.chainId, arr);
    }
    arr.push(n);
  }
  for (const arr of chainMap.values()) {
    arr.sort((a, b) => a.seqIndex - b.seqIndex);
  }

  const corners: TactileCornerPoint[] = [];

  for (const [chainId, chain] of chainMap.entries()) {
    if (chain.length === 0) continue;
    if (chainId.startsWith('rvm_branch_') || chainId.includes('lead') || chainId === 'z2_med_tactile') {
      continue;
    }

    const endpoints: Array<{ node: GuidanceNodeLike; approachDirX: number; approachDirZ: number; endTag: string }> = [
      {
        node: chain[0],
        approachDirX: -chain[0].dirVec.x,
        approachDirZ: -chain[0].dirVec.z,
        endTag: 'start',
      },
      {
        node: chain[chain.length - 1],
        approachDirX: chain[chain.length - 1].dirVec.x,
        approachDirZ: chain[chain.length - 1].dirVec.z,
        endTag: 'end',
      },
    ];

    for (const ep of endpoints) {
      // Find closest perpendicular non-crosswalk, non-RVM sidewalk chain near this endpoint
      let bestOther: GuidanceNodeLike | null = null;
      let bestD2 = 5.4 * 5.4;

      for (const cand of nodes) {
        if (cand.chainId === chainId) continue;
        if (cand.chainId.startsWith('rvm_branch_') || cand.zoneLabel === 'crosswalk') continue;
        const dot = Math.abs(ep.approachDirX * cand.dirVec.x + ep.approachDirZ * cand.dirVec.z);
        if (dot > 0.45) continue;
        const dx = cand.worldPos.x - ep.node.worldPos.x;
        const dz = cand.worldPos.z - ep.node.worldPos.z;
        const d2 = dx * dx + dz * dz;
        if (d2 < bestD2) {
          bestD2 = d2;
          bestOther = cand;
        }
      }

      if (!bestOther) continue;
      const otherChain = chainMap.get(bestOther.chainId);
      if (!otherChain || otherChain.length === 0) continue;

      const idx = otherChain.indexOf(bestOther);
      const distToStart = idx;
      const distToEnd = otherChain.length - 1 - idx;

      let targetNode: GuidanceNodeLike;
      if (distToStart <= 1 && distToEnd >= 2) {
        targetNode = otherChain[Math.min(otherChain.length - 1, idx + 3)];
      } else if (distToEnd <= 1 && distToStart >= 2) {
        targetNode = otherChain[Math.max(0, idx - 3)];
      } else {
        // T-junction: choose direction closer to nearest Halte if within 25m, else further branch
        const posNode = otherChain[Math.min(otherChain.length - 1, idx + 3)];
        const negNode = otherChain[Math.max(0, idx - 3)];
        let nearestHalte: TactileLandmarkPoint | null = null;
        let bestHDist = 26;
        for (const h of halteLandmarks) {
          const hd = Math.hypot(h.x - ep.node.worldPos.x, h.z - ep.node.worldPos.z);
          if (hd < bestHDist) {
            bestHDist = hd;
            nearestHalte = h;
          }
        }
        if (nearestHalte) {
          const dPos = Math.hypot(posNode.worldPos.x - nearestHalte.x, posNode.worldPos.z - nearestHalte.z);
          const dNeg = Math.hypot(negNode.worldPos.x - nearestHalte.x, negNode.worldPos.z - nearestHalte.z);
          targetNode = dPos <= dNeg ? posNode : negNode;
        } else {
          targetNode = distToEnd >= distToStart ? posNode : negNode;
        }
      }

      const nearHalte =
        bestOther.zoneLabel === 'halte' ||
        halteLandmarks.some(
          (h) => Math.hypot(h.x - targetNode.worldPos.x, h.z - targetNode.worldPos.z) < 12.0
        );

      corners.push({
        id: `${chainId}_${ep.endTag}->${bestOther.chainId}`,
        x: ep.node.worldPos.x,
        z: ep.node.worldPos.z,
        approachDirX: ep.approachDirX,
        approachDirZ: ep.approachDirZ,
        turnTargetX: targetNode.worldPos.x,
        turnTargetZ: targetNode.worldPos.z,
        nearHalte,
      });
    }
  }

  return corners;
}

export class VoiceGuidanceController {
  public lastCueKey: string | null = null;
  public lastCueAt = -999;
  public cueCooldowns = new Map<string, number>();
  public wasOnTactile = false;
  public tactileStreakTime = 0;

  public reset(): void {
    this.lastCueKey = null;
    this.lastCueAt = -999;
    this.cueCooldowns.clear();
    this.wasOnTactile = false;
    this.tactileStreakTime = 0;
  }

  public evaluate(input: TactileGuidanceEvaluationInput): TactileVoiceCue | null {
    const {
      nowSec,
      dt,
      onRoad,
      isMoving,
      playerX,
      playerZ,
      playerYaw,
      steppedNode,
      nearestNodeDist,
      tunanetraPov = false,
      nearestNodePos = null,
      nodes,
      corners,
      halteLandmarks,
      rvmLandmarks,
      pelicanButtons,
    } = input;

    const fwdX = Math.sin(playerYaw);
    const fwdZ = Math.cos(playerYaw);

    let candidate: TactileVoiceCue | null = null;

    if (steppedNode) {
      if (this.lastCueKey === 'off_path') {
        this.lastCueKey = null;
      }
      this.wasOnTactile = true;
      this.tactileStreakTime += dt;

      // 1. Highest priority: Approaching Crosswalk / Warning Tiles
      let nearbyCrosswalkNode: GuidanceNodeLike | null =
        steppedNode.zoneLabel === 'crosswalk' ? steppedNode : null;
      if (!nearbyCrosswalkNode) {
        let bestCwDist = 3.2;
        for (const n of nodes) {
          if (n.zoneLabel !== 'crosswalk') continue;
          const dx = n.worldPos.x - playerX;
          const dz = n.worldPos.z - playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist < bestCwDist) {
            const aheadDot = dist > 0.25 ? (dx * fwdX + dz * fwdZ) / dist : 1;
            if (aheadDot > 0.2) {
              bestCwDist = dist;
              nearbyCrosswalkNode = n;
            }
          }
        }
      }

      if (nearbyCrosswalkNode) {
        let nearestPelicanId = nearbyCrosswalkNode.chainId;
        let bestBtnDist = 14.0;
        for (const btn of pelicanButtons) {
          const d = Math.hypot(btn.x - nearbyCrosswalkNode.worldPos.x, btn.z - nearbyCrosswalkNode.worldPos.z);
          if (d < bestBtnDist) {
            bestBtnDist = d;
            nearestPelicanId = btn.pelicanId;
          }
        }
        candidate = {
          cueKey: `crosswalk:${nearestPelicanId}`,
          category: 'crosswalk',
          speakText:
            'Perhatian, zona penyeberangan zebra cross di depan. Tekan E untuk menyalakan lampu penyeberangan',
          subtitleText:
            'Perhatian, zona penyeberangan zebra cross di depan. Tekan [E] untuk lampu penyeberangan',
          urgent: true,
        };
      }

      // 2. Approaching Reverse Vending Machine (RVM)
      if (!candidate) {
        let nearestRvm: TactileLandmarkPoint | null = null;
        let bestRvmDist = steppedNode.chainId.startsWith('rvm_branch_') ? 6.5 : 3.6;
        for (const rvm of rvmLandmarks) {
          const d = Math.hypot(rvm.x - playerX, rvm.z - playerZ);
          if (d < bestRvmDist) {
            bestRvmDist = d;
            nearestRvm = rvm;
          }
        }
        if (nearestRvm) {
          const side = computeRelativeSide(playerX, playerZ, playerYaw, nearestRvm.x, nearestRvm.z);
          const speakText =
            side === 'kanan'
              ? 'Zona Reverse Vending Machine di sebelah kanan'
              : side === 'kiri'
                ? 'Zona Reverse Vending Machine di sebelah kiri'
                : 'Anda tiba di zona Reverse Vending Machine';
          candidate = {
            cueKey: `facility:rvm:${nearestRvm.id}`,
            category: 'facility',
            speakText,
            subtitleText: speakText,
            urgent: false,
          };
        }
      }

      // 3. Turning / Corner Ahead (relative to player facing direction)
      if (!candidate) {
        let bestCorner: TactileCornerPoint | null = null;
        let bestCornerDist = 3.8;
        for (const c of corners) {
          const dx = c.x - playerX;
          const dz = c.z - playerZ;
          const dist = Math.hypot(dx, dz);
          if (dist > bestCornerDist) continue;
          const facingCorner = dist < 0.7 || (dx * fwdX + dz * fwdZ) / dist > 0.35;
          const facingApproach = fwdX * c.approachDirX + fwdZ * c.approachDirZ > 0.35;
          if (facingCorner && facingApproach) {
            bestCornerDist = dist;
            bestCorner = c;
          }
        }
        if (bestCorner) {
          const turnSide = computeRelativeSide(
            playerX,
            playerZ,
            playerYaw,
            bestCorner.turnTargetX,
            bestCorner.turnTargetZ
          );
          if (turnSide === 'kiri' || turnSide === 'kanan') {
            const phrase = bestCorner.nearHalte
              ? `Belok ${turnSide} menuju Halte`
              : `Belok ${turnSide}`;
            candidate = {
              cueKey: `turn:${bestCorner.id}:${turnSide}`,
              category: 'turn',
              speakText: phrase,
              subtitleText: phrase,
              urgent: true,
            };
          }
        }
      }

      // 4. Approaching Bus Stop (Halte Bus)
      if (!candidate) {
        let nearestHalte: TactileLandmarkPoint | null = null;
        let bestHalteDist = steppedNode.zoneLabel === 'halte' ? 9.0 : 4.2;
        for (const h of halteLandmarks) {
          const d = Math.hypot(h.x - playerX, h.z - playerZ);
          if (d < bestHalteDist) {
            bestHalteDist = d;
            nearestHalte = h;
          }
        }
        if (nearestHalte) {
          candidate = {
            cueKey: `facility:halte:${nearestHalte.id}`,
            category: 'facility',
            speakText: 'Tiba di Halte Bus',
            subtitleText: 'Tiba di Halte Bus',
            urgent: false,
          };
        }
      }

      // 5. Straight Path (when stepping onto a main straight segment while moving)
      if (!candidate && isMoving && steppedNode.zoneLabel === 'sidewalk') {
        const baseChainGroup = steppedNode.chainId.replace(/_\d+_\d+$/, '');
        candidate = {
          cueKey: `straight:${baseChainGroup}`,
          category: 'straight',
          speakText: 'Jalur lurus, ikuti ubin pemandu',
          subtitleText: 'Jalur lurus, ikuti ubin pemandu',
          urgent: false,
        };
      }
    } else if (
      !onRoad &&
      (tunanetraPov
        ? nearestNodeDist > 1.05 && (this.wasOnTactile || (isMoving && nearestNodeDist < 8.0))
        : this.wasOnTactile && nearestNodeDist > 1.35 && this.tactileStreakTime >= 0.12)
    ) {
      // Player stepped off yellow guiding block onto regular sidewalk
      this.wasOnTactile = false;
      this.tactileStreakTime = 0;
      let offPathText = 'Anda keluar dari jalur pemandu';
      if (tunanetraPov) {
        const recoverSide = nearestNodePos
          ? computeRelativeSide(playerX, playerZ, playerYaw, nearestNodePos.x, nearestNodePos.z)
          : 'depan';
        offPathText =
          recoverSide === 'kiri'
            ? 'Keluar dari jalur pemandu, geser ke kiri'
            : recoverSide === 'kanan'
              ? 'Keluar dari jalur pemandu, geser ke kanan'
              : 'Keluar dari jalur pemandu, kembali ke ubin kuning';
      }
      candidate = {
        cueKey: 'off_path',
        category: 'off_path',
        speakText: offPathText,
        subtitleText: offPathText,
        urgent: true,
      };
    } else if (onRoad) {
      // Stepping onto crosswalk asphalt shouldn't trigger sidewalk off-path reminder
      this.wasOnTactile = false;
      this.tactileStreakTime = 0;
    }

    if (!candidate) return null;

    // Smart Anti-Spam & Cooldown Gate
    if (candidate.cueKey === this.lastCueKey && !(tunanetraPov && candidate.cueKey === 'off_path')) {
      return null;
    }

    const sameCueCooldown =
      candidate.cueKey === 'off_path' ? (tunanetraPov ? 3.8 : 6.0) : 10.0;
    const prevSameCueAt = this.cueCooldowns.get(candidate.cueKey) ?? -999;
    if (nowSec - prevSameCueAt < sameCueCooldown) {
      return null;
    }

    const elapsedGlobal = nowSec - this.lastCueAt;
    const minGlobalGap =
      candidate.category === 'crosswalk'
        ? 0.8
        : tunanetraPov && candidate.category === 'off_path'
          ? 0.25
          : candidate.urgent
            ? 2.2
            : 4.5;

    if (elapsedGlobal < minGlobalGap) {
      return null;
    }

    this.lastCueKey = candidate.cueKey;
    this.lastCueAt = nowSec;
    this.cueCooldowns.set(candidate.cueKey, nowSec);
    return candidate;
  }
}
