import * as THREE from 'three';
import {
  BOLLARD_U,
  BOLLARD_ZONE_SPECS,
  CCTV_ZONE_SPECS,
  CITRA_GROUP_ROT_Y,
  CITRA_GROUP_X,
  CITRA_GROUP_Z,
  CITRA_JUNCTION_S,
  citraLocalToWorld,
  CITRA_Z_MAX,
  CITRA_Z_MIN,
  findClearPositionOutward,
  getNeGroundLaneOffset,
  HALTE_BYPASS_U,
  HALTE_NE_S,
  HALTE_NE_U,
  HALTE_SW_S,
  HALTE_SW_U,
  isFootprintClearOfAllRoads,
  isPointClearOfAllRoads,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_DECK_Y,
  LAYANG_S_DECK_N,
  LAYANG_S_DECK_S,
  LAYANG_S_RAMP_N0,
  LAYANG_S_RAMP_S1,
  LAYANG_U,
  MEDIAN_HALF_WIDTH,
  NE_BOLLARD_WIDE_U,
  NE_HALTE_BYPASS_U,
  NE_TACTILE_WIDE_U,
  ROAD_HALF_WIDTH,
  ROAD_VISUAL_HALF_LEN,
  RVM_S,
  RVM_U,
  RVM_ZONE_SPECS,
  SCHOOL_GATE_S,
  SCHOOL_U_SHIFT,
  SECONDARY_ROAD_SEGMENTS,
  SIDEWALK_INNER_U,
  SIDEWALK_OUTER_U,
  STOP_LINE_OFFSET,
  TACTILE_GUIDE_U,
  WIDE_MEDIAN_HALF_WIDTH,
  WIDE_MEDIAN_U,
  WIDEN_NE_INNER_U,
  WIDEN_NE_OUTER_U,
  WIDEN_S_END,
  WIDEN_S_FLAT_END,
  WIDEN_S_FLAT_START,
  WIDEN_S_START,
  ZEBRA_1_S,
  ZEBRA_2_S,
  suToWorld,
} from './simLogic';
import {
  createAsphaltTexture,
  createBuildingFacadeTexture,
  createBusLiveryTexture,
  createConcretePavingTexture,
  createContactShadowTexture,
  createEmpathyPosterTexture,
  createHalteSignTexture,
  createHeadlightBeamTexture,
  createHelpCenterSignTexture,
  createLitterSignTexture,
  createPelicanSignalTexture,
  createPsdSignTexture,
  createRvmScreenTexture,
  createSchoolCourtTexture,
  createSchoolGateSignTexture,
  createSmartTactilePillarTexture,
  createSolarPavingTexture,
  createSpeedSignTexture,
  createSteelGratingTexture,
  createTactileDotsTexture,
  createTactileGuidingTexture,
  createTerracottaRoofTexture,
  createTotemCanvasUpdater,
  createWarningSignTexture,
  createWheelchairZoneTexture,
} from './textures';
import type { McRole, NpcKind, PelicanButtonTarget, PelicanId } from './types';

export interface CharacterHandles {
  group: THREE.Group;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftShin?: THREE.Object3D;
  rightShin?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
  leftForearm?: THREE.Object3D;
  rightForearm?: THREE.Object3D;
  torso?: THREE.Object3D;
  upperBody?: THREE.Object3D;
  head?: THREE.Object3D;
  cane?: THREE.Object3D;
  wheels?: THREE.Object3D[];
}

export interface HalteHandles {
  id: 'halte_ne' | 'halte_sw';
  psdLeftDoor: THREE.Mesh;
  psdRightDoor: THREE.Mesh;
  officerGroup: THREE.Group;
  officerRightArm: THREE.Object3D;
  officerBaseLocalPos: THREE.Vector3;
  roofLedMat: THREE.MeshStandardMaterial;
  totemUpdate: (eta1: number, eta2: number, timeLabel: string) => void;
}

export interface PelicanHandles {
  id: string;
  amberBeaconMats: THREE.MeshStandardMaterial[];
  pedRedMats: THREE.MeshStandardMaterial[];
  pedGreenMats: THREE.MeshStandardMaterial[];
  roadStudMats: THREE.MeshStandardMaterial[];
  signEmissiveMat: THREE.MeshStandardMaterial;
}

export interface BollardVisualHandles {
  id: string;
  posts: THREE.Group[];
  ledRingMat: THREE.MeshStandardMaterial;
  beaconMat: THREE.MeshStandardMaterial;
}

export interface CctvVisualHandles {
  coneMat: THREE.MeshBasicMaterial;
  worldPos: THREE.Vector3;
  lockBeam: THREE.Mesh;
  lockBeamMat: THREE.MeshBasicMaterial;
}

export interface PiezoTileVisual {
  mesh: THREE.Mesh;
  tileMat: THREE.MeshStandardMaterial;
  highlightMesh: THREE.Mesh;
  highlightMat: THREE.MeshBasicMaterial;
  halfW: number;
  halfL: number;
  worldPos: THREE.Vector3;
  worldRight: THREE.Vector3;
  worldForward: THREE.Vector3;
  nearestLampIndex: number;
  cooldown: number;
  glow: number;
}

export interface SmartTactileNode {
  id: number;
  chainId: string;
  seqIndex: number;
  worldPos: THREE.Vector3;
  dirVec: THREE.Vector3;
  tileLen: number;
  tileWidth: number;
  isJunction: boolean;
  zoneLabel: 'crosswalk' | 'halte' | 'sidewalk';
  activation: number;
  cooldown: number;
}

export interface SmartTactileGlowSlot {
  group: THREE.Group;
  ledMat: THREE.MeshStandardMaterial;
  haloMat: THREE.MeshBasicMaterial;
}

export interface StreetLampVisual {
  pole: THREE.Group;
  bulbMesh: THREE.Mesh;
  lampMat: THREE.MeshStandardMaterial;
  haloMesh: THREE.Mesh;
  haloMat: THREE.MeshBasicMaterial;
  worldBasePos: THREE.Vector3;
  worldBulbPos: THREE.Vector3;
  boostTimer: number;
  glowStrength: number;
}

export interface EnergyPulseVisual {
  group: THREE.Group;
  groundConduit: THREE.Mesh;
  groundConduitMat: THREE.MeshBasicMaterial;
  poleRiser: THREE.Mesh;
  poleRiserMat: THREE.MeshBasicMaterial;
  orbs: Array<{
    group: THREE.Group;
    coreMat: THREE.MeshBasicMaterial;
    auraMat: THREE.MeshBasicMaterial;
  }>;
  active: boolean;
  progress: number;
  duration: number;
  startPos: THREE.Vector3;
  lampBasePos: THREE.Vector3;
  lampBulbPos: THREE.Vector3;
  targetLampIndex: number;
  boosted: boolean;
}

export interface WorldHandles {
  worldGroup: THREE.Group;
  jalanGroup: THREE.Group;
  haltes: Record<'halte_ne' | 'halte_sw', HalteHandles>;
  pelicans: Record<PelicanId, PelicanHandles>;
  extraPelicans: PelicanHandles[];
  pelicanButtons: PelicanButtonTarget[];
  rvmLandmarks: Array<{ id: string; x: number; z: number }>;
  bollards: Record<string, BollardVisualHandles>;
  streetLightLampMat: THREE.MeshStandardMaterial;
  streetPointLights: THREE.PointLight[];
  piezoTiles: PiezoTileVisual[];
  smartTactileNodes: SmartTactileNode[];
  smartTactileLedMat: THREE.MeshStandardMaterial;
  smartTactileGlowSlots: SmartTactileGlowSlot[];
  smartTactileLights: THREE.PointLight[];
  smartTactilePillarMat: THREE.MeshStandardMaterial;
  streetLamps: StreetLampVisual[];
  energyPulses: EnergyPulseVisual[];
  energyBoostLights: THREE.PointLight[];
  cctvCones: Record<string, THREE.MeshBasicMaterial>;
  cctvVisuals: Record<string, CctvVisualHandles>;
  vehicleHeadBeamMat: THREE.MeshBasicMaterial;
  tactileGuideMat: THREE.MeshStandardMaterial;
  tactileDotsMat: THREE.MeshStandardMaterial;
  litterMeshes: Map<string, THREE.Group>;
  contactShadowTex: THREE.CanvasTexture;
  dispose: () => void;
}

/**
 * Helper to create a detailed, articulated stylized-realistic 3D humanoid character (grounded bottom-center at y=0).
 */
export function buildCharacterMesh(
  kind: McRole | NpcKind | 'officer',
  contactShadowTex: THREE.CanvasTexture,
  variantIndex = 0
): CharacterHandles {
  const group = new THREE.Group();
  const variant = variantIndex % 2;

  // Soft contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(kind === 'kursi_roda' || kind === 'wheelchair' ? 0.56 : 0.42, 18),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.46,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  group.add(shadow);

  let shirtColor = 0xf8fafc;
  let accentColor = 0x1e3a8a;
  let pantsColor = 0x1e3a8a;
  let shoeColor = 0x0f172a;
  let skinColor = 0xe8b692;
  let hairColor = 0x1e293b;
  let scale = 1.0;

  if (kind === 'kursi_roda' || kind === 'wheelchair') {
    shirtColor = kind === 'kursi_roda' ? 0xf8fafc : variant === 0 ? 0x0284c7 : 0x0f766e;
    accentColor = 0x0369a1;
    pantsColor = 0x1e293b;
    skinColor = variant === 0 ? 0xe8b692 : 0xd99e78;
  } else if (kind === 'tunanetra' || kind === 'blind') {
    shirtColor = 0xf8fafc;
    accentColor = 0x0284c7;
    pantsColor = 0x334155;
  } else if (kind === 'officer') {
    shirtColor = 0x0ea5e9;
    accentColor = 0xfacc15;
    pantsColor = 0x0f172a;
  } else if (kind === 'elderly') {
    shirtColor = variant === 0 ? 0xe7e5e4 : 0xfde68a;
    accentColor = variant === 0 ? 0x78350f : 0x9d174d;
    pantsColor = variant === 0 ? 0x44403c : 0x3f2e21;
    hairColor = 0xe2e8f0;
    skinColor = variant === 0 ? 0xdfac88 : 0xe8b996;
    scale = 0.94;
  } else if (kind === 'child') {
    shirtColor = variant === 0 ? 0xfef08a : 0xf9a8d4;
    accentColor = variant === 0 ? 0xef4444 : 0x8b5cf6;
    pantsColor = variant === 0 ? 0x1d4ed8 : 0xbe185d;
    shoeColor = variant === 0 ? 0xef4444 : 0xf472b6;
    scale = 0.74;
  } else if (kind === 'pregnant') {
    shirtColor = variant === 0 ? 0xf472b6 : 0x2dd4bf;
    accentColor = variant === 0 ? 0xdb2777 : 0x0f766e;
    pantsColor = variant === 0 ? 0x4c1d95 : 0x1e293b;
    hairColor = 0x271913;
  } else if (kind === 'adult_male') {
    shirtColor = variant === 0 ? 0x38bdf8 : 0xe2e8f0;
    accentColor = variant === 0 ? 0x1e3a8a : 0x334155;
    pantsColor = variant === 0 ? 0x1e293b : 0x3f3f46;
    shoeColor = 0x451a03;
    skinColor = variant === 0 ? 0xdca57d : 0xe8b896;
  } else if (kind === 'adult_female') {
    shirtColor = variant === 0 ? 0xa78bfa : 0xfb923c;
    accentColor = variant === 0 ? 0x5b21b6 : 0xc2410c;
    pantsColor = variant === 0 ? 0x1e293b : 0x334155;
    shoeColor = 0x1e293b;
    hairColor = 0x1c1411;
  } else {
    // Student / Reguler (SMP navy / SMA slate-gray)
    shirtColor = 0xf8fafc;
    accentColor = variant === 0 ? 0x1e3a8a : 0x475569;
    pantsColor = variant === 0 ? 0x1e3a8a : 0x475569;
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.72 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.68 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: shoeColor, roughness: 0.7 });
  const soleMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.85 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.82 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0xb9685c, roughness: 0.55 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.78, roughness: 0.22 });

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(scale);
  group.add(bodyRoot);

  // Shared detailed head builder (eyes, brows, nose, ears, hair variants)
  const buildDetailedHead = (parent: THREE.Object3D, headY: number, headZ: number) => {
    const headGrp = new THREE.Group();
    headGrp.position.set(0, headY, headZ);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.11, 10), skinMat);
    neck.position.set(0, -0.145, -0.01);
    headGrp.add(neck);

    const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 14), skinMat);
    cranium.scale.set(0.95, 1.06, 1.0);
    cranium.castShadow = true;
    headGrp.add(cranium);

    // Ears
    for (const ex of [-0.135, 0.135]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), skinMat);
      ear.scale.set(0.55, 1.05, 0.75);
      ear.position.set(ex, -0.01, 0.0);
      headGrp.add(ear);
    }

    // Nose bridge
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), skinMat);
    nose.scale.set(0.85, 1.15, 1.1);
    nose.position.set(0, -0.015, 0.142);
    headGrp.add(nose);

    // Eyes + eyebrows
    for (const ex of [-0.048, 0.048]) {
      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), eyeWhiteMat);
      sclera.scale.set(1.0, 0.88, 0.55);
      sclera.position.set(ex, 0.022, 0.128);
      headGrp.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), pupilMat);
      iris.position.set(ex, 0.022, 0.137);
      headGrp.add(iris);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.011, 0.014), hairMat);
      brow.position.set(ex, 0.054, 0.132);
      brow.rotation.z = ex < 0 ? 0.06 : -0.06;
      headGrp.add(brow);
    }

    // Subtle friendly mouth
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.01, 0.012), lipMat);
    mouth.position.set(0, -0.056, 0.132);
    headGrp.add(mouth);

    // Mustache for elderly gentleman
    if (kind === 'elderly' && variant === 0) {
      const stache = new THREE.Mesh(new THREE.BoxGeometry(0.062, 0.016, 0.018), hairMat);
      stache.position.set(0, -0.04, 0.138);
      headGrp.add(stache);
    }

    // Hairstyle variations
    const isFemaleStyle =
      kind === 'pregnant' ||
      kind === 'adult_female' ||
      ((kind === 'elderly' || kind === 'child') && variant === 1);

    if (kind === 'pregnant' && variant === 1) {
      // Modest hijab wrap
      const hijabMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.72 });
      const wrap = new THREE.Mesh(new THREE.SphereGeometry(0.156, 16, 12), hijabMat);
      wrap.scale.set(0.98, 1.08, 1.03);
      wrap.position.set(0, 0.01, -0.01);
      headGrp.add(wrap);
      const drape = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.155, 0.22, 12), hijabMat);
      drape.position.set(0, -0.12, -0.015);
      headGrp.add(drape);
      // Keep face clear in front
      const faceCut = new THREE.Mesh(new THREE.SphereGeometry(0.138, 14, 12), skinMat);
      faceCut.scale.set(0.86, 0.96, 0.72);
      faceCut.position.set(0, -0.005, 0.055);
      headGrp.add(faceCut);
    } else {
      const hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.154, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.6),
        hairMat
      );
      hairCap.scale.set(0.97, 1.05, 1.02);
      hairCap.position.set(0, 0.016, -0.01);
      hairCap.rotation.x = -0.12;
      headGrp.add(hairCap);

      if (isFemaleStyle) {
        if (kind === 'elderly') {
          const bun = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), hairMat);
          bun.position.set(0, 0.04, -0.15);
          headGrp.add(bun);
        } else if (kind === 'child') {
          for (const px of [-0.145, 0.145]) {
            const pigtail = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.11, 6, 8), hairMat);
            pigtail.position.set(px, 0.0, -0.04);
            pigtail.rotation.z = px < 0 ? 0.35 : -0.35;
            headGrp.add(pigtail);
          }
        } else {
          // Shoulder-length bob / locks
          const backHair = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.155, 0.22, 12, 1, false, Math.PI * 0.55, Math.PI * 0.9), hairMat);
          backHair.position.set(0, -0.06, -0.02);
          headGrp.add(backHair);
        }
      } else {
        // Textured front hair fringe / wave
        const fringe = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.048, 0.08), hairMat);
        fringe.position.set(0, 0.105, 0.092);
        fringe.rotation.x = 0.22;
        headGrp.add(fringe);
      }
    }

    if (kind === 'officer') {
      const capCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.148, 0.156, 0.09, 14), pantsMat);
      capCrown.position.set(0, 0.115, 0);
      headGrp.add(capCrown);
      const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.024, 14, 1, false, -0.9, 1.8), pantsMat);
      capBrim.position.set(0, 0.08, 0.05);
      headGrp.add(capBrim);
      const badge = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), new THREE.MeshStandardMaterial({ color: 0xfacc15, metalness: 0.7, roughness: 0.25 }));
      badge.position.set(0, 0.12, 0.145);
      headGrp.add(badge);
    }

    if (kind === 'tunanetra' || kind === 'blind') {
      const glassMatDark = new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.12, metalness: 0.5 });
      for (const lx of [-0.05, 0.05]) {
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.048, 0.032), glassMatDark);
        lens.position.set(lx, 0.02, 0.142);
        headGrp.add(lens);
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.014, 0.025), metalMat);
      bridge.position.set(0, 0.028, 0.145);
      headGrp.add(bridge);
    } else if (kind === 'elderly' && variant === 1) {
      // Subtle round reading glasses
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x92400e, metalness: 0.6, roughness: 0.3 });
      for (const lx of [-0.048, 0.048]) {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.005, 6, 14), rimMat);
        frame.position.set(lx, 0.02, 0.145);
        headGrp.add(frame);
      }
    }

    parent.add(headGrp);
    return headGrp;
  };

  if (kind === 'kursi_roda' || kind === 'wheelchair') {
    // Detailed 15+ part ergonomic wheelchair + articulated seated human (wheels & casters flush at y=0)
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.72, roughness: 0.28 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.76 });

    // Seat cushion & curved backrest
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.08, 0.48), seatMat);
    seat.position.set(0, 0.48, 0.01);
    seat.castShadow = true;
    bodyRoot.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.5, 0.07), seatMat);
    backrest.position.set(0, 0.77, -0.22);
    backrest.rotation.x = -0.06;
    backrest.castShadow = true;
    bodyRoot.add(backrest);

    // Cross-braces under seat
    for (const rotZ of [0.55, -0.55]) {
      const brace = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.48, 8), metalMat);
      brace.position.set(0, 0.32, -0.02);
      brace.rotation.z = rotZ;
      bodyRoot.add(brace);
    }

    const wheels: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      // Main rear wheel (radius 0.32 -> center y=0.32 touches y=0)
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(side * 0.31, 0.32, -0.06);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.032, 10, 22), tireMat);
      tire.rotation.y = Math.PI / 2;
      tire.castShadow = true;
      wheelGrp.add(tire);

      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 8, 20), metalMat);
      rim.rotation.y = Math.PI / 2;
      wheelGrp.add(rim);

      const pushRim = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.01, 6, 18), metalMat);
      pushRim.rotation.y = Math.PI / 2;
      pushRim.position.x = side * 0.032;
      wheelGrp.add(pushRim);

      for (let sp = 0; sp < 4; sp++) {
        const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.48, 6), metalMat);
        spoke.rotation.x = (sp * Math.PI) / 4;
        wheelGrp.add(spoke);
      }

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.07, 12), frameMat);
      hub.rotation.z = Math.PI / 2;
      wheelGrp.add(hub);
      bodyRoot.add(wheelGrp);
      wheels.push(wheelGrp);

      // Front caster wheel (radius 0.08 -> center y=0.08 touches y=0) & fork
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.04, 14), tireMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(side * 0.23, 0.08, 0.29);
      bodyRoot.add(caster);

      const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.28, 8), frameMat);
      fork.position.set(side * 0.23, 0.22, 0.27);
      bodyRoot.add(fork);

      // Side frame rail, armrest & push handle
      const sideRail = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.56, 8), frameMat);
      sideRail.rotation.x = Math.PI / 2;
      sideRail.position.set(side * 0.25, 0.44, 0.02);
      bodyRoot.add(sideRail);

      const armrest = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.045, 0.38), seatMat);
      armrest.position.set(side * 0.26, 0.67, -0.02);
      bodyRoot.add(armrest);

      const pushPost = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.62, 8), frameMat);
      pushPost.position.set(side * 0.24, 0.78, -0.23);
      bodyRoot.add(pushPost);

      const pushGrip = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8), tireMat);
      pushGrip.rotation.x = Math.PI / 2;
      pushGrip.position.set(side * 0.24, 1.07, -0.3);
      bodyRoot.add(pushGrip);

      // Footrest bracket & plate
      const footPlate = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.16), frameMat);
      footPlate.position.set(side * 0.12, 0.16, 0.36);
      bodyRoot.add(footPlate);
    }

    // Articulated seated passenger torso, collar, limbs & head
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.15, 0.44, 12), shirtMat);
    torso.scale.set(1.12, 1.0, 0.72);
    torso.position.set(0, 0.76, -0.05);
    torso.castShadow = true;
    bodyRoot.add(torso);

    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.05, 10), accentMat);
    collar.position.set(0, 0.98, -0.04);
    bodyRoot.add(collar);

    for (const sx of [-0.095, 0.095]) {
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.26, 6, 10), pantsMat);
      thigh.rotation.x = Math.PI / 2 - 0.08;
      thigh.position.set(sx, 0.56, 0.12);
      bodyRoot.add(thigh);

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.26, 6, 10), pantsMat);
      shin.position.set(sx, 0.34, 0.29);
      bodyRoot.add(shin);

      const shoe = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.1, 6, 10), shoeMat);
      shoe.rotation.x = Math.PI / 2;
      shoe.position.set(sx, 0.2, 0.34);
      bodyRoot.add(shoe);

      // Bent arms resting on push-rims / armrests
      const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.056, 8, 8), shirtMat);
      shoulder.position.set(sx * 2.2, 0.92, -0.05);
      bodyRoot.add(shoulder);

      const upperArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.045, 0.18, 6, 8), shirtMat);
      upperArm.position.set(sx * 2.35, 0.79, -0.03);
      upperArm.rotation.x = -0.25;
      bodyRoot.add(upperArm);

      const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.038, 0.18, 6, 8), skinMat);
      forearm.rotation.x = Math.PI / 2 - 0.3;
      forearm.position.set(sx * 2.38, 0.68, 0.09);
      bodyRoot.add(forearm);
    }

    const head = buildDetailedHead(bodyRoot, 1.14, -0.03);

    // Backpack hung cleanly on wheelchair backrest
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.32, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 })
    );
    pack.position.set(0, 0.78, -0.32);
    bodyRoot.add(pack);

    return { group, torso, head, wheels };
  }

  // Articulated standing / walking humanoid (hips at y=0.80, knees -0.36, shoe sole flush at y=0.00)
  const buildLeg = (sideX: number): { hipGrp: THREE.Group; kneeGrp: THREE.Group } => {
    const hipGrp = new THREE.Group();
    hipGrp.position.set(sideX, 0.8, 0);

    const hipJoint = new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), pantsMat);
    hipGrp.add(hipJoint);

    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.058, 0.36, 12), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hipGrp.add(thigh);

    const kneeGrp = new THREE.Group();
    kneeGrp.position.y = -0.36;
    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), pantsMat);
    kneeGrp.add(kneeJoint);

    const calf = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.34, 12), pantsMat);
    calf.position.y = -0.17;
    calf.castShadow = true;
    kneeGrp.add(calf);

    // Sculpted shoe + white sole flush at local y = -0.44 (0.80 - 0.36 - 0.44 = 0.00)
    const shoeUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.11, 6, 10), shoeMat);
    shoeUpper.rotation.x = Math.PI / 2;
    shoeUpper.scale.set(1.0, 1.0, 0.78);
    shoeUpper.position.set(0, -0.382, 0.042);
    shoeUpper.castShadow = true;
    kneeGrp.add(shoeUpper);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.036, 0.23), soleMat);
    sole.position.set(0, -0.422, 0.044);
    kneeGrp.add(sole);

    hipGrp.add(kneeGrp);
    return { hipGrp, kneeGrp };
  };

  const { hipGrp: leftLeg, kneeGrp: leftShin } = buildLeg(-0.105);
  const { hipGrp: rightLeg, kneeGrp: rightShin } = buildLeg(0.105);
  bodyRoot.add(leftLeg, rightLeg);

  // Contoured Pelvis
  const pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.165, 0.14, 14), pantsMat);
  pelvis.scale.set(1.16, 1.0, 0.72);
  pelvis.position.y = 0.83;
  pelvis.castShadow = true;
  bodyRoot.add(pelvis);

  // Pleated skirt overlay for female student / girl / adult female variant
  if (
    ((kind === 'reguler' || kind === 'student' || kind === 'child') && variant === 1) ||
    (kind === 'adult_female' && variant === 0)
  ) {
    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.22, 0.28, 14), pantsMat);
    skirt.scale.set(1.12, 1.0, 0.78);
    skirt.position.y = 0.73;
    skirt.castShadow = true;
    bodyRoot.add(skirt);
  }

  // Upper Body group pivoted at waist (y = 0.88) so elderly posture & idle breathing work naturally
  const upperBody = new THREE.Group();
  upperBody.position.set(0, 0.88, 0);
  if (kind === 'elderly') {
    upperBody.rotation.x = 0.11; // Subtle natural stooped posture
  }
  bodyRoot.add(upperBody);

  const torso = new THREE.Group();
  upperBody.add(torso);

  const chestMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.158, 0.44, 14), shirtMat);
  chestMesh.scale.set(1.12, 1.0, 0.68);
  chestMesh.position.y = 0.22;
  chestMesh.castShadow = true;
  torso.add(chestMesh);

  // Rounded shoulder yoke
  const yoke = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.26, 6, 10), shirtMat);
  yoke.rotation.z = Math.PI / 2;
  yoke.scale.set(1.0, 1.0, 1.15);
  yoke.position.y = 0.4;
  torso.add(yoke);

  // Shirt collar + tie / cardigan / dress accents
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.105, 0.055, 12), accentMat);
  collar.position.y = 0.45;
  torso.add(collar);

  if (kind === 'reguler' || kind === 'student' || kind === 'tunanetra' || kind === 'blind') {
    // School tie & pocket crest
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.22, 0.022), accentMat);
    tie.position.set(0, 0.29, 0.128);
    torso.add(tie);
  } else if (kind === 'elderly' || kind === 'adult_male' || kind === 'adult_female') {
    // Cardigan / Blazer open front panels
    for (const sx of [-0.105, 0.105]) {
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.4, 0.045), accentMat);
      panel.position.set(sx, 0.21, 0.115);
      torso.add(panel);
    }
  }

  if (kind === 'pregnant') {
    // Smooth maternity dress skirt + contoured baby bump
    const bump = new THREE.Mesh(new THREE.SphereGeometry(0.165, 14, 12), shirtMat);
    bump.scale.set(1.02, 0.94, 0.98);
    bump.position.set(0, 0.09, 0.095);
    bump.castShadow = true;
    torso.add(bump);

    const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.23, 0.24, 14), shirtMat);
    tunic.scale.set(1.12, 1.0, 0.9);
    tunic.position.set(0, -0.05, 0.02);
    torso.add(tunic);
  }

  if (kind === 'officer') {
    // High-vis vest + reflective silver bands
    const vest = new THREE.Mesh(
      new THREE.CylinderGeometry(0.205, 0.168, 0.36, 14),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.42 })
    );
    vest.scale.set(1.13, 1.0, 0.72);
    vest.position.y = 0.21;
    torso.add(vest);
    for (const ry of [0.12, 0.25]) {
      const stripe = new THREE.Mesh(
        new THREE.CylinderGeometry(0.208, 0.18, 0.036, 14),
        metalMat
      );
      stripe.scale.set(1.14, 1.0, 0.73);
      stripe.position.y = ry;
      torso.add(stripe);
    }
  } else if (kind === 'reguler' || kind === 'tunanetra' || kind === 'blind' || kind === 'student' || kind === 'child') {
    const packColor = kind === 'tunanetra' || kind === 'blind' ? 0x0284c7 : kind === 'child' ? 0xec4899 : 0x1d4ed8;
    const packMat = new THREE.MeshStandardMaterial({ color: packColor, roughness: 0.72 });
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.27, 0.34, 0.13), packMat);
    pack.position.set(0, 0.23, -0.175);
    pack.castShadow = true;
    torso.add(pack);
    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.14, 0.04), accentMat);
    pocket.position.set(0, 0.14, -0.245);
    torso.add(pocket);
  }

  // Articulated Arms (upper arm + elbow + forearm + hand)
  const buildArm = (sideX: number): { armGrp: THREE.Group; forearmGrp: THREE.Group } => {
    const armGrp = new THREE.Group();
    armGrp.position.set(sideX, 0.4, 0);

    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), shirtMat);
    armGrp.add(shoulder);

    const sleeveMat = kind === 'officer' || kind === 'elderly' || kind === 'adult_male' ? shirtMat : shirtMat;
    const upperArm = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 10), sleeveMat);
    upperArm.position.y = -0.12;
    upperArm.castShadow = true;
    armGrp.add(upperArm);

    const forearmGrp = new THREE.Group();
    forearmGrp.position.y = -0.24;
    const elbow = new THREE.Mesh(new THREE.SphereGeometry(0.043, 8, 8), skinMat);
    forearmGrp.add(elbow);

    const forearmMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.035, 0.23, 10), skinMat);
    forearmMesh.position.y = -0.115;
    forearmMesh.castShadow = true;
    forearmGrp.add(forearmMesh);

    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.04, 10, 8), skinMat);
    hand.position.y = -0.245;
    forearmGrp.add(hand);

    armGrp.add(forearmGrp);
    return { armGrp, forearmGrp };
  };

  const { armGrp: leftArm, forearmGrp: leftForearm } = buildArm(-0.26);
  const { armGrp: rightArm, forearmGrp: rightForearm } = buildArm(0.26);
  upperBody.add(leftArm, rightArm);

  // Briefcase / Handbag accessories for Adult pedestrians
  if (kind === 'adult_male') {
    const briefcase = new THREE.Mesh(
      new THREE.BoxGeometry(0.08, 0.26, 0.34),
      new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.55 })
    );
    briefcase.position.set(0.04, -0.34, 0.02);
    rightForearm.add(briefcase);
  } else if (kind === 'adult_female') {
    const tote = new THREE.Mesh(
      new THREE.BoxGeometry(0.09, 0.24, 0.26),
      new THREE.MeshStandardMaterial({ color: 0x9f1239, roughness: 0.58 })
    );
    tote.position.set(-0.04, -0.26, 0.02);
    leftForearm.add(tote);
  }

  // Head anchored on upperBody (y=0.62 above waist = 1.50 total height)
  const head = buildDetailedHead(upperBody, 0.62, 0);

  let cane: THREE.Object3D | undefined;
  if (kind === 'tunanetra' || kind === 'blind') {
    // White cane with black ergonomic handle & glowing red tip attached to rightForearm hand
    const caneGrp = new THREE.Group();
    caneGrp.position.set(0, -0.24, 0.03);
    const caneTilt = new THREE.Group();
    caneTilt.rotation.x = -0.88;
    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.018, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.6 })
    );
    grip.position.set(0, -0.05, 0);
    caneTilt.add(grip);
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 0.92, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.28 })
    );
    shaft.position.set(0, -0.58, 0);
    caneTilt.add(shaft);
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0x7f1d1d })
    );
    tip.position.set(0, -1.12, 0);
    caneTilt.add(tip);
    caneGrp.add(caneTilt);
    rightForearm.add(caneGrp);
    cane = caneGrp;
  } else if (kind === 'elderly') {
    const caneMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.68 });
    const walkingStick = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.013, 0.82, 8), caneMat);
    walkingStick.position.set(0, -0.44, 0.09);
    walkingStick.rotation.x = 0.06;
    rightForearm.add(walkingStick);
    const caneHandle = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.014, 6, 10, Math.PI), caneMat);
    caneHandle.rotation.y = Math.PI / 2;
    caneHandle.position.set(0, -0.03, 0.05);
    rightForearm.add(caneHandle);
  }

  return {
    group,
    leftLeg,
    rightLeg,
    leftShin,
    rightShin,
    leftArm,
    rightArm,
    leftForearm,
    rightForearm,
    torso,
    upperBody,
    head,
    cane,
  };
}

/**
 * Composite multi-part stylized vehicle mesh (grounded bottom-center).
 */
export function buildVehicleMesh(
  kind: 'car' | 'motorcycle',
  colorHex: number,
  contactShadowTex: THREE.CanvasTexture,
  headBeamMat?: THREE.MeshBasicMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.8, roughness: 0.2 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.1, metalness: 0.68 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfef08a,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });

  if (kind === 'car') {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 4.4),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    grp.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.26, metalness: 0.45 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.54, 3.85), bodyMat);
    hull.position.y = 0.56;
    hull.castShadow = true;
    grp.add(hull);

    // Front & rear bumpers + grille
    const bumperF = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 0.16), trimMat);
    bumperF.position.set(0, 0.36, 1.9);
    grp.add(bumperF);
    const bumperB = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.18, 0.16), trimMat);
    bumperB.position.set(0, 0.36, -1.9);
    grp.add(bumperB);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 1.95), glassMat);
    cabin.position.set(0, 1.07, -0.1);
    cabin.castShadow = true;
    grp.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.09, 1.72), bodyMat);
    roof.position.set(0, 1.35, -0.12);
    grp.add(roof);

    // Side mirrors
    for (const mx of [-0.94, 0.94]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.12), bodyMat);
      mirror.position.set(mx, 0.92, 0.65);
      grp.add(mirror);
    }

    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-1.18, 1.18]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(sx, 0.32, sz);
        grp.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.24, 12), rimMat);
        rim.rotation.z = Math.PI / 2;
        rim.position.set(sx, 0.32, sz);
        grp.add(rim);
      }
    }

    for (const sx of [-0.6, 0.6]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), headMat);
      hl.position.set(sx, 0.62, 1.92);
      grp.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.14, 0.08), tailMat);
      tl.position.set(sx, 0.62, -1.92);
      grp.add(tl);
      if (headBeamMat) {
        const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 6.8), headBeamMat);
        beam.rotation.x = -Math.PI / 2;
        beam.position.set(sx * 0.85, 0.045, 5.4);
        grp.add(beam);
      }
    }
  } else {
    // Detailed Scooter / Motorcycle + Articulated Rider
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 14),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    grp.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.28, metalness: 0.42 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.38, 1.32), bodyMat);
    chassis.position.y = 0.54;
    chassis.castShadow = true;
    grp.add(chassis);

    const frontShield = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.52, 0.18), bodyMat);
    frontShield.position.set(0, 0.72, 0.48);
    frontShield.rotation.x = -0.22;
    grp.add(frontShield);

    const seatMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.45, 6, 8), trimMat);
    seatMesh.rotation.x = Math.PI / 2;
    seatMesh.position.set(0, 0.74, -0.15);
    grp.add(seatMesh);

    for (const sz of [-0.58, 0.58]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 14), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.26, sz);
      grp.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.16, 10), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(0, 0.26, sz);
      grp.add(rim);
    }

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.68, 8), rimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 0.98, 0.42);
    grp.add(handlebar);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), headMat);
    hl.position.set(0, 0.84, 0.62);
    grp.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.1, 0.06), tailMat);
    tl.position.set(0, 0.7, -0.68);
    grp.add(tl);
    if (headBeamMat) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 5.4), headBeamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(0, 0.045, 3.4);
      grp.add(beam);
    }

    const riderTorso = new THREE.Mesh(
      new THREE.CylinderGeometry(0.17, 0.14, 0.44, 10),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.78 })
    );
    riderTorso.position.set(0, 1.06, -0.08);
    riderTorso.rotation.x = 0.22;
    grp.add(riderTorso);

    for (const ax of [-0.2, 0.2]) {
      const riderArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.34, 6, 8), trimMat);
      riderArm.position.set(ax, 1.1, 0.18);
      riderArm.rotation.x = 1.05;
      grp.add(riderArm);
    }

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.22, metalness: 0.35 })
    );
    helmet.position.set(0, 1.42, 0.02);
    grp.add(helmet);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.08, 0.06), glassMat);
    visor.position.set(0, 1.41, 0.15);
    grp.add(visor);
  }

  return grp;
}

/**
 * Composite multi-part BRT Bus mesh with animated sliding doors facing platform side.
 */
export function buildBusMesh(
  corridor: 'Koridor 1' | 'Koridor 2',
  maxAniso: number,
  contactShadowTex: THREE.CanvasTexture,
  headBeamMat?: THREE.MeshBasicMaterial
): { group: THREE.Group; doorLeft: THREE.Mesh; doorRight: THREE.Mesh } {
  const grp = new THREE.Group();
  const liveryTex = createBusLiveryTexture(maxAniso, corridor);

  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 10.6),
    new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.025;
  grp.add(shadow);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.28 });
  const sideMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.4, metalness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.42 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.78, roughness: 0.22 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.72 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 9.6), bodyMat);
  hull.position.y = 0.95;
  hull.castShadow = true;
  grp.add(hull);

  // Sculpted front/rear bumpers & side mirrors
  for (const bz of [4.82, -4.82]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.64, 0.28, 0.16), trimMat);
    bumper.position.set(0, 0.44, bz);
    grp.add(bumper);
  }
  for (const mx of [-1.36, 1.36]) {
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.14), trimMat);
    mirror.position.set(mx, 2.05, 4.65);
    grp.add(mirror);
  }

  const windows = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.15, 9.2), glassMat);
  windows.position.y = 2.15;
  grp.add(windows);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.22, 9.4), whiteMat);
  roof.position.y = 2.84;
  grp.add(roof);
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 3.2), whiteMat);
  acUnit.position.set(0, 3.05, -0.5);
  grp.add(acUnit);

  for (const sx of [-1.31, 1.31]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.05), sideMat);
    panel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    panel.position.set(sx, 0.98, 0);
    grp.add(panel);
  }

  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.14,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.95), doorMat);
  doorLeft.position.set(1.32, 1.4, 0.55);
  grp.add(doorLeft);

  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.95), doorMat);
  doorRight.position.set(1.32, 1.4, -0.55);
  grp.add(doorRight);

  const destLed = new THREE.Mesh(
    new THREE.BoxGeometry(1.8, 0.28, 0.08),
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.2,
      roughness: 0.2,
    })
  );
  destLed.position.set(0, 2.66, 4.78);
  grp.add(destLed);

  const busHeadMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfef08a,
    emissiveIntensity: 1.8,
    roughness: 0.15,
  });
  const busTailMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xef4444,
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });
  for (const lx of [-0.92, 0.92]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), busHeadMat);
    hl.position.set(lx, 0.62, 4.8);
    grp.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.18, 0.08), busTailMat);
    tl.position.set(lx, 0.72, -4.8);
    grp.add(tl);
    if (headBeamMat) {
      const beam = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 9.5), headBeamMat);
      beam.rotation.x = -Math.PI / 2;
      beam.position.set(lx * 0.75, 0.045, 9.6);
      grp.add(beam);
    }
  }

  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-3.2, 0.2, 3.2]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.42, sz);
      grp.add(wheel);
      const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.3, 12), rimMat);
      rim.rotation.z = Math.PI / 2;
      rim.position.set(sx, 0.42, sz);
      grp.add(rim);
    }
  }

  return { group: grp, doorLeft, doorRight };
}

/**
 * Build the complete Kawasan Sekolah X 3D World matching the exact Masterplan 2D layout.
 */
export function buildSekolahXWorld(maxAniso: number): WorldHandles {
  const worldGroup = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const contactShadowTex = track(createContactShadowTexture());
  const asphaltTex = track(createAsphaltTexture(maxAniso));
  const concretePavingTex = track(createConcretePavingTexture(maxAniso, 4, 52));
  const solarPavingTex = track(createSolarPavingTexture(maxAniso, 1, 3));
  const solarPanelTex = track(createSolarPavingTexture(maxAniso, 2, 2));
  const tactileTex = track(createTactileGuidingTexture(maxAniso, 1, 64));
  const tactileShortTex = track(createTactileGuidingTexture(maxAniso, 1, 4));
  const tactileDotsTex = track(createTactileDotsTexture(maxAniso, 1, 1));
  const smartTactilePillarTex = track(createSmartTactilePillarTexture(maxAniso));
  const gratingTex = track(createSteelGratingTexture(maxAniso, 1, 76));
  const schoolSignTex = track(createSchoolGateSignTexture(maxAniso));
  const halteSignTex = track(createHalteSignTexture(maxAniso, 'HALTE SEKOLAH X'));
  const psdSignTex = track(createPsdSignTexture(maxAniso));
  const helpCenterTex = track(createHelpCenterSignTexture(maxAniso));
  const empathyPosterTex = track(createEmpathyPosterTexture(maxAniso));
  const litterSignTex = track(createLitterSignTexture(maxAniso));
  const warningSignTex = track(createWarningSignTexture(maxAniso));
  const speedSignTex = track(createSpeedSignTexture(maxAniso));
  const roofTileTex = track(createTerracottaRoofTexture(maxAniso));
  const schoolFacadeTex = track(createBuildingFacadeTexture(maxAniso, 'school'));
  const schoolFacade3FTex = track(createBuildingFacadeTexture(maxAniso, 'school_3f'));
  const schoolCourtTex = track(createSchoolCourtTexture(maxAniso));
  const rukoFacadeTex = track(createBuildingFacadeTexture(maxAniso, 'ruko'));
  const officeFacadeTex = track(createBuildingFacadeTexture(maxAniso, 'office'));
  const resFacadeTex = track(createBuildingFacadeTexture(maxAniso, 'residential'));
  const rvmScreenTex = track(createRvmScreenTexture(maxAniso));
  const pelicanRedTex = track(createPelicanSignalTexture(maxAniso, 'red'));
  const pelicanGreenTex = track(createPelicanSignalTexture(maxAniso, 'green'));
  const wheelchairZoneTex = track(createWheelchairZoneTexture(maxAniso));
  const headlightBeamTex = track(createHeadlightBeamTexture());

  const vehicleHeadBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      map: headlightBeamTex,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );

  // Shared materials
  const grassMat = track(new THREE.MeshStandardMaterial({ color: 0x5c9648, roughness: 0.92 }));
  const concreteSideMat = track(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 }));
  const concreteMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: concretePavingTex,
      roughness: 0.86,
      metalness: 0.04,
    })
  );
  const curbMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.8 }));
  const asphaltMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: asphaltTex,
      roughness: 0.86,
      metalness: 0.05,
    })
  );
  const solarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: solarPavingTex,
      roughness: 0.32,
      metalness: 0.45,
    })
  );
  const solarRoofMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: solarPanelTex,
      roughness: 0.3,
      metalness: 0.45,
    })
  );
  const tactileGuideMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tactileTex,
      roughness: 0.52,
      emissive: 0xfacc15,
      emissiveIntensity: 0.16,
    })
  );
  const tactileBranchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tactileShortTex,
      roughness: 0.52,
      emissive: 0xfacc15,
      emissiveIntensity: 0.16,
    })
  );
  const tactileDotsMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tactileDotsTex,
      roughness: 0.52,
      emissive: 0xfacc15,
      emissiveIntensity: 0.2,
    })
  );
  const smartTactileLedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfbbf24,
      emissiveIntensity: 0.95,
      roughness: 0.18,
      metalness: 0.08,
    })
  );
  const smartTactilePillarMat = track(
    new THREE.MeshStandardMaterial({
      map: smartTactilePillarTex,
      emissiveMap: smartTactilePillarTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.5,
      roughness: 0.25,
      metalness: 0.12,
    })
  );
  const pillarStainlessMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdbe4ee,
      metalness: 0.85,
      roughness: 0.22,
    })
  );
  const pillarBodyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.45,
      roughness: 0.4,
    })
  );
  const gratingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: gratingTex,
      roughness: 0.35,
      metalness: 0.78,
    })
  );
  const streetLightLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfde047,
      emissiveIntensity: 0.2,
      roughness: 0.2,
    })
  );

  const piezoTiles: PiezoTileVisual[] = [];
  const streetLamps: StreetLampVisual[] = [];
  const smartTactileNodes: SmartTactileNode[] = [];
  const pendingSmartTactileBars: Array<{
    parent: THREE.Object3D;
    localPos: THREE.Vector3;
    yaw: number;
    len: number;
  }> = [];
  const pendingSmartTactileNodes: Array<{
    parent: THREE.Object3D;
    localPos: THREE.Vector3;
    localDir: THREE.Vector3;
    tileLen: number;
    tileWidth: number;
    chainId: string;
    seqIndex: number;
    zoneLabel: 'crosswalk' | 'halte' | 'sidewalk';
  }> = [];

  const registerSmartTactileStrip = (
    parent: THREE.Object3D,
    ax: number,
    az: number,
    bx: number,
    bz: number,
    width: number,
    yPos: number,
    mat: THREE.Material,
    chainId: string,
    zoneLabel: 'crosswalk' | 'halte' | 'sidewalk' = 'sidewalk',
    registerNodes = true
  ) => {
    const dx = bx - ax;
    const dz = bz - az;
    const len = Math.hypot(dx, dz);
    if (len < 0.25) return;
    const yaw = Math.atan2(dx, dz);
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.02, len)), mat);
    mesh.position.set((ax + bx) / 2, yPos, (az + bz) / 2);
    mesh.rotation.y = yaw;
    parent.add(mesh);

    const dirX = dx / len;
    const dirZ = dz / len;
    const rightX = dirZ;
    const rightZ = -dirX;
    const railOffset = Math.max(0.18, width * 0.5 - 0.045);

    const segStep = 1.4;
    const count = Math.max(1, Math.round(len / segStep));
    const stepLen = len / count;
    const barLen = Math.max(0.22, stepLen - 0.18);
    const barY = yPos + 0.011;

    for (let i = 0; i < count; i++) {
      const dist = (i + 0.5) * stepLen;
      const cx = ax + dirX * dist;
      const cz = az + dirZ * dist;
      for (const sideSign of [-1, 1] as const) {
        pendingSmartTactileBars.push({
          parent,
          localPos: new THREE.Vector3(cx + rightX * railOffset * sideSign, barY, cz + rightZ * railOffset * sideSign),
          yaw,
          len: barLen,
        });
      }
      if (registerNodes && Math.abs(cx) < 260 && Math.abs(cz) < 260) {
        pendingSmartTactileNodes.push({
          parent,
          localPos: new THREE.Vector3(cx, yPos + 0.01, cz),
          localDir: new THREE.Vector3(dirX, 0, dirZ),
          tileLen: stepLen,
          tileWidth: width,
          chainId,
          seqIndex: i,
          zoneLabel,
        });
      }
    }
  };

  const buildSmartTactilePillar = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const pGrp = new THREE.Group();
    pGrp.position.set(x, y, z);
    pGrp.rotation.y = rotY;

    // 1. Brushed stainless steel plinth base collar
    const plinth = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.09, 0.3)), pillarStainlessMat);
    plinth.position.y = 0.045;
    plinth.castShadow = true;
    plinth.receiveShadow = true;
    pGrp.add(plinth);

    // 2. Outer brushed stainless frame rails
    for (const sx of [-0.33, 0.33]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.055, 2.02, 0.21)), pillarStainlessMat);
      rail.position.set(sx, 1.05, 0);
      rail.castShadow = true;
      pGrp.add(rail);
    }

    // 3. Top brushed metallic bevel cap + warm-gold LED accent strip
    const cap = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.075, 0.23)), pillarStainlessMat);
    cap.position.y = 2.06;
    cap.castShadow = true;
    pGrp.add(cap);

    const topLed = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.04, 0.24)), smartTactileLedMat);
    topLed.position.y = 1.99;
    pGrp.add(topLed);

    // 4. Dark anodized cabinet housing
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 1.9, 0.16)), pillarBodyMat);
    housing.position.y = 1.02;
    housing.castShadow = true;
    pGrp.add(housing);

    // 5. Front & back illuminated "Jalur Pemandu Cerdas" display faces
    for (const fSign of [-1, 1] as const) {
      const face = new THREE.Mesh(track(new THREE.PlaneGeometry(0.58, 1.74)), smartTactilePillarMat);
      face.position.set(0, 1.02, fSign * 0.085);
      if (fSign < 0) face.rotation.y = Math.PI;
      pGrp.add(face);
    }

    parent.add(pGrp);
  };

  const lampHaloGeo = track(new THREE.SphereGeometry(0.72, 12, 10));
  const registerPiezoTile = (
    parent: THREE.Object3D,
    width: number,
    len: number,
    lx: number,
    ly: number,
    lz: number
  ) => {
    const tileMat = track(solarMat.clone());
    tileMat.emissive = new THREE.Color(0x0ea5e9);
    tileMat.emissiveMap = solarPavingTex;
    tileMat.emissiveIntensity = 0;

    const pvCluster = new THREE.Mesh(track(new THREE.PlaneGeometry(width, len)), tileMat);
    pvCluster.rotation.x = -Math.PI / 2;
    pvCluster.position.set(lx, ly, lz);
    pvCluster.receiveShadow = true;
    parent.add(pvCluster);

    const highlightMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const highlightPlane = new THREE.Mesh(
      track(new THREE.PlaneGeometry(width + 0.16, len + 0.16)),
      highlightMat
    );
    highlightPlane.rotation.x = -Math.PI / 2;
    highlightPlane.position.set(lx, ly + 0.005, lz);
    highlightPlane.visible = false;
    parent.add(highlightPlane);

    piezoTiles.push({
      mesh: pvCluster,
      tileMat,
      highlightMesh: highlightPlane,
      highlightMat,
      halfW: width / 2,
      halfL: len / 2,
      worldPos: new THREE.Vector3(),
      worldRight: new THREE.Vector3(1, 0, 0),
      worldForward: new THREE.Vector3(0, 0, 1),
      nearestLampIndex: -1,
      cooldown: 0,
      glow: 0,
    });
  };

  // 1. Extended Ground Plane (seamless edge-to-edge horizon)
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(1200, 1200)), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Diagonal Main Avenue Container (Jalan Pendidikan I) - continuous edge-to-edge [-480, +480]
  // Local +X = u (SW->NE), Local +Z = s (NW->SE)
  const jalanGroup = new THREE.Group();
  jalanGroup.rotation.y = Math.PI / 4;
  worldGroup.add(jalanGroup);

  const roadLength = ROAD_VISUAL_HALF_LEN * 2 + 40;
  // Roadbed asphalt (y = 0.03) spanning full widened cross-section u in [-7.6, +17.6] edge-to-edge
  const roadMesh = new THREE.Mesh(
    track(new THREE.PlaneGeometry(ROAD_HALF_WIDTH + WIDEN_NE_INNER_U, roadLength)),
    asphaltMat
  );
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.set((WIDEN_NE_INNER_U - ROAD_HALF_WIDTH) / 2, 0.03, 0);
  roadMesh.receiveShadow = true;
  jalanGroup.add(roadMesh);

  const buildQuadTopGeo = (
    ax0: number,
    ax1: number,
    az: number,
    bx0: number,
    bx1: number,
    bz: number,
    yTop: number,
    uvScaleX = 1,
    uvScaleZ = 1
  ): THREE.BufferGeometry => {
    const pos = new Float32Array([
      ax0, yTop, az,
      ax1, yTop, az,
      bx1, yTop, bz,
      bx0, yTop, bz,
    ]);
    const nrm = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const uvs = new Float32Array([
      ax0 / uvScaleX, az / uvScaleZ,
      ax1 / uvScaleX, az / uvScaleZ,
      bx1 / uvScaleX, bz / uvScaleZ,
      bx0 / uvScaleX, bz / uvScaleZ,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex([0, 3, 2, 0, 2, 1]);
    return track(geo);
  };

  const buildQuadSlabGeo = (
    ax0: number,
    ax1: number,
    az: number,
    bx0: number,
    bx1: number,
    bz: number,
    yBot: number,
    yTop: number
  ): THREE.BufferGeometry => {
    const p = [
      [ax0, yTop, az],
      [ax1, yTop, az],
      [bx1, yTop, bz],
      [bx0, yTop, bz],
      [ax0, yBot, az],
      [ax1, yBot, az],
      [bx1, yBot, bz],
      [bx0, yBot, bz],
    ];
    const quads: Array<[number, number, number, number]> = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
      [1, 2, 6, 5],
    ];
    const pos: number[] = [];
    const idx: number[] = [];
    quads.forEach(([a, b, c, d], qi) => {
      pos.push(...p[a], ...p[b], ...p[c], ...p[d]);
      const base = qi * 4;
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return track(geo);
  };

  // Lane dashed markings (InstancedMesh across full horizon, skipping overpass deck, intersections, zebras & side roads)
  const dashGeo = track(new THREE.PlaneGeometry(0.18, 2.8));
  const whitePaintMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }));
  const pendDashPositions: Array<{ x: number; z: number }> = [];
  const pembNorthZ = JALAN_PEMBANGUNAN_Z - 7.0;
  const pembSouthZ = JALAN_PEMBANGUNAN_Z + 7.0;
  for (const laneU of [-4.2, 4.5, 14.2]) {
    for (let s = -ROAD_VISUAL_HALF_LEN; s <= ROAD_VISUAL_HALF_LEN; s += 7.0) {
      if (laneU === 4.5 && s >= LAYANG_S_RAMP_N0 - 1.5 && s <= LAYANG_S_RAMP_S1 + 1.5) continue;
      if (Math.abs(s - ZEBRA_1_S) < 3.4 || Math.abs(s - ZEBRA_2_S) < 3.4) continue;
      const wz = (s - laneU) * Math.SQRT1_2;
      if (wz > pembNorthZ - 0.5 && wz < pembSouthZ + 0.5) continue;
      if (Math.abs(wz - 98.0) < 4.5 || Math.abs(wz - 158.0) < 4.5) continue;
      if (laneU > 9.0 && s > 47.0 && s < 73.0) continue; // Jalan Citra Bakti merge into bus lane
      pendDashPositions.push({ x: laneU, z: s });
    }
  }
  const pendDashInst = new THREE.InstancedMesh(dashGeo, whitePaintMat, pendDashPositions.length);
  const _dashDummy = new THREE.Object3D();
  pendDashPositions.forEach((dp, idx) => {
    _dashDummy.position.set(dp.x, 0.055, dp.z);
    _dashDummy.rotation.set(-Math.PI / 2, 0, 0);
    _dashDummy.scale.setScalar(1);
    _dashDummy.updateMatrix();
    pendDashInst.setMatrixAt(idx, _dashDummy.matrix);
  });
  jalanGroup.add(pendDashInst);

  // Continuous Green Grass Median with trimmed bushes at u = WIDE_MEDIAN_U (9.6) from horizon to horizon,
  // breaking cleanly only at zebras & Jalan Pembangunan!
  const medianMat = track(new THREE.MeshStandardMaterial({ color: 0x3f7d32, roughness: 0.9 }));
  const medianPembN = WIDE_MEDIAN_U + pembNorthZ * Math.SQRT2 - 1.5;
  const medianPembS = WIDE_MEDIAN_U + pembSouthZ * Math.SQRT2 + 1.2;
  const medianSegments: Array<{ sMin: number; sMax: number }> = [
    { sMin: -roadLength / 2, sMax: ZEBRA_1_S - 2.6 },
    { sMin: ZEBRA_1_S + 2.6, sMax: ZEBRA_2_S - 2.6 },
    { sMin: ZEBRA_2_S + 2.6, sMax: medianPembN },
    { sMin: medianPembS, sMax: roadLength / 2 },
  ];
  for (const ms of medianSegments) {
    const mLen = ms.sMax - ms.sMin;
    if (mLen <= 0.5) continue;
    const mCenterS = (ms.sMin + ms.sMax) / 2;
    const medianBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(WIDE_MEDIAN_HALF_WIDTH * 2, 0.22, mLen)),
      medianMat
    );
    medianBase.position.set(WIDE_MEDIAN_U, 0.11, mCenterS);
    medianBase.receiveShadow = true;
    jalanGroup.add(medianBase);

    const medianCurb = new THREE.Mesh(
      track(new THREE.BoxGeometry(WIDE_MEDIAN_HALF_WIDTH * 2 + 0.18, 0.14, mLen)),
      curbMat
    );
    medianCurb.position.set(WIDE_MEDIAN_U, 0.07, mCenterS);
    jalanGroup.add(medianCurb);
  }

  // (Extended center median paving island at Zebra 2 is created below right after createMiteredSlabGeo)

  // Continuous double-yellow center divider at u = 0 from horizon to horizon (separating SW lanes from Jalan Layang side)
  const dividerMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 }));
  for (const [d0, d1] of [
    [-roadLength / 2, ZEBRA_1_S - 2.6],
    [ZEBRA_1_S + 2.6, ZEBRA_2_S - 2.6],
    [ZEBRA_2_S + 2.6, pembNorthZ * Math.SQRT2 - 0.8],
    [pembSouthZ * Math.SQRT2 + 0.8, roadLength / 2],
  ] as const) {
    const dLen = d1 - d0;
    if (dLen <= 1.0) continue;
    for (const dx of [-0.18, 0.18]) {
      const divLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.14, dLen)), dividerMat);
      divLine.rotation.x = -Math.PI / 2;
      divLine.position.set(dx, 0.056, (d0 + d1) / 2);
      jalanGroup.add(divLine);
    }
  }

  // Lane directional arrows on ground carriageways (matching Jalan Layang & Halte Sekolah X layout)
  const addRoadArrow = (lx: number, lz: number, rotZ: number, parent: THREE.Object3D = jalanGroup, yPos = 0.058) => {
    const grp = new THREE.Group();
    grp.position.set(lx, yPos, lz);
    grp.rotation.set(-Math.PI / 2, 0, rotZ);
    const stem = new THREE.Mesh(track(new THREE.PlaneGeometry(0.26, 1.85)), whitePaintMat);
    grp.add(stem);
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 1.3);
    headShape.lineTo(-0.5, 0.52);
    headShape.lineTo(0.5, 0.52);
    headShape.closePath();
    const head = new THREE.Mesh(track(new THREE.ShapeGeometry(headShape)), whitePaintMat);
    grp.add(head);
    parent.add(grp);
  };
  // SW 2-lane ground road arrows (Right side of road, toward camera / NW direction, rotZ = 0)
  addRoadArrow(-5.8, 12.5, 0);
  addRoadArrow(-2.7, 12.5, 0);
  addRoadArrow(-5.8, 52.0, 0);
  addRoadArrow(-2.7, 52.0, 0);
  addRoadArrow(-4.2, 112.0, 0);
  // Jalan Layang approach lanes (center-right, toward camera / NW direction, rotZ = 0)
  addRoadArrow(2.7, 13.5, 0);
  addRoadArrow(6.3, 13.5, 0);
  // NE ground Halte lanes (Left of green median, forward / SE direction, rotZ = Math.PI)
  addRoadArrow(12.4, 15.5, Math.PI);
  addRoadArrow(15.8, 15.5, Math.PI);
  addRoadArrow(12.4, 46.0, Math.PI);
  addRoadArrow(15.8, 46.0, Math.PI);
  addRoadArrow(14.2, 114.0, Math.PI);

  // Median ornamental shrubs along the entire u = 9.6 green grass median
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.62, 1));
  const shrubMat = track(new THREE.MeshStandardMaterial({ color: 0x2e6f29, roughness: 0.88 }));
  const shrubSList: number[] = [];
  for (let s = -11.0; s >= -440; s -= 6.5) {
    shrubSList.push(s);
  }
  for (let s = 1.5; s <= 440; s += 6.5) {
    if (Math.abs(s - ZEBRA_2_S) < 3.4) continue;
    if (s >= medianPembN - 2.0 && s <= medianPembS + 2.0) continue;
    shrubSList.push(s);
  }
  const medianShrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSList.length);
  shrubSList.forEach((s, idx) => {
    _dashDummy.position.set(WIDE_MEDIAN_U, 0.58, s);
    _dashDummy.rotation.set(0, 0, 0);
    _dashDummy.scale.set(0.95, 0.75, 1.15);
    _dashDummy.updateMatrix();
    medianShrubInst.setMatrixAt(idx, _dashDummy.matrix);
  });
  medianShrubInst.castShadow = true;
  jalanGroup.add(medianShrubInst);

  // Helper to build mitered non-overlapping sidewalk quads/slabs with exact world-scale UVs
  const createMiteredTopGeo = (
    xMin: number,
    xMax: number,
    zMinA: number,
    zMinB: number,
    zMaxA: number,
    zMaxB: number,
    yTop: number,
    uvScaleX: number,
    uvScaleZ: number
  ): THREE.BufferGeometry => {
    const positions = new Float32Array([
      xMin, yTop, zMinA,
      xMax, yTop, zMinB,
      xMax, yTop, zMaxB,
      xMin, yTop, zMaxA,
    ]);
    const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const uvs = new Float32Array([
      xMin / uvScaleX, zMinA / uvScaleZ,
      xMax / uvScaleX, zMinB / uvScaleZ,
      xMax / uvScaleX, zMaxB / uvScaleZ,
      xMin / uvScaleX, zMaxA / uvScaleZ,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex([0, 3, 2, 0, 2, 1]);
    return track(geo);
  };

  const createMiteredSlabGeo = (
    xMin: number,
    xMax: number,
    zMinA: number,
    zMinB: number,
    zMaxA: number,
    zMaxB: number,
    yBottom: number,
    yTop: number
  ): THREE.BufferGeometry => {
    const p = [
      [xMin, yTop, zMinA],
      [xMax, yTop, zMinB],
      [xMax, yTop, zMaxB],
      [xMin, yTop, zMaxA],
      [xMin, yBottom, zMinA],
      [xMax, yBottom, zMinB],
      [xMax, yBottom, zMaxB],
      [xMin, yBottom, zMaxA],
    ];
    const quads: Array<[number, number, number, number]> = [
      [0, 3, 2, 1],
      [4, 5, 6, 7],
      [0, 1, 5, 4],
      [2, 3, 7, 6],
      [3, 0, 4, 7],
      [1, 2, 6, 5],
    ];
    const pos: number[] = [];
    const idx: number[] = [];
    quads.forEach(([a, b, c, d], qi) => {
      pos.push(...p[a], ...p[b], ...p[c], ...p[d]);
      const base = qi * 4;
      idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    return track(geo);
  };

  // Extended concrete paving median island under Jalan Layang at Zebra Cross 2 (s = 68.5 ± 2.6),
  // bridging the entire middle gap from double-yellow line (u = -0.35) to right ground lane curb (u = 10.69)
  const medPaveSMin = ZEBRA_2_S - 2.6;
  const medPaveSMax = ZEBRA_2_S + 2.6;
  const medPaveUMin = -0.35;
  const medPaveUMax = WIDE_MEDIAN_U + WIDE_MEDIAN_HALF_WIDTH + 0.09;
  const medPaveSlab = new THREE.Mesh(
    createMiteredSlabGeo(medPaveUMin, medPaveUMax, medPaveSMin, medPaveSMin, medPaveSMax, medPaveSMax, 0, 0.18),
    concreteSideMat
  );
  medPaveSlab.receiveShadow = true;
  jalanGroup.add(medPaveSlab);

  const medPaveTop = new THREE.Mesh(
    createMiteredTopGeo(medPaveUMin, medPaveUMax, medPaveSMin, medPaveSMin, medPaveSMax, medPaveSMax, 0.184, 1.72, 2.2),
    concreteMat
  );
  medPaveTop.receiveShadow = true;
  jalanGroup.add(medPaveTop);

  // Mitered strip helper (keeps uniform grating UV density along arbitrary mitered ends)
  const createMiteredStripGeo = (
    xMin: number,
    xMax: number,
    zMinA: number,
    zMinB: number,
    zMaxA: number,
    zMaxB: number,
    yTop: number,
    tileLen = 100.0
  ): THREE.BufferGeometry => {
    const positions = new Float32Array([
      xMin, yTop, zMinA,
      xMax, yTop, zMinB,
      xMax, yTop, zMaxB,
      xMin, yTop, zMaxA,
    ]);
    const normals = new Float32Array([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0]);
    const uvs = new Float32Array([
      0, zMinA / tileLen,
      1, zMinB / tileLen,
      1, zMaxB / tileLen,
      0, zMaxA / tileLen,
    ]);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex([0, 3, 2, 0, 2, 1]);
    return track(geo);
  };

  // Utility to split an axis interval by side-road driveway openings
  const splitIntervalByCuts = (
    minVal: number,
    maxVal: number,
    cuts: Array<[number, number]>
  ): Array<[number, number]> => {
    let segs: Array<[number, number]> = [[minVal, maxVal]];
    for (const [cMin, cMax] of cuts) {
      const next: Array<[number, number]> = [];
      for (const [s0, s1] of segs) {
        if (cMax <= s0 || cMin >= s1) {
          next.push([s0, s1]);
        } else {
          if (cMin > s0 + 0.25) next.push([s0, cMin]);
          if (cMax < s1 - 0.25) next.push([cMax, s1]);
        }
      }
      segs = next;
    }
    return segs;
  };

  // Mitered cut specification for angled & perpendicular side-street openings
  type MiterCutSpec = {
    lowAt: (lat: number) => number;
    highAt: (lat: number) => number;
  };
  type MiterRegion = { minA: number; minB: number; maxA: number; maxB: number };

  const flatMiterCut = (c0: number, c1: number): MiterCutSpec => ({
    lowAt: () => c0,
    highAt: () => c1,
  });

  const isInsideMiterCuts = (
    posLong: number,
    posLat: number,
    cuts: MiterCutSpec[],
    pad = 0
  ): boolean => cuts.some((c) => posLong > c.lowAt(posLat) - pad && posLong < c.highAt(posLat) + pad);

  const splitRegionsByMiterCuts = (
    regions: MiterRegion[],
    latMin: number,
    latMax: number,
    cuts: MiterCutSpec[]
  ): MiterRegion[] => {
    let result = [...regions];
    for (const cut of cuts) {
      const next: MiterRegion[] = [];
      for (const reg of result) {
        const cLowA = cut.lowAt(latMin);
        const cLowB = cut.lowAt(latMax);
        const cHighA = cut.highAt(latMin);
        const cHighB = cut.highAt(latMax);
        const regMin = Math.min(reg.minA, reg.minB);
        const regMax = Math.max(reg.maxA, reg.maxB);
        const cutMin = Math.min(cLowA, cLowB);
        const cutMax = Math.max(cHighA, cHighB);
        if (cutMax <= regMin + 0.1 || cutMin >= regMax - 0.1) {
          next.push(reg);
          continue;
        }
        if (Math.min(cLowA - reg.minA, cLowB - reg.minB) > 0.25) {
          next.push({ minA: reg.minA, minB: reg.minB, maxA: cLowA, maxB: cLowB });
        }
        if (Math.min(reg.maxA - cHighA, reg.maxB - cHighB) > 0.25) {
          next.push({ minA: cHighA, minB: cHighB, maxA: reg.maxA, maxB: reg.maxB });
        }
      }
      result = next;
    }
    return result;
  };

  const addWarningPadTo = (parent: THREE.Object3D, x: number, z: number, yCenter = 0.192) => {
    const ledRim = new THREE.Mesh(track(new THREE.BoxGeometry(0.77, 0.016, 0.77)), smartTactileLedMat);
    ledRim.position.set(x, yCenter - 0.002, z);
    parent.add(ledRim);
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.024, 0.72)), tactileDotsMat);
    pad.position.set(x, yCenter, z);
    parent.add(pad);
  };
  const addWarningPad = (u: number, s: number, yCenter = 0.192) => {
    addWarningPadTo(jalanGroup, u, s, yCenter);
  };

  // Exact miter formulas where Jalan Pendidikan meets Jalan Pembangunan & Jalan Citra Bakti
  const pembWestNorthCurbZ = 55.72;
  const sBeforePembangunan = (u: number) => u + pembNorthZ * Math.SQRT2;
  const sBeforePembWest = (u: number) => u + pembWestNorthCurbZ * Math.SQRT2;
  const sAfterPembangunan = (u: number) => u + pembSouthZ * Math.SQRT2;

  const cosCitra = Math.cos(CITRA_GROUP_ROT_Y);
  const sinCitra = Math.sin(CITRA_GROUP_ROT_Y);
  const tanCitra = Math.tan(CITRA_GROUP_ROT_Y);
  const citraJoinU = WIDEN_NE_INNER_U;
  const sCitraAtU = (u: number, lx: number) =>
    CITRA_JUNCTION_S +
    (citraJoinU - u) * ((1 + tanCitra) / (1 - tanCitra)) +
    lx * (Math.SQRT2 / (cosCitra * (1 - tanCitra)));

  const halfRoadLen = roadLength / 2;
  const pembNorthGuideZ = JALAN_PEMBANGUNAN_Z - 9.3;
  const pembSouthGuideZ = JALAN_PEMBANGUNAN_Z + 9.3;

  // Exact mitered asphalt-edge driveway cuts along Jalan Pendidikan sidewalks (eliminating all triangular grass gaps)
  const horizPendCut = (zCenter: number, hw: number): MiterCutSpec => ({
    lowAt: (u: number) => u + (zCenter - hw) * Math.SQRT2,
    highAt: (u: number) => u + (zCenter + hw) * Math.SQRT2,
  });

  const pendMiterCuts: Record<'ne' | 'sw', MiterCutSpec[]> = {
    sw: [
      flatMiterCut(-91.4, -84.6), // sec_nw_cross (s = -88 ± 3.4)
      flatMiterCut(-25.4, -18.6), // sec_sw_cross (s = -22 ± 3.4)
      horizPendCut(98.0, 3.6),    // sec_south_ew_1_w (z = 98 ± 3.6)
      horizPendCut(158.0, 3.6),   // sec_south_ew_2_w (z = 158 ± 3.6)
    ],
    ne: [
      horizPendCut(-56.0, 3.4),   // sec_north_wedge (z = -56 ± 3.4)
      horizPendCut(98.0, 3.6),    // sec_south_ew_1_e (z = 98 ± 3.6)
      horizPendCut(158.0, 3.6),   // sec_south_ew_2_e (z = 158 ± 3.6)
    ],
  };

  // 3. Smart Sidewalks (Trotoar Cerdas) attached to Jalan Pendidikan local group (continuous NE [17.6, 24.5] & SW [-14.5, -7.6] edge-to-edge)
  for (const side of [-1, 1] as const) {
    const sideKey = side === 1 ? 'ne' : 'sw';
    const mCuts = pendMiterCuts[sideKey];

    if (side === 1) {
      const uWideMin = WIDEN_NE_INNER_U;
      const uWideMax = WIDEN_NE_OUTER_U;
      const neBaseRegions: MiterRegion[] = [
        {
          minA: -halfRoadLen,
          minB: -halfRoadLen,
          maxA: sCitraAtU(uWideMin, -7.0),
          maxB: sCitraAtU(uWideMax, -7.0),
        },
        {
          minA: sCitraAtU(uWideMin, 7.0),
          minB: sCitraAtU(uWideMax, 7.0),
          maxA: sBeforePembangunan(uWideMin),
          maxB: sBeforePembangunan(uWideMax),
        },
        {
          minA: sAfterPembangunan(uWideMin),
          minB: sAfterPembangunan(uWideMax),
          maxA: halfRoadLen,
          maxB: halfRoadLen,
        },
      ];

      const neWideMiterSegs = splitRegionsByMiterCuts(neBaseRegions, uWideMin, uWideMax, mCuts);

      for (const seg of neWideMiterSegs) {
        const slab = new THREE.Mesh(
          createMiteredSlabGeo(uWideMin, uWideMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0, 0.18),
          concreteSideMat
        );
        slab.receiveShadow = true;
        jalanGroup.add(slab);
        const top = new THREE.Mesh(
          createMiteredTopGeo(uWideMin, uWideMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0.184, 1.72, 2.2),
          concreteMat
        );
        top.receiveShadow = true;
        jalanGroup.add(top);
      }

      // Solar PV clusters on continuous NE sidewalk (u = 20.65)
      for (const sc of [
        { s: -42.0, len: 5.5, u: 20.65 },
        { s: -28.0, len: 5.5, u: 20.65 },
        { s: ZEBRA_1_S, len: 5.5, u: 20.65 },
        { s: HALTE_NE_S, len: 9.0, u: 20.65 },
        { s: RVM_S, len: 5.5, u: 20.65 },
        { s: 25.0, len: 5.5, u: 20.65 },
        { s: 34.0, len: 5.5, u: 20.65 },
        { s: 80.5, len: 4.0, u: 20.65 },
        { s: 125.0, len: 5.0, u: 20.65 },
        { s: 138.0, len: 5.5, u: 20.65 },
      ]) {
        const s0 = sc.s - sc.len / 2;
        const s1 = sc.s + sc.len / 2;
        const wzMin = (s0 - sc.u) * Math.SQRT1_2;
        const wzMax = (s1 - sc.u) * Math.SQRT1_2;
        if (wzMax > pembNorthZ - 0.5 && wzMin < pembSouthZ + 0.5) continue;
        if (s1 > sCitraAtU(sc.u, -8.5) && s0 < sCitraAtU(sc.u, 8.5)) continue;
        if (mCuts.some((c) => s1 > c.lowAt(sc.u) - 1.5 && s0 < c.highAt(sc.u) + 1.5)) continue;
        registerPiezoTile(jalanGroup, 2.05, sc.len, sc.u, 0.189, sc.s);
      }

      // NE Smart Tactile Guiding Block with LED rails continuously along u = 19.15 (split at Citra Bakti, Pembangunan & cuts)
      const guideWideU = NE_TACTILE_WIDE_U; // 19.15
      const citraWestCornerS = sCitraAtU(guideWideU, -9.2);
      const citraEastCornerS = sCitraAtU(guideWideU, 9.2);
      const pembNorthCornerWideS = guideWideU + pembNorthGuideZ * Math.SQRT2;
      const pembSouthCornerWideS = guideWideU + pembSouthGuideZ * Math.SQRT2;
      const neGuideCuts: Array<[number, number]> = mCuts.map((c) => [c.lowAt(guideWideU) - 0.5, c.highAt(guideWideU) + 0.5]);
      const neGuideSpans = [
        { min: -halfRoadLen, max: citraWestCornerS, padStart: false, padEnd: true },
        { min: citraEastCornerS, max: pembNorthCornerWideS, padStart: true, padEnd: true },
        { min: pembSouthCornerWideS, max: halfRoadLen, padStart: true, padEnd: false },
      ];
      neGuideSpans.forEach((span, sIdx) => {
        const pieces = splitIntervalByCuts(span.min, span.max, neGuideCuts);
        pieces.forEach(([gsMin, gsMax], idx) => {
          const gLen = gsMax - gsMin;
          if (gLen <= 0.6) return;
          registerSmartTactileStrip(
            jalanGroup,
            guideWideU,
            gsMin,
            guideWideU,
            gsMax,
            0.62,
            0.19,
            tactileGuideMat,
            `pend_ne_${sIdx}_${idx}`,
            'sidewalk',
            true
          );
          if (idx > 0 || span.padStart) addWarningPad(guideWideU, gsMin, 0.192);
          if (idx < pieces.length - 1 || span.padEnd) addWarningPad(guideWideU, gsMax, 0.192);
        });
      });

      // NE Steel Grating continuously along u = 17.64..18.26 (mitered at intersections & side streets)
      const grateUMin = WIDEN_NE_INNER_U + 0.04;
      const grateUMax = WIDEN_NE_INNER_U + 0.66;
      const neGrateRegions: MiterRegion[] = [
        {
          minA: -halfRoadLen,
          minB: -halfRoadLen,
          maxA: sCitraAtU(grateUMin, -7.05),
          maxB: sCitraAtU(grateUMax, -7.05),
        },
        {
          minA: sCitraAtU(grateUMin, 7.05),
          minB: sCitraAtU(grateUMax, 7.05),
          maxA: sBeforePembangunan(grateUMin),
          maxB: sBeforePembangunan(grateUMax),
        },
        {
          minA: sAfterPembangunan(grateUMin),
          minB: sAfterPembangunan(grateUMax),
          maxA: halfRoadLen,
          maxB: halfRoadLen,
        },
      ];
      for (const seg of splitRegionsByMiterCuts(neGrateRegions, grateUMin, grateUMax, mCuts)) {
        const gMesh = new THREE.Mesh(
          createMiteredStripGeo(grateUMin, grateUMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0.188, 100.0),
          gratingMat
        );
        gMesh.receiveShadow = true;
        jalanGroup.add(gMesh);
      }
    } else {
      // SW Sidewalk: Clean standard [-14.5, -7.6] along entire corridor, cut only by Jalan Pembangunan & mitered side streets
      const uMin = -SIDEWALK_OUTER_U;
      const uMax = -SIDEWALK_INNER_U;
      const rawRegions: MiterRegion[] = [
        {
          minA: -halfRoadLen,
          minB: -halfRoadLen,
          maxA: sBeforePembWest(uMin),
          maxB: sBeforePembWest(uMax),
        },
        {
          minA: sAfterPembangunan(uMin),
          minB: sAfterPembangunan(uMax),
          maxA: halfRoadLen,
          maxB: halfRoadLen,
        },
      ];

      const swSegments = splitRegionsByMiterCuts(rawRegions, uMin, uMax, mCuts);

      for (const seg of swSegments) {
        const slab = new THREE.Mesh(
          createMiteredSlabGeo(uMin, uMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0, 0.18),
          concreteSideMat
        );
        slab.receiveShadow = true;
        jalanGroup.add(slab);
        const pavingTop = new THREE.Mesh(
          createMiteredTopGeo(uMin, uMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0.184, 1.72, 2.2),
          concreteMat
        );
        pavingTop.receiveShadow = true;
        jalanGroup.add(pavingTop);
      }

      // Solar PV clusters on SW sidewalk (-10.65)
      const solarU = -SIDEWALK_INNER_U - 3.05;
      for (const sc of [
        { s: -50.0, len: 5.5 },
        { s: -36.0, len: 5.5 },
        { s: -28.0, len: 4.5 },
        { s: -14.0, len: 5.0 },
        { s: ZEBRA_1_S, len: 5.5 },
        { s: 7.5, len: 5.5 },
        { s: RVM_S, len: 5.5 },
        { s: 28.0, len: 5.5 },
        { s: HALTE_SW_S, len: 9.0 },
        { s: 100.0, len: 5.5 },
      ]) {
        const s0 = sc.s - sc.len / 2;
        const s1 = sc.s + sc.len / 2;
        const wzMin = (s0 - solarU) * Math.SQRT1_2;
        const wzMax = (s1 - solarU) * Math.SQRT1_2;
        if (wzMax > pembNorthZ - 0.5 && wzMin < pembSouthZ + 0.5) continue;
        if (mCuts.some((c) => s1 > c.lowAt(solarU) - 1.5 && s0 < c.highAt(solarU) + 1.5)) continue;
        registerPiezoTile(jalanGroup, 2.05, sc.len, solarU, 0.189, sc.s);
      }

      // SW Smart Tactile Guiding Block (-9.15) with LED rails, extending smoothly onto the widened Zebra 2 corner landing
      const guideU = -TACTILE_GUIDE_U;
      const swGuideCuts: Array<[number, number]> = mCuts.map((c) => [c.lowAt(guideU) - 0.5, c.highAt(guideU) + 0.5]);
      const pembNorthCornerS = Math.max(guideU + pembNorthGuideZ * Math.SQRT2, ZEBRA_2_S);
      const pembSouthCornerS = guideU + pembSouthGuideZ * Math.SQRT2;
      const rawGuideSpans = [
        { min: -halfRoadLen, max: pembNorthCornerS, padStart: false, padEnd: true },
        { min: pembSouthCornerS, max: halfRoadLen, padStart: true, padEnd: false },
      ];
      rawGuideSpans.forEach((span, sIdx) => {
        const pieces = splitIntervalByCuts(span.min, span.max, swGuideCuts);
        pieces.forEach(([gsMin, gsMax], idx) => {
          const gLen = gsMax - gsMin;
          if (gLen <= 0.6) return;
          registerSmartTactileStrip(
            jalanGroup,
            guideU,
            gsMin,
            guideU,
            gsMax,
            0.62,
            0.19,
            tactileGuideMat,
            `pend_sw_${sIdx}_${idx}`,
            'sidewalk',
            true
          );
          if (idx > 0 || span.padStart) addWarningPad(guideU, gsMin, 0.192);
          if (idx < pieces.length - 1 || span.padEnd) addWarningPad(guideU, gsMax, 0.192);
        });
      });

      // SW Steel Grating (-8.26..-7.64), mitered cleanly at Jalan Pembangunan & side streets
      const swGrateUMin = -(SIDEWALK_INNER_U + 0.66);
      const swGrateUMax = -(SIDEWALK_INNER_U + 0.04);
      const swGrateRegions: MiterRegion[] = [
        {
          minA: -halfRoadLen,
          minB: -halfRoadLen,
          maxA: sBeforePembWest(swGrateUMin),
          maxB: sBeforePembWest(swGrateUMax),
        },
        {
          minA: sAfterPembangunan(swGrateUMin),
          minB: sAfterPembangunan(swGrateUMax),
          maxA: halfRoadLen,
          maxB: halfRoadLen,
        },
      ];
      for (const seg of splitRegionsByMiterCuts(swGrateRegions, swGrateUMin, swGrateUMax, mCuts)) {
        const grateMesh = new THREE.Mesh(
          createMiteredStripGeo(swGrateUMin, swGrateUMax, seg.minA, seg.minB, seg.maxA, seg.maxB, 0.188, 100.0),
          gratingMat
        );
        grateMesh.receiveShadow = true;
        jalanGroup.add(grateMesh);
      }
    }

    // Wide Rear Pedestrian Promenade Smart Tactile Branch behind Halte (NE u=22.45 at s=7.5 / SW u=-12.45 at s=44.5)
    const halteS = side === 1 ? HALTE_NE_S : HALTE_SW_S;
    const guideU = side === 1 ? NE_TACTILE_WIDE_U : -TACTILE_GUIDE_U;
    const bypassU = side === 1 ? NE_HALTE_BYPASS_U : -HALTE_BYPASS_U;
    const bypassStartS = halteS - 7.8;
    const bypassEndS = halteS + 7.8;
    registerSmartTactileStrip(
      jalanGroup,
      bypassU,
      bypassStartS,
      bypassU,
      bypassEndS,
      0.58,
      0.19,
      tactileBranchMat,
      `halte_bypass_${sideKey}`,
      'halte',
      true
    );

    // Perpendicular connectors at north/south ends of Halte connecting main path to rear bypass
    for (const [cIdx, connS] of [bypassStartS, bypassEndS].entries()) {
      registerSmartTactileStrip(
        jalanGroup,
        guideU,
        connS,
        bypassU,
        connS,
        0.58,
        0.19,
        tactileBranchMat,
        `halte_conn_${sideKey}_${cIdx}`,
        'halte',
        true
      );
      addWarningPad(guideU, connS, 0.192);
      addWarningPad(bypassU, connS, 0.192);
    }
  }

  // Smart Guiding Signage Pillars ("Jalur Pemandu Cerdas") near main bus stops & crosswalks on Jalan Pendidikan
  buildSmartTactilePillar(jalanGroup, 20.45, 0.18, -0.3, 0);
  buildSmartTactilePillar(jalanGroup, 20.45, 0.18, ZEBRA_2_S + 5.2, 0);
  buildSmartTactilePillar(jalanGroup, -10.6, 0.18, -0.3, 0);
  buildSmartTactilePillar(jalanGroup, -10.6, 0.18, HALTE_SW_S - 8.3, 0);
  buildSmartTactilePillar(jalanGroup, -10.6, 0.18, ZEBRA_2_S - 6.5, 0);

  // Connecting Smart Tactile guide path + warning pads from Sekolah X gate (u = 24.3 -> 19.15 at s = SCHOOL_GATE_S)
  registerSmartTactileStrip(
    jalanGroup,
    NE_TACTILE_WIDE_U,
    SCHOOL_GATE_S,
    24.3,
    SCHOOL_GATE_S,
    0.62,
    0.19,
    tactileBranchMat,
    'gate_threshold',
    'sidewalk',
    true
  );
  addWarningPad(NE_TACTILE_WIDE_U, SCHOOL_GATE_S, 0.192);
  addWarningPad(24.3, SCHOOL_GATE_S, 0.192);

  // Connecting Smart Tactile guide paths + warning pads to every Smart RVM along Jalan Pendidikan
  for (const [rIdx, rSpec] of RVM_ZONE_SPECS.entries()) {
    const rSide = rSpec.side === 'ne' ? 1 : -1;
    const guideRefU = Math.abs(rSpec.u) > 16.0 ? NE_TACTILE_WIDE_U : rSide * TACTILE_GUIDE_U;
    const branchSpan = Math.abs(rSpec.u - guideRefU) - 0.5;
    registerSmartTactileStrip(
      jalanGroup,
      guideRefU,
      rSpec.s,
      guideRefU + rSide * branchSpan,
      rSpec.s,
      0.58,
      0.19,
      tactileBranchMat,
      `rvm_branch_${rIdx}`,
      'sidewalk',
      true
    );
    addWarningPad(guideRefU, rSpec.s, 0.192);
    addWarningPad(rSpec.u - rSide * 0.75, rSpec.s, 0.192);
  }

  // Connecting Smart Tactile guide paths + warning pads to Zebra Crossings 1 & 2 on both sidewalks + central paved median at Zebra 2
  registerSmartTactileStrip(
    jalanGroup,
    -TACTILE_GUIDE_U,
    ZEBRA_1_S,
    -7.65,
    ZEBRA_1_S,
    0.62,
    0.19,
    tactileBranchMat,
    'z1_lead_sw',
    'crosswalk',
    true
  );
  addWarningPad(-TACTILE_GUIDE_U, ZEBRA_1_S, 0.192);
  addWarningPad(-7.85, ZEBRA_1_S, 0.192);

  registerSmartTactileStrip(
    jalanGroup,
    NE_TACTILE_WIDE_U,
    ZEBRA_1_S,
    17.65,
    ZEBRA_1_S,
    0.62,
    0.19,
    tactileBranchMat,
    'z1_lead_ne',
    'crosswalk',
    true
  );
  addWarningPad(NE_TACTILE_WIDE_U, ZEBRA_1_S, 0.192);
  addWarningPad(17.85, ZEBRA_1_S, 0.192);

  // Zebra 2 (under Jalan Layang, s = 68.5): SW lead connects directly onto the widened left sidewalk landing,
  // extended center median tactile links across u in [0.15, 10.15], and NE lead connects at s = 70.6!
  const z2SwLeadS = ZEBRA_2_S;
  registerSmartTactileStrip(
    jalanGroup,
    -TACTILE_GUIDE_U,
    z2SwLeadS,
    -7.45,
    z2SwLeadS,
    0.62,
    0.19,
    tactileBranchMat,
    'z2_lead_sw',
    'crosswalk',
    true
  );
  addWarningPad(-TACTILE_GUIDE_U, z2SwLeadS, 0.192);
  addWarningPad(-7.7, z2SwLeadS, 0.192);

  const z2NeLeadS = ZEBRA_2_S + 2.1;
  registerSmartTactileStrip(
    jalanGroup,
    NE_TACTILE_WIDE_U,
    z2NeLeadS,
    17.65,
    z2NeLeadS,
    0.62,
    0.19,
    tactileBranchMat,
    'z2_lead_ne',
    'crosswalk',
    true
  );
  addWarningPad(NE_TACTILE_WIDE_U, z2NeLeadS, 0.192);
  addWarningPad(17.85, z2NeLeadS, 0.192);

  registerSmartTactileStrip(
    jalanGroup,
    0.15,
    ZEBRA_2_S,
    10.15,
    ZEBRA_2_S,
    0.62,
    0.19,
    tactileBranchMat,
    'z2_med_tactile',
    'crosswalk',
    true
  );
  addWarningPad(0.25, ZEBRA_2_S, 0.192);
  addWarningPad(10.05, ZEBRA_2_S, 0.192);

  // 4. Zebra Crossings & Smart Pelican Crossings (reusable helper for Jalan Pendidikan, Jalan Pembangunan & Jalan Citra Bakti)
  const pelicans: Record<PelicanId, PelicanHandles> = {} as Record<PelicanId, PelicanHandles>;
  const extraPelicans: PelicanHandles[] = [];
  const registeredPelicanButtons: Array<{ id: string; pelicanId: PelicanId; pushMesh: THREE.Object3D }> = [];

  const createRoadPelican = (
    parent: THREE.Object3D,
    id: PelicanId,
    zCenter: number,
    roadHalfW: number,
    poleLatOffset: number,
    tactileLatOffset: number | null,
    withMedianGap: boolean,
    asym?: { posHalfW: number; posPoleOffset: number; posTactileOffset: number }
  ): PelicanHandles => {
    const posHalfW = asym?.posHalfW ?? roadHalfW;
    const posPoleOff = asym?.posPoleOffset ?? poleLatOffset;
    const posTactileOff = asym?.posTactileOffset ?? tactileLatOffset;

    // Zebra stripes across carriageway
    for (let lx = -(roadHalfW - 0.6); lx <= posHalfW - 0.32 + 0.01; lx += 1.15) {
      if (withMedianGap && Math.abs(lx) < 1.3) continue;
      const stripe = new THREE.Mesh(track(new THREE.PlaneGeometry(0.65, 4.0)), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(lx, 0.058, zCenter);
      parent.add(stripe);
    }

    // White stop lines strictly upstream of each carriageway
    const negLaneCenter = withMedianGap ? 4.4 : roadHalfW * 0.5;
    const negLaneW = withMedianGap ? 6.0 : roadHalfW - 0.8;
    const stopLineSW = new THREE.Mesh(track(new THREE.PlaneGeometry(negLaneW, 0.36)), whitePaintMat);
    stopLineSW.rotation.x = -Math.PI / 2;
    stopLineSW.position.set(-negLaneCenter, 0.06, zCenter - STOP_LINE_OFFSET);
    parent.add(stopLineSW);

    const posLaneCenter = withMedianGap ? 4.4 : posHalfW * 0.5;
    const posLaneW = withMedianGap ? 6.0 : posHalfW - 0.7;
    const stopLineNE = new THREE.Mesh(track(new THREE.PlaneGeometry(posLaneW, 0.36)), whitePaintMat);
    stopLineNE.rotation.x = -Math.PI / 2;
    stopLineNE.position.set(posLaneCenter, 0.06, zCenter + STOP_LINE_OFFSET);
    parent.add(stopLineNE);

    // Smart LED Road Studs (Mata Kucing Pintar) embedded on both outer edges of zebra crossing
    const roadStudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    );
    const studGeo = track(new THREE.BoxGeometry(0.18, 0.05, 0.18));
    for (const edgeS of [zCenter - 2.25, zCenter + 2.25]) {
      for (let lx = -(roadHalfW - 0.4); lx <= posHalfW - 0.35 + 0.01; lx += 1.2) {
        if (withMedianGap && Math.abs(lx) < 1.3) continue;
        const stud = new THREE.Mesh(studGeo, roadStudMat);
        stud.position.set(lx, 0.06, edgeS);
        parent.add(stud);
      }
    }

    // Smart Tactile lead-in branches from sidewalk guide line to zebra edge (with LED rails)
    if (tactileLatOffset !== null && posTactileOff !== null) {
      for (const side of [-1, 1] as const) {
        const edgeU = side === 1 ? posHalfW : roadHalfW;
        const tOff = side === 1 ? posTactileOff : tactileLatOffset;
        registerSmartTactileStrip(
          parent,
          side * tOff,
          zCenter,
          side * edgeU,
          zCenter,
          0.58,
          0.19,
          tactileBranchMat,
          `${id}_lead_${side === 1 ? 'pos' : 'neg'}`,
          'crosswalk',
          true
        );
        addWarningPadTo(parent, side * tOff, zCenter, 0.192);
        addWarningPadTo(parent, side * (edgeU + 0.3), zCenter, 0.192);
      }
    }

    // Pelican Poles & Solar Amber Beacons on both sidewalks (offset ±2.45m beside crossing so tactile strip is 100% clear!)
    const amberBeaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      })
    );
    const pedRedMat = track(
      new THREE.MeshStandardMaterial({
        map: pelicanRedTex,
        emissiveMap: pelicanRedTex,
        color: 0xffffff,
        emissive: 0xef4444,
        emissiveIntensity: 1.3,
        roughness: 0.22,
      })
    );
    const pedGreenMat = track(
      new THREE.MeshStandardMaterial({
        map: pelicanGreenTex,
        emissiveMap: pelicanGreenTex,
        color: 0xffffff,
        emissive: 0x22c55e,
        emissiveIntensity: 0.1,
        roughness: 0.22,
      })
    );
    const signEmissiveMat = track(
      new THREE.MeshStandardMaterial({
        map: warningSignTex,
        emissive: 0xfef08a,
        emissiveMap: warningSignTex,
        emissiveIntensity: 0.15,
        roughness: 0.4,
      })
    );

    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.32 }));
    const yellowBtnMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
    const btnHaloMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );

    for (const side of [-1, 1] as const) {
      const poleGrp = new THREE.Group();
      const pOff = side === 1 ? posPoleOff : poleLatOffset;
      // Offset alongside the zebra edge (never on top of the tactile cross-lead strip!)
      poleGrp.position.set(side * pOff, 0.18, zCenter - side * 2.45);
      if (side === -1) poleGrp.rotation.y = Math.PI;

      const baseCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 12)), poleMat);
      baseCollar.position.y = 0.08;
      poleGrp.add(baseCollar);

      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.095, 4.1, 12)), poleMat);
      mast.position.y = 2.05;
      mast.castShadow = true;
      poleGrp.add(mast);

      // Solar panel on top with support bracket
      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.05, 0.6)), solarMat);
      panel.position.set(0, 4.22, 0);
      panel.rotation.x = 0.28;
      poleGrp.add(panel);

      // Flashing amber beacon
      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 12)), amberBeaconMat);
      beacon.position.set(0, 3.85, 0.12);
      poleGrp.add(beacon);

      // Photoluminescent warning sign
      const sign = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.65, 0.06)), signEmissiveMat);
      sign.position.set(0, 3.15, 0.12);
      poleGrp.add(sign);

      // Pedestrian signal housing (Red / Green) + sun visors
      const sigBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.58, 0.24)), poleMat);
      sigBox.position.set(-0.24, 2.35, 0);
      poleGrp.add(sigBox);

      for (const vy of [2.56, 2.3]) {
        const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.03, 0.18)), poleMat);
        visor.position.set(-0.44, vy, 0);
        visor.rotation.z = 0.25;
        poleGrp.add(visor);
      }

      const redLamp = new THREE.Mesh(track(new THREE.PlaneGeometry(0.2, 0.2)), pedRedMat);
      redLamp.position.set(-0.41, 2.48, 0);
      redLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(redLamp);

      const greenLamp = new THREE.Mesh(track(new THREE.PlaneGeometry(0.2, 0.2)), pedGreenMat);
      greenLamp.position.set(-0.41, 2.22, 0);
      greenLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(greenLamp);

      // Yellow Tactile Push Button Box (accessible height ~1.1m) + LED ring
      const btnBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.36, 0.2)), yellowBtnMat);
      btnBox.position.set(-0.14, 1.1, 0);
      poleGrp.add(btnBox);

      const btnHalo = new THREE.Mesh(track(new THREE.TorusGeometry(0.068, 0.012, 8, 18)), btnHaloMat);
      btnHalo.rotation.y = Math.PI / 2;
      btnHalo.position.set(-0.255, 1.06, 0);
      poleGrp.add(btnHalo);

      const pushDisc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12)),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.22 })
      );
      pushDisc.rotation.z = Math.PI / 2;
      pushDisc.position.set(-0.26, 1.06, 0);
      poleGrp.add(pushDisc);
      registeredPelicanButtons.push({
        id: `${id}-pole-${side > 0 ? 'pos' : 'neg'}`,
        pelicanId: id,
        pushMesh: pushDisc,
      });

      parent.add(poleGrp);
    }

    return {
      id,
      amberBeaconMats: [amberBeaconMat],
      pedRedMats: [pedRedMat],
      pedGreenMats: [pedGreenMat],
      roadStudMats: [roadStudMat],
      signEmissiveMat,
    };
  };

  // Dedicated widened-corridor Zebra + Smart Pelican builder for Jalan Pendidikan (SW u in [-7.6,-0.2] & NE u in [+0.2,+17.6])
  const createWidenedPendPelican = (
    id: PelicanId,
    sCenter: number,
    opts?: {
      withPavedMedian?: boolean;
      includeCenterStopLine?: boolean;
      swPoleS?: number;
      nePoleS?: number;
    }
  ): PelicanHandles => {
    const withPavedMedian = opts?.withPavedMedian ?? false;
    const includeCenterStopLine = opts?.includeCenterStopLine ?? true;

    for (let lx = -7.0; lx <= 17.2 + 0.01; lx += 1.15) {
      if (withPavedMedian && lx > -0.75 && lx < 11.15) continue;
      const stripe = new THREE.Mesh(track(new THREE.PlaneGeometry(0.65, 4.0)), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(lx, 0.058, sCenter);
      jalanGroup.add(stripe);
    }

    // SW lanes (right side) drive -s (toward camera): stop line sits at sCenter + STOP_LINE_OFFSET
    const stopLineSW = new THREE.Mesh(track(new THREE.PlaneGeometry(6.4, 0.36)), whitePaintMat);
    stopLineSW.rotation.x = -Math.PI / 2;
    stopLineSW.position.set(-4.0, 0.06, sCenter + STOP_LINE_OFFSET);
    jalanGroup.add(stopLineSW);

    // Jalan Layang approach (u = 4.5) drives -s: stop line sits at sCenter + STOP_LINE_OFFSET
    if (includeCenterStopLine) {
      const stopLineCenter = new THREE.Mesh(track(new THREE.PlaneGeometry(6.8, 0.36)), whitePaintMat);
      stopLineCenter.rotation.x = -Math.PI / 2;
      stopLineCenter.position.set(4.5, 0.06, sCenter + STOP_LINE_OFFSET);
      jalanGroup.add(stopLineCenter);
    }

    // NE ground lanes (left of green median, u = 14.2) drive +s (away from camera): stop line sits at sCenter - STOP_LINE_OFFSET
    const stopLineNE = new THREE.Mesh(track(new THREE.PlaneGeometry(6.4, 0.36)), whitePaintMat);
    stopLineNE.rotation.x = -Math.PI / 2;
    stopLineNE.position.set(14.2, 0.06, sCenter - STOP_LINE_OFFSET);
    jalanGroup.add(stopLineNE);

    const roadStudMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    );
    const studGeo = track(new THREE.BoxGeometry(0.18, 0.05, 0.18));
    for (const edgeS of [sCenter - 2.25, sCenter + 2.25]) {
      for (let lx = -7.2; lx <= 17.2 + 0.01; lx += 1.2) {
        if (withPavedMedian && lx > -0.65 && lx < 11.05) continue;
        const stud = new THREE.Mesh(studGeo, roadStudMat);
        stud.position.set(lx, 0.06, edgeS);
        jalanGroup.add(stud);
      }
    }

    const amberBeaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xf59e0b,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.25,
        roughness: 0.2,
      })
    );
    const pedRedMat = track(
      new THREE.MeshStandardMaterial({
        map: pelicanRedTex,
        emissiveMap: pelicanRedTex,
        color: 0xffffff,
        emissive: 0xef4444,
        emissiveIntensity: 1.3,
        roughness: 0.22,
      })
    );
    const pedGreenMat = track(
      new THREE.MeshStandardMaterial({
        map: pelicanGreenTex,
        emissiveMap: pelicanGreenTex,
        color: 0xffffff,
        emissive: 0x22c55e,
        emissiveIntensity: 0.1,
        roughness: 0.22,
      })
    );
    const signEmissiveMat = track(
      new THREE.MeshStandardMaterial({
        map: warningSignTex,
        emissive: 0xfef08a,
        emissiveMap: warningSignTex,
        emissiveIntensity: 0.15,
        roughness: 0.4,
      })
    );

    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.68, roughness: 0.32 }));
    const yellowBtnMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));
    const btnHaloMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfde047,
        emissive: 0xfacc15,
        emissiveIntensity: 0.85,
        roughness: 0.2,
      })
    );

    for (const [side, poleU] of [
      [-1, -8.15],
      [1, 18.15],
    ] as const) {
      const poleGrp = new THREE.Group();
      const poleS =
        side === -1
          ? opts?.swPoleS ?? sCenter - side * 2.45
          : opts?.nePoleS ?? sCenter - side * 2.45;
      poleGrp.position.set(poleU, 0.18, poleS);
      if (side === -1) poleGrp.rotation.y = Math.PI;

      const baseCollar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.16, 12)), poleMat);
      baseCollar.position.y = 0.08;
      poleGrp.add(baseCollar);

      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.095, 4.1, 12)), poleMat);
      mast.position.y = 2.05;
      mast.castShadow = true;
      poleGrp.add(mast);

      const panel = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.05, 0.6)), solarMat);
      panel.position.set(0, 4.22, 0);
      panel.rotation.x = 0.28;
      poleGrp.add(panel);

      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 12, 12)), amberBeaconMat);
      beacon.position.set(0, 3.85, 0.12);
      poleGrp.add(beacon);

      const sign = new THREE.Mesh(track(new THREE.BoxGeometry(0.65, 0.65, 0.06)), signEmissiveMat);
      sign.position.set(0, 3.15, 0.12);
      poleGrp.add(sign);

      const sigBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.58, 0.24)), poleMat);
      sigBox.position.set(-0.24, 2.35, 0);
      poleGrp.add(sigBox);

      for (const vy of [2.56, 2.3]) {
        const visor = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.03, 0.18)), poleMat);
        visor.position.set(-0.44, vy, 0);
        visor.rotation.z = 0.25;
        poleGrp.add(visor);
      }

      const redLamp = new THREE.Mesh(track(new THREE.PlaneGeometry(0.2, 0.2)), pedRedMat);
      redLamp.position.set(-0.41, 2.48, 0);
      redLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(redLamp);

      const greenLamp = new THREE.Mesh(track(new THREE.PlaneGeometry(0.2, 0.2)), pedGreenMat);
      greenLamp.position.set(-0.41, 2.22, 0);
      greenLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(greenLamp);

      const btnBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.36, 0.2)), yellowBtnMat);
      btnBox.position.set(-0.14, 1.1, 0);
      poleGrp.add(btnBox);

      const btnHalo = new THREE.Mesh(track(new THREE.TorusGeometry(0.068, 0.012, 8, 18)), btnHaloMat);
      btnHalo.rotation.y = Math.PI / 2;
      btnHalo.position.set(-0.255, 1.06, 0);
      poleGrp.add(btnHalo);

      const pushDisc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12)),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.22 })
      );
      pushDisc.rotation.z = Math.PI / 2;
      pushDisc.position.set(-0.26, 1.06, 0);
      poleGrp.add(pushDisc);
      registeredPelicanButtons.push({
        id: `${id}-pole-${side > 0 ? 'pos' : 'neg'}`,
        pelicanId: id,
        pushMesh: pushDisc,
      });

      jalanGroup.add(poleGrp);
    }

    return {
      id,
      amberBeaconMats: [amberBeaconMat],
      pedRedMats: [pedRedMat],
      pedGreenMats: [pedGreenMat],
      roadStudMats: [roadStudMat],
      signEmissiveMat,
    };
  };

  pelicans.zebra_1 = createWidenedPendPelican('zebra_1', ZEBRA_1_S);
  pelicans.zebra_2 = createWidenedPendPelican('zebra_2', ZEBRA_2_S, {
    withPavedMedian: true,
    includeCenterStopLine: false,
    swPoleS: ZEBRA_2_S - 2.7,
    nePoleS: ZEBRA_2_S + 2.7,
  });

  // 5. Dense Smart Retractable Bollards Placed Directly on Sidewalk Edge (every 1.35m)
  const bollards: Record<string, BollardVisualHandles> = {};
  const stainlessMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.22 }));
  const darkBaseMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.4 }));
  const collarGeo = track(new THREE.BoxGeometry(0.4, 0.04, 0.4));
  const bollardCylGeo = track(new THREE.CylinderGeometry(0.12, 0.12, 0.78, 12));
  const bollardRingGeo = track(new THREE.CylinderGeometry(0.126, 0.126, 0.08, 12));

  for (const spec of BOLLARD_ZONE_SPECS) {
    const sideSign = spec.side === 'ne' ? 1 : -1;
    const zoneU = spec.u ?? sideSign * BOLLARD_U;
    const ledRingMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.3,
        roughness: 0.2,
      })
    );
    const beaconMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 0.15,
        roughness: 0.2,
      })
    );

    const midS = (spec.sMin + spec.sMax) / 2;
    const hasSensorPole = spec.sMax - spec.sMin >= 4.0;
    const posts: THREE.Group[] = [];
    for (let bs = spec.sMin; bs <= spec.sMax + 0.01; bs += 1.35) {
      // Leave clean space for the inline sensor pole in the bollard row (never placing pole on tactile block)
      if (hasSensorPole && Math.abs(bs - midS) < 0.85) continue;

      // Base collar flush on sidewalk edge (u = ±8.42)
      const collar = new THREE.Mesh(collarGeo, darkBaseMat);
      collar.position.set(zoneU, 0.19, bs);
      jalanGroup.add(collar);

      // Retractable stainless cylinder + glowing red LED ring
      const postGrp = new THREE.Group();
      postGrp.position.set(zoneU, -0.5, bs);
      const cyl = new THREE.Mesh(bollardCylGeo, stainlessMat);
      cyl.position.y = 0.39;
      cyl.castShadow = true;
      postGrp.add(cyl);

      const ring = new THREE.Mesh(bollardRingGeo, ledRingMat);
      ring.position.y = 0.68;
      postGrp.add(ring);

      jalanGroup.add(postGrp);
      posts.push(postGrp);
    }

    // Profile Detection Sensor & Motion Buzzer Pole aligned strictly along curb bollard line (never on yellow tactile strip!)
    if (hasSensorPole) {
      const sensorPole = new THREE.Group();
      sensorPole.position.set(zoneU, 0.18, midS);
      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 2.7, 10)), stainlessMat);
      mast.position.y = 1.35;
      mast.castShadow = true;
      sensorPole.add(mast);
      const topSolar = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.04, 0.45)), solarRoofMat);
      topSolar.position.y = 2.75;
      topSolar.rotation.z = -sideSign * 0.25;
      sensorPole.add(topSolar);
      const buzzerDome = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 10, 10)), beaconMat);
      buzzerDome.position.set(-sideSign * 0.1, 2.35, 0);
      sensorPole.add(buzzerDome);
      jalanGroup.add(sensorPole);
    }

    bollards[spec.id] = { id: spec.id, posts, ledRingMat, beaconMat };
  }

  // 6. Full-Corridor Underground Smart RVMs + LED Empathy Posters + 11 AI Litter Detection CCTVs
  const rvmBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.38, metalness: 0.55 }));
  const rvmAccentMat = track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.3, metalness: 0.4 }));
  const chuteRingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x10b981, emissiveIntensity: 1.0 })
  );
  const rvmScreenMat = track(
    new THREE.MeshStandardMaterial({
      map: rvmScreenTex,
      emissiveMap: rvmScreenTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.45,
      roughness: 0.22,
    })
  );
  const vaultPlateMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.55, metalness: 0.5 }));
  const posterFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: empathyPosterTex,
      emissiveMap: empathyPosterTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.38,
      roughness: 0.28,
    })
  );

  const registeredRvmGroups: THREE.Group[] = [];
  const buildRvmStation = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    rotY: number
  ) => {
    const rvmGroup = new THREE.Group();
    rvmGroup.position.set(x, y, z);
    rvmGroup.rotation.y = rotY;
    registeredRvmGroups.push(rvmGroup);

    // Brushed steel base plinth
    const rvmPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 0.12, 0.88)), vaultPlateMat);
    rvmPlinth.position.y = 0.06;
    rvmGroup.add(rvmPlinth);

    const rvmKiosk = new THREE.Mesh(track(new THREE.BoxGeometry(0.96, 1.78, 0.78)), rvmBodyMat);
    rvmKiosk.position.y = 0.98;
    rvmKiosk.castShadow = true;
    rvmGroup.add(rvmKiosk);

    // Top cyan header cap
    const rvmCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 0.12, 0.82)), rvmAccentMat);
    rvmCap.position.y = 1.9;
    rvmGroup.add(rvmCap);

    // Glowing intake ring + recessed bottle chute cavity
    const chuteBack = new THREE.Mesh(track(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 14)), darkBaseMat);
    chuteBack.rotation.x = Math.PI / 2;
    chuteBack.position.set(0, 0.96, 0.38);
    rvmGroup.add(chuteBack);

    const chuteRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.145, 0.028, 10, 20)), chuteRingMat);
    chuteRing.position.set(0, 0.96, 0.41);
    rvmGroup.add(chuteRing);

    // Interactive LCD Screen + dark bezel
    const screenBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.68, 0.48, 0.04)), darkBaseMat);
    screenBezel.position.set(0, 1.42, 0.39);
    rvmGroup.add(screenBezel);

    const rvmScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.6, 0.42)), rvmScreenMat);
    rvmScreen.position.set(0, 1.42, 0.415);
    rvmGroup.add(rvmScreen);

    const vaultPlate = new THREE.Mesh(track(new THREE.BoxGeometry(2.55, 0.04, 1.18)), vaultPlateMat);
    vaultPlate.position.set(0.65, 0.02, 0);
    rvmGroup.add(vaultPlate);

    // Framed empathy poster with overhead LED hood
    const posterFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.16, 1.84, 0.16)), darkBaseMat);
    posterFrame.position.set(1.32, 0.96, 0);
    posterFrame.castShadow = true;
    rvmGroup.add(posterFrame);

    const posterHood = new THREE.Mesh(track(new THREE.BoxGeometry(1.2, 0.08, 0.24)), stainlessMat);
    posterHood.position.set(1.32, 1.9, 0.04);
    rvmGroup.add(posterHood);

    const posterFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.04, 1.68)), posterFaceMat);
    posterFace.position.set(1.32, 0.96, 0.09);
    rvmGroup.add(posterFace);

    parent.add(rvmGroup);
  };

  for (const rSpec of RVM_ZONE_SPECS) {
    buildRvmStation(
      jalanGroup,
      rSpec.u,
      0.18,
      rSpec.s,
      rSpec.side === 'ne' ? -Math.PI / 2 : Math.PI / 2
    );
  }

  // 11 AI Litter Detection CCTV Poles along both sidewalks with scanning cones & e-enforcement laser lock beams
  const cctvCones: Record<string, THREE.MeshBasicMaterial> = {};
  const cctvVisuals: Record<string, CctvVisualHandles> = {};
  const cctvMastGeo = track(new THREE.CylinderGeometry(0.06, 0.075, 4.2, 10));
  const cctvCamGeo = track(new THREE.BoxGeometry(0.24, 0.18, 0.45));
  const cctvSignGeo = track(new THREE.PlaneGeometry(0.55, 0.72));
  const cctvConeGeo = track(new THREE.ConeGeometry(2.2, 4.0, 16, 1, true));
  const lockBeamGeo = track(new THREE.CylinderGeometry(0.035, 0.18, 1, 8, 1, true));
  lockBeamGeo.rotateX(Math.PI / 2);
  lockBeamGeo.translate(0, 0, 0.5);
  const cctvCamMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 }));
  const litterSignMat = track(new THREE.MeshStandardMaterial({ map: litterSignTex, roughness: 0.4 }));

  const buildDecorativeCctv = (parent: THREE.Object3D, x: number, y: number, z: number, rotY: number) => {
    const cGrp = new THREE.Group();
    cGrp.position.set(x, y, z);
    cGrp.rotation.y = rotY;
    const pole = new THREE.Mesh(cctvMastGeo, darkBaseMat);
    pole.position.set(0, 2.1, 0);
    pole.castShadow = true;
    cGrp.add(pole);
    const cam = new THREE.Mesh(cctvCamGeo, cctvCamMat);
    cam.position.set(0, 4.05, 0.25);
    cam.rotation.x = 0.45;
    cGrp.add(cam);
    const sign = new THREE.Mesh(cctvSignGeo, litterSignMat);
    sign.position.set(0, 2.25, 0.1);
    cGrp.add(sign);
    const dCone = new THREE.Mesh(
      cctvConeGeo,
      track(
        new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.16,
          side: THREE.DoubleSide,
          depthWrite: false,
        })
      )
    );
    dCone.position.set(0, 2.0, 1.15);
    dCone.rotation.x = -0.26;
    cGrp.add(dCone);
    parent.add(cGrp);
  };

  for (const cSpec of CCTV_ZONE_SPECS) {
    const coneMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.18,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    cctvCones[cSpec.id] = coneMat;

    const cGrp = new THREE.Group();
    cGrp.position.set(cSpec.u, 0.18, cSpec.s);
    // Point camera inward across the sidewalk toward the tactile guiding path (and angle gate CCTV toward entrance)
    cGrp.rotation.y =
      cSpec.id === 'cctv-gate' ? -Math.PI / 2 - 0.35 : cSpec.side === 'ne' ? -Math.PI / 2 : Math.PI / 2;

    const pole = new THREE.Mesh(cctvMastGeo, darkBaseMat);
    pole.position.set(0, 2.1, 0);
    pole.castShadow = true;
    cGrp.add(pole);

    const cam = new THREE.Mesh(cctvCamGeo, cctvCamMat);
    cam.position.set(0, 4.05, 0.25);
    cam.rotation.x = 0.45;
    cGrp.add(cam);

    const sign = new THREE.Mesh(cctvSignGeo, litterSignMat);
    sign.position.set(0, 2.25, 0.1);
    cGrp.add(sign);

    const cone = new THREE.Mesh(cctvConeGeo, coneMat);
    cone.position.set(0, 2.0, 1.15);
    cone.rotation.x = -0.26;
    cGrp.add(cone);

    jalanGroup.add(cGrp);

    // World-space lock-on beam originating from camera lens (y = 4.23)
    const wp = suToWorld(cSpec.s, cSpec.u);
    const worldPos = new THREE.Vector3(wp.x, 4.23, wp.z);
    const lockBeamMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xf43f5e,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    const lockBeam = new THREE.Mesh(lockBeamGeo, lockBeamMat);
    lockBeam.position.copy(worldPos);
    lockBeam.visible = false;
    worldGroup.add(lockBeam);
    cctvVisuals[cSpec.id] = { coneMat, worldPos, lockBeam, lockBeamMat };
  }

  // 7. Two Smart Level-Boarding Bus Stops (Halte Sekolah X - NE & SW)
  // Compact footprint localX in [-2.42, +0.25] leaves u in [10.45, 13.0] = 2.55m clear rear pedestrian walkway!
  const haltes: Record<'halte_ne' | 'halte_sw', HalteHandles> = {} as Record<'halte_ne' | 'halte_sw', HalteHandles>;

  const buildHalte = (id: 'halte_ne' | 'halte_sw', sCenter: number, uCenter: number, faceSign: 1 | -1) => {
    const halteGrp = new THREE.Group();
    halteGrp.position.set(uCenter, 0.18, sCenter);
    if (faceSign === 1) {
      halteGrp.rotation.y = Math.PI;
    }

    const frameMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.35 }));
    const coolRoofMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 }));
    const greenRoofMat = track(new THREE.MeshStandardMaterial({ color: 0x4d8b31, roughness: 0.9 }));
    const glassMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.34,
        roughness: 0.1,
        metalness: 0.25,
      })
    );
    const roofLedMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef3c7,
        emissive: 0xfde047,
        emissiveIntensity: 0.4,
        roughness: 0.2,
      })
    );

    // Structural cylindrical pillars + base plates + roof cross-ribs
    for (const px of [-2.35, 0.22]) {
      for (const pz of [-5.8, -1.8, 2.2, 5.8]) {
        const basePlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.14, 0.08, 12)), frameMat);
        basePlate.position.set(px, 0.04, pz);
        halteGrp.add(basePlate);
        const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.072, 0.078, 3.05, 12)), frameMat);
        col.position.set(px, 1.525, pz);
        col.castShadow = true;
        halteGrp.add(col);
      }
    }
    for (const pz of [-5.8, -1.8, 2.2, 5.8]) {
      const crossBeam = new THREE.Mesh(track(new THREE.BoxGeometry(2.72, 0.1, 0.12)), frameMat);
      crossBeam.position.set(-1.06, 3.0, pz);
      halteGrp.add(crossBeam);
    }

    // Back glass windbreak + stainless vertical mullions
    const backGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.4, 11.4)), glassMat);
    backGlass.position.set(0.22, 1.35, 0);
    halteGrp.add(backGlass);

    // Cool-roof soffit + green roof + angled monocrystalline solar panels (spans -2.55..+0.45)
    const roofBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 0.18, 12.4)), coolRoofMat);
    roofBase.position.set(-1.05, 3.12, 0);
    roofBase.castShadow = true;
    halteGrp.add(roofBase);

    const roofEdgeTrim = new THREE.Mesh(track(new THREE.BoxGeometry(3.06, 0.08, 12.46)), frameMat);
    roofEdgeTrim.position.set(-1.05, 3.05, 0);
    halteGrp.add(roofEdgeTrim);

    const greenBed = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.12, 11.8)), greenRoofMat);
    greenBed.position.set(-1.05, 3.26, 0);
    halteGrp.add(greenBed);

    const roofSolar = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.08, 10.6)), solarRoofMat);
    roofSolar.position.set(-0.85, 3.52, 0);
    roofSolar.rotation.z = -0.22;
    halteGrp.add(roofSolar);

    // LED lighting strips under cool roof
    const ledStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.2, 0.04, 11.0)), roofLedMat);
    ledStrip.position.set(-1.1, 3.01, 0);
    halteGrp.add(ledStrip);

    // "HALTE SEKOLAH X" fascia header facing road
    const fascia = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.12, 0.56, 5.6)),
      new THREE.MeshStandardMaterial({ map: halteSignTex, roughness: 0.35 })
    );
    fascia.position.set(-2.45, 2.95, 2.2);
    halteGrp.add(fascia);

    // "Pintu Peron Otomatis" header above sliding doors
    const psdFascia = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.12, 0.48, 4.6)),
      new THREE.MeshStandardMaterial({ map: psdSignTex, roughness: 0.35 })
    );
    psdFascia.position.set(-2.45, 2.85, -3.2);
    halteGrp.add(psdFascia);

    // Glass Automatic Platform Screen Doors (PSD) + fixed safety glass wings
    const fixedScreen1 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.35, 3.8)), glassMat);
    fixedScreen1.position.set(-2.42, 1.18, 3.6);
    halteGrp.add(fixedScreen1);

    const fixedScreen2 = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 2.35, 1.6)), glassMat);
    fixedScreen2.position.set(-2.42, 1.18, 0.6);
    halteGrp.add(fixedScreen2);

    const psdDoorMat = new THREE.MeshStandardMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.48,
      roughness: 0.15,
      metalness: 0.3,
    });
    const psdLeftDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 2.3, 1.15)), psdDoorMat);
    psdLeftDoor.position.set(-2.42, 1.16, -2.55);
    halteGrp.add(psdLeftDoor);

    const psdRightDoor = new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 2.3, 1.15)), psdDoorMat);
    psdRightDoor.position.set(-2.42, 1.16, -3.75);
    halteGrp.add(psdRightDoor);

    // Accessible Wheelchair Boarding Pad Marking in front of PSD doors
    const wcZone = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.15, 1.15)),
      new THREE.MeshStandardMaterial({ map: wheelchairZoneTex, roughness: 0.6 })
    );
    wcZone.rotation.x = -Math.PI / 2;
    wcZone.rotation.z = Math.PI / 2;
    wcZone.position.set(-1.68, 0.012, -3.15);
    halteGrp.add(wcZone);

    // Priority Seating ("Kursi Prioritas" ergonomic blue seats + steel legs/armrests)
    const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.42 });
    const benchRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.06, 2.4)), stainlessMat);
    benchRail.position.set(-0.04, 0.41, 1.35);
    halteGrp.add(benchRail);
    for (const lz of [0.35, 2.35]) {
      const bLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.045, 0.4, 8)), stainlessMat);
      bLeg.position.set(-0.04, 0.2, lz);
      halteGrp.add(bLeg);
    }
    for (let sz = 0.5; sz <= 2.3; sz += 0.85) {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.07, 0.62)), seatBlueMat);
      bench.position.set(-0.08, 0.48, sz);
      halteGrp.add(bench);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.07, 0.46, 0.62)), seatBlueMat);
      back.position.set(0.11, 0.72, sz);
      back.rotation.z = -0.08;
      halteGrp.add(back);
    }

    // Accessible Ticket Vending Machine (Mesin Tiket Otomatis) with bezel & QR pad
    const ticketGrp = new THREE.Group();
    ticketGrp.position.set(-0.15, 0, 3.85);
    const tBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 1.32, 0.72)),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.6, roughness: 0.28 })
    );
    tBody.position.y = 0.66;
    tBody.castShadow = true;
    ticketGrp.add(tBody);
    const tBezel = new THREE.Mesh(track(new THREE.BoxGeometry(0.04, 0.48, 0.56)), darkBaseMat);
    tBezel.position.set(-0.29, 0.98, 0);
    ticketGrp.add(tBezel);
    const tScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.48, 0.38)),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.75 })
    );
    tScreen.position.set(-0.315, 0.98, 0);
    tScreen.rotation.y = -Math.PI / 2;
    ticketGrp.add(tScreen);
    const tTray = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.1, 0.36)), darkBaseMat);
    tTray.position.set(-0.3, 0.52, 0);
    ticketGrp.add(tTray);
    halteGrp.add(ticketGrp);

    // Digital Arrival Countdown Totem
    const totemUpdater = createTotemCanvasUpdater(maxAniso);
    const totemBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 2.15, 0.84)), darkBaseMat);
    totemBox.position.set(-0.95, 1.075, 5.25);
    totemBox.castShadow = true;
    halteGrp.add(totemBox);
    const totemFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.74, 1.72)),
      new THREE.MeshStandardMaterial({
        map: totemUpdater.texture,
        emissiveMap: totemUpdater.texture,
        emissive: 0xffffff,
        emissiveIntensity: 0.45,
        roughness: 0.25,
      })
    );
    totemFace.position.set(-1.1, 1.18, 5.25);
    totemFace.rotation.y = -Math.PI / 2;
    halteGrp.add(totemFace);

    // Service Desk ("Layanan Informasi") & Petugas Halte Officer
    const desk = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.56, 0.92, 1.25)),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 })
    );
    desk.position.set(-0.15, 0.46, -0.75);
    halteGrp.add(desk);

    const officerChar = buildCharacterMesh('officer', contactShadowTex);
    const officerBaseLocalPos = new THREE.Vector3(-0.88, 0, -0.75);
    officerChar.group.position.copy(officerBaseLocalPos);
    officerChar.group.rotation.y = -Math.PI / 2;
    halteGrp.add(officerChar.group);

    // Mesin Pusat Bantuan (Interactive Voice & Route Info Kiosk)
    const helpGrp = new THREE.Group();
    helpGrp.position.set(-0.15, 0, -2.05);
    const helpBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.5, 1.54, 0.68)),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.48, roughness: 0.32 })
    );
    helpBody.position.y = 0.77;
    helpBody.castShadow = true;
    helpGrp.add(helpBody);
    const helpLedge = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.08, 0.52)), stainlessMat);
    helpLedge.position.set(-0.28, 0.44, 0);
    helpGrp.add(helpLedge);
    const helpFace = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.58, 0.92)),
      new THREE.MeshStandardMaterial({
        map: helpCenterTex,
        emissiveMap: helpCenterTex,
        emissive: 0xffffff,
        emissiveIntensity: 0.35,
        roughness: 0.25,
      })
    );
    helpFace.position.set(-0.26, 0.96, 0);
    helpFace.rotation.y = -Math.PI / 2;
    helpGrp.add(helpFace);
    halteGrp.add(helpGrp);

    // Smart Tactile guiding branches + warning stud pads inside Halte (localX=-1.05 aligns with TACTILE_GUIDE_U)
    const addLocalPad = (lx: number, lz: number) => {
      const rim = new THREE.Mesh(track(new THREE.BoxGeometry(0.71, 0.018, 0.71)), smartTactileLedMat);
      rim.position.set(lx, 0.014, lz);
      halteGrp.add(rim);
      const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.03, 0.66)), tactileDotsMat);
      pad.position.set(lx, 0.017, lz);
      halteGrp.add(pad);
    };
    // Branch to Ticket Machine (z = 3.85)
    registerSmartTactileStrip(
      halteGrp,
      -1.05,
      3.85,
      -0.35,
      3.85,
      0.56,
      0.016,
      tactileBranchMat,
      `${id}_ticket`,
      'halte',
      true
    );
    addLocalPad(-1.05, 3.85);
    addLocalPad(-0.62, 3.85);

    // Branch to Officer Post (z = -0.75) & Pusat Bantuan Kiosk (z = -2.05)
    registerSmartTactileStrip(
      halteGrp,
      -1.05,
      -2.05,
      -0.35,
      -2.05,
      0.56,
      0.016,
      tactileBranchMat,
      `${id}_help`,
      'halte',
      true
    );
    addLocalPad(-1.05, -2.05);
    addLocalPad(-0.62, -2.05);

    // Branch to Automatic Platform Screen Doors (z = -3.15)
    registerSmartTactileStrip(
      halteGrp,
      -1.05,
      -3.15,
      -2.35,
      -3.15,
      0.58,
      0.016,
      tactileBranchMat,
      `${id}_psd`,
      'halte',
      true
    );
    addLocalPad(-1.05, -3.15);
    addLocalPad(-2.15, -3.15);

    jalanGroup.add(halteGrp);

    haltes[id] = {
      id,
      psdLeftDoor,
      psdRightDoor,
      officerGroup: officerChar.group,
      officerRightArm: officerChar.rightArm!,
      officerBaseLocalPos,
      roofLedMat,
      totemUpdate: totemUpdater.update,
    };
  };

  buildHalte('halte_ne', HALTE_NE_S, HALTE_NE_U, -1);
  buildHalte('halte_sw', HALTE_SW_S, HALTE_SW_U, 1);

  // 8. Full-Corridor Solar Streetlights & 20 KM/J Speed-Limit Signs along Jalan Pendidikan
  const streetPointLights: THREE.PointLight[] = [];
  const speedSignMat = track(
    new THREE.MeshStandardMaterial({
      map: speedSignTex,
      emissiveMap: speedSignTex,
      emissive: 0xfef08a,
      emissiveIntensity: 0.2,
      roughness: 0.35,
    })
  );
  const buildStreetLightPole = (
    parent: THREE.Object3D,
    x: number,
    y: number,
    z: number,
    armDirX: number,
    rotY = 0,
    interactive = true
  ) => {
    const pole = new THREE.Group();
    pole.position.set(x, y, z);
    pole.rotation.y = rotY;
    const baseFlange = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.18, 0.24, 10)), darkBaseMat);
    baseFlange.position.y = 0.12;
    pole.add(baseFlange);
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.075, 0.11, 5.4, 10)), darkBaseMat);
    post.position.y = 2.7;
    pole.add(post);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.08, 0.1)), darkBaseMat);
    arm.position.set(armDirX * 0.65, 5.32, 0);
    arm.rotation.z = armDirX * 0.06;
    pole.add(arm);
    const housing = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.09, 0.3)), darkBaseMat);
    housing.position.set(armDirX * 1.2, 5.36, 0);
    pole.add(housing);
    const lampMat = interactive ? track(streetLightLampMat.clone()) : streetLightLampMat;
    const bulb = new THREE.Mesh(track(new THREE.BoxGeometry(0.46, 0.06, 0.24)), lampMat);
    bulb.position.set(armDirX * 1.2, 5.3, 0);
    pole.add(bulb);
    const solarCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.05, 0.5)), solarMat);
    solarCap.position.set(0, 5.48, 0);
    pole.add(solarCap);

    if (interactive) {
      const haloMat = track(
        new THREE.MeshBasicMaterial({
          color: 0x7dd3fc,
          transparent: true,
          opacity: 0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      const haloMesh = new THREE.Mesh(lampHaloGeo, haloMat);
      haloMesh.position.set(armDirX * 1.2, 5.16, 0);
      haloMesh.visible = false;
      pole.add(haloMesh);
      streetLamps.push({
        pole,
        bulbMesh: bulb,
        lampMat,
        haloMesh,
        haloMat,
        worldBasePos: new THREE.Vector3(),
        worldBulbPos: new THREE.Vector3(),
        boostTimer: 0,
        glowStrength: 0,
      });
    }

    parent.add(pole);
  };
  const buildSpeedSign = (parent: THREE.Object3D, x: number, y: number, z: number, rotY: number) => {
    const sGrp = new THREE.Group();
    sGrp.position.set(x, y, z);
    sGrp.rotation.y = rotY;
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.06, 2.7, 8)), stainlessMat);
    post.position.y = 1.35;
    sGrp.add(post);
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 1.0, 0.06)), speedSignMat);
    board.position.y = 2.45;
    sGrp.add(board);
    parent.add(sGrp);
  };

  for (let s = -56; s <= 140; s += 14) {
    for (const side of [-1, 1] as const) {
      const poleU = side === 1 ? 24.0 : -14.0;
      const wz = (s - poleU) * Math.SQRT1_2;
      if (wz > pembNorthZ - 1.5 && wz < pembSouthZ + 1.5) continue;
      if (side === 1 && s > sCitraAtU(poleU, -10.5) && s < sCitraAtU(poleU, 10.5)) continue;
      if (side === -1 && Math.abs(s - HALTE_SW_S) < 6.5) continue;
      if (isInsideMiterCuts(s, poleU, pendMiterCuts[side === 1 ? 'ne' : 'sw'], 1.5)) continue;
      buildStreetLightPole(jalanGroup, poleU, 0.18, s, -side);

      if (side === 1 && (s === -28 || s === -14 || s === 14 || s === 28)) {
        const pt = new THREE.PointLight(0xffedd5, 0, 28, 1.5);
        pt.position.set(poleU - 2.8, 5.0, s);
        jalanGroup.add(pt);
        streetPointLights.push(pt);
      }
    }
  }
  // Place 20 KM/J signs cleanly at u = -10.35 (SW) and u = 20.35 (NE)
  for (const sSignS of [-44, -18, 2, 29, 39]) {
    const neSignU = 10.35 + getNeGroundLaneOffset(sSignS);
    const wzNE = (sSignS - neSignU) * Math.SQRT1_2;
    if ((wzNE < pembNorthZ - 1 || wzNE > pembSouthZ + 1) && sSignS < sCitraAtU(neSignU, -10.5)) {
      if (!(sSignS > 0 && sSignS < 15.5)) {
        buildSpeedSign(jalanGroup, neSignU, 0.18, sSignS, Math.PI);
      }
    }
    const wzSW = (sSignS + 10.35) * Math.SQRT1_2;
    if ((wzSW < pembNorthZ - 1 || wzSW > pembSouthZ + 1) && !(sSignS > -27 && sSignS < -17)) {
      if (Math.abs(sSignS - HALTE_SW_S) > 7.5) {
        buildSpeedSign(jalanGroup, -10.35, 0.18, sSignS, 0);
      }
    }
  }

  // 9. Detailed Sekolah X Compound (Upper-Right Triangular Zone bounded by widened NE Jalan Pendidikan & Jalan Citra Bakti II)
  const schoolGroup = new THREE.Group();
  worldGroup.add(schoolGroup);

  const schoolFrontU = 14.75 + SCHOOL_U_SHIFT; // 24.75, strictly behind widened NE sidewalk (24.5)
  const schoolShape = new THREE.Shape();
  const pA = suToWorld(-26.0, schoolFrontU);
  const pB = suToWorld(35.0, schoolFrontU); // Acute southern tip cleanly between widened Jalan Pendidikan & Jalan Citra Bakti
  const pC = { x: 42.3, z: -49.5 }; // Cleanly inside Jalan Citra Bakti west sidewalk & south of sec_north_wedge
  schoolShape.moveTo(pA.x, -pA.z);
  schoolShape.lineTo(pB.x, -pB.z);
  schoolShape.lineTo(pC.x, -pC.z);
  schoolShape.closePath();

  const schoolLawn = new THREE.Mesh(
    track(new THREE.ShapeGeometry(schoolShape)),
    new THREE.MeshStandardMaterial({ color: 0x5c9c46, roughness: 0.9 })
  );
  schoolLawn.rotation.x = -Math.PI / 2;
  schoolLawn.position.y = 0.04;
  schoolLawn.receiveShadow = true;
  schoolGroup.add(schoolLawn);

  // Shared campus materials
  const wallMat = track(new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.78 }));
  const wallStoneMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 }));
  const fenceBlueMat = track(new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.45, metalness: 0.35 }));
  const ironDarkMat = track(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.38, metalness: 0.72 }));
  const goldAccentMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.5 }));
  const gateLampMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfef3c7, emissive: 0xfde047, emissiveIntensity: 0.65, roughness: 0.25 })
  );
  const schoolWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolFacadeTex, roughness: 0.72, metalness: 0.05 })
  );
  const schoolWall3FMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolFacade3FTex, roughness: 0.72, metalness: 0.05 })
  );
  const creamTrimMat = track(new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.75 }));
  const roofTileMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: roofTileTex, roughness: 0.62, metalness: 0.08 })
  );
  const soilBedMat = track(new THREE.MeshStandardMaterial({ color: 0x4a3525, roughness: 0.95 }));
  const stoneBorderMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.85 }));
  const woodBenchMat = track(new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 }));
  const walkwayStoneMat = track(new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.84 }));

  // Back-north and back-east compound perimeter walls
  const addPerimeterEdgeWall = (startW: { x: number; z: number }, endW: { x: number; z: number }) => {
    const dx = endW.x - startW.x;
    const dz = endW.z - startW.z;
    const len = Math.hypot(dx, dz);
    const angle = Math.atan2(dx, dz);
    const edgeGrp = new THREE.Group();
    edgeGrp.position.set((startW.x + endW.x) / 2, 0, (startW.z + endW.z) / 2);
    edgeGrp.rotation.y = angle;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 1.35, len)), wallMat);
    base.position.y = 0.68;
    base.castShadow = true;
    edgeGrp.add(base);
    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.75, len)), fenceBlueMat);
    topRail.position.y = 1.72;
    edgeGrp.add(topRail);
    schoolGroup.add(edgeGrp);
  };
  addPerimeterEdgeWall(pA, pC);
  addPerimeterEdgeWall(pB, pC);

  // Front School perimeter wall at u = 24.75 (with wide 5.6m Main Gate opening at SCHOOL_GATE_S = -10.0)
  // Left wall: s in [-26.0, -12.8] (len 13.2, center -19.4)
  const wallLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.35, 13.2)), wallMat);
  wallLeft.position.set(schoolFrontU, 0.68, -19.4);
  wallLeft.castShadow = true;
  jalanGroup.add(wallLeft);
  const fenceLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.85, 13.2)), fenceBlueMat);
  fenceLeft.position.set(schoolFrontU, 1.78, -19.4);
  jalanGroup.add(fenceLeft);

  // Right wall: s in [-7.2, 35.0] (len 42.2, center 13.9)
  const wallRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.35, 42.2)), wallMat);
  wallRight.position.set(schoolFrontU, 0.68, 13.9);
  wallRight.castShadow = true;
  jalanGroup.add(wallRight);
  const fenceRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.85, 42.2)), fenceBlueMat);
  fenceRight.position.set(schoolFrontU, 1.78, 13.9);
  jalanGroup.add(fenceRight);

  for (let ps = -25.5; ps <= 34.5; ps += 4.5) {
    if (Math.abs(ps - SCHOOL_GATE_S) < 3.5) continue;
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 2.35, 0.54)), wallStoneMat);
    post.position.set(schoolFrontU, 1.18, ps);
    post.castShadow = true;
    jalanGroup.add(post);
  }

  // Grand Main Gate (Gerbang Utama Sekolah X) at u = 24.75, s = SCHOOL_GATE_S = -10.0
  for (const ds of [-2.85, 2.85]) {
    const pillarBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 3.6, 0.95)), wallStoneMat);
    pillarBase.position.set(schoolFrontU, 1.8, SCHOOL_GATE_S + ds);
    pillarBase.castShadow = true;
    jalanGroup.add(pillarBase);

    const pillarCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.24, 1.1)), creamTrimMat);
    pillarCap.position.set(schoolFrontU, 3.7, SCHOOL_GATE_S + ds);
    jalanGroup.add(pillarCap);

    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 12, 10)), gateLampMat);
    globe.position.set(schoolFrontU, 4.04, SCHOOL_GATE_S + ds);
    jalanGroup.add(globe);
  }

  // Overhead Gate Arch Beam & Signage facing Jalan Pendidikan
  const gateArch = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.78, 6.7)), fenceBlueMat);
  gateArch.position.set(schoolFrontU, 3.85, SCHOOL_GATE_S);
  gateArch.castShadow = true;
  jalanGroup.add(gateArch);

  const gateArchSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.74, 1.05, 4.4)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolSignTex, roughness: 0.35 })
  );
  gateArchSign.position.set(schoolFrontU, 3.92, SCHOOL_GATE_S);
  jalanGroup.add(gateArchSign);

  // Side Wall School Crest Plaque
  const gatePlaque = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.5, 1.15, 3.6)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolSignTex, roughness: 0.35 })
  );
  gatePlaque.position.set(schoolFrontU + 0.2, 1.45, SCHOOL_GATE_S + 5.2);
  jalanGroup.add(gatePlaque);

  // Open Wrought-Iron Double Gates swung cleanly inward (~72 deg) into campus plaza
  const buildGateLeaf = (hingeS: number, swingDir: 1 | -1) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(schoolFrontU, 0.08, hingeS);
    leafPivot.rotation.y = swingDir * 1.25; // Open inward so entrance is unobstructed
    const leafSign = -swingDir;
    const leafW = 2.25;

    const topRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.1, leafW)), ironDarkMat);
    topRail.position.set(0, 2.05, leafSign * (leafW / 2));
    leafPivot.add(topRail);
    const botRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.12, leafW)), ironDarkMat);
    botRail.position.set(0, 0.25, leafSign * (leafW / 2));
    leafPivot.add(botRail);
    const midBand = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.24, leafW)), fenceBlueMat);
    midBand.position.set(0, 1.15, leafSign * (leafW / 2));
    leafPivot.add(midBand);

    for (let pz = 0.18; pz <= leafW - 0.12; pz += 0.28) {
      const bar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.028, 0.028, 2.1, 6)), ironDarkMat);
      bar.position.set(0, 1.15, leafSign * pz);
      leafPivot.add(bar);
      const spear = new THREE.Mesh(track(new THREE.ConeGeometry(0.045, 0.16, 6)), goldAccentMat);
      spear.position.set(0, 2.24, leafSign * pz);
      leafPivot.add(spear);
    }
    jalanGroup.add(leafPivot);
  };
  buildGateLeaf(SCHOOL_GATE_S - 2.35, -1);
  buildGateLeaf(SCHOOL_GATE_S + 2.35, 1);

  // Detailed Pos Satpam (Security Booth just inside left of Main Gate)
  const satpam = new THREE.Group();
  satpam.position.set(16.65 + SCHOOL_U_SHIFT, 0.04, SCHOOL_GATE_S - 4.7);
  const satpamBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 2.45, 2.3)), creamTrimMat);
  satpamBody.position.y = 1.225;
  satpamBody.castShadow = true;
  satpam.add(satpamBody);
  const satpamBase = new THREE.Mesh(track(new THREE.BoxGeometry(2.42, 0.55, 2.42)), wallStoneMat);
  satpamBase.position.y = 0.275;
  satpam.add(satpamBase);
  const satpamWindow = new THREE.Mesh(
    track(new THREE.BoxGeometry(2.36, 0.9, 1.6)),
    track(new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.18, metalness: 0.2 }))
  );
  satpamWindow.position.set(0, 1.55, 0.1);
  satpam.add(satpamWindow);
  const satpamRoof = new THREE.Mesh(track(new THREE.ConeGeometry(2.15, 1.0, 4)), roofTileMat);
  satpamRoof.rotation.y = Math.PI / 4;
  satpamRoof.position.y = 2.95;
  satpamRoof.castShadow = true;
  satpam.add(satpamRoof);
  jalanGroup.add(satpam);

  // School Campus Paved Walkways & Continuous Laser-Aligned Tactile Guiding Blocks to Gedung Utama Door
  // All campus pedestrian walkways sit flush at topY = 0.18 (matching sidewalk top) so tactile blocks have 0 step/gap!
  const gateWalkway = new THREE.Mesh(track(new THREE.BoxGeometry(8.5, 0.18, 4.2)), walkwayStoneMat);
  gateWalkway.position.set(18.75 + SCHOOL_U_SHIFT, 0.09, SCHOOL_GATE_S);
  gateWalkway.receiveShadow = true;
  jalanGroup.add(gateWalkway);

  const courtyardNorthWalk = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.18, 9.8)), walkwayStoneMat);
  courtyardNorthWalk.position.set(21.4 + SCHOOL_U_SHIFT, 0.09, -6.5);
  courtyardNorthWalk.receiveShadow = true;
  jalanGroup.add(courtyardNorthWalk);

  // Dedicated pedestrian walkway alongside the school field/garden leading cleanly to Gedung Utama veranda
  const fieldSideWalk = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.18, 1.5)), walkwayStoneMat);
  fieldSideWalk.position.set(25.4 + SCHOOL_U_SHIFT, 0.09, -2.7);
  fieldSideWalk.receiveShadow = true;
  jalanGroup.add(fieldSideWalk);

  const frontFieldWalk = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.18, 21.5)), walkwayStoneMat);
  frontFieldWalk.position.set(16.1 + SCHOOL_U_SHIFT, 0.09, 0.8);
  frontFieldWalk.receiveShadow = true;
  jalanGroup.add(frontFieldWalk);

  // Continuous Smart Tactile Guiding Blocks with LED rails & 90-degree warning dot corners all the way to Gedung Utama door!
  // 1. From sidewalk threshold (u = 24.3) straight through open gate to courtyard corner (u = 31.4, s = -10.0)
  registerSmartTactileStrip(
    jalanGroup,
    14.3 + SCHOOL_U_SHIFT,
    SCHOOL_GATE_S,
    21.4 + SCHOOL_U_SHIFT,
    SCHOOL_GATE_S,
    0.58,
    0.19,
    tactileBranchMat,
    'school_campus_0',
    'sidewalk',
    true
  );
  addWarningPad(21.4 + SCHOOL_U_SHIFT, SCHOOL_GATE_S, 0.192);

  // 2. 90-degree turn south along courtyard walk (u = 31.4, s = -10.0 -> -2.7)
  registerSmartTactileStrip(
    jalanGroup,
    21.4 + SCHOOL_U_SHIFT,
    SCHOOL_GATE_S,
    21.4 + SCHOOL_U_SHIFT,
    -2.7,
    0.58,
    0.19,
    tactileBranchMat,
    'school_campus_1',
    'sidewalk',
    true
  );
  addWarningPad(21.4 + SCHOOL_U_SHIFT, -2.7, 0.192);

  // 3. 90-degree turn east along field/garden pedestrian walkway (s = -2.7, u = 31.4 -> 40.1)
  registerSmartTactileStrip(
    jalanGroup,
    21.4 + SCHOOL_U_SHIFT,
    -2.7,
    30.1 + SCHOOL_U_SHIFT,
    -2.7,
    0.58,
    0.19,
    tactileBranchMat,
    'school_campus_2',
    'sidewalk',
    true
  );
  addWarningPad(30.1 + SCHOOL_U_SHIFT, -2.7, 0.192);

  // 4. 90-degree turn south along Gedung Utama ground veranda (u = 40.1, s = -2.7 -> +2.0)
  registerSmartTactileStrip(
    jalanGroup,
    30.1 + SCHOOL_U_SHIFT,
    -2.7,
    30.1 + SCHOOL_U_SHIFT,
    2.0,
    0.58,
    0.19,
    tactileBranchMat,
    'school_campus_3',
    'sidewalk',
    true
  );
  addWarningPad(30.1 + SCHOOL_U_SHIFT, 2.0, 0.192);

  // 5. Final 90-degree turn east straight into Gedung Utama Main Entrance Double Doors (s = +2.0, u = 40.1 -> 42.0)
  registerSmartTactileStrip(
    jalanGroup,
    30.1 + SCHOOL_U_SHIFT,
    2.0,
    32.0 + SCHOOL_U_SHIFT,
    2.0,
    0.58,
    0.19,
    tactileBranchMat,
    'school_campus_4',
    'sidewalk',
    true
  );
  addWarningPad(31.85 + SCHOOL_U_SHIFT, 2.0, 0.192);

  // 1. Full, Unobstructed School Field (Lapangan Upacara & Olahraga Sekolah X)
  // Positioned cleanly in front-center courtyard: u in [27.2, 39.2] (12.0m), s in [-1.8, +6.2] (8.0m)
  const courtGrp = new THREE.Group();
  courtGrp.position.set(23.2 + SCHOOL_U_SHIFT, 0.09, 2.2);
  const courtSlab = new THREE.Mesh(
    track(new THREE.BoxGeometry(12.0, 0.09, 8.0)),
    new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.85 })
  );
  courtSlab.receiveShadow = true;
  courtGrp.add(courtSlab);

  const courtSurface = new THREE.Mesh(
    track(new THREE.PlaneGeometry(11.8, 7.8)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolCourtTex, roughness: 0.78 })
  );
  courtSurface.rotation.x = -Math.PI / 2;
  courtSurface.position.y = 0.052;
  courtSurface.receiveShadow = true;
  courtGrp.add(courtSurface);

  // Two Basketball Hoop Stanchions at left & right ends of the court (facing each other along u)
  for (const hx of [-5.45, 5.45]) {
    const dir = -Math.sign(hx);
    const hPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.065, 0.085, 3.05, 8)), ironDarkMat);
    hPole.position.set(hx, 1.525, 0);
    hPole.castShadow = true;
    courtGrp.add(hPole);
    const hArm = new THREE.Mesh(track(new THREE.BoxGeometry(0.5, 0.08, 0.08)), ironDarkMat);
    hArm.position.set(hx + dir * 0.25, 2.85, 0);
    courtGrp.add(hArm);
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.92, 1.42)), whitePaintMat);
    board.position.set(hx + dir * 0.48, 2.85, 0);
    courtGrp.add(board);
    const rim = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.22, 0.025, 8, 16)),
      track(new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35 }))
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hx + dir * 0.72, 2.58, 0);
    courtGrp.add(rim);
  }
  jalanGroup.add(courtGrp);

  // Ceremonial Flagpole Plaza (Tiang Bendera Merah Putih) between Gate Promenade & Field
  const flagGrp = new THREE.Group();
  flagGrp.position.set(18.6 + SCHOOL_U_SHIFT, 0.04, -5.6);
  const flagPlinth1 = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 0.16, 2.4)), wallStoneMat);
  flagPlinth1.position.y = 0.08;
  flagGrp.add(flagPlinth1);
  const flagPlinth2 = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 0.16, 1.6)), walkwayStoneMat);
  flagPlinth2.position.y = 0.24;
  flagGrp.add(flagPlinth2);
  const flagPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.085, 7.6, 10)), stainlessMat);
  flagPole.position.y = 4.05;
  flagPole.castShadow = true;
  flagGrp.add(flagPole);
  const flagFinial = new THREE.Mesh(track(new THREE.SphereGeometry(0.11, 10, 10)), goldAccentMat);
  flagFinial.position.y = 7.9;
  flagGrp.add(flagFinial);
  const flagRed = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.6, 0.48)),
    new THREE.MeshStandardMaterial({ color: 0xdc2626, side: THREE.DoubleSide, roughness: 0.68 })
  );
  flagRed.position.set(0.8, 7.45, 0);
  flagGrp.add(flagRed);
  const flagWhite = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.6, 0.48)),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, side: THREE.DoubleSide, roughness: 0.68 })
  );
  flagWhite.position.set(0.8, 6.97, 0);
  flagGrp.add(flagWhite);
  jalanGroup.add(flagGrp);

  // 2. U-Shaped Multi-Story School Buildings (Strictly Behind & Flanking the Field, Zero Overlap)
  const uCampusGrp = new THREE.Group();
  uCampusGrp.position.set(SCHOOL_U_SHIFT, 0.04, 0);
  jalanGroup.add(uCampusGrp);

  // A. Gedung Utama (Main Central Building, 3 Stories): u in [32.2, 38.4] local ([42.2, 48.4] global), s in [-3.6, +7.6]
  const mainCenterU = 35.3;
  const mainCenterS = 2.0;
  // Flush ground veranda apron (topY = 0.18 in jalanGroup, i.e., 0.14 inside uCampusGrp)
  const mainPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(9.0, 0.14, 12.2)), walkwayStoneMat);
  mainPlinth.position.set(mainCenterU - 1.1, 0.07, mainCenterS);
  mainPlinth.receiveShadow = true;
  uCampusGrp.add(mainPlinth);

  const mainHall = new THREE.Mesh(track(new THREE.BoxGeometry(6.2, 10.2, 11.2)), schoolWall3FMat);
  mainHall.position.set(mainCenterU, 5.24, mainCenterS);
  mainHall.castShadow = true;
  mainHall.receiveShadow = true;
  uCampusGrp.add(mainHall);

  // Grand Front Main Entrance Double Glass Doors + Portico Frame at (u = 32.18, s = 2.0)
  const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 2.85, 2.8)), wallStoneMat);
  doorFrame.position.set(32.16, 1.56, mainCenterS);
  uCampusGrp.add(doorFrame);
  const doorGlass = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 2.45, 2.3)),
    track(new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x38bdf8, emissiveIntensity: 0.25, roughness: 0.15, metalness: 0.3 }))
  );
  doorGlass.position.set(32.16, 1.38, mainCenterS);
  uCampusGrp.add(doorGlass);
  const doorMullion = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 2.45, 0.08)), ironDarkMat);
  doorMullion.position.set(32.16, 1.38, mainCenterS);
  uCampusGrp.add(doorMullion);

  // Projecting Ground Veranda + 2nd & 3rd Floor Corridor Balconies facing the Field (-u)
  for (const floorY of [3.55, 6.95]) {
    const balcDeck = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.22, 11.0)), creamTrimMat);
    balcDeck.position.set(31.52, floorY, mainCenterS);
    balcDeck.castShadow = true;
    uCampusGrp.add(balcDeck);
    const balcRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 0.85, 11.0)), wallMat);
    balcRail.position.set(30.85, floorY + 0.52, mainCenterS);
    uCampusGrp.add(balcRail);
    const balcTopRail = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.08, 11.0)), ironDarkMat);
    balcTopRail.position.set(30.85, floorY + 0.96, mainCenterS);
    uCampusGrp.add(balcTopRail);
  }
  // Veranda colonnade columns (ground to 3rd floor canopy)
  for (let pz = -2.8; pz <= 6.8; pz += 2.4) {
    const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.15, 0.17, 10.0, 10)), creamTrimMat);
    col.position.set(30.92, 5.2, pz);
    col.castShadow = true;
    uCampusGrp.add(col);
  }
  const topCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(1.55, 0.2, 11.4)), creamTrimMat);
  topCanopy.position.set(31.5, 10.42, mainCenterS);
  uCampusGrp.add(topCanopy);

  // Terracotta Pitched Gable Roof on Gedung Utama
  const mainRoofL = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.32, 12.2)), roofTileMat);
  mainRoofL.position.set(mainCenterU - 1.65, 11.0, mainCenterS);
  mainRoofL.rotation.z = 0.42;
  mainRoofL.castShadow = true;
  uCampusGrp.add(mainRoofL);
  const mainRoofR = new THREE.Mesh(track(new THREE.BoxGeometry(4.4, 0.32, 12.2)), roofTileMat);
  mainRoofR.position.set(mainCenterU + 1.65, 11.0, mainCenterS);
  mainRoofR.rotation.z = -0.42;
  mainRoofR.castShadow = true;
  uCampusGrp.add(mainRoofR);
  const mainRidge = new THREE.Mesh(track(new THREE.BoxGeometry(0.9, 0.42, 12.3)), roofTileMat);
  mainRidge.position.set(mainCenterU, 11.82, mainCenterS);
  uCampusGrp.add(mainRidge);
  const mainGableFill = new THREE.Mesh(track(new THREE.BoxGeometry(5.9, 1.4, 11.0)), creamTrimMat);
  mainGableFill.position.set(mainCenterU, 10.35, mainCenterS);
  uCampusGrp.add(mainGableFill);

  // Prominent "SEKOLAH X" Signboard on Gedung Utama Portico Canopy facing the Field
  const mainHallSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.18, 1.15, 4.8)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolSignTex, roughness: 0.32 })
  );
  mainHallSign.position.set(30.72, 10.65, mainCenterS);
  uCampusGrp.add(mainHallSign);

  // B. Two-Story Side Wing Helper (Gedung Sayap Utara & Selatan flanking the Field cleanly)
  const buildSideWing = (uMin: number, uMax: number, sMin: number, sMax: number, inwardDir: 1 | -1) => {
    const lenU = uMax - uMin;
    const widthS = sMax - sMin;
    const centerU = (uMin + uMax) / 2;
    const centerS = (sMin + sMax) / 2;
    const wallH = 6.8;

    const wPlinth = new THREE.Mesh(track(new THREE.BoxGeometry(lenU + 0.4, 0.32, widthS + 1.1)), wallStoneMat);
    wPlinth.position.set(centerU, 0.16, centerS + inwardDir * 0.45);
    wPlinth.receiveShadow = true;
    uCampusGrp.add(wPlinth);

    const wBody = new THREE.Mesh(track(new THREE.BoxGeometry(lenU, wallH, widthS)), schoolWallMat);
    wBody.position.set(centerU, 0.32 + wallH / 2, centerS);
    wBody.castShadow = true;
    wBody.receiveShadow = true;
    uCampusGrp.add(wBody);

    // 2nd Floor inward corridor balcony + colonnade columns facing the field
    const balcS = centerS + inwardDir * (widthS / 2 + 0.55);
    const railS = centerS + inwardDir * (widthS / 2 + 1.05);
    const wBalc = new THREE.Mesh(track(new THREE.BoxGeometry(lenU - 0.3, 0.2, 1.1)), creamTrimMat);
    wBalc.position.set(centerU, 3.65, balcS);
    uCampusGrp.add(wBalc);
    const wRail = new THREE.Mesh(track(new THREE.BoxGeometry(lenU - 0.3, 0.78, 0.1)), wallMat);
    wRail.position.set(centerU, 4.14, railS);
    uCampusGrp.add(wRail);
    const wEaveCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(lenU, 0.18, 1.2)), creamTrimMat);
    wEaveCanopy.position.set(centerU, 7.05, balcS);
    uCampusGrp.add(wEaveCanopy);

    for (let cu = uMin + 0.8; cu <= uMax - 0.8; cu += 2.2) {
      const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.15, 6.7, 8)), creamTrimMat);
      col.position.set(cu, 3.65, railS - inwardDir * 0.05);
      col.castShadow = true;
      uCampusGrp.add(col);
    }

    // Terracotta pitched gable roof running seamlessly along u into Gedung Utama
    const roofSlopeN = new THREE.Mesh(track(new THREE.BoxGeometry(lenU + 0.8, 0.28, widthS * 0.72)), roofTileMat);
    roofSlopeN.position.set(centerU, 7.75, centerS - widthS * 0.27);
    roofSlopeN.rotation.x = -0.44;
    roofSlopeN.castShadow = true;
    uCampusGrp.add(roofSlopeN);

    const roofSlopeS = new THREE.Mesh(track(new THREE.BoxGeometry(lenU + 0.8, 0.28, widthS * 0.72)), roofTileMat);
    roofSlopeS.position.set(centerU, 7.75, centerS + widthS * 0.27);
    roofSlopeS.rotation.x = 0.44;
    roofSlopeS.castShadow = true;
    uCampusGrp.add(roofSlopeS);

    const wingRidge = new THREE.Mesh(track(new THREE.BoxGeometry(lenU + 0.85, 0.36, 0.75)), roofTileMat);
    wingRidge.position.set(centerU, 8.32, centerS);
    uCampusGrp.add(wingRidge);

    const gablePlug = new THREE.Mesh(track(new THREE.BoxGeometry(lenU - 0.2, 1.15, widthS - 0.2)), creamTrimMat);
    gablePlug.position.set(centerU, 7.35, centerS);
    uCampusGrp.add(gablePlug);
  };

  // North Wing: u in [24.0, 32.2] local ([34.0, 42.2] global), s in [-7.6, -3.6] (faces +s toward field)
  buildSideWing(24.0, 32.2, -7.6, -3.6, 1);
  // South Wing: u in [24.0, 32.2] local ([34.0, 42.2] global), s in [+7.6, +11.4] (faces -s toward field)
  buildSideWing(24.0, 32.2, 7.6, 11.4, -1);

  // 3. Dedicated School Gardens & Landscaping (Taman Sekolah: flower beds, tropical trees, stone paths, benches)
  const gardenTreeTrunkMat = track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 }));
  const gardenLeafMat1 = track(new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.82 }));
  const gardenLeafMat2 = track(new THREE.MeshStandardMaterial({ color: 0x43a047, roughness: 0.8 }));
  const shrubLeafMat = track(new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85 }));
  const flowerColors = [0xf43f5e, 0xfacc15, 0xd946ef, 0xfb923c];
  const flowerMats = flowerColors.map((c) => track(new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 })));

  const addGardenTree = (u: number, s: number, scale = 1.0) => {
    const tGrp = new THREE.Group();
    tGrp.position.set(u, 0.04, s);
    const trunk = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16 * scale, 0.24 * scale, 2.2 * scale, 7)), gardenTreeTrunkMat);
    trunk.position.y = 1.1 * scale;
    trunk.castShadow = true;
    tGrp.add(trunk);
    const crown1 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.35 * scale, 1)), gardenLeafMat1);
    crown1.position.y = 2.8 * scale;
    crown1.castShadow = true;
    tGrp.add(crown1);
    const crown2 = new THREE.Mesh(track(new THREE.DodecahedronGeometry(1.0 * scale, 1)), gardenLeafMat2);
    crown2.position.set(0.35 * scale, 3.45 * scale, -0.25 * scale);
    crown2.castShadow = true;
    tGrp.add(crown2);
    jalanGroup.add(tGrp);
  };

  const addFlowerShrub = (u: number, s: number, idx: number, scale = 1.0) => {
    const sGrp = new THREE.Group();
    sGrp.position.set(u, 0.14, s);
    const bush = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.42 * scale, 0)), shrubLeafMat);
    bush.position.y = 0.26 * scale;
    sGrp.add(bush);
    const fMat = flowerMats[idx % flowerMats.length];
    for (const [ox, oy, oz] of [
      [0.16, 0.44, 0.14],
      [-0.18, 0.38, -0.12],
      [0.04, 0.5, -0.16],
    ]) {
      const blossom = new THREE.Mesh(track(new THREE.SphereGeometry(0.11 * scale, 6, 6)), fMat);
      blossom.position.set(ox * scale, oy * scale, oz * scale);
      sGrp.add(blossom);
    }
    jalanGroup.add(sGrp);
  };

  const addGardenBed = (uCenter: number, sCenter: number, uSize: number, sSize: number) => {
    const rim = new THREE.Mesh(track(new THREE.BoxGeometry(uSize, 0.18, sSize)), stoneBorderMat);
    rim.position.set(uCenter, 0.1, sCenter);
    rim.receiveShadow = true;
    jalanGroup.add(rim);
    const soil = new THREE.Mesh(track(new THREE.BoxGeometry(uSize - 0.24, 0.19, sSize - 0.24)), soilBedMat);
    soil.position.set(uCenter, 0.11, sCenter);
    jalanGroup.add(soil);
  };

  const addParkBench = (u: number, s: number, rotY: number) => {
    const bGrp = new THREE.Group();
    bGrp.position.set(u, 0.14, s);
    bGrp.rotation.y = rotY;
    const seat = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 0.08, 1.5)), woodBenchMat);
    seat.position.y = 0.42;
    bGrp.add(seat);
    const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.45, 1.5)), woodBenchMat);
    back.position.set(-0.24, 0.68, 0);
    bGrp.add(back);
    for (const lz of [-0.6, 0.6]) {
      const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.4, 0.08)), ironDarkMat);
      leg.position.set(0, 0.2, lz);
      bGrp.add(leg);
    }
    jalanGroup.add(bGrp);
  };

  // Front fence flower beds flanking the entrance
  addGardenBed(15.55 + SCHOOL_U_SHIFT, -19.2, 1.1, 9.8);
  addGardenBed(15.55 + SCHOOL_U_SHIFT, 5.2, 1.1, 22.8);
  for (let fs = -23.0; fs <= -15.0; fs += 2.0) {
    addFlowerShrub(15.55 + SCHOOL_U_SHIFT, fs, Math.abs(Math.round(fs)), 0.9);
  }
  for (let fs = -5.4; fs <= 16.0; fs += 2.2) {
    addFlowerShrub(15.55 + SCHOOL_U_SHIFT, fs, Math.abs(Math.round(fs * 2)), 0.95);
  }

  // Taman Sekolah North Plaza (behind Pos Satpam, with stone garden walk, trees, flowers, benches)
  addGardenBed(20.6 + SCHOOL_U_SHIFT, -15.8, 3.6, 5.4);
  const tamanPath = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.1, 5.4)), walkwayStoneMat);
  tamanPath.position.set(17.7 + SCHOOL_U_SHIFT, 0.08, -15.8);
  jalanGroup.add(tamanPath);
  addGardenTree(20.8 + SCHOOL_U_SHIFT, -17.2, 1.05);
  addGardenTree(21.2 + SCHOOL_U_SHIFT, -14.2, 0.92);
  addGardenTree(17.2 + SCHOOL_U_SHIFT, -20.5, 0.88);
  for (let i = 0; i < 6; i++) {
    addFlowerShrub(19.5 + SCHOOL_U_SHIFT + (i % 2) * 1.6, -17.5 + i * 0.8, i, 1.05);
  }
  addParkBench(18.5 + SCHOOL_U_SHIFT, -16.8, 0);
  addParkBench(18.5 + SCHOOL_U_SHIFT, -14.6, 0);

  // Relocated North Courtyard Garden Bed & Bench cleanly away from s = -2.7 and u = 31.4/40.1 guiding blocks!
  addGardenBed(27.5 + SCHOOL_U_SHIFT, -10.2, 6.2, 1.2);
  for (let i = 0; i < 4; i++) {
    addFlowerShrub(25.2 + SCHOOL_U_SHIFT + i * 1.5, -10.2, i, 0.85);
  }
  addParkBench(18.5 + SCHOOL_U_SHIFT, -12.6, 0);

  // South Courtyard Garden Strip & Bench along South side of the Sports Field (0 tactile overlap)
  addGardenBed(24.5 + SCHOOL_U_SHIFT, 6.95, 6.8, 0.85);
  for (let i = 0; i < 4; i++) {
    addFlowerShrub(21.8 + SCHOOL_U_SHIFT + i * 1.8, 6.95, i + 2, 0.8);
  }
  addParkBench(19.3 + SCHOOL_U_SHIFT, 7.25, -Math.PI / 2);

  // South-East Campus Garden Corner (s in [12.8, 17.5], u in [27.0, 33.0] — cleanly inside compound)
  addGardenBed(19.4 + SCHOOL_U_SHIFT, 14.8, 4.4, 4.2);
  addGardenTree(18.2 + SCHOOL_U_SHIFT, 15.8, 1.0);
  addGardenTree(21.0 + SCHOOL_U_SHIFT, 14.2, 0.9);
  addGardenTree(15.8 + SCHOOL_U_SHIFT, 18.2, 0.85);
  for (let i = 0; i < 5; i++) {
    addFlowerShrub(18.0 + SCHOOL_U_SHIFT + (i % 3) * 1.2, 13.6 + Math.floor(i / 3) * 2.2, i + 1, 1.0);
  }
  addParkBench(16.9 + SCHOOL_U_SHIFT, 13.8, 0);

  // 10. Jalan Citra Bakti (II) along upper-right perimeter of Sekolah X merging directly into widened NE flat bus-lane road
  // Origin sits at T-junction on Jalan Pendidikan NE curb (s = 60.0, u = 17.6 => x = 54.87, z = 29.98). Runs north to lz = -480.
  const citraGroup = new THREE.Group();
  citraGroup.position.set(CITRA_GROUP_X, 0, CITRA_GROUP_Z);
  citraGroup.rotation.y = CITRA_GROUP_ROT_Y;
  worldGroup.add(citraGroup);

  const lzAtPendidikanU = (lx: number, uTarget: number) =>
    (lx * (cosCitra + sinCitra) + (WIDEN_NE_INNER_U - uTarget) * Math.SQRT2) / (cosCitra - sinCitra);

  const citraRoadZMaxL = lzAtPendidikanU(-7.0, WIDEN_NE_INNER_U);
  const citraRoadZMaxR = lzAtPendidikanU(7.0, WIDEN_NE_INNER_U);
  const citraRoad = new THREE.Mesh(
    createMiteredTopGeo(-7.0, 7.0, CITRA_Z_MIN, CITRA_Z_MIN, citraRoadZMaxL, citraRoadZMaxR, 0.023, 14.0, 14.0),
    asphaltMat
  );
  citraRoad.receiveShadow = true;
  citraGroup.add(citraRoad);

  const citraZebraZ = -27.5;
  const citraDashZ: number[] = [];
  for (let cz = CITRA_Z_MIN + 8; cz <= -8; cz += 7.0) {
    if (Math.abs(cz - citraZebraZ) < 5.0) continue; // Skip Citra Bakti zebra crossing
    citraDashZ.push(cz);
  }
  const citraDashInst = new THREE.InstancedMesh(dashGeo, whitePaintMat, citraDashZ.length);
  citraDashZ.forEach((cz, idx) => {
    _dashDummy.position.set(0, 0.048, cz);
    _dashDummy.rotation.set(-Math.PI / 2, 0, 0);
    _dashDummy.scale.setScalar(1);
    _dashDummy.updateMatrix();
    citraDashInst.setMatrixAt(idx, _dashDummy.matrix);
  });
  citraGroup.add(citraDashInst);

  // Exact asphalt-edge side-road cuts along Jalan Citra Bakti (eliminating all corner grass gaps)
  const citraSideRoadCuts: Record<'w' | 'e', Array<[number, number]>> = {
    w: [[-89.38, -82.58]], // sec_north_wedge (z = -56 ± 3.4, CITRA_GROUP_Z = 29.98 => lz = -85.98 ± 3.4)
    e: [
      [-45.58, -38.38],   // sec_ne_ew_1 (z = -12 ± 3.6)
      [-95.58, -88.38],   // sec_ne_ew_2 (z = -62 ± 3.6)
      [-155.58, -148.38], // sec_ne_ew_3 (z = -122 ± 3.6)
    ],
  };

  for (const cSide of [-1, 1] as const) {
    const cxMin = cSide === 1 ? 7.0 : -12.0;
    const cxMax = cSide === 1 ? 12.0 : -7.0;
    const cZMaxA = lzAtPendidikanU(cxMin, WIDEN_NE_OUTER_U);
    const cZMaxB = lzAtPendidikanU(cxMax, WIDEN_NE_OUTER_U);
    const cuts = citraSideRoadCuts[cSide === 1 ? 'e' : 'w'];

    // Split sidewalk slab & paving cleanly around intersecting side roads
    const segBounds = splitIntervalByCuts(CITRA_Z_MIN, Math.max(cZMaxA, cZMaxB), cuts);
    segBounds.forEach(([b0, b1], idx) => {
      const isLast = idx === segBounds.length - 1;
      const zMaxA = isLast ? cZMaxA : b1;
      const zMaxB = isLast ? cZMaxB : b1;
      if (Math.min(zMaxA, zMaxB) - b0 < 0.8) return;

      const cSlab = new THREE.Mesh(
        createMiteredSlabGeo(cxMin, cxMax, b0, b0, zMaxA, zMaxB, 0, 0.18),
        concreteSideMat
      );
      cSlab.receiveShadow = true;
      citraGroup.add(cSlab);

      const cPave = new THREE.Mesh(
        createMiteredTopGeo(cxMin, cxMax, b0, b0, zMaxA, zMaxB, 0.184, 1.72, 2.2),
        concreteMat
      );
      cPave.receiveShadow = true;
      citraGroup.add(cPave);
    });

    // Steel drainage grating along Citra Bakti curbs wrapping cleanly around BOTH corners to Jalan Pendidikan grate
    const cCurbJoinZ = lzAtPendidikanU(cSide * 7.35, WIDEN_NE_OUTER_U);
    const cGrateXMin = cSide * 7.35 - 0.28;
    const cGrateXMax = cSide * 7.35 + 0.28;
    const cGrateEndA = lzAtPendidikanU(cGrateXMin, WIDEN_NE_INNER_U + 0.04);
    const cGrateEndB = lzAtPendidikanU(cGrateXMax, WIDEN_NE_INNER_U + 0.04);
    const grateSegs = splitIntervalByCuts(CITRA_Z_MIN, Math.max(cGrateEndA, cGrateEndB), cuts);
    grateSegs.forEach(([g0, g1], idx) => {
      const isLast = idx === grateSegs.length - 1;
      const gMaxA = isLast ? cGrateEndA : g1;
      const gMaxB = isLast ? cGrateEndB : g1;
      if (Math.min(gMaxA, gMaxB) - g0 < 0.8) return;
      const cGrate = new THREE.Mesh(
        createMiteredStripGeo(cGrateXMin, cGrateXMax, g0, g0, gMaxA, gMaxB, 0.188, 100.0),
        gratingMat
      );
      cGrate.receiveShadow = true;
      citraGroup.add(cGrate);
    });

    // Smart Tactile Guiding Block with LED rails extending to widened Jalan Pendidikan NE guide line (u = 19.15)
    const cGuideX = cSide * 9.2;
    const cGuideEndZ = lzAtPendidikanU(cGuideX, NE_TACTILE_WIDE_U);
    const citraGuideCuts: Array<[number, number]> = cuts.map(([c0, c1]) => [c0 - 0.5, c1 + 0.5]);
    const guidePieces = splitIntervalByCuts(CITRA_Z_MIN, cGuideEndZ, citraGuideCuts);
    guidePieces.forEach(([g0, g1], idx) => {
      const gLen = g1 - g0;
      if (gLen < 0.6) return;
      registerSmartTactileStrip(
        citraGroup,
        cGuideX,
        g0,
        cGuideX,
        g1,
        0.56,
        0.19,
        tactileGuideMat,
        `citra_${cSide}_${idx}`,
        'sidewalk',
        true
      );
      if (idx > 0) addWarningPadTo(citraGroup, cGuideX, g0, 0.192);
      addWarningPadTo(citraGroup, cGuideX, g1, 0.192);
    });

    // Dense hydraulic bollards along Sekolah X eastern perimeter & Citra Bakti (wrapping cleanly to Jalan Pendidikan corner)
    const cBollMaxZ = lzAtPendidikanU(cSide * 7.85, WIDEN_NE_INNER_U + 0.65);
    for (let bz = -80; bz <= cBollMaxZ; bz += 1.45) {
      if (Math.abs(bz - citraZebraZ) < 3.4) continue;
      if (cuts.some(([c0, c1]) => bz >= c0 - 0.5 && bz <= c1 + 0.5)) continue;
      const col = new THREE.Mesh(collarGeo, darkBaseMat);
      col.position.set(cSide * 7.85, 0.19, bz);
      citraGroup.add(col);
      const bCyl = new THREE.Mesh(bollardCylGeo, stainlessMat);
      bCyl.position.set(cSide * 7.85, 0.56, bz);
      citraGroup.add(bCyl);
    }

    for (let sz = -78; sz <= cCurbJoinZ - 4; sz += 18) {
      if (Math.abs(sz - citraZebraZ) < 4.5) continue;
      if (cuts.some(([c0, c1]) => sz + 2.5 >= c0 && sz - 2.5 <= c1)) continue;
      registerPiezoTile(citraGroup, 1.7, 4.8, cSide * 10.6, 0.189, sz);
      buildStreetLightPole(citraGroup, cSide * 11.4, 0.18, sz, -cSide);
    }
    for (let sz = -460; sz <= -96; sz += 36) {
      if (cuts.some(([c0, c1]) => sz + 1.5 >= c0 && sz - 1.5 <= c1)) continue;
      buildStreetLightPole(citraGroup, cSide * 11.4, 0.18, sz, -cSide, 0, false);
    }
  }
  // Upgraded Zebra + Pelican Crossing across Jalan Citra Bakti near Jalan Pendidikan T-junction
  const citraPelican = createRoadPelican(citraGroup, 'zebra_citra', citraZebraZ, 7.0, 7.65, 9.2, false);
  pelicans.zebra_citra = citraPelican;
  extraPelicans.push(citraPelican);
  buildSmartTactilePillar(citraGroup, 10.6, 0.18, -23.8, Math.PI);
  buildRvmStation(citraGroup, 11.0, 0.18, -82, -Math.PI / 2);
  buildRvmStation(citraGroup, 11.0, 0.18, -55, -Math.PI / 2);
  buildDecorativeCctv(citraGroup, 11.3, 0.18, -74, -Math.PI / 2);
  buildDecorativeCctv(citraGroup, 11.3, 0.18, -20, -Math.PI / 2);
  buildDecorativeCctv(citraGroup, -11.3, 0.18, -44, Math.PI / 2);
  buildSpeedSign(citraGroup, 10.6, 0.18, -50, Math.PI);
  buildSpeedSign(citraGroup, -10.6, 0.18, -40, 0);

  // 11. Intersecting Main Highway: Jalan Pembangunan (III) at z = 60.0 (directly underneath Jalan Layang)
  const pembangunanGroup = new THREE.Group();
  pembangunanGroup.position.set(0, 0, JALAN_PEMBANGUNAN_Z);
  pembangunanGroup.rotation.y = Math.PI / 2;
  worldGroup.add(pembangunanGroup);

  const pembRoadLen = ROAD_VISUAL_HALF_LEN * 2 + 40;
  const pembHalfLen = pembRoadLen / 2;
  const pembWestNorthCurbLx = JALAN_PEMBANGUNAN_Z - pembWestNorthCurbZ; // 4.28
  const pembRoadWest = new THREE.Mesh(
    createMiteredTopGeo(
      -7.0,
      pembWestNorthCurbLx,
      -pembHalfLen,
      -pembHalfLen,
      JALAN_PEMBANGUNAN_Z - (-7.0) - SIDEWALK_INNER_U * Math.SQRT2,
      JALAN_PEMBANGUNAN_Z - pembWestNorthCurbLx - SIDEWALK_INNER_U * Math.SQRT2,
      0.021,
      14.0,
      32.0
    ),
    asphaltMat
  );
  pembRoadWest.receiveShadow = true;
  pembangunanGroup.add(pembRoadWest);

  const pembRoadEast = new THREE.Mesh(
    createMiteredTopGeo(
      -7.0,
      7.0,
      JALAN_PEMBANGUNAN_Z - (-7.0) + WIDEN_NE_INNER_U * Math.SQRT2,
      JALAN_PEMBANGUNAN_Z - 7.0 + WIDEN_NE_INNER_U * Math.SQRT2,
      pembHalfLen,
      pembHalfLen,
      0.021,
      14.0,
      32.0
    ),
    asphaltMat
  );
  pembRoadEast.receiveShadow = true;
  pembangunanGroup.add(pembRoadEast);

  const pembZebraWestX = 15.5;
  const pembZebraEastX = 109.5;
  const pembDashX: number[] = [];
  for (let px = -ROAD_VISUAL_HALF_LEN; px <= ROAD_VISUAL_HALF_LEN; px += 7.0) {
    if (px > 44 && px < 92) continue; // Skip widened Jalan Pendidikan intersection
    if (Math.abs(px - pembZebraWestX) < 4.5 || Math.abs(px - pembZebraEastX) < 4.5) continue;
    pembDashX.push(px);
  }
  const pembDashInst = new THREE.InstancedMesh(dashGeo, whitePaintMat, pembDashX.length);
  pembDashX.forEach((px, idx) => {
    _dashDummy.position.set(0, 0.048, px);
    _dashDummy.rotation.set(-Math.PI / 2, 0, 0);
    _dashDummy.scale.setScalar(1);
    _dashDummy.updateMatrix();
    pembDashInst.setMatrixAt(idx, _dashDummy.matrix);
  });
  pembangunanGroup.add(pembDashInst);

  // Upgraded Zebra Crossings across Jalan Pembangunan on BOTH sides of the widened intersection (full Pelican poles, LED studs, tactile leads)
  const pembWestPelican = createRoadPelican(pembangunanGroup, 'zebra_pemb_w', pembZebraWestX, 7.0, 7.8, 9.3, false, {
    posHalfW: pembWestNorthCurbLx,
    posPoleOffset: pembWestNorthCurbLx + 0.8,
    posTactileOffset: pembWestNorthCurbLx + 2.3,
  });
  pelicans.zebra_pemb_w = pembWestPelican;
  extraPelicans.push(pembWestPelican);

  const pembEastPelican = createRoadPelican(pembangunanGroup, 'zebra_pemb_e', pembZebraEastX, 7.0, 7.8, 9.3, false);
  pelicans.zebra_pemb_e = pembEastPelican;
  extraPelicans.push(pembEastPelican);

  buildSmartTactilePillar(pembangunanGroup, -10.6, 0.18, pembZebraWestX + 4.3, 0);
  buildSmartTactilePillar(pembangunanGroup, 10.6, 0.18, pembZebraEastX - 4.8, 0);

  // Exact mitered side-road driveway cuts along Jalan Pembangunan north (pSide=+1) & south (pSide=-1) sidewalks
  const pembDiagCut: MiterCutSpec = {
    lowAt: (lx) => JALAN_PEMBANGUNAN_Z - lx - 51.6 * Math.SQRT2,
    highAt: (lx) => JALAN_PEMBANGUNAN_Z - lx - 44.4 * Math.SQRT2,
  };
  const pembMiterCuts: Record<'n' | 's', MiterCutSpec[]> = {
    n: [
      pembDiagCut,                // sec_sw_diag (45-deg mitered cut)
      flatMiterCut(114.4, 121.6), // sec_ne_ns_1 (x = 118 ± 3.6)
      flatMiterCut(174.4, 181.6), // sec_ne_ns_2 (x = 178 ± 3.6)
    ],
    s: [
      flatMiterCut(-65.6, -58.4), // sec_south_ns_w (x = -62 ± 3.6)
      pembDiagCut,                // sec_sw_diag (45-deg mitered cut)
      flatMiterCut(118.4, 125.6), // sec_south_ns_e (x = 122 ± 3.6)
    ],
  };

  for (const pSide of [-1, 1] as const) {
    const xMin = pSide === 1 ? 7.0 : -12.0;
    const xMax = pSide === 1 ? 12.0 : -7.0;
    const westXMin = pSide === 1 ? pembWestNorthCurbLx : xMin;
    const westXMax = xMax;
    const mCuts = pembMiterCuts[pSide === 1 ? 'n' : 's'];

    // Mitered boundaries where Jalan Pembangunan sidewalks meet Jalan Pendidikan outer sidewalks (u=-14.5 SW, u=+24.5 NE)
    const wZMaxA = JALAN_PEMBANGUNAN_Z - westXMin - SIDEWALK_OUTER_U * Math.SQRT2;
    const wZMaxB = JALAN_PEMBANGUNAN_Z - westXMax - SIDEWALK_OUTER_U * Math.SQRT2;
    const eZMinA = JALAN_PEMBANGUNAN_Z - xMin + WIDEN_NE_OUTER_U * Math.SQRT2;
    const eZMinB = JALAN_PEMBANGUNAN_Z - xMax + WIDEN_NE_OUTER_U * Math.SQRT2;

    const westPembSegs = splitRegionsByMiterCuts(
      [{ minA: -pembHalfLen, minB: -pembHalfLen, maxA: wZMaxA, maxB: wZMaxB }],
      westXMin,
      westXMax,
      mCuts
    );
    const eastPembSegs = splitRegionsByMiterCuts(
      [{ minA: eZMinA, minB: eZMinB, maxA: pembHalfLen, maxB: pembHalfLen }],
      xMin,
      xMax,
      mCuts
    );

    const pembSwSegs: Array<MiterRegion & { sMinX: number; sMaxX: number }> = [
      ...westPembSegs.map((seg) => ({ ...seg, sMinX: westXMin, sMaxX: westXMax })),
      ...eastPembSegs.map((seg) => ({ ...seg, sMinX: xMin, sMaxX: xMax })),
    ];

    for (const seg of pembSwSegs) {
      const pSlab = new THREE.Mesh(
        createMiteredSlabGeo(seg.sMinX, seg.sMaxX, seg.minA, seg.minB, seg.maxA, seg.maxB, 0, 0.18),
        concreteSideMat
      );
      pSlab.receiveShadow = true;
      pembangunanGroup.add(pSlab);

      const pPave = new THREE.Mesh(
        createMiteredTopGeo(seg.sMinX, seg.sMaxX, seg.minA, seg.minB, seg.maxA, seg.maxB, 0.184, 1.72, 2.2),
        concreteMat
      );
      pPave.receiveShadow = true;
      pembangunanGroup.add(pPave);
    }

    // Curb grating trimmed to exact mitered curb intersections & side-road openings
    const curbXWest = pSide === 1 ? pembWestNorthCurbLx + 0.55 : -7.55;
    const curbXEast = pSide * 7.55;
    const gWestMin = curbXWest - 0.29;
    const gWestMax = curbXWest + 0.29;
    const gEastMin = curbXEast - 0.29;
    const gEastMax = curbXEast + 0.29;
    const curbWEndA = JALAN_PEMBANGUNAN_Z - gWestMin - (SIDEWALK_INNER_U + 0.04) * Math.SQRT2;
    const curbWEndB = JALAN_PEMBANGUNAN_Z - gWestMax - (SIDEWALK_INNER_U + 0.04) * Math.SQRT2;
    const curbEStartA = JALAN_PEMBANGUNAN_Z - gEastMin + (WIDEN_NE_INNER_U + 0.04) * Math.SQRT2;
    const curbEStartB = JALAN_PEMBANGUNAN_Z - gEastMax + (WIDEN_NE_INNER_U + 0.04) * Math.SQRT2;
    for (const [gMinX, gMaxX, baseReg] of [
      [gWestMin, gWestMax, { minA: -pembHalfLen, minB: -pembHalfLen, maxA: curbWEndA, maxB: curbWEndB }],
      [gEastMin, gEastMax, { minA: curbEStartA, minB: curbEStartB, maxA: pembHalfLen, maxB: pembHalfLen }],
    ] as const) {
      for (const gSeg of splitRegionsByMiterCuts([baseReg], gMinX, gMaxX, mCuts)) {
        const pGrate = new THREE.Mesh(
          createMiteredStripGeo(gMinX, gMaxX, gSeg.minA, gSeg.minB, gSeg.maxA, gSeg.maxB, 0.188, 100.0),
          gratingMat
        );
        pGrate.receiveShadow = true;
        pembangunanGroup.add(pGrate);
      }
    }

    // Smart Tactile Guiding Block with LED rails extending corner-to-corner into Jalan Pendidikan's guides
    const pGuideXWest = pSide === 1 ? pembWestNorthCurbLx + 2.3 : -9.3;
    const pGuideXEast = pSide * 9.3;
    const curbWEnd = JALAN_PEMBANGUNAN_Z - curbXWest - (SIDEWALK_INNER_U + 0.35) * Math.SQRT2;
    const curbEStart = JALAN_PEMBANGUNAN_Z - curbXEast + WIDEN_NE_OUTER_U * Math.SQRT2;
    const guideWEnd = JALAN_PEMBANGUNAN_Z - pGuideXWest - TACTILE_GUIDE_U * Math.SQRT2;
    const guideEStart = JALAN_PEMBANGUNAN_Z - pGuideXEast + NE_TACTILE_WIDE_U * Math.SQRT2;
    for (const [r0, r1, pStart, pEnd, gX, rIdx] of [
      [-pembHalfLen, guideWEnd, false, true, pGuideXWest, 0],
      [guideEStart, pembHalfLen, true, false, pGuideXEast, 1],
    ] as const) {
      const guideCuts: Array<[number, number]> = mCuts.map((c) => [c.lowAt(gX) - 0.5, c.highAt(gX) + 0.5]);
      const pieces = splitIntervalByCuts(r0, r1, guideCuts);
      pieces.forEach(([z0, z1], idx) => {
        const gLen = z1 - z0;
        if (gLen <= 0.6) return;
        registerSmartTactileStrip(
          pembangunanGroup,
          gX,
          z0,
          gX,
          z1,
          0.58,
          0.19,
          tactileGuideMat,
          `pemb_${pSide}_${rIdx}_${idx}`,
          'sidewalk',
          true
        );
        if (idx > 0 || pStart) addWarningPadTo(pembangunanGroup, gX, z0, 0.192);
        if (idx < pieces.length - 1 || pEnd) addWarningPadTo(pembangunanGroup, gX, z1, 0.192);
      });
    }

    // Dense hydraulic bollards along Jalan Pembangunan active corridor (skipping intersection, zebras & mitered cuts)
    const bollardXWest = pSide === 1 ? pembWestNorthCurbLx + 1.15 : -8.15;
    const bollardXEast = pSide * 8.15;
    for (const [r0, r1, bX] of [
      [-40, curbWEnd - 1.2, bollardXWest],
      [curbEStart + 0.8, 146, bollardXEast],
    ] as const) {
      const bollardCuts: Array<[number, number]> = mCuts.map((c) => [c.lowAt(bX) - 0.5, c.highAt(bX) + 0.5]);
      for (const [b0, b1] of splitIntervalByCuts(r0, r1, bollardCuts)) {
        for (let bz = b0; bz <= b1; bz += 1.45) {
          if (Math.abs(bz - pembZebraWestX) < 3.4 || Math.abs(bz - pembZebraEastX) < 3.4) continue;
          const col = new THREE.Mesh(collarGeo, darkBaseMat);
          col.position.set(bX, 0.19, bz);
          pembangunanGroup.add(col);
          const bCyl = new THREE.Mesh(bollardCylGeo, stainlessMat);
          bCyl.position.set(bX, 0.56, bz);
          pembangunanGroup.add(bCyl);
        }
      }
    }

    // Solar PV clusters & streetlights along Jalan Pembangunan
    const solarXWest = pSide === 1 ? pembWestNorthCurbLx + 4.4 : -10.6;
    const solarXEast = pSide * 10.6;
    for (const [r0, r1, sX] of [
      [-64, curbWEnd - 4, solarXWest],
      [curbEStart + 4, 150, solarXEast],
    ] as const) {
      for (let sz = r0; sz <= r1; sz += 18) {
        if (Math.abs(sz - pembZebraWestX) < 4.8 || Math.abs(sz - pembZebraEastX) < 4.8) continue;
        if (isInsideMiterCuts(sz, sX, mCuts, 2.5)) continue;
        registerPiezoTile(pembangunanGroup, 1.85, 5.0, sX, 0.189, sz);
        buildStreetLightPole(pembangunanGroup, pSide * 11.4, 0.18, sz, -pSide);
      }
    }

    // Extended streetlights out to horizon edges (-460..+460)
    for (let sz = -460; sz <= 460; sz += 38) {
      if (sz >= -68 && sz <= 156) continue;
      if (isInsideMiterCuts(sz, pSide * 11.4, mCuts, 1.5)) continue;
      buildStreetLightPole(pembangunanGroup, pSide * 11.4, 0.18, sz, -pSide, 0, false);
    }
  }
  buildRvmStation(pembangunanGroup, 10.8, 0.18, -32, -Math.PI / 2);
  buildRvmStation(pembangunanGroup, -10.8, 0.18, 134, Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, 11.3, 0.18, -42, -Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, -11.3, 0.18, -28, Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, 11.3, 0.18, 130, -Math.PI / 2);
  buildSpeedSign(pembangunanGroup, 10.6, 0.18, 14, Math.PI);
  buildSpeedSign(pembangunanGroup, -10.6, 0.18, 132, 0);

  // Extended corridor streetlights along Jalan Pendidikan beyond [-56, 140] out to horizon
  for (let s = -460; s <= 460; s += 36) {
    if (s >= -64 && s <= 146) continue;
    for (const side of [-1, 1] as const) {
      const poleU = side === 1 ? 24.0 : -14.0;
      if (isInsideMiterCuts(s, poleU, pendMiterCuts[side === 1 ? 'ne' : 'sw'], 1.5)) continue;
      buildStreetLightPole(jalanGroup, poleU, 0.18, s, -side, 0, false);
    }
  }

  // 12. Elevated Overpass: Jalan Layang on the Left Half of widened NE corridor (LAYANG_U = 5.5, width = 7.4m),
  // directly beside the green grass median, leaving the Right Half (u in [10.0, 17.6]) flat for Halte Sekolah X & turning lanes!
  const overpassGrp = new THREE.Group();
  overpassGrp.position.set(LAYANG_U, 0, 0);
  jalanGroup.add(overpassGrp);

  const deckMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
  const parapetMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));

  const hazardCanvas = document.createElement('canvas');
  hazardCanvas.width = 128;
  hazardCanvas.height = 128;
  const hCtx = hazardCanvas.getContext('2d')!;
  hCtx.fillStyle = '#facc15';
  hCtx.fillRect(0, 0, 128, 128);
  hCtx.fillStyle = '#0f172a';
  for (let i = -128; i < 256; i += 32) {
    hCtx.beginPath();
    hCtx.moveTo(i, 0);
    hCtx.lineTo(i + 16, 0);
    hCtx.lineTo(i - 48, 128);
    hCtx.lineTo(i - 64, 128);
    hCtx.closePath();
    hCtx.fill();
  }
  const hazardTex = track(new THREE.CanvasTexture(hazardCanvas));
  hazardTex.colorSpace = THREE.SRGBColorSpace;
  hazardTex.anisotropy = Math.min(4, maxAniso);
  const hazardEndMat = track(new THREE.MeshStandardMaterial({ map: hazardTex, roughness: 0.45 }));

  const deckLen = LAYANG_S_DECK_S - LAYANG_S_DECK_N; // Flat elevated span from NW deck start (62) continuously to far SE map edge (480)
  const deckCenterS = (LAYANG_S_DECK_N + LAYANG_S_DECK_S) / 2;
  const deckWidth = 7.4; // u in [0.8, 8.2] directly beside green median

  const bridgeAsphaltTex = track(asphaltTex.clone());
  bridgeAsphaltTex.repeat.set(1.5, Math.max(4, Math.round(deckLen / 16)));
  bridgeAsphaltTex.needsUpdate = true;
  const bridgeAsphaltMat = track(asphaltMat.clone());
  bridgeAsphaltMat.map = bridgeAsphaltTex;

  const bridgeSpan = new THREE.Mesh(track(new THREE.BoxGeometry(deckWidth, 0.86, deckLen)), deckMat);
  bridgeSpan.position.set(0, LAYANG_DECK_Y - 0.45, deckCenterS);
  bridgeSpan.castShadow = true;
  bridgeSpan.receiveShadow = true;
  overpassGrp.add(bridgeSpan);

  const bridgeAsphalt = new THREE.Mesh(
    track(new THREE.PlaneGeometry(deckWidth - 0.7, deckLen)),
    bridgeAsphaltMat
  );
  bridgeAsphalt.rotation.x = -Math.PI / 2;
  bridgeAsphalt.position.set(0, LAYANG_DECK_Y, deckCenterS);
  overpassGrp.add(bridgeAsphalt);

  // Double yellow center lines along elevated bridge deck
  for (const dx of [-0.14, 0.14]) {
    const dLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.11, deckLen)), dividerMat);
    dLine.rotation.x = -Math.PI / 2;
    dLine.position.set(dx, LAYANG_DECK_Y + 0.02, deckCenterS);
    overpassGrp.add(dLine);
  }
  // White directional lane arrows repeated along the extended bridge deck (toward -s)
  for (let arrowS = LAYANG_S_DECK_S - 12; arrowS >= LAYANG_S_DECK_N + 12; arrowS -= 32) {
    addRoadArrow(-1.7, arrowS, 0, overpassGrp, LAYANG_DECK_Y + 0.022);
    addRoadArrow(1.7, arrowS, 0, overpassGrp, LAYANG_DECK_Y + 0.022);
  }

  for (const sideX of [-deckWidth / 2 + 0.18, deckWidth / 2 - 0.18]) {
    const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.92, deckLen)), parapetMat);
    parapet.position.set(sideX, LAYANG_DECK_Y + 0.42, deckCenterS);
    overpassGrp.add(parapet);
  }
  // Sleek bridge street light poles along the left parapet
  for (let ls = LAYANG_S_DECK_S - 4; ls >= LAYANG_S_DECK_N + 6; ls -= 16) {
    buildStreetLightPole(overpassGrp, -deckWidth / 2 + 0.18, LAYANG_DECK_Y + 0.4, ls, 1, 0, false);
  }

  // Sleek hammerhead piers centered under flyover, strictly clear of Jalan Pembangunan (z in [53, 67]),
  // Zebra 2 (s = 68.5), and southern neighborhood street crossings (z = 98, 158)
  const pierPositions: number[] = [LAYANG_S_DECK_N, 108.0];
  for (let ps = 134.0; ps <= LAYANG_S_DECK_S - 10; ps += 34) {
    const wz = (ps - LAYANG_U) * Math.SQRT1_2;
    if (Math.abs(wz - 98.0) < 5.0 || Math.abs(wz - 158.0) < 5.0) continue;
    pierPositions.push(ps);
  }
  const pierGeo = track(new THREE.CylinderGeometry(0.7, 0.85, 5.9, 14));
  const crossCapGeo = track(new THREE.BoxGeometry(deckWidth - 0.3, 0.78, 1.25));
  for (const ps of pierPositions) {
    const pier = new THREE.Mesh(pierGeo, deckMat);
    pier.position.set(0, 2.95, ps);
    pier.castShadow = true;
    overpassGrp.add(pier);

    const crossCap = new THREE.Mesh(crossCapGeo, deckMat);
    crossCap.position.set(0, 5.5, ps);
    crossCap.castShadow = true;
    overpassGrp.add(crossCap);
  }

  // Smooth ascending North ramp in front of Sekolah X (s=18..62) only — SE end stays flat and elevated to the map edge
  const rampSpecs: Array<{ sLow: number; sHigh: number; dir: 1 | -1 }> = [
    { sLow: LAYANG_S_RAMP_N0, sHigh: LAYANG_S_DECK_N, dir: 1 },
  ];
  const rampSlabHalf = 0.24;
  for (const rs of rampSpecs) {
    const rLen = rs.sHigh - rs.sLow;
    const rDy = LAYANG_DECK_Y - 0.03;
    const rAng = Math.atan2(rDy, rLen);
    const rHyp = Math.hypot(rLen, rDy);
    const topCenterS = (rs.sLow + rs.sHigh) / 2;
    const topCenterY = (LAYANG_DECK_Y + 0.03) / 2;

    const rampSub = new THREE.Group();
    rampSub.position.set(
      0,
      topCenterY - rampSlabHalf * Math.cos(rAng),
      topCenterS + rs.dir * rampSlabHalf * Math.sin(rAng)
    );
    rampSub.rotation.x = -rs.dir * rAng;

    const ramp = new THREE.Mesh(track(new THREE.BoxGeometry(deckWidth, rampSlabHalf * 2, rHyp)), deckMat);
    ramp.castShadow = true;
    rampSub.add(ramp);

    const rampRoadTop = new THREE.Mesh(track(new THREE.PlaneGeometry(deckWidth - 0.7, rHyp)), asphaltMat);
    rampRoadTop.rotation.x = -Math.PI / 2;
    rampRoadTop.position.y = rampSlabHalf + 0.01;
    rampSub.add(rampRoadTop);

    // Continuous double yellow center lines on ramp
    for (const dx of [-0.14, 0.14]) {
      const rYellow = new THREE.Mesh(track(new THREE.PlaneGeometry(0.11, rHyp)), dividerMat);
      rYellow.rotation.x = -Math.PI / 2;
      rYellow.position.set(dx, rampSlabHalf + 0.018, 0);
      rampSub.add(rYellow);
    }

    // White directional road arrows on both lanes near ramp approach & mid-ramp
    for (const az of [-rHyp * 0.34, 0, rHyp * 0.34]) {
      addRoadArrow(-1.7, az, 0, rampSub, rampSlabHalf + 0.02);
      addRoadArrow(1.7, az, 0, rampSub, rampSlabHalf + 0.02);
    }

    const lowEndZ = -rs.dir * (rHyp / 2 - 0.42);
    for (const sx of [-deckWidth / 2 + 0.18, deckWidth / 2 - 0.18]) {
      const rParapet = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.82, rHyp)), parapetMat);
      rParapet.position.set(sx, rampSlabHalf + 0.38, 0);
      rampSub.add(rParapet);

      // Black-and-yellow striped hazard end pillar at North ramp mouth (s = 18.0)
      const hazardCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 0.88, 0.84)), hazardEndMat);
      hazardCap.position.set(sx, rampSlabHalf + 0.41, lowEndZ);
      rampSub.add(hazardCap);
    }

    // Streetlight poles rising along ramp left parapet
    for (let lz = -rHyp / 2 + 9; lz <= rHyp / 2 - 6; lz += 14) {
      buildStreetLightPole(rampSub, -deckWidth / 2 + 0.18, rampSlabHalf + 0.38, lz, 1, 0, false);
    }
    overpassGrp.add(rampSub);
  }

  // 12B. Secondary Neighborhood Streets Grid (flush asphalt connections into main roads, zero curb overlap/Z-fighting)
  const secRoadMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.88 }));
  const secCurbMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 }));
  for (const seg of SECONDARY_ROAD_SEGMENTS) {
    const dx = seg.bx - seg.ax;
    const dz = seg.bz - seg.az;
    const len = Math.hypot(dx, dz);
    if (len < 1) continue;
    const angle = Math.atan2(dx, dz);
    const secGrp = new THREE.Group();
    secGrp.position.set((seg.ax + seg.bx) / 2, 0, (seg.az + seg.bz) / 2);
    secGrp.rotation.y = angle;

    const isDiag = Math.abs(dx) > 1 && Math.abs(dz) > 1;
    const isEastWest = Math.abs(dx) >= Math.abs(dz);
    const yLayer = isDiag ? 0.015 : isEastWest ? 0.011 : 0.013;

    // Non-overlapping outer sidewalk curbs flanking the asphalt edge (never underneath asphalt)
    for (const cSide of [-1, 1] as const) {
      const secCurb = new THREE.Mesh(track(new THREE.PlaneGeometry(seg.sidewalkWidth, len)), secCurbMat);
      secCurb.rotation.x = -Math.PI / 2;
      secCurb.position.set(cSide * (seg.roadHalfWidth + seg.sidewalkWidth * 0.5), yLayer - 0.004, 0);
      secCurb.receiveShadow = true;
      secGrp.add(secCurb);
    }

    const secAsphalt = new THREE.Mesh(track(new THREE.PlaneGeometry(seg.roadHalfWidth * 2, len)), secRoadMat);
    secAsphalt.rotation.x = -Math.PI / 2;
    secAsphalt.position.y = yLayer;
    secAsphalt.receiveShadow = true;
    secGrp.add(secAsphalt);

    worldGroup.add(secGrp);
  }

  // 13. Shade Trees (InstancedMesh across full urban district, strictly outside roads & sidewalks)
  const treePositions: Array<{ x: number; z: number; s: number }> = [];
  for (let s = -320; s <= 320; s += 14) {
    if (s < -28 || s > 39) {
      const p1 = suToWorld(s, 26.5);
      if (isPointClearOfAllRoads(p1.x, p1.z, 1.2)) {
        treePositions.push({ x: p1.x, z: p1.z, s: 0.9 + (Math.abs(s) % 3) * 0.12 });
      }
    }
    const p2 = suToWorld(s, -16.5);
    if (isPointClearOfAllRoads(p2.x, p2.z, 1.2)) {
      treePositions.push({ x: p2.x, z: p2.z, s: 0.85 + (Math.abs(s) % 4) * 0.1 });
    }
  }
  for (let gx = -320; gx <= 320; gx += 32) {
    for (let gz = -320; gz <= 320; gz += 32) {
      if (gx > 0 && gx < 48 && gz > -52 && gz < 16) continue;
      const tx = gx + ((Math.abs(gx * 7 + gz * 3) % 11) - 5);
      const tz = gz + ((Math.abs(gx * 3 + gz * 13) % 11) - 5);
      if (isPointClearOfAllRoads(tx, tz, 1.5)) {
        treePositions.push({ x: tx, z: tz, s: 0.9 + ((Math.abs(gx + gz) % 3) * 0.15) });
      }
    }
  }
  const trunkInst = new THREE.InstancedMesh(
    track(new THREE.CylinderGeometry(0.18, 0.3, 2.3, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0x6b3a1a, roughness: 0.92 })),
    treePositions.length
  );
  const crownGeo1 = track(new THREE.IcosahedronGeometry(1.42, 1));
  const crownGeo2 = track(new THREE.IcosahedronGeometry(1.05, 1));
  const crownGeo3 = track(new THREE.IcosahedronGeometry(0.95, 1));
  const crownMat1 = track(new THREE.MeshStandardMaterial({ color: 0x3b8c36, roughness: 0.86 }));
  const crownMat2 = track(new THREE.MeshStandardMaterial({ color: 0x4ca642, roughness: 0.84 }));
  const crownInst = new THREE.InstancedMesh(crownGeo1, crownMat1, treePositions.length);
  const crownInst2 = new THREE.InstancedMesh(crownGeo2, crownMat2, treePositions.length);
  const crownInst3 = new THREE.InstancedMesh(crownGeo3, crownMat2, treePositions.length);

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  treePositions.forEach((tp, idx) => {
    const yaw = (idx * 1.7) % (Math.PI * 2);
    dummy.position.set(tp.x, 1.15 * tp.s, tp.z);
    dummy.rotation.set(0, yaw, 0);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, 3.05 * tp.s, tp.z);
    dummy.scale.set(tp.s * 1.12, tp.s * 0.92, tp.s * 1.12);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x + Math.cos(yaw) * 0.65 * tp.s, 3.55 * tp.s, tp.z + Math.sin(yaw) * 0.65 * tp.s);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    crownInst2.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x - Math.cos(yaw) * 0.55 * tp.s, 2.85 * tp.s, tp.z - Math.sin(yaw) * 0.55 * tp.s);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    crownInst3.setMatrixAt(idx, dummy.matrix);

    color.setHSL(0.31 + (idx % 3) * 0.014, 0.46, 0.35 + (idx % 2) * 0.04);
    crownInst.setColorAt(idx, color);
    color.setHSL(0.32 + (idx % 3) * 0.014, 0.48, 0.4 + (idx % 2) * 0.04);
    crownInst2.setColorAt(idx, color);
    crownInst3.setColorAt(idx, color);
  });
  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  crownInst2.castShadow = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  crownInst2.computeBoundingSphere();
  crownInst3.computeBoundingSphere();
  worldGroup.add(trunkInst, crownInst, crownInst2, crownInst3);

  // 13B. Detailed Surrounding Urban Architecture + Seamless Outer City Grid (all footprints verified clear of ALL roads)
  const rukoMat = track(new THREE.MeshStandardMaterial({ map: rukoFacadeTex, roughness: 0.65, metalness: 0.08 }));
  const officeMat = track(new THREE.MeshStandardMaterial({ map: officeFacadeTex, roughness: 0.22, metalness: 0.55 }));
  const resMat = track(new THREE.MeshStandardMaterial({ map: resFacadeTex, roughness: 0.78 }));
  const awningColors = [0x0284c7, 0xd97706, 0x059669, 0xdc2626];

  const urbanSpecs: Array<{
    x: number;
    z: number;
    w: number;
    h: number;
    d: number;
    rotY: number;
    style: 'ruko' | 'office' | 'residential';
    idx: number;
  }> = [
    { x: -38, z: -2, w: 12, h: 10, d: 9, rotY: Math.PI / 4, style: 'ruko', idx: 0 },
    { x: -45, z: 10, w: 11, h: 14, d: 11, rotY: Math.PI / 4, style: 'office', idx: 1 },
    { x: -25, z: 10, w: 9, h: 7.5, d: 8.5, rotY: Math.PI / 4, style: 'ruko', idx: 2 },
    { x: -46, z: -20, w: 12, h: 9.5, d: 10, rotY: Math.PI / 4, style: 'residential', idx: 3 },
    { x: -6, z: -52, w: 12, h: 10.5, d: 9, rotY: Math.PI / 4, style: 'ruko', idx: 4 },
    { x: 10, z: -44, w: 12, h: 14, d: 10, rotY: Math.PI / 4, style: 'office', idx: 5 },
    { x: 76, z: -30, w: 13, h: 13, d: 11, rotY: CITRA_GROUP_ROT_Y, style: 'office', idx: 6 },
    { x: 80, z: 10, w: 12, h: 9, d: 11, rotY: CITRA_GROUP_ROT_Y, style: 'ruko', idx: 7 },
    { x: 90, z: 86, w: 14, h: 14, d: 12, rotY: 0, style: 'office', idx: 8 },
    { x: -34, z: 86, w: 14, h: 9.5, d: 11, rotY: 0, style: 'ruko', idx: 9 },
    { x: -4, z: 88, w: 12, h: 11, d: 10, rotY: Math.PI / 4, style: 'residential', idx: 10 },
    { x: -84, z: 86, w: 13, h: 8, d: 11, rotY: 0, style: 'residential', idx: 11 },
  ];

  // Fill outer city blocks across all 4 quadrants up to ±330m using strict road exclusion checks
  const isInsideSekolahZone = (wx: number, wz: number) =>
    wx > 0 && wx < 48 && wz > -52 && wz < 16;

  for (let bx = -330; bx <= 330; bx += 28) {
    for (let bz = -330; bz <= 330; bz += 26) {
      if (Math.abs(bx) < 62 && Math.abs(bz) < 62) continue; // Inner core covered by curated urbanSpecs & Sekolah X
      if (isInsideSekolahZone(bx, bz)) continue;
      const hash = Math.abs(bx * 17 + bz * 31);
      const w = 10 + (hash % 5);
      const d = 9 + ((hash >> 2) % 4);
      const h = 6.5 + ((hash >> 3) % 10);
      const rotY = bx < 0 && bz < 32 ? Math.PI / 4 : 0;
      const style = hash % 5 === 0 ? 'office' : hash % 2 === 0 ? 'ruko' : 'residential';
      urbanSpecs.push({ x: bx, z: bz, w, h, d, rotY, style, idx: hash });
    }
  }

  for (const b of urbanSpecs) {
    const clearPos =
      Math.abs(b.x) < 90 && Math.abs(b.z) < 90
        ? findClearPositionOutward(b.x, b.z, b.w, b.d, b.rotY, 3.0)
        : isFootprintClearOfAllRoads(b.x, b.z, b.w, b.d, b.rotY, 3.0)
          ? { x: b.x, z: b.z }
          : null;
    if (!clearPos || isInsideSekolahZone(clearPos.x, clearPos.z)) {
      continue;
    }
    if (!isFootprintClearOfAllRoads(clearPos.x, clearPos.z, b.w, b.d, b.rotY, 3.0)) {
      continue;
    }

    const bGrp = new THREE.Group();
    bGrp.position.set(clearPos.x, 0, clearPos.z);
    bGrp.rotation.y = b.rotY;

    const mainMat = b.style === 'office' ? officeMat : b.style === 'ruko' ? rukoMat : resMat;
    const body = new THREE.Mesh(track(new THREE.BoxGeometry(b.w, b.h, b.d)), mainMat);
    body.position.y = b.h / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    bGrp.add(body);

    const baseTrim = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 0.3, 0.45, b.d + 0.3)), wallStoneMat);
    baseTrim.position.y = 0.225;
    bGrp.add(baseTrim);

    if (b.style === 'residential') {
      const pitchRoof = new THREE.Mesh(track(new THREE.ConeGeometry(Math.max(b.w, b.d) * 0.78, 2.6, 4)), roofTileMat);
      pitchRoof.rotation.y = Math.PI / 4;
      pitchRoof.position.y = b.h + 1.3;
      pitchRoof.castShadow = true;
      bGrp.add(pitchRoof);
    } else if (b.style === 'ruko') {
      const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 0.35, 0.55, b.d + 0.35)), creamTrimMat);
      parapet.position.y = b.h + 0.27;
      bGrp.add(parapet);
      if (Math.abs(b.x) < 90 && Math.abs(b.z) < 90) {
        const awning = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.4, 0.16, b.d * 0.88)),
          track(new THREE.MeshStandardMaterial({ color: awningColors[b.idx % awningColors.length], roughness: 0.5 }))
        );
        awning.position.set(b.w / 2 + 0.65, 3.1, 0);
        awning.rotation.z = -0.25;
        bGrp.add(awning);
        const roofAc = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.75, 1.8)), wallStoneMat);
        roofAc.position.set(-b.w * 0.18, b.h + 0.8, 0);
        bGrp.add(roofAc);
      }
    } else {
      const parapetCap = new THREE.Mesh(track(new THREE.BoxGeometry(b.w + 0.24, 0.38, b.d + 0.24)), wallStoneMat);
      parapetCap.position.y = b.h + 0.19;
      bGrp.add(parapetCap);
      const penthouse = new THREE.Mesh(track(new THREE.BoxGeometry(b.w * 0.6, 1.8, b.d * 0.6)), wallStoneMat);
      penthouse.position.y = b.h + 1.1;
      penthouse.castShadow = true;
      bGrp.add(penthouse);
    }

    worldGroup.add(bGrp);
  }

  // 14. Compute exact world coordinates for Piezo Tiles & Street Lamps, plus Energy Flow Pool
  worldGroup.updateMatrixWorld(true);
  const _basisX = new THREE.Vector3();
  const _basisY = new THREE.Vector3();
  const _basisZ = new THREE.Vector3();

  for (const lamp of streetLamps) {
    lamp.pole.getWorldPosition(lamp.worldBasePos);
    lamp.bulbMesh.getWorldPosition(lamp.worldBulbPos);
  }

  const pelicanButtons: PelicanButtonTarget[] = [];
  const _pelicanBtnWorldPos = new THREE.Vector3();
  for (const rb of registeredPelicanButtons) {
    rb.pushMesh.getWorldPosition(_pelicanBtnWorldPos);
    pelicanButtons.push({
      id: rb.id,
      pelicanId: rb.pelicanId,
      x: _pelicanBtnWorldPos.x,
      z: _pelicanBtnWorldPos.z,
    });
  }

  const rvmLandmarks: Array<{ id: string; x: number; z: number }> = [];
  const _rvmWorldPos = new THREE.Vector3();
  registeredRvmGroups.forEach((rg, idx) => {
    rg.getWorldPosition(_rvmWorldPos);
    rvmLandmarks.push({
      id: `rvm-station-${idx}`,
      x: _rvmWorldPos.x,
      z: _rvmWorldPos.z,
    });
  });

  for (const tile of piezoTiles) {
    tile.mesh.getWorldPosition(tile.worldPos);
    tile.mesh.matrixWorld.extractBasis(_basisX, _basisY, _basisZ);
    tile.worldRight.set(_basisX.x, 0, _basisX.z).normalize();
    tile.worldForward.set(_basisY.x, 0, _basisY.z).normalize();

    let bestIdx = 0;
    let bestD2 = Infinity;
    for (let i = 0; i < streetLamps.length; i++) {
      const lp = streetLamps[i].worldBasePos;
      const dx = lp.x - tile.worldPos.x;
      const dz = lp.z - tile.worldPos.z;
      const d2 = dx * dx + dz * dz;
      if (d2 < bestD2) {
        bestD2 = d2;
        bestIdx = i;
      }
    }
    tile.nearestLampIndex = bestIdx;
  }

  const conduitGeo = track(new THREE.BoxGeometry(0.16, 0.04, 1));
  const riserGeo = track(new THREE.CylinderGeometry(0.12, 0.14, 1, 8));
  const orbCoreGeo = track(new THREE.SphereGeometry(0.15, 10, 8));
  const orbAuraGeo = track(new THREE.SphereGeometry(0.34, 10, 8));
  const energyPulses: EnergyPulseVisual[] = [];

  for (let i = 0; i < 16; i++) {
    const pGrp = new THREE.Group();
    pGrp.visible = false;

    const groundConduitMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const groundConduit = new THREE.Mesh(conduitGeo, groundConduitMat);
    pGrp.add(groundConduit);

    const poleRiserMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );
    const poleRiser = new THREE.Mesh(riserGeo, poleRiserMat);
    pGrp.add(poleRiser);

    const orbs: EnergyPulseVisual['orbs'] = [];
    for (let oi = 0; oi < 3; oi++) {
      const oGrp = new THREE.Group();
      const coreMat = track(
        new THREE.MeshBasicMaterial({
          color: 0xf0f9ff,
          transparent: true,
          opacity: 0.95,
        })
      );
      const auraMat = track(
        new THREE.MeshBasicMaterial({
          color: oi === 1 ? 0xfde047 : 0x22d3ee,
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      oGrp.add(new THREE.Mesh(orbCoreGeo, coreMat));
      oGrp.add(new THREE.Mesh(orbAuraGeo, auraMat));
      pGrp.add(oGrp);
      orbs.push({ group: oGrp, coreMat, auraMat });
    }

    worldGroup.add(pGrp);
    energyPulses.push({
      group: pGrp,
      groundConduit,
      groundConduitMat,
      poleRiser,
      poleRiserMat,
      orbs,
      active: false,
      progress: 0,
      duration: 0.9,
      startPos: new THREE.Vector3(),
      lampBasePos: new THREE.Vector3(),
      lampBulbPos: new THREE.Vector3(),
      targetLampIndex: 0,
      boosted: false,
    });
  }

  const energyBoostLights: THREE.PointLight[] = [];
  for (let i = 0; i < 3; i++) {
    const boostPt = new THREE.PointLight(0xe0f2fe, 0, 26, 1.5);
    worldGroup.add(boostPt);
    energyBoostLights.push(boostPt);
  }

  // 14B. Build Instanced Smart Tactile LED Rails, World-Space Guidance Nodes, and Dynamic Glow Slot Pool
  if (pendingSmartTactileBars.length > 0) {
    const ledBarGeo = track(new THREE.BoxGeometry(0.06, 0.024, 1));
    const ledBarInst = new THREE.InstancedMesh(ledBarGeo, smartTactileLedMat, pendingSmartTactileBars.length);
    const _ledDummy = new THREE.Object3D();
    const _worldMat = new THREE.Matrix4();
    const _localMat = new THREE.Matrix4();
    const _localQuat = new THREE.Quaternion();
    const _localEuler = new THREE.Euler();
    const _localScale = new THREE.Vector3();
    const _wPos = new THREE.Vector3();
    const _wQuat = new THREE.Quaternion();
    const _wScale = new THREE.Vector3();

    pendingSmartTactileBars.forEach((bar, idx) => {
      _localEuler.set(0, bar.yaw, 0);
      _localQuat.setFromEuler(_localEuler);
      _localScale.set(1, 1, bar.len);
      _localMat.compose(bar.localPos, _localQuat, _localScale);
      _worldMat.multiplyMatrices(bar.parent.matrixWorld, _localMat);
      _worldMat.decompose(_wPos, _wQuat, _wScale);
      _ledDummy.position.copy(_wPos);
      _ledDummy.quaternion.copy(_wQuat);
      _ledDummy.scale.copy(_wScale);
      _ledDummy.updateMatrix();
      ledBarInst.setMatrixAt(idx, _ledDummy.matrix);
    });
    ledBarInst.computeBoundingSphere();
    worldGroup.add(ledBarInst);
  }

  const _nodeWorldQuat = new THREE.Quaternion();
  pendingSmartTactileNodes.forEach((node, idx) => {
    const worldPos = node.localPos.clone().applyMatrix4(node.parent.matrixWorld);
    node.parent.getWorldQuaternion(_nodeWorldQuat);
    const dirVec = node.localDir.clone().applyQuaternion(_nodeWorldQuat);
    dirVec.y = 0;
    if (dirVec.lengthSq() > 1e-6) dirVec.normalize();
    smartTactileNodes.push({
      id: idx,
      chainId: node.chainId,
      seqIndex: node.seqIndex,
      worldPos,
      dirVec,
      tileLen: node.tileLen,
      tileWidth: node.tileWidth,
      isJunction: node.zoneLabel === 'crosswalk' || node.zoneLabel === 'halte',
      zoneLabel: node.zoneLabel,
      activation: 0,
      cooldown: 0,
    });
  });

  const glowBarSideGeo = track(new THREE.BoxGeometry(0.085, 0.032, 1.24));
  const glowBarCenterGeo = track(new THREE.BoxGeometry(0.032, 0.028, 1.24));
  const glowHaloGeo = track(new THREE.PlaneGeometry(0.84, 1.32));
  const smartTactileGlowSlots: SmartTactileGlowSlot[] = [];

  for (let i = 0; i < 56; i++) {
    const slotGrp = new THREE.Group();
    slotGrp.visible = false;

    const ledMat = track(
      new THREE.MeshStandardMaterial({
        color: 0xfef9c3,
        emissive: 0xfde047,
        emissiveIntensity: 0,
        roughness: 0.15,
        metalness: 0.05,
      })
    );
    const haloMat = track(
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      })
    );

    for (const sideX of [-0.265, 0.265]) {
      const sideBar = new THREE.Mesh(glowBarSideGeo, ledMat);
      sideBar.position.set(sideX, 0.015, 0);
      slotGrp.add(sideBar);
    }
    const centerBar = new THREE.Mesh(glowBarCenterGeo, ledMat);
    centerBar.position.set(0, 0.014, 0);
    slotGrp.add(centerBar);

    const halo = new THREE.Mesh(glowHaloGeo, haloMat);
    halo.rotation.x = -Math.PI / 2;
    halo.position.set(0, 0.008, 0);
    slotGrp.add(halo);

    worldGroup.add(slotGrp);
    smartTactileGlowSlots.push({
      group: slotGrp,
      ledMat,
      haloMat,
    });
  }

  const smartTactileLights: THREE.PointLight[] = [];
  for (let i = 0; i < 2; i++) {
    const stLight = new THREE.PointLight(0xfde047, 0, 7.5, 1.8);
    worldGroup.add(stLight);
    smartTactileLights.push(stLight);
  }

  // 15. Litter collectible mesh map (populated & toggled dynamically)
  const litterMeshes = new Map<string, THREE.Group>();

  return {
    worldGroup,
    jalanGroup,
    haltes,
    pelicans,
    extraPelicans,
    pelicanButtons,
    rvmLandmarks,
    bollards,
    streetLightLampMat,
    streetPointLights,
    piezoTiles,
    smartTactileNodes,
    smartTactileLedMat,
    smartTactileGlowSlots,
    smartTactileLights,
    smartTactilePillarMat,
    streetLamps,
    energyPulses,
    energyBoostLights,
    cctvCones,
    cctvVisuals,
    vehicleHeadBeamMat,
    tactileGuideMat,
    tactileDotsMat,
    litterMeshes,
    contactShadowTex,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}

export function buildLitterMesh(kind: 'bottle' | 'can'): THREE.Group {
  const grp = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: kind === 'bottle' ? 0x38bdf8 : 0xf43f5e,
    roughness: 0.25,
    metalness: kind === 'can' ? 0.7 : 0.1,
    emissive: kind === 'bottle' ? 0x0284c7 : 0xbe123c,
    emissiveIntensity: 0.35,
  });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.34, 10), mat);
  body.rotation.z = Math.PI / 2;
  body.position.y = 0.11;
  grp.add(body);
  if (kind === 'bottle') {
    const cap = new THREE.Mesh(
      new THREE.CylinderGeometry(0.05, 0.05, 0.08, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 })
    );
    cap.rotation.z = Math.PI / 2;
    cap.position.set(0.2, 0.11, 0);
    grp.add(cap);
  }
  return grp;
}
