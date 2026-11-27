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
  HALTE_BYPASS_U,
  HALTE_NE_U,
  HALTE_S,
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
  ROAD_HALF_WIDTH,
  ROAD_VISUAL_HALF_LEN,
  RVM_S,
  RVM_U,
  RVM_ZONE_SPECS,
  SCHOOL_GATE_S,
  SECONDARY_ROAD_SEGMENTS,
  SIDEWALK_INNER_U,
  SIDEWALK_OUTER_U,
  STOP_LINE_OFFSET,
  TACTILE_GUIDE_U,
  WIDEN_S_END,
  WIDEN_S_FLAT_END,
  WIDEN_S_FLAT_START,
  WIDEN_S_START,
  WIDEN_SW_INNER_U,
  WIDEN_SW_OUTER_U,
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
  createPsdSignTexture,
  createSchoolCourtTexture,
  createSchoolGateSignTexture,
  createSolarPavingTexture,
  createSpeedSignTexture,
  createSteelGratingTexture,
  createTactileDotsTexture,
  createTactileGuidingTexture,
  createTerracottaRoofTexture,
  createTotemCanvasUpdater,
  createWarningSignTexture,
} from './textures';
import type { McRole, NpcKind } from './types';

export interface CharacterHandles {
  group: THREE.Group;
  leftLeg?: THREE.Object3D;
  rightLeg?: THREE.Object3D;
  leftArm?: THREE.Object3D;
  rightArm?: THREE.Object3D;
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

export interface WorldHandles {
  worldGroup: THREE.Group;
  jalanGroup: THREE.Group;
  haltes: Record<'halte_ne' | 'halte_sw', HalteHandles>;
  pelicans: Record<'zebra_1' | 'zebra_2', PelicanHandles>;
  extraPelicans: PelicanHandles[];
  bollards: Record<string, BollardVisualHandles>;
  streetLightLampMat: THREE.MeshStandardMaterial;
  streetPointLights: THREE.PointLight[];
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
 * Helper to create a composite 3-12 part humanoid character (grounded bottom-center at y=0).
 */
export function buildCharacterMesh(
  kind: McRole | NpcKind | 'officer',
  contactShadowTex: THREE.CanvasTexture
): CharacterHandles {
  const group = new THREE.Group();

  // Contact shadow disc
  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 16),
    new THREE.MeshBasicMaterial({
      map: contactShadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.45,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.018;
  group.add(shadow);

  let shirtColor = 0xf8fafc;
  let pantsColor = 0x1e3a8a;
  let skinColor = 0xe8b896;
  let hairColor = 0x1e293b;
  let scale = 1.0;

  if (kind === 'kursi_roda' || kind === 'wheelchair') {
    shirtColor = kind === 'kursi_roda' ? 0xf8fafc : 0x0284c7;
    pantsColor = 0x1e293b;
  } else if (kind === 'tunanetra' || kind === 'blind') {
    shirtColor = 0xf8fafc;
    pantsColor = 0x334155;
  } else if (kind === 'officer') {
    shirtColor = 0x0ea5e9;
    pantsColor = 0x0f172a;
  } else if (kind === 'elderly') {
    shirtColor = 0xd6d3d1;
    pantsColor = 0x44403c;
    hairColor = 0xe5e7eb;
    scale = 0.94;
  } else if (kind === 'child') {
    shirtColor = 0xfef08a;
    pantsColor = 0xb91c1c;
    scale = 0.74;
  } else if (kind === 'pregnant') {
    shirtColor = 0xf472b6;
    pantsColor = 0x4c1d95;
  }

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.72 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: shirtColor, roughness: 0.78 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: pantsColor, roughness: 0.82 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.85 });
  const metalMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.75, roughness: 0.25 });

  const bodyRoot = new THREE.Group();
  bodyRoot.scale.setScalar(scale);
  group.add(bodyRoot);

  if (kind === 'kursi_roda' || kind === 'wheelchair') {
    // Detailed 9-part wheelchair + seated passenger
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.65, roughness: 0.35 });
    const tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.88 });
    const seatMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.8 });

    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.08, 0.5), seatMat);
    seat.position.set(0, 0.48, 0);
    seat.castShadow = true;
    bodyRoot.add(seat);

    const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.08), seatMat);
    backrest.position.set(0, 0.76, -0.22);
    backrest.castShadow = true;
    bodyRoot.add(backrest);

    const wheels: THREE.Object3D[] = [];
    for (const side of [-1, 1]) {
      const wheelGrp = new THREE.Group();
      wheelGrp.position.set(side * 0.32, 0.32, -0.05);
      const tire = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.04, 8, 18), tireMat);
      tire.rotation.y = Math.PI / 2;
      wheelGrp.add(tire);
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 16), metalMat);
      rim.rotation.y = Math.PI / 2;
      wheelGrp.add(rim);
      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 10), metalMat);
      hub.rotation.z = Math.PI / 2;
      wheelGrp.add(hub);
      bodyRoot.add(wheelGrp);
      wheels.push(wheelGrp);

      // Front caster
      const caster = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.04, 12), tireMat);
      caster.rotation.z = Math.PI / 2;
      caster.position.set(side * 0.24, 0.09, 0.28);
      bodyRoot.add(caster);

      // Armrest
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.05, 0.42), frameMat);
      arm.position.set(side * 0.26, 0.68, 0);
      bodyRoot.add(arm);
    }

    // Seated torso
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.46, 0.24), shirtMat);
    torso.position.set(0, 0.78, -0.04);
    torso.castShadow = true;
    bodyRoot.add(torso);

    // Thighs & shins
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.38), pantsMat);
    legs.position.set(0, 0.56, 0.16);
    bodyRoot.add(legs);
    const shins = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.34, 0.14), pantsMat);
    shins.position.set(0, 0.34, 0.32);
    bodyRoot.add(shins);

    // Head + hair
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), skinMat);
    head.position.set(0, 1.15, -0.02);
    head.castShadow = true;
    bodyRoot.add(head);
    const hair = new THREE.Mesh(new THREE.SphereGeometry(0.148, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58), hairMat);
    hair.position.set(0, 1.17, -0.03);
    bodyRoot.add(hair);

    // Backpack
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.32, 0.12),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 })
    );
    pack.position.set(0, 0.78, -0.31);
    bodyRoot.add(pack);

    return { group, wheels };
  }

  // Standing / walking character (legs, torso, arms, head, accessories)
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.1, 0.72, 0);
  const legMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.68, 0.16), pantsMat);
  legMeshL.position.y = -0.34;
  legMeshL.castShadow = true;
  leftLeg.add(legMeshL);
  const shoeL = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.08, 0.24),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 })
  );
  shoeL.position.set(0, -0.68, 0.04);
  leftLeg.add(shoeL);
  bodyRoot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.1, 0.72, 0);
  const legMeshR = legMeshL.clone();
  const shoeR = shoeL.clone();
  rightLeg.add(legMeshR, shoeR);
  bodyRoot.add(rightLeg);

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.54, 0.24), shirtMat);
  torso.position.y = 1.02;
  torso.castShadow = true;
  bodyRoot.add(torso);

  if (kind === 'pregnant') {
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), shirtMat);
    belly.position.set(0, 0.94, 0.1);
    bodyRoot.add(belly);
  }

  if (kind === 'officer') {
    // High-vis vest stripe
    const vest = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.38, 0.26),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 })
    );
    vest.position.y = 1.02;
    bodyRoot.add(vest);
  } else if (kind === 'reguler' || kind === 'tunanetra' || kind === 'student' || kind === 'child') {
    // School backpack
    const packColor = kind === 'tunanetra' ? 0x0284c7 : kind === 'child' ? 0xec4899 : 0x1d4ed8;
    const pack = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.36, 0.14),
      new THREE.MeshStandardMaterial({ color: packColor, roughness: 0.75 })
    );
    pack.position.set(0, 1.04, -0.18);
    pack.castShadow = true;
    bodyRoot.add(pack);
  }

  const leftArm = new THREE.Group();
  leftArm.position.set(-0.27, 1.24, 0);
  const armMeshL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.48, 0.13), shirtMat);
  armMeshL.position.y = -0.22;
  leftArm.add(armMeshL);
  bodyRoot.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.27, 1.24, 0);
  const armMeshR = armMeshL.clone();
  rightArm.add(armMeshR);
  bodyRoot.add(rightArm);

  // Head + Hair / Cap / Sunglasses
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 12), skinMat);
  head.position.y = 1.46;
  head.castShadow = true;
  bodyRoot.add(head);

  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.156, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hair.position.set(0, 1.48, -0.01);
  bodyRoot.add(hair);

  if (kind === 'officer') {
    const capBrim = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.18),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.5 })
    );
    capBrim.position.set(0, 1.56, 0.1);
    bodyRoot.add(capBrim);
  }

  let cane: THREE.Object3D | undefined;
  if (kind === 'tunanetra' || kind === 'blind') {
    // Dark accessibility sunglasses
    const glasses = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.06, 0.06),
      new THREE.MeshStandardMaterial({ color: 0x020617, roughness: 0.15, metalness: 0.4 })
    );
    glasses.position.set(0, 1.47, 0.13);
    bodyRoot.add(glasses);

    // Realistic white cane angled downward from hand (y=0.80) so tip sweeps ~4cm above ground
    const caneGrp = new THREE.Group();
    caneGrp.position.set(0, -0.44, 0.05);
    const caneTilt = new THREE.Group();
    caneTilt.rotation.x = -0.88; // Negative X rotation angles local -Y forward (+Z) and downward (-Y)
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(0.013, 0.013, 1.01, 8),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 })
    );
    shaft.position.set(0, -0.505, 0);
    caneTilt.add(shaft);
    const tip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.015, 0.015, 0.18, 8),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.3, emissive: 0x7f1d1d })
    );
    tip.position.set(0, -1.1, 0);
    caneTilt.add(tip);
    caneGrp.add(caneTilt);
    rightArm.add(caneGrp);
    cane = caneGrp;
  } else if (kind === 'elderly') {
    const walkingStick = new THREE.Mesh(
      new THREE.CylinderGeometry(0.016, 0.014, 0.85, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
    );
    walkingStick.position.set(0, -0.48, 0.12);
    rightArm.add(walkingStick);
  }

  return { group, leftLeg, rightLeg, leftArm, rightArm, cane };
}

/**
 * Composite 7-part stylized vehicle mesh (grounded bottom-center).
 */
export function buildVehicleMesh(
  kind: 'car' | 'motorcycle',
  colorHex: number,
  contactShadowTex: THREE.CanvasTexture,
  headBeamMat?: THREE.MeshBasicMaterial
): THREE.Group {
  const grp = new THREE.Group();
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.88 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.75, roughness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.12, metalness: 0.65 });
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
      new THREE.PlaneGeometry(2.2, 4.3),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    grp.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.42 });
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.62, 3.85), bodyMat);
    hull.position.y = 0.58;
    hull.castShadow = true;
    grp.add(hull);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.54, 1.95), glassMat);
    cabin.position.set(0, 1.1, -0.1);
    cabin.castShadow = true;
    grp.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.08, 1.75), bodyMat);
    roof.position.set(0, 1.38, -0.1);
    grp.add(roof);

    for (const sx of [-0.82, 0.82]) {
      for (const sz of [-1.18, 1.18]) {
        const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 14), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.position.set(sx, 0.32, sz);
        grp.add(tire);
        const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 10), rimMat);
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
    // Motorcycle + Rider (7 parts)
    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(0.85, 14),
      new THREE.MeshBasicMaterial({ map: contactShadowTex, transparent: true, depthWrite: false, opacity: 0.45 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    grp.add(shadow);

    const bodyMat = new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.32, metalness: 0.4 });
    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 1.35), bodyMat);
    chassis.position.y = 0.56;
    chassis.castShadow = true;
    grp.add(chassis);

    for (const sz of [-0.58, 0.58]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.14, 14), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(0, 0.26, sz);
      grp.add(wheel);
    }

    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 0.08), rimMat);
    handlebar.position.set(0, 0.96, 0.42);
    grp.add(handlebar);

    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.08), headMat);
    hl.position.set(0, 0.84, 0.64);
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

    // Rider torso & helmet
    const riderTorso = new THREE.Mesh(
      new THREE.BoxGeometry(0.38, 0.48, 0.24),
      new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
    );
    riderTorso.position.set(0, 1.05, -0.08);
    riderTorso.rotation.x = 0.22;
    grp.add(riderTorso);

    const helmet = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 12, 12),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.3 })
    );
    helmet.position.set(0, 1.42, 0.02);
    grp.add(helmet);
  }

  return grp;
}

/**
 * Composite 9-part BRT Bus mesh with animated sliding doors facing platform side.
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

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38, metalness: 0.25 });
  const sideMat = new THREE.MeshStandardMaterial({ map: liveryTex, roughness: 0.42, metalness: 0.2 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.1, metalness: 0.7 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x111827, roughness: 0.9 });

  // Lower deck (width 2.6m, length 9.6m -> outer side at ±1.3m)
  const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.25, 9.6), bodyMat);
  hull.position.y = 0.95;
  hull.castShadow = true;
  grp.add(hull);

  // Upper window band
  const windows = new THREE.Mesh(new THREE.BoxGeometry(2.54, 1.15, 9.2), glassMat);
  windows.position.y = 2.15;
  grp.add(windows);

  // Cool white roof + AC pods
  const roof = new THREE.Mesh(new THREE.BoxGeometry(2.58, 0.22, 9.4), whiteMat);
  roof.position.y = 2.84;
  grp.add(roof);
  const acUnit = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.24, 3.2), whiteMat);
  acUnit.position.set(0, 3.05, -0.5);
  grp.add(acUnit);

  // Livery side panels
  for (const sx of [-1.31, 1.31]) {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.05), sideMat);
    panel.rotation.y = sx > 0 ? Math.PI / 2 : -Math.PI / 2;
    panel.position.set(sx, 0.98, 0);
    grp.add(panel);
  }

  // Sliding Platform-facing Doors (placed on the -X side in local bus space since bus moves along +Z
  // Wait: let's check left-hand traffic in Indonesia!
  // Bus heading +s (dirSign = +1) is at u = -6.25 (SW side), platform curb is at u = -7.6 (-X side relative to bus).
  // Bus heading -s (dirSign = -1) is rotated 180 deg around Y, so its local -X side points to +u (+7.6, NE platform curb)!
  // So in both directions, the bus's LEFT side (local -X) faces the Halte platform curb!
  const doorMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.15,
    metalness: 0.3,
    transparent: true,
    opacity: 0.85,
  });
  const doorLeft = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.95), doorMat);
  doorLeft.position.set(-1.32, 1.4, 0.55);
  grp.add(doorLeft);

  const doorRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.0, 0.95), doorMat);
  doorRight.position.set(-1.32, 1.4, -0.55);
  grp.add(doorRight);

  // Front destination LED sign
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

  // Front headlamps & rear taillights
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

  // Wheels
  for (const sx of [-1.2, 1.2]) {
    for (const sz of [-3.2, 0.2, 3.2]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16), tireMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(sx, 0.42, sz);
      grp.add(wheel);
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
      roughness: 0.55,
      emissive: 0xfacc15,
      emissiveIntensity: 0.15,
    })
  );
  const tactileBranchMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tactileShortTex,
      roughness: 0.55,
      emissive: 0xfacc15,
      emissiveIntensity: 0.15,
    })
  );
  const tactileDotsMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tactileDotsTex,
      roughness: 0.55,
      emissive: 0xfacc15,
      emissiveIntensity: 0.18,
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

  // 1. Extended Ground Plane (seamless edge-to-edge horizon)
  const ground = new THREE.Mesh(track(new THREE.PlaneGeometry(760, 760)), grassMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  worldGroup.add(ground);

  // 2. Diagonal Main Avenue Container (Jalan Pendidikan I) - continuous edge-to-edge [-320, +320]
  // Local +X = u (SW->NE), Local +Z = s (NW->SE)
  const jalanGroup = new THREE.Group();
  jalanGroup.rotation.y = Math.PI / 4;
  worldGroup.add(jalanGroup);

  const roadLength = ROAD_VISUAL_HALF_LEN * 2 + 40;
  // Roadbed asphalt (y = 0.03) + Widened SW Wing (s in [27, 134], widening SW edge out to u = -17.6 -> 25.2m total width!)
  const roadMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(ROAD_HALF_WIDTH * 2, roadLength)), asphaltMat);
  roadMesh.rotation.x = -Math.PI / 2;
  roadMesh.position.y = 0.03;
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

  // Widened SW road wing (flush at u = -7.6, expanding cleanly out to u = -17.6 across the split overpass corridor)
  const swWingSegs: Array<[number, number, number, number, number, number]> = [
    [-SIDEWALK_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_START, WIDEN_SW_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_FLAT_START],
    [WIDEN_SW_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_FLAT_START, WIDEN_SW_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_FLAT_END],
    [WIDEN_SW_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_FLAT_END, -SIDEWALK_INNER_U, -SIDEWALK_INNER_U, WIDEN_S_END],
  ];
  for (const [ax0, ax1, az, bx0, bx1, bz] of swWingSegs) {
    const wing = new THREE.Mesh(buildQuadTopGeo(ax0, ax1, az, bx0, bx1, bz, 0.03), asphaltMat);
    wing.receiveShadow = true;
    jalanGroup.add(wing);
  }

  // Lane dashed markings (InstancedMesh across [-300, +300], skipping Jalan Pembangunan intersection z in [53, 67])
  const dashGeo = track(new THREE.PlaneGeometry(0.18, 2.8));
  const whitePaintMat = track(new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.75 }));
  const pendDashPositions: Array<{ x: number; z: number }> = [];
  const pembNorthZ = JALAN_PEMBANGUNAN_Z - 7.0;
  const pembSouthZ = JALAN_PEMBANGUNAN_Z + 7.0;
  for (const laneU of [-4.2, 0.0, 4.2]) {
    for (let s = -ROAD_VISUAL_HALF_LEN; s <= ROAD_VISUAL_HALF_LEN; s += 7.0) {
      if (laneU === 0.0 && (s < 31.0 || s > 133.0)) continue; // u=0 dashed line only in median-free ground road section
      const wz = (s - laneU) * Math.SQRT1_2;
      if (wz > pembNorthZ - 0.5 && wz < pembSouthZ + 0.5) continue;
      if (laneU > 0 && s > 56 && s < 74) continue; // Jalan Citra Bakti T-junction merge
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

  // Green central median strip (u in [-1.2, 1.2]), stopping cleanly at s=30 before the widened split corridor and resuming at s=135
  const medianMat = track(new THREE.MeshStandardMaterial({ color: 0x3f7d32, roughness: 0.9 }));
  const medianSegments: Array<{ sMin: number; sMax: number }> = [
    { sMin: -roadLength / 2, sMax: ZEBRA_1_S - 2.6 },
    { sMin: ZEBRA_1_S + 2.6, sMax: ZEBRA_2_S - 2.6 },
    { sMin: ZEBRA_2_S + 2.6, sMax: 30.0 },
    { sMin: 135.0, sMax: roadLength / 2 },
  ];
  for (const ms of medianSegments) {
    const mLen = ms.sMax - ms.sMin;
    if (mLen <= 0.5) continue;
    const mCenterS = (ms.sMin + ms.sMax) / 2;
    const medianBase = new THREE.Mesh(
      track(new THREE.BoxGeometry(MEDIAN_HALF_WIDTH * 2, 0.22, mLen)),
      medianMat
    );
    medianBase.position.set(0, 0.11, mCenterS);
    medianBase.receiveShadow = true;
    jalanGroup.add(medianBase);

    const medianCurb = new THREE.Mesh(
      track(new THREE.BoxGeometry(MEDIAN_HALF_WIDTH * 2 + 0.18, 0.14, mLen)),
      curbMat
    );
    medianCurb.position.set(0, 0.07, mCenterS);
    jalanGroup.add(medianCurb);
  }

  // Longitudinal divider & ground turning-lane markings separating the flat ground road (u in [-7.6, +7.6]) from the SW flyover half (u in [-17.6, -8.4])
  const dividerMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.72 }));
  for (const [d0, d1] of [
    [35.5, -8.0 + pembNorthZ * Math.SQRT2 - 0.6],
    [-8.0 + pembSouthZ * Math.SQRT2 + 0.6, 121.0],
  ] as const) {
    const dLen = d1 - d0;
    if (dLen <= 1.0) continue;
    for (const dx of [-8.18, -7.82]) {
      const divLine = new THREE.Mesh(track(new THREE.PlaneGeometry(0.14, dLen)), dividerMat);
      divLine.rotation.x = -Math.PI / 2;
      divLine.position.set(dx, 0.056, (d0 + d1) / 2);
      jalanGroup.add(divLine);
    }
  }
  // Turning lane arrows on flat ground half running alongside the overpass ramp
  const addRoadArrow = (lx: number, lz: number, rotZ: number) => {
    const grp = new THREE.Group();
    grp.position.set(lx, 0.058, lz);
    grp.rotation.set(-Math.PI / 2, 0, rotZ);
    const stem = new THREE.Mesh(track(new THREE.PlaneGeometry(0.28, 1.9)), whitePaintMat);
    grp.add(stem);
    const headShape = new THREE.Shape();
    headShape.moveTo(0, 1.35);
    headShape.lineTo(-0.52, 0.55);
    headShape.lineTo(0.52, 0.55);
    headShape.closePath();
    const head = new THREE.Mesh(track(new THREE.ShapeGeometry(headShape)), whitePaintMat);
    grp.add(head);
    jalanGroup.add(grp);
  };
  addRoadArrow(4.2, 46.0, 0);
  addRoadArrow(5.5, 62.0, -Math.PI / 4);
  addRoadArrow(-3.5, 52.0, 0);
  addRoadArrow(-3.5, 108.0, Math.PI);
  addRoadArrow(4.2, 114.0, Math.PI);
  addRoadArrow(5.5, 104.0, -Math.PI * 0.75);

  // Median ornamental shrubs (InstancedMesh across full corridor, skipping zebras & divided flyover corridor [28..137])
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.62, 1));
  const shrubMat = track(new THREE.MeshStandardMaterial({ color: 0x2e6f29, roughness: 0.88 }));
  const shrubSList: number[] = [];
  for (let s = -240; s <= 240; s += 6.5) {
    if (
      Math.abs(s - ZEBRA_1_S) < 4.5 ||
      Math.abs(s - ZEBRA_2_S) < 4.5 ||
      (s >= 28.0 && s <= 137.0)
    ) {
      continue;
    }
    shrubSList.push(s);
  }
  const medianShrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubSList.length);
  shrubSList.forEach((s, idx) => {
    _dashDummy.position.set(0, 0.58, s);
    _dashDummy.rotation.set(0, 0, 0);
    _dashDummy.scale.set(1.0, 0.75, 1.2);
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

  const addWarningPadTo = (parent: THREE.Object3D, x: number, z: number, yCenter = 0.192) => {
    const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.024, 0.72)), tactileDotsMat);
    pad.position.set(x, yCenter, z);
    parent.add(pad);
  };
  const addWarningPad = (u: number, s: number, yCenter = 0.192) => {
    addWarningPadTo(jalanGroup, u, s, yCenter);
  };

  // Exact miter formulas where Jalan Pendidikan meets Jalan Pembangunan & Jalan Citra Bakti
  const sBeforePembangunan = (u: number) => u + pembNorthZ * Math.SQRT2;
  const sAfterPembangunan = (u: number) => u + pembSouthZ * Math.SQRT2;

  const cosCitra = Math.cos(CITRA_GROUP_ROT_Y);
  const sinCitra = Math.sin(CITRA_GROUP_ROT_Y);
  const tanCitra = Math.tan(CITRA_GROUP_ROT_Y);
  const sCitraAtU = (u: number, lx: number) =>
    CITRA_JUNCTION_S -
    u * ((1 + tanCitra) / (1 - tanCitra)) +
    lx * (Math.SQRT2 / (cosCitra * (1 - tanCitra)));

  const halfRoadLen = roadLength / 2;
  const pembNorthGuideZ = JALAN_PEMBANGUNAN_Z - 9.3;
  const pembSouthGuideZ = JALAN_PEMBANGUNAN_Z + 9.3;

  // Secondary road driveway cuts along Jalan Pendidikan sidewalks
  const pendSideRoadCuts: Record<'ne' | 'sw', Array<[number, number]>> = {
    sw: [
      [-91.8, -84.2], // sec_nw_cross
      [-25.8, -18.2], // sec_sw_cross
    ],
    ne: [
      [-76.2, -61.4], // sec_north_wedge
    ],
  };

  // 3. Smart Sidewalks (Trotoar Cerdas) attached to Jalan Pendidikan local group (SW flares out to u in [-24.5, -17.6] along widened split corridor)
  for (const side of [-1, 1] as const) {
    const sideKey = side === 1 ? 'ne' : 'sw';
    const cuts = pendSideRoadCuts[sideKey];

    if (side === 1) {
      const uMin = SIDEWALK_INNER_U;
      const uMax = SIDEWALK_OUTER_U;
      type MiterSeg = { sMinA: number; sMinB: number; sMaxA: number; sMaxB: number };
      const rawRegions: MiterSeg[] = [
        {
          sMinA: -halfRoadLen,
          sMinB: -halfRoadLen,
          sMaxA: sCitraAtU(uMin, -7.0),
          sMaxB: sCitraAtU(uMax, -7.0),
        },
        {
          sMinA: sCitraAtU(uMin, 7.0),
          sMinB: sCitraAtU(uMax, 7.0),
          sMaxA: sBeforePembangunan(uMin),
          sMaxB: sBeforePembangunan(uMax),
        },
        {
          sMinA: sAfterPembangunan(uMin),
          sMinB: sAfterPembangunan(uMax),
          sMaxA: halfRoadLen,
          sMaxB: halfRoadLen,
        },
      ];

      const swSegments: MiterSeg[] = [];
      for (const reg of rawRegions) {
        const regMinBound = Math.min(reg.sMinA, reg.sMinB);
        const regMaxBound = Math.max(reg.sMaxA, reg.sMaxB);
        const activeCuts = cuts.filter(([c0, c1]) => c1 > regMinBound && c0 < regMaxBound).sort((a, b) => a[0] - b[0]);
        if (activeCuts.length === 0) {
          swSegments.push(reg);
        } else {
          let curMinA = reg.sMinA;
          let curMinB = reg.sMinB;
          for (const [c0, c1] of activeCuts) {
            if (c0 > Math.max(curMinA, curMinB) + 0.5) {
              swSegments.push({ sMinA: curMinA, sMinB: curMinB, sMaxA: c0, sMaxB: c0 });
            }
            curMinA = c1;
            curMinB = c1;
          }
          if (Math.min(reg.sMaxA, reg.sMaxB) > Math.max(curMinA, curMinB) + 0.5) {
            swSegments.push({ sMinA: curMinA, sMinB: curMinB, sMaxA: reg.sMaxA, sMaxB: reg.sMaxB });
          }
        }
      }

      for (const seg of swSegments) {
        const slab = new THREE.Mesh(
          createMiteredSlabGeo(uMin, uMax, seg.sMinA, seg.sMinB, seg.sMaxA, seg.sMaxB, 0, 0.18),
          concreteSideMat
        );
        slab.receiveShadow = true;
        jalanGroup.add(slab);

        const pavingTop = new THREE.Mesh(
          createMiteredTopGeo(uMin, uMax, seg.sMinA, seg.sMinB, seg.sMaxA, seg.sMaxB, 0.184, 1.72, 2.2),
          concreteMat
        );
        pavingTop.receiveShadow = true;
        jalanGroup.add(pavingTop);
      }

      // Solar PV clusters (NE)
      const solarClusters = [
        { s: -50.0, len: 5.5 },
        { s: -36.0, len: 5.5 },
        { s: -28.0, len: 4.5 },
        { s: -14.0, len: 5.0 },
        { s: ZEBRA_1_S, len: 5.5 },
        { s: HALTE_S, len: 9.0 },
        { s: RVM_S, len: 5.5 },
        { s: ZEBRA_2_S, len: 5.5 },
        { s: 34.0, len: 5.5 },
        { s: 78.0, len: 4.2 },
      ];
      const solarU = SIDEWALK_INNER_U + 3.05;
      for (const sc of solarClusters) {
        const s0 = sc.s - sc.len / 2;
        const s1 = sc.s + sc.len / 2;
        const wzMin = (s0 - solarU) * Math.SQRT1_2;
        const wzMax = (s1 - solarU) * Math.SQRT1_2;
        if (wzMax > pembNorthZ - 0.5 && wzMin < pembSouthZ + 0.5) continue;
        if (s1 > sCitraAtU(solarU, -8.5) && s0 < sCitraAtU(solarU, 8.5)) continue;
        if (cuts.some(([c0, c1]) => s1 > c0 - 0.5 && s0 < c1 + 0.5)) continue;
        const pvCluster = new THREE.Mesh(track(new THREE.PlaneGeometry(2.05, sc.len)), solarMat);
        pvCluster.rotation.x = -Math.PI / 2;
        pvCluster.position.set(solarU, 0.189, sc.s);
        pvCluster.receiveShadow = true;
        jalanGroup.add(pvCluster);
      }

      // NE Yellow Tactile Guiding Block
      const guideU = TACTILE_GUIDE_U;
      const pembNorthCornerS = guideU + pembNorthGuideZ * Math.SQRT2;
      const pembSouthCornerS = guideU + pembSouthGuideZ * Math.SQRT2;
      const rawGuideSpans = [
        { min: -halfRoadLen, max: sCitraAtU(guideU, -9.2), padStart: false, padEnd: true },
        { min: sCitraAtU(guideU, 9.2), max: pembNorthCornerS, padStart: true, padEnd: true },
        { min: pembSouthCornerS, max: halfRoadLen, padStart: true, padEnd: false },
      ];
      for (const span of rawGuideSpans) {
        const pieces = splitIntervalByCuts(span.min, span.max, cuts);
        pieces.forEach(([gsMin, gsMax], idx) => {
          const gLen = gsMax - gsMin;
          if (gLen <= 0.6) return;
          const guideStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.62, 0.02, gLen)), tactileGuideMat);
          guideStrip.position.set(guideU, 0.19, (gsMin + gsMax) / 2);
          jalanGroup.add(guideStrip);
          if (idx > 0 || span.padStart) addWarningPad(guideU, gsMin, 0.192);
          if (idx < pieces.length - 1 || span.padEnd) addWarningPad(guideU, gsMax, 0.192);
        });
      }

      // NE Steel Grating
      const grateU = SIDEWALK_INNER_U + 0.35;
      for (const [rMin, rMax] of [
        [-halfRoadLen, sCitraAtU(grateU, -7.2)],
        [sCitraAtU(grateU, 7.2), sBeforePembangunan(grateU) - 0.25],
        [sAfterPembangunan(grateU) + 0.25, halfRoadLen],
      ] as const) {
        for (const [grMin, grMax] of splitIntervalByCuts(rMin, rMax, cuts)) {
          const grLen = grMax - grMin;
          if (grLen <= 0.8) continue;
          const grateStrip = new THREE.Mesh(track(new THREE.PlaneGeometry(0.62, grLen)), gratingMat);
          grateStrip.rotation.x = -Math.PI / 2;
          grateStrip.position.set(grateU, 0.188, (grMin + grMax) / 2);
          jalanGroup.add(grateStrip);
        }
      }
    } else {
      // SW Sidewalk: Standard [-14.5, -7.6] outside [27, 134], flared to [-24.5, -17.6] inside [36, 122]
      const uNormMin = -SIDEWALK_OUTER_U;
      const uNormMax = -SIDEWALK_INNER_U;
      const uWideMin = WIDEN_SW_OUTER_U;
      const uWideMax = WIDEN_SW_INNER_U;

      // North standard section (-halfRoadLen .. WIDEN_S_START) with side-road cuts
      for (const [s0, s1] of splitIntervalByCuts(-halfRoadLen, WIDEN_S_START, cuts)) {
        if (s1 - s0 <= 0.5) continue;
        const slab = new THREE.Mesh(createMiteredSlabGeo(uNormMin, uNormMax, s0, s0, s1, s1, 0, 0.18), concreteSideMat);
        slab.receiveShadow = true;
        jalanGroup.add(slab);
        const top = new THREE.Mesh(createMiteredTopGeo(uNormMin, uNormMax, s0, s0, s1, s1, 0.184, 1.72, 2.2), concreteMat);
        top.receiveShadow = true;
        jalanGroup.add(top);
      }

      // Flare-out trapezoid (27 -> 36), widened north of Jalan Pembangunan, widened south of Jalan Pembangunan, flare-in (122 -> 134), and south standard section
      const swTrapSegs: Array<[number, number, number, number, number, number]> = [
        [uNormMin, uNormMax, WIDEN_S_START, uWideMin, uWideMax, WIDEN_S_FLAT_START],
        [uWideMin, uWideMax, WIDEN_S_FLAT_START, uWideMin, uWideMax, sBeforePembangunan(uWideMin)],
      ];
      // Widened north mitered triangle/quad up to Jalan Pembangunan north edge
      const swNorthMiter = new THREE.Mesh(
        createMiteredSlabGeo(uWideMin, uWideMax, WIDEN_S_FLAT_START, WIDEN_S_FLAT_START, sBeforePembangunan(uWideMin), sBeforePembangunan(uWideMax), 0, 0.18),
        concreteSideMat
      );
      swNorthMiter.receiveShadow = true;
      jalanGroup.add(swNorthMiter);
      const swNorthMiterTop = new THREE.Mesh(
        createMiteredTopGeo(uWideMin, uWideMax, WIDEN_S_FLAT_START, WIDEN_S_FLAT_START, sBeforePembangunan(uWideMin), sBeforePembangunan(uWideMax), 0.184, 1.72, 2.2),
        concreteMat
      );
      swNorthMiterTop.receiveShadow = true;
      jalanGroup.add(swNorthMiterTop);

      // Widened south mitered section from Jalan Pembangunan south edge to WIDEN_S_FLAT_END
      const swSouthMiter = new THREE.Mesh(
        createMiteredSlabGeo(uWideMin, uWideMax, sAfterPembangunan(uWideMin), sAfterPembangunan(uWideMax), WIDEN_S_FLAT_END, WIDEN_S_FLAT_END, 0, 0.18),
        concreteSideMat
      );
      swSouthMiter.receiveShadow = true;
      jalanGroup.add(swSouthMiter);
      const swSouthMiterTop = new THREE.Mesh(
        createMiteredTopGeo(uWideMin, uWideMax, sAfterPembangunan(uWideMin), sAfterPembangunan(uWideMax), WIDEN_S_FLAT_END, WIDEN_S_FLAT_END, 0.184, 1.72, 2.2),
        concreteMat
      );
      swSouthMiterTop.receiveShadow = true;
      jalanGroup.add(swSouthMiterTop);

      // Flare-out (27..36), flare-in (122..134), and far south straight section (134..halfRoadLen)
      for (const [ax0, ax1, az, bx0, bx1, bz] of [
        swTrapSegs[0],
        [uWideMin, uWideMax, WIDEN_S_FLAT_END, uNormMin, uNormMax, WIDEN_S_END] as const,
        [uNormMin, uNormMax, WIDEN_S_END, uNormMin, uNormMax, halfRoadLen] as const,
      ]) {
        const sMesh = new THREE.Mesh(buildQuadSlabGeo(ax0, ax1, az, bx0, bx1, bz, 0, 0.18), concreteSideMat);
        sMesh.receiveShadow = true;
        jalanGroup.add(sMesh);
        const tMesh = new THREE.Mesh(buildQuadTopGeo(ax0, ax1, az, bx0, bx1, bz, 0.184, 1.72, 2.2), concreteMat);
        tMesh.receiveShadow = true;
        jalanGroup.add(tMesh);
      }

      // Solar PV clusters on SW sidewalk (shifted onto widened sidewalk where s > 27)
      for (const sc of [
        { s: -50.0, len: 5.5, u: -10.65 },
        { s: -36.0, len: 5.5, u: -10.65 },
        { s: -28.0, len: 4.5, u: -10.65 },
        { s: -14.0, len: 5.0, u: -10.65 },
        { s: ZEBRA_1_S, len: 5.5, u: -10.65 },
        { s: HALTE_S, len: 9.0, u: -10.65 },
        { s: RVM_S, len: 5.5, u: -10.65 },
        { s: ZEBRA_2_S, len: 5.5, u: -10.65 },
        { s: 42.0, len: 5.0, u: -20.65 },
        { s: 94.0, len: 5.5, u: -20.65 },
      ]) {
        const s0 = sc.s - sc.len / 2;
        const s1 = sc.s + sc.len / 2;
        if (cuts.some(([c0, c1]) => s1 > c0 - 0.5 && s0 < c1 + 0.5)) continue;
        const pvCluster = new THREE.Mesh(track(new THREE.PlaneGeometry(2.05, sc.len)), solarMat);
        pvCluster.rotation.x = -Math.PI / 2;
        pvCluster.position.set(sc.u, 0.189, sc.s);
        pvCluster.receiveShadow = true;
        jalanGroup.add(pvCluster);
      }

      // Helper for straight or diagonal skewed tactile & grating strips
      const addSkewedStrip = (ax: number, az: number, bx: number, bz: number, width: number, yPos: number, mat: THREE.Material) => {
        const dx = bx - ax;
        const dz = bz - az;
        const len = Math.hypot(dx, dz);
        if (len < 0.3) return;
        const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(width, 0.02, len)), mat);
        mesh.position.set((ax + bx) / 2, yPos, (az + bz) / 2);
        mesh.rotation.y = Math.atan2(dx, dz);
        jalanGroup.add(mesh);
      };

      // SW Yellow Tactile Guiding Block (continuous across cuts, flare-out, Jalan Pembangunan corner, and flare-in)
      const guideNormU = -TACTILE_GUIDE_U; // -9.15
      const guideWideU = -19.15;
      const pembNorthCornerWideS = guideWideU + pembNorthGuideZ * Math.SQRT2;
      const pembSouthCornerWideS = guideWideU + pembSouthGuideZ * Math.SQRT2;

      const swNorthPieces = splitIntervalByCuts(-halfRoadLen, WIDEN_S_START, cuts);
      swNorthPieces.forEach(([gsMin, gsMax], idx) => {
        addSkewedStrip(guideNormU, gsMin, guideNormU, gsMax, 0.62, 0.19, tactileGuideMat);
        if (idx > 0) addWarningPad(guideNormU, gsMin, 0.192);
        addWarningPad(guideNormU, gsMax, 0.192);
      });
      addSkewedStrip(guideNormU, WIDEN_S_START, guideWideU, WIDEN_S_FLAT_START, 0.62, 0.19, tactileGuideMat);
      addWarningPad(guideWideU, WIDEN_S_FLAT_START, 0.192);
      addSkewedStrip(guideWideU, WIDEN_S_FLAT_START, guideWideU, pembNorthCornerWideS, 0.62, 0.19, tactileGuideMat);
      addWarningPad(guideWideU, pembNorthCornerWideS, 0.192);
      addWarningPad(guideWideU, pembSouthCornerWideS, 0.192);
      addSkewedStrip(guideWideU, pembSouthCornerWideS, guideWideU, WIDEN_S_FLAT_END, 0.62, 0.19, tactileGuideMat);
      addWarningPad(guideWideU, WIDEN_S_FLAT_END, 0.192);
      addSkewedStrip(guideWideU, WIDEN_S_FLAT_END, guideNormU, WIDEN_S_END, 0.62, 0.19, tactileGuideMat);
      addWarningPad(guideNormU, WIDEN_S_END, 0.192);
      addSkewedStrip(guideNormU, WIDEN_S_END, guideNormU, halfRoadLen, 0.62, 0.19, tactileGuideMat);

      // SW Galvanized Steel Grating along curb (-7.95 outside flare, -17.95 inside widened corridor)
      const grateNormU = -(SIDEWALK_INNER_U + 0.35);
      const grateWideU = WIDEN_SW_INNER_U - 0.35;
      for (const [grMin, grMax] of splitIntervalByCuts(-halfRoadLen, WIDEN_S_START, cuts)) {
        addSkewedStrip(grateNormU, grMin, grateNormU, grMax, 0.62, 0.188, gratingMat);
      }
      addSkewedStrip(grateNormU, WIDEN_S_START, grateWideU, WIDEN_S_FLAT_START, 0.62, 0.188, gratingMat);
      addSkewedStrip(grateWideU, WIDEN_S_FLAT_START, grateWideU, sBeforePembangunan(grateWideU) - 0.25, 0.62, 0.188, gratingMat);
      addSkewedStrip(grateWideU, sAfterPembangunan(grateWideU) + 0.25, grateWideU, WIDEN_S_FLAT_END, 0.62, 0.188, gratingMat);
      addSkewedStrip(grateWideU, WIDEN_S_FLAT_END, grateNormU, WIDEN_S_END, 0.62, 0.188, gratingMat);
      addSkewedStrip(grateNormU, WIDEN_S_END, grateNormU, halfRoadLen, 0.62, 0.188, gratingMat);
    }

    // Wide Rear Pedestrian Promenade Tactile Branch behind Halte (u = ±HALTE_BYPASS_U, 4.08m clear walkway)
    const guideU = side * TACTILE_GUIDE_U;
    const bypassU = side * HALTE_BYPASS_U;
    const bypassStartS = HALTE_S - 7.8;
    const bypassEndS = HALTE_S + 7.8;
    const bypassStrip = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.02, bypassEndS - bypassStartS)),
      tactileBranchMat
    );
    bypassStrip.position.set(bypassU, 0.19, HALTE_S);
    jalanGroup.add(bypassStrip);

    // Perpendicular connectors at north/south ends of Halte connecting main path to rear bypass
    const connWidth = Math.abs(bypassU - guideU);
    const connCenterU = (bypassU + guideU) / 2;
    for (const connS of [bypassStartS, bypassEndS]) {
      const conn = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.58, 0.02, connWidth)),
        tactileBranchMat
      );
      conn.rotation.y = Math.PI / 2;
      conn.position.set(connCenterU, 0.19, connS);
      jalanGroup.add(conn);
      addWarningPad(guideU, connS, 0.192);
      addWarningPad(bypassU, connS, 0.192);
    }
  }

  // Connecting tactile guide path + warning pads from Sekolah X gate (u = 14.3 -> 9.15 at s = SCHOOL_GATE_S)
  const gateTactile = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.62, 0.02, 5.15)),
    tactileBranchMat
  );
  gateTactile.rotation.y = Math.PI / 2;
  gateTactile.position.set(11.72, 0.19, SCHOOL_GATE_S);
  jalanGroup.add(gateTactile);
  addWarningPad(TACTILE_GUIDE_U, SCHOOL_GATE_S, 0.192);
  addWarningPad(14.3, SCHOOL_GATE_S, 0.192);

  // Connecting tactile guide paths + warning pads to every Smart RVM along Jalan Pendidikan
  for (const rSpec of RVM_ZONE_SPECS) {
    const rSide = rSpec.side === 'ne' ? 1 : -1;
    const guideRefU = Math.abs(rSpec.u) > 16.0 ? -19.15 : rSide * TACTILE_GUIDE_U;
    const branchSpan = Math.abs(rSpec.u - guideRefU) - 0.5;
    const rvmBranch = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 0.02, branchSpan)),
      tactileBranchMat
    );
    rvmBranch.rotation.y = Math.PI / 2;
    rvmBranch.position.set(guideRefU + rSide * (branchSpan / 2), 0.19, rSpec.s);
    jalanGroup.add(rvmBranch);
    addWarningPad(guideRefU, rSpec.s, 0.192);
    addWarningPad(rSpec.u - rSide * 0.75, rSpec.s, 0.192);
  }

  // Connecting tactile guide paths + warning pads to Zebra Crossings 1 & 2 on both sidewalks
  for (const side of [-1, 1] as const) {
    for (const zS of [ZEBRA_1_S, ZEBRA_2_S]) {
      const crossLead = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.62, 0.02, 1.5)),
        tactileBranchMat
      );
      crossLead.rotation.y = Math.PI / 2;
      crossLead.position.set(side * 8.4, 0.19, zS);
      jalanGroup.add(crossLead);
      addWarningPad(side * TACTILE_GUIDE_U, zS, 0.192);
      addWarningPad(side * 7.85, zS, 0.192);
    }
  }

  // 4. Zebra Crossings & Smart Pelican Crossings (reusable helper for Jalan Pendidikan, Jalan Pembangunan & Jalan Citra Bakti)
  const pelicans: Record<'zebra_1' | 'zebra_2', PelicanHandles> = {} as Record<
    'zebra_1' | 'zebra_2',
    PelicanHandles
  >;
  const extraPelicans: PelicanHandles[] = [];

  const createRoadPelican = (
    parent: THREE.Object3D,
    id: string,
    zCenter: number,
    roadHalfW: number,
    poleLatOffset: number,
    tactileLatOffset: number | null,
    withMedianGap: boolean
  ): PelicanHandles => {
    // Zebra stripes across carriageway
    for (let lx = -(roadHalfW - 0.6); lx <= roadHalfW - 0.6 + 0.01; lx += 1.15) {
      if (withMedianGap && Math.abs(lx) < 1.3) continue;
      const stripe = new THREE.Mesh(track(new THREE.PlaneGeometry(0.65, 4.0)), whitePaintMat);
      stripe.rotation.x = -Math.PI / 2;
      stripe.position.set(lx, 0.058, zCenter);
      parent.add(stripe);
    }

    // White stop lines strictly upstream of each carriageway
    const laneCenter = withMedianGap ? 4.4 : roadHalfW * 0.5;
    const laneW = withMedianGap ? 6.0 : roadHalfW - 0.8;
    const stopLineSW = new THREE.Mesh(track(new THREE.PlaneGeometry(laneW, 0.36)), whitePaintMat);
    stopLineSW.rotation.x = -Math.PI / 2;
    stopLineSW.position.set(-laneCenter, 0.06, zCenter - STOP_LINE_OFFSET);
    parent.add(stopLineSW);

    const stopLineNE = new THREE.Mesh(track(new THREE.PlaneGeometry(laneW, 0.36)), whitePaintMat);
    stopLineNE.rotation.x = -Math.PI / 2;
    stopLineNE.position.set(laneCenter, 0.06, zCenter + STOP_LINE_OFFSET);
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
      for (let lx = -(roadHalfW - 0.4); lx <= roadHalfW - 0.4 + 0.01; lx += 1.2) {
        if (withMedianGap && Math.abs(lx) < 1.3) continue;
        const stud = new THREE.Mesh(studGeo, roadStudMat);
        stud.position.set(lx, 0.06, edgeS);
        parent.add(stud);
      }
    }

    // Tactile lead-in branches from sidewalk guide line to zebra edge (if requested)
    if (tactileLatOffset !== null) {
      const leadLen = Math.max(0.8, tactileLatOffset - roadHalfW);
      const leadCenter = roadHalfW + leadLen / 2;
      for (const side of [-1, 1] as const) {
        const crossLead = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.58, 0.02, leadLen)),
          tactileBranchMat
        );
        crossLead.rotation.y = Math.PI / 2;
        crossLead.position.set(side * leadCenter, 0.19, zCenter);
        parent.add(crossLead);
        addWarningPadTo(parent, side * tactileLatOffset, zCenter, 0.192);
        addWarningPadTo(parent, side * (roadHalfW + 0.3), zCenter, 0.192);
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
        color: 0xef4444,
        emissive: 0xef4444,
        emissiveIntensity: 1.3,
        roughness: 0.25,
      })
    );
    const pedGreenMat = track(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 0.1,
        roughness: 0.25,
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

    const poleMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 }));
    const yellowBtnMat = track(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.35 }));

    for (const side of [-1, 1] as const) {
      const poleGrp = new THREE.Group();
      // Offset alongside the zebra edge (never on top of the tactile cross-lead strip!)
      poleGrp.position.set(side * poleLatOffset, 0.18, zCenter - side * 2.45);
      if (side === -1) poleGrp.rotation.y = Math.PI;

      const mast = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.09, 4.1, 10)), poleMat);
      mast.position.y = 2.05;
      mast.castShadow = true;
      poleGrp.add(mast);

      // Solar panel on top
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

      // Pedestrian signal housing (Red / Green)
      const sigBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.56, 0.22)), poleMat);
      sigBox.position.set(-0.24, 2.35, 0);
      poleGrp.add(sigBox);

      const redLamp = new THREE.Mesh(track(new THREE.CircleGeometry(0.09, 12)), pedRedMat);
      redLamp.position.set(-0.41, 2.48, 0);
      redLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(redLamp);

      const greenLamp = new THREE.Mesh(track(new THREE.CircleGeometry(0.09, 12)), pedGreenMat);
      greenLamp.position.set(-0.41, 2.22, 0);
      greenLamp.rotation.y = -Math.PI / 2;
      poleGrp.add(greenLamp);

      // Yellow Tactile Push Button Box (accessible height ~1.1m)
      const btnBox = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 0.34, 0.18)), yellowBtnMat);
      btnBox.position.set(-0.14, 1.1, 0);
      poleGrp.add(btnBox);

      const pushDisc = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12)),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.25 })
      );
      pushDisc.rotation.z = Math.PI / 2;
      pushDisc.position.set(-0.26, 1.06, 0);
      poleGrp.add(pushDisc);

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

  pelicans.zebra_1 = createRoadPelican(jalanGroup, 'zebra_1', ZEBRA_1_S, ROAD_HALF_WIDTH, 8.15, null, true);
  pelicans.zebra_2 = createRoadPelican(jalanGroup, 'zebra_2', ZEBRA_2_S, ROAD_HALF_WIDTH, 8.15, null, true);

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
  const rvmBodyMat = track(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.5 }));
  const chuteRingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x22c55e, emissiveIntensity: 0.9 })
  );
  const rvmScreenMat = track(
    new THREE.MeshStandardMaterial({ color: 0x0ea5e9, emissive: 0x0284c7, emissiveIntensity: 0.65 })
  );
  const vaultPlateMat = track(new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.45 }));
  const posterFaceMat = track(
    new THREE.MeshStandardMaterial({
      map: empathyPosterTex,
      emissiveMap: empathyPosterTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.35,
      roughness: 0.3,
    })
  );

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

    const rvmKiosk = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 1.85, 0.78)), rvmBodyMat);
    rvmKiosk.position.y = 0.925;
    rvmKiosk.castShadow = true;
    rvmGroup.add(rvmKiosk);

    const chuteRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.14, 0.03, 10, 18)), chuteRingMat);
    chuteRing.position.set(0, 1.0, 0.4);
    rvmGroup.add(chuteRing);

    const rvmScreen = new THREE.Mesh(track(new THREE.PlaneGeometry(0.56, 0.34)), rvmScreenMat);
    rvmScreen.position.set(0, 1.38, 0.4);
    rvmGroup.add(rvmScreen);

    const vaultPlate = new THREE.Mesh(track(new THREE.BoxGeometry(2.5, 0.04, 1.15)), vaultPlateMat);
    vaultPlate.position.set(0.65, 0.02, 0);
    rvmGroup.add(vaultPlate);

    const posterFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.8, 0.16)), darkBaseMat);
    posterFrame.position.set(1.32, 0.95, 0);
    posterFrame.castShadow = true;
    rvmGroup.add(posterFrame);

    const posterFace = new THREE.Mesh(track(new THREE.PlaneGeometry(1.02, 1.66)), posterFaceMat);
    posterFace.position.set(1.32, 0.95, 0.09);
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
    // Point camera inward across the sidewalk toward the tactile guiding path
    cGrp.rotation.y = cSpec.side === 'ne' ? -Math.PI / 2 : Math.PI / 2;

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

    // Structural pillars (compact depth: -2.35 front curb, +0.22 rear glass)
    for (const px of [-2.35, 0.22]) {
      for (const pz of [-5.8, -1.8, 2.2, 5.8]) {
        const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 3.05, 0.14)), frameMat);
        col.position.set(px, 1.525, pz);
        col.castShadow = true;
        halteGrp.add(col);
      }
    }

    // Back glass windbreak at localX = +0.22 (leaves 2.55m clear rear bypass sidewalk)
    const backGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 2.4, 11.4)), glassMat);
    backGlass.position.set(0.22, 1.35, 0);
    halteGrp.add(backGlass);

    // Cool-roof soffit + green roof + angled monocrystalline solar panels (spans -2.55..+0.45)
    const roofBase = new THREE.Mesh(track(new THREE.BoxGeometry(3.0, 0.18, 12.4)), coolRoofMat);
    roofBase.position.set(-1.05, 3.12, 0);
    roofBase.castShadow = true;
    halteGrp.add(roofBase);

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

    // Priority Seating ("Kursi Prioritas" blue seats) tucked neatly inside back glass
    const seatBlueMat = new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.45 });
    for (let sz = 0.5; sz <= 2.3; sz += 0.85) {
      const bench = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.08, 0.6)), seatBlueMat);
      bench.position.set(-0.08, 0.48, sz);
      halteGrp.add(bench);
      const back = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.45, 0.6)), seatBlueMat);
      back.position.set(0.12, 0.72, sz);
      halteGrp.add(back);
    }

    // Accessible Ticket Vending Machine (Mesin Tiket Otomatis)
    const ticketGrp = new THREE.Group();
    ticketGrp.position.set(-0.15, 0, 3.85);
    const tBody = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.58, 1.28, 0.7)),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.55, roughness: 0.3 })
    );
    tBody.position.y = 0.64;
    tBody.castShadow = true;
    ticketGrp.add(tBody);
    const tScreen = new THREE.Mesh(
      track(new THREE.PlaneGeometry(0.48, 0.38)),
      new THREE.MeshStandardMaterial({ color: 0x0284c7, emissive: 0x0ea5e9, emissiveIntensity: 0.7 })
    );
    tScreen.position.set(-0.3, 0.98, 0);
    tScreen.rotation.y = -Math.PI / 2;
    ticketGrp.add(tScreen);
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
      track(new THREE.BoxGeometry(0.5, 1.5, 0.68)),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, metalness: 0.45, roughness: 0.35 })
    );
    helpBody.position.y = 0.75;
    helpBody.castShadow = true;
    helpGrp.add(helpBody);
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
    helpFace.position.set(-0.26, 0.92, 0);
    helpFace.rotation.y = -Math.PI / 2;
    helpGrp.add(helpFace);
    halteGrp.add(helpGrp);

    // Tactile guiding branches + warning stud pads inside Halte (localX=-1.05 aligns with TACTILE_GUIDE_U=±9.15)
    const addLocalPad = (lx: number, lz: number) => {
      const pad = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.03, 0.66)), tactileDotsMat);
      pad.position.set(lx, 0.017, lz);
      halteGrp.add(pad);
    };
    // Branch to Ticket Machine (z = 3.85)
    const brTicket = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.027, 0.7)), tactileBranchMat);
    brTicket.rotation.y = Math.PI / 2;
    brTicket.position.set(-0.7, 0.016, 3.85);
    halteGrp.add(brTicket);
    addLocalPad(-1.05, 3.85);
    addLocalPad(-0.62, 3.85);

    // Branch to Officer Post (z = -0.75) & Pusat Bantuan Kiosk (z = -2.05)
    const brHelp = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.027, 0.7)), tactileBranchMat);
    brHelp.rotation.y = Math.PI / 2;
    brHelp.position.set(-0.7, 0.016, -2.05);
    halteGrp.add(brHelp);
    addLocalPad(-1.05, -2.05);
    addLocalPad(-0.62, -2.05);

    // Branch to Automatic Platform Screen Doors (z = -3.15)
    const brPsd = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.027, 1.3)), tactileBranchMat);
    brPsd.rotation.y = Math.PI / 2;
    brPsd.position.set(-1.7, 0.016, -3.15);
    halteGrp.add(brPsd);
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

  buildHalte('halte_ne', HALTE_S, HALTE_NE_U, -1);
  buildHalte('halte_sw', HALTE_S, HALTE_SW_U, 1);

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
    rotY = 0
  ) => {
    const pole = new THREE.Group();
    pole.position.set(x, y, z);
    pole.rotation.y = rotY;
    const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.11, 5.4, 8)), darkBaseMat);
    post.position.y = 2.7;
    pole.add(post);
    const arm = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.08, 0.1)), darkBaseMat);
    arm.position.set(armDirX * 0.65, 5.3, 0);
    pole.add(arm);
    const bulb = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.08, 0.25)), streetLightLampMat);
    bulb.position.set(armDirX * 1.2, 5.24, 0);
    pole.add(bulb);
    const solarCap = new THREE.Mesh(track(new THREE.BoxGeometry(0.7, 0.05, 0.5)), solarMat);
    solarCap.position.set(0, 5.48, 0);
    pole.add(solarCap);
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

  for (let s = -56; s <= 112; s += 14) {
    for (const side of [-1, 1] as const) {
      const poleU = side === -1 && s >= 34 && s <= 126 ? -24.0 : side * 14.0;
      const wz = (s - poleU) * Math.SQRT1_2;
      if (wz > pembNorthZ - 1.5 && wz < pembSouthZ + 1.5) continue;
      if (side === 1 && s > sCitraAtU(poleU, -10.5) && s < sCitraAtU(poleU, 10.5)) continue;
      if (pendSideRoadCuts[side === 1 ? 'ne' : 'sw'].some(([c0, c1]) => s > c0 - 1.5 && s < c1 + 1.5)) continue;
      buildStreetLightPole(jalanGroup, poleU, 0.18, s, -side);

      if (side === 1 && (s === -28 || s === -14 || s === 14 || s === 28)) {
        const pt = new THREE.PointLight(0xffedd5, 0, 28, 1.5);
        pt.position.set(side * 11.2, 5.0, s);
        jalanGroup.add(pt);
        streetPointLights.push(pt);
      }
    }
  }
  // Place 20 KM/J signs cleanly at u = ±10.35 (and u = -20.35 on widened SW sidewalk)
  for (const sSignS of [-44, -18, 2, 29, 44]) {
    const wzNE = (sSignS - 10.35) * Math.SQRT1_2;
    if ((wzNE < pembNorthZ - 1 || wzNE > pembSouthZ + 1) && sSignS < sCitraAtU(10.35, -8.5)) {
      if (!(sSignS > 0 && sSignS < 15.5)) {
        buildSpeedSign(jalanGroup, 10.35, 0.18, sSignS, Math.PI);
      }
    }
    const swSignU = sSignS >= 27 && sSignS <= 134 ? (sSignS >= 36 ? -20.35 : -10.35) : -10.35;
    if (sSignS >= 27 && sSignS < 36) continue;
    const wzSW = (sSignS - swSignU) * Math.SQRT1_2;
    if ((wzSW < pembNorthZ - 1 || wzSW > pembSouthZ + 1) && !(sSignS > -27 && sSignS < -17)) {
      if (!(sSignS > 0 && sSignS < 15.5)) {
        buildSpeedSign(jalanGroup, swSignU, 0.18, sSignS, 0);
      }
    }
  }

  // 9. Detailed Sekolah X Compound (Upper-Right Triangular Zone bounded by Jalan Pendidikan & Jalan Citra Bakti II)
  const schoolGroup = new THREE.Group();
  worldGroup.add(schoolGroup);

  const schoolShape = new THREE.Shape();
  const pA = suToWorld(-26, 14.75);
  const pB = suToWorld(37.0, 14.75); // Acute southern tip cleanly between Jalan Pendidikan & Jalan Citra Bakti
  const pC = { x: 35.3, z: -34.0 }; // Cleanly inside Jalan Citra Bakti west sidewalk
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

  // Front School perimeter wall at u = 14.75 (with wide 5.6m Main Gate opening at SCHOOL_GATE_S = -10.0)
  // Left wall: s in [-26.0, -12.8] (len 13.2, center -19.4)
  const wallLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.35, 13.2)), wallMat);
  wallLeft.position.set(14.75, 0.68, -19.4);
  wallLeft.castShadow = true;
  jalanGroup.add(wallLeft);
  const fenceLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.85, 13.2)), fenceBlueMat);
  fenceLeft.position.set(14.75, 1.78, -19.4);
  jalanGroup.add(fenceLeft);

  // Right wall: s in [-7.2, 37.0] (len 44.2, center 14.9)
  const wallRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 1.35, 44.2)), wallMat);
  wallRight.position.set(14.75, 0.68, 14.9);
  wallRight.castShadow = true;
  jalanGroup.add(wallRight);
  const fenceRight = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.85, 44.2)), fenceBlueMat);
  fenceRight.position.set(14.75, 1.78, 14.9);
  jalanGroup.add(fenceRight);

  for (let ps = -25.5; ps <= 36.5; ps += 4.5) {
    if (Math.abs(ps - SCHOOL_GATE_S) < 3.5) continue;
    const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.54, 2.35, 0.54)), wallStoneMat);
    post.position.set(14.75, 1.18, ps);
    post.castShadow = true;
    jalanGroup.add(post);
  }

  // Grand Main Gate (Gerbang Utama Sekolah X) at u = 14.75, s = SCHOOL_GATE_S = -10.0
  for (const ds of [-2.85, 2.85]) {
    const pillarBase = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 3.6, 0.95)), wallStoneMat);
    pillarBase.position.set(14.75, 1.8, SCHOOL_GATE_S + ds);
    pillarBase.castShadow = true;
    jalanGroup.add(pillarBase);

    const pillarCap = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.24, 1.1)), creamTrimMat);
    pillarCap.position.set(14.75, 3.7, SCHOOL_GATE_S + ds);
    jalanGroup.add(pillarCap);

    const globe = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 12, 10)), gateLampMat);
    globe.position.set(14.75, 4.04, SCHOOL_GATE_S + ds);
    jalanGroup.add(globe);
  }

  // Overhead Gate Arch Beam & Signage facing Jalan Pendidikan
  const gateArch = new THREE.Mesh(track(new THREE.BoxGeometry(0.66, 0.78, 6.7)), fenceBlueMat);
  gateArch.position.set(14.75, 3.85, SCHOOL_GATE_S);
  gateArch.castShadow = true;
  jalanGroup.add(gateArch);

  const gateArchSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.74, 1.05, 4.4)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolSignTex, roughness: 0.35 })
  );
  gateArchSign.position.set(14.75, 3.92, SCHOOL_GATE_S);
  jalanGroup.add(gateArchSign);

  // Side Wall School Crest Plaque
  const gatePlaque = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.5, 1.15, 3.6)),
    new THREE.MeshStandardMaterial({ color: 0xffffff, map: schoolSignTex, roughness: 0.35 })
  );
  gatePlaque.position.set(14.95, 1.45, SCHOOL_GATE_S + 5.2);
  jalanGroup.add(gatePlaque);

  // Open Wrought-Iron Double Gates swung cleanly inward (~72 deg) into campus plaza
  const buildGateLeaf = (hingeS: number, swingDir: 1 | -1) => {
    const leafPivot = new THREE.Group();
    leafPivot.position.set(14.75, 0.08, hingeS);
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
  satpam.position.set(16.65, 0.04, SCHOOL_GATE_S - 4.7);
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
  gateWalkway.position.set(18.75, 0.09, SCHOOL_GATE_S);
  gateWalkway.receiveShadow = true;
  jalanGroup.add(gateWalkway);

  const courtyardNorthWalk = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.18, 9.8)), walkwayStoneMat);
  courtyardNorthWalk.position.set(21.4, 0.09, -6.5);
  courtyardNorthWalk.receiveShadow = true;
  jalanGroup.add(courtyardNorthWalk);

  // Dedicated pedestrian walkway alongside the school field/garden leading cleanly to Gedung Utama veranda
  const fieldSideWalk = new THREE.Mesh(track(new THREE.BoxGeometry(11.4, 0.18, 1.5)), walkwayStoneMat);
  fieldSideWalk.position.set(25.4, 0.09, -2.7);
  fieldSideWalk.receiveShadow = true;
  jalanGroup.add(fieldSideWalk);

  const frontFieldWalk = new THREE.Mesh(track(new THREE.BoxGeometry(2.1, 0.18, 21.5)), walkwayStoneMat);
  frontFieldWalk.position.set(16.1, 0.09, 0.8);
  frontFieldWalk.receiveShadow = true;
  jalanGroup.add(frontFieldWalk);

  // Continuous Yellow Tactile Guiding Blocks (height = 0.02m) with 90-degree warning dot corners all the way to Gedung Utama door!
  // 1. From sidewalk threshold (u = 14.3) straight through open gate to courtyard corner (u = 21.4, s = -10.0)
  const gateEntryTactile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 7.1)), tactileBranchMat);
  gateEntryTactile.rotation.y = Math.PI / 2;
  gateEntryTactile.position.set(17.85, 0.19, SCHOOL_GATE_S);
  jalanGroup.add(gateEntryTactile);
  addWarningPad(21.4, SCHOOL_GATE_S, 0.192);

  // 2. 90-degree turn south along courtyard walk (u = 21.4, s = -10.0 -> -2.7)
  const courtyardTactile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 7.3)), tactileBranchMat);
  courtyardTactile.position.set(21.4, 0.19, -6.35);
  jalanGroup.add(courtyardTactile);
  addWarningPad(21.4, -2.7, 0.192);

  // 3. 90-degree turn east along field/garden pedestrian walkway (s = -2.7, u = 21.4 -> 30.1)
  const fieldApproachTactile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 8.7)), tactileBranchMat);
  fieldApproachTactile.rotation.y = Math.PI / 2;
  fieldApproachTactile.position.set(25.75, 0.19, -2.7);
  jalanGroup.add(fieldApproachTactile);
  addWarningPad(30.1, -2.7, 0.192);

  // 4. 90-degree turn south along Gedung Utama ground veranda (u = 30.1, s = -2.7 -> +2.0)
  const verandaTactile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 4.7)), tactileBranchMat);
  verandaTactile.position.set(30.1, 0.19, -0.35);
  jalanGroup.add(verandaTactile);
  addWarningPad(30.1, 2.0, 0.192);

  // 5. Final 90-degree turn east straight into Gedung Utama Main Entrance Double Doors (s = +2.0, u = 30.1 -> 32.0)
  const doorLeadTactile = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, 1.9)), tactileBranchMat);
  doorLeadTactile.rotation.y = Math.PI / 2;
  doorLeadTactile.position.set(31.05, 0.19, 2.0);
  jalanGroup.add(doorLeadTactile);
  addWarningPad(31.85, 2.0, 0.192);

  // 1. Full, Unobstructed School Field (Lapangan Upacara & Olahraga Sekolah X)
  // Positioned cleanly in front-center courtyard: u in [17.2, 29.2] (12.0m), s in [-1.8, +6.2] (8.0m)
  const courtGrp = new THREE.Group();
  courtGrp.position.set(23.2, 0.09, 2.2);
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
  flagGrp.position.set(18.6, 0.04, -5.6);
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
  uCampusGrp.position.set(0, 0.04, 0);
  jalanGroup.add(uCampusGrp);

  // A. Gedung Utama (Main Central Building, 3 Stories): u in [32.2, 38.4] (6.2m deep), s in [-3.6, +7.6] (11.2m wide)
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

  // North Wing: u in [24.0, 32.2], s in [-7.6, -3.6] (faces +s toward field)
  buildSideWing(24.0, 32.2, -7.6, -3.6, 1);
  // South Wing: u in [24.0, 32.2], s in [+7.6, +11.4] (faces -s toward field)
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
  addGardenBed(15.55, -19.2, 1.1, 9.8);
  addGardenBed(15.55, 5.2, 1.1, 22.8);
  for (let fs = -23.0; fs <= -15.0; fs += 2.0) {
    addFlowerShrub(15.55, fs, Math.abs(Math.round(fs)), 0.9);
  }
  for (let fs = -5.4; fs <= 16.0; fs += 2.2) {
    addFlowerShrub(15.55, fs, Math.abs(Math.round(fs * 2)), 0.95);
  }

  // Taman Sekolah North Plaza (behind Pos Satpam, with stone garden walk, trees, flowers, benches)
  addGardenBed(20.6, -15.8, 3.6, 5.4);
  const tamanPath = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.1, 5.4)), walkwayStoneMat);
  tamanPath.position.set(17.7, 0.08, -15.8);
  jalanGroup.add(tamanPath);
  addGardenTree(20.8, -17.2, 1.05);
  addGardenTree(21.2, -14.2, 0.92);
  addGardenTree(17.2, -20.5, 0.88);
  for (let i = 0; i < 6; i++) {
    addFlowerShrub(19.5 + (i % 2) * 1.6, -17.5 + i * 0.8, i, 1.05);
  }
  addParkBench(18.5, -16.8, 0);
  addParkBench(18.5, -14.6, 0);

  // Relocated North Courtyard Garden Bed & Bench cleanly away from s = -2.7 and u = 21.4/30.1 guiding blocks!
  addGardenBed(27.5, -10.2, 6.2, 1.2);
  for (let i = 0; i < 4; i++) {
    addFlowerShrub(25.2 + i * 1.5, -10.2, i, 0.85);
  }
  addParkBench(18.5, -12.6, 0);

  // South Courtyard Garden Strip & Bench along South side of the Sports Field (0 tactile overlap)
  addGardenBed(24.5, 6.95, 6.8, 0.85);
  for (let i = 0; i < 4; i++) {
    addFlowerShrub(21.8 + i * 1.8, 6.95, i + 2, 0.8);
  }
  addParkBench(19.3, 7.25, -Math.PI / 2);

  // South-East Campus Garden Corner (s in [12.8, 17.5], u in [17.0, 23.0] — cleanly inside u_max ~ 26)
  addGardenBed(19.4, 14.8, 4.4, 4.2);
  addGardenTree(18.2, 15.8, 1.0);
  addGardenTree(21.0, 14.2, 0.9);
  addGardenTree(15.8, 18.2, 0.85);
  for (let i = 0; i < 5; i++) {
    addFlowerShrub(18.0 + (i % 3) * 1.2, 13.6 + Math.floor(i / 3) * 2.2, i + 1, 1.0);
  }
  addParkBench(16.9, 13.8, 0);

  // 10. Jalan Citra Bakti (II) along upper-right perimeter of Sekolah X merging directly into Jalan Pendidikan (I)
  // Origin sits at T-junction on Jalan Pendidikan (s = 72.0, u = 0). Runs continuously north to lz = -360.
  const citraGroup = new THREE.Group();
  citraGroup.position.set(CITRA_GROUP_X, 0, CITRA_GROUP_Z);
  citraGroup.rotation.y = CITRA_GROUP_ROT_Y;
  worldGroup.add(citraGroup);

  const lzAtPendidikanU = (lx: number, uTarget: number) =>
    (lx * (cosCitra + sinCitra) - uTarget * Math.SQRT2) / (cosCitra - sinCitra);

  const citraRoadZMaxL = lzAtPendidikanU(-7.0, 0);
  const citraRoadZMaxR = lzAtPendidikanU(7.0, 0);
  const citraRoad = new THREE.Mesh(
    createMiteredTopGeo(-7.0, 7.0, CITRA_Z_MIN, CITRA_Z_MIN, citraRoadZMaxL, citraRoadZMaxR, 0.022, 14.0, 14.0),
    asphaltMat
  );
  citraRoad.receiveShadow = true;
  citraGroup.add(citraRoad);

  const citraDashZ: number[] = [];
  for (let cz = CITRA_Z_MIN + 8; cz <= -14; cz += 7.0) {
    if (Math.abs(cz - -30.0) < 5.0) continue; // Skip Citra Bakti zebra crossing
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

  // Side-road cuts along Jalan Citra Bakti (opening sidewalks/curbs/bollards cleanly at every side street)
  const citraSideRoadCuts: Record<'w' | 'e', Array<[number, number]>> = {
    w: [[-111.5, -103.3]], // sec_north_wedge
    e: [
      [-67.2, -58.8],   // sec_ne_ew_1
      [-117.2, -108.8], // sec_ne_ew_2
      [-177.2, -168.8], // sec_ne_ew_3
    ],
  };

  for (const cSide of [-1, 1] as const) {
    const cxMin = cSide === 1 ? 7.0 : -12.0;
    const cxMax = cSide === 1 ? 12.0 : -7.0;
    const cZMaxA = lzAtPendidikanU(cxMin, 14.5);
    const cZMaxB = lzAtPendidikanU(cxMax, 14.5);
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

    // Steel drainage grating along Citra Bakti curbs (cut cleanly at side roads)
    const cCurbJoinZ = lzAtPendidikanU(cSide * 7.35, 14.5);
    for (const [g0, g1] of splitIntervalByCuts(CITRA_Z_MIN, cCurbJoinZ, cuts)) {
      const gLen = g1 - g0;
      if (gLen < 0.8) continue;
      const cGrate = new THREE.Mesh(track(new THREE.PlaneGeometry(0.55, gLen)), gratingMat);
      cGrate.rotation.x = -Math.PI / 2;
      cGrate.position.set(cSide * 7.35, 0.188, (g0 + g1) / 2);
      citraGroup.add(cGrate);
    }

    // Yellow tactile guiding block extending all the way to Jalan Pendidikan NE guide line (u = 9.15)!
    const cGuideX = cSide * 9.2;
    const cGuideEndZ = lzAtPendidikanU(cGuideX, TACTILE_GUIDE_U);
    const guidePieces = splitIntervalByCuts(CITRA_Z_MIN, cGuideEndZ, cuts);
    guidePieces.forEach(([g0, g1], idx) => {
      const gLen = g1 - g0;
      if (gLen < 0.6) return;
      const cGuide = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.02, gLen)), tactileGuideMat);
      cGuide.position.set(cGuideX, 0.19, (g0 + g1) / 2);
      citraGroup.add(cGuide);
      if (idx > 0) addWarningPadTo(citraGroup, cGuideX, g0, 0.192);
      addWarningPadTo(citraGroup, cGuideX, g1, 0.192);
    });

    // Dense hydraulic bollards along Sekolah X eastern perimeter & Citra Bakti (skipping side-road cuts & zebra crossing -30)
    const cBollMaxZ = lzAtPendidikanU(cSide * 7.85, 14.5) - 0.8;
    for (let bz = -88; bz <= cBollMaxZ; bz += 1.45) {
      if (Math.abs(bz - -30.0) < 3.4) continue;
      if (cuts.some(([c0, c1]) => bz >= c0 - 0.4 && bz <= c1 + 0.4)) continue;
      const col = new THREE.Mesh(collarGeo, darkBaseMat);
      col.position.set(cSide * 7.85, 0.19, bz);
      citraGroup.add(col);
      const bCyl = new THREE.Mesh(bollardCylGeo, stainlessMat);
      bCyl.position.set(cSide * 7.85, 0.56, bz);
      citraGroup.add(bCyl);
    }

    for (let sz = -78; sz <= cCurbJoinZ - 4; sz += 18) {
      if (Math.abs(sz - -30.0) < 4.5) continue;
      if (cuts.some(([c0, c1]) => sz + 2.5 >= c0 && sz - 2.5 <= c1)) continue;
      const pv = new THREE.Mesh(track(new THREE.PlaneGeometry(1.7, 4.8)), solarMat);
      pv.rotation.x = -Math.PI / 2;
      pv.position.set(cSide * 10.6, 0.189, sz);
      citraGroup.add(pv);
      buildStreetLightPole(citraGroup, cSide * 11.4, 0.18, sz, -cSide);
    }
    for (let sz = -290; sz <= -96; sz += 36) {
      if (cuts.some(([c0, c1]) => sz + 1.5 >= c0 && sz - 1.5 <= c1)) continue;
      buildStreetLightPole(citraGroup, cSide * 11.4, 0.18, sz, -cSide);
    }
  }
  // Upgraded Zebra + Pelican Crossing across Jalan Citra Bakti near Jalan Pendidikan T-junction
  extraPelicans.push(createRoadPelican(citraGroup, 'zebra_citra', -30.0, 7.0, 7.65, 9.2, false));
  buildRvmStation(citraGroup, 11.0, 0.18, -82, -Math.PI / 2);
  buildRvmStation(citraGroup, 11.0, 0.18, -46, -Math.PI / 2);
  buildDecorativeCctv(citraGroup, 11.3, 0.18, -74, -Math.PI / 2);
  buildDecorativeCctv(citraGroup, 11.3, 0.18, -38, -Math.PI / 2);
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
  const pembRoad = new THREE.Mesh(track(new THREE.PlaneGeometry(14.0, pembRoadLen)), asphaltMat);
  pembRoad.rotation.x = -Math.PI / 2;
  pembRoad.position.set(0, 0.018, 0);
  pembRoad.receiveShadow = true;
  pembangunanGroup.add(pembRoad);

  const pembDashX: number[] = [];
  for (let px = -ROAD_VISUAL_HALF_LEN; px <= ROAD_VISUAL_HALF_LEN; px += 7.0) {
    if (px > 42 && px < 78) continue; // Skip Jalan Pendidikan intersection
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
  extraPelicans.push(createRoadPelican(pembangunanGroup, 'zebra_pemb_w', 15.5, 7.0, 7.8, 9.3, false));
  extraPelicans.push(createRoadPelican(pembangunanGroup, 'zebra_pemb_e', 93.5, 7.0, 7.8, 9.3, false));

  // Secondary road driveway cuts along Jalan Pembangunan north (pSide=+1) & south (pSide=-1) sidewalks
  const pembSideRoadCuts: Record<'n' | 's', Array<[number, number]>> = {
    n: [
      [-23.5, -11.5], // sec_sw_diag crossing north sidewalk
      [103.8, 112.2], // sec_ne_ns_1
      [163.8, 172.2], // sec_ne_ns_2
    ],
    s: [
      [-66.2, -57.8], // sec_south_ns_w
      [-4.5, 7.5],    // sec_sw_diag crossing south sidewalk
      [107.8, 116.2], // sec_south_ns_e
    ],
  };

  for (const pSide of [-1, 1] as const) {
    const xMin = pSide === 1 ? 7.2 : -12.0;
    const xMax = pSide === 1 ? 12.0 : -7.2;
    const cuts = pembSideRoadCuts[pSide === 1 ? 'n' : 's'];

    // Mitered boundaries where Jalan Pembangunan sidewalks meet Jalan Pendidikan outer sidewalks (u=-24.5 SW, u=+14.5 NE)
    const wZMaxA = JALAN_PEMBANGUNAN_Z - xMin + WIDEN_SW_OUTER_U * Math.SQRT2;
    const wZMaxB = JALAN_PEMBANGUNAN_Z - xMax + WIDEN_SW_OUTER_U * Math.SQRT2;
    const eZMinA = JALAN_PEMBANGUNAN_Z - xMin + 14.5 * Math.SQRT2;
    const eZMinB = JALAN_PEMBANGUNAN_Z - xMax + 14.5 * Math.SQRT2;

    type PembSeg = { zMinA: number; zMinB: number; zMaxA: number; zMaxB: number };
    const baseRegions: PembSeg[] = [
      { zMinA: -pembHalfLen, zMinB: -pembHalfLen, zMaxA: wZMaxA, zMaxB: wZMaxB },
      { zMinA: eZMinA, zMinB: eZMinB, zMaxA: pembHalfLen, zMaxB: pembHalfLen },
    ];

    const pembSwSegs: PembSeg[] = [];
    for (const reg of baseRegions) {
      const rMin = Math.min(reg.zMinA, reg.zMinB);
      const rMax = Math.max(reg.zMaxA, reg.zMaxB);
      const activeCuts = cuts.filter(([c0, c1]) => c1 > rMin && c0 < rMax).sort((a, b) => a[0] - b[0]);
      if (activeCuts.length === 0) {
        pembSwSegs.push(reg);
      } else {
        let curMinA = reg.zMinA;
        let curMinB = reg.zMinB;
        for (const [c0, c1] of activeCuts) {
          if (c0 > Math.max(curMinA, curMinB) + 0.5) {
            pembSwSegs.push({ zMinA: curMinA, zMinB: curMinB, zMaxA: c0, zMaxB: c0 });
          }
          curMinA = c1;
          curMinB = c1;
        }
        if (Math.min(reg.zMaxA, reg.zMaxB) > Math.max(curMinA, curMinB) + 0.5) {
          pembSwSegs.push({ zMinA: curMinA, zMinB: curMinB, zMaxA: reg.zMaxA, zMaxB: reg.zMaxB });
        }
      }
    }

    for (const seg of pembSwSegs) {
      const pSlab = new THREE.Mesh(
        createMiteredSlabGeo(xMin, xMax, seg.zMinA, seg.zMinB, seg.zMaxA, seg.zMaxB, 0, 0.18),
        concreteSideMat
      );
      pSlab.receiveShadow = true;
      pembangunanGroup.add(pSlab);

      const pPave = new THREE.Mesh(
        createMiteredTopGeo(xMin, xMax, seg.zMinA, seg.zMinB, seg.zMaxA, seg.zMaxB, 0.184, 1.72, 2.2),
        concreteMat
      );
      pPave.receiveShadow = true;
      pembangunanGroup.add(pPave);
    }

    // Curb grating trimmed to exact curb intersection & side-road openings
    const curbX = pSide * 7.55;
    const curbWEnd = JALAN_PEMBANGUNAN_Z - curbX + WIDEN_SW_OUTER_U * Math.SQRT2;
    const curbEStart = JALAN_PEMBANGUNAN_Z - curbX + 14.5 * Math.SQRT2;
    for (const [r0, r1] of [
      [-pembHalfLen, curbWEnd],
      [curbEStart, pembHalfLen],
    ] as const) {
      for (const [g0, g1] of splitIntervalByCuts(r0, r1, cuts)) {
        const gLen = g1 - g0;
        if (gLen <= 0.8) continue;
        const pGrate = new THREE.Mesh(track(new THREE.PlaneGeometry(0.58, gLen)), gratingMat);
        pGrate.rotation.x = -Math.PI / 2;
        pGrate.position.set(curbX, 0.188, (g0 + g1) / 2);
        pembangunanGroup.add(pGrate);
      }
    }

    // Yellow tactile guiding block extending exact corner-to-corner into Jalan Pendidikan's SW (-19.15) & NE (+9.15) guide strips!
    const pGuideX = pSide * 9.3;
    const guideWEnd = JALAN_PEMBANGUNAN_Z - pGuideX - 19.15 * Math.SQRT2;
    const guideEStart = JALAN_PEMBANGUNAN_Z - pGuideX + TACTILE_GUIDE_U * Math.SQRT2;
    for (const [r0, r1, pStart, pEnd] of [
      [-pembHalfLen, guideWEnd, false, true],
      [guideEStart, pembHalfLen, true, false],
    ] as const) {
      const pieces = splitIntervalByCuts(r0, r1, cuts);
      pieces.forEach(([z0, z1], idx) => {
        const gLen = z1 - z0;
        if (gLen <= 0.6) return;
        const pGuide = new THREE.Mesh(track(new THREE.BoxGeometry(0.58, 0.02, gLen)), tactileGuideMat);
        pGuide.position.set(pGuideX, 0.19, (z0 + z1) / 2);
        pembangunanGroup.add(pGuide);
        if (idx > 0 || pStart) addWarningPadTo(pembangunanGroup, pGuideX, z0, 0.192);
        if (idx < pieces.length - 1 || pEnd) addWarningPadTo(pembangunanGroup, pGuideX, z1, 0.192);
      });
    }

    // Dense hydraulic bollards along Jalan Pembangunan active corridor (skipping intersection, zebras & cuts)
    for (const [r0, r1] of [
      [-40, curbWEnd - 0.8],
      [curbEStart + 0.8, 138],
    ] as const) {
      for (const [b0, b1] of splitIntervalByCuts(r0, r1, cuts)) {
        for (let bz = b0; bz <= b1; bz += 1.45) {
          if (Math.abs(bz - 15.5) < 3.4 || Math.abs(bz - 93.5) < 3.4) continue;
          const col = new THREE.Mesh(collarGeo, darkBaseMat);
          col.position.set(pSide * 8.15, 0.19, bz);
          pembangunanGroup.add(col);
          const bCyl = new THREE.Mesh(bollardCylGeo, stainlessMat);
          bCyl.position.set(pSide * 8.15, 0.56, bz);
          pembangunanGroup.add(bCyl);
        }
      }
    }

    // Solar PV clusters & streetlights along Jalan Pembangunan
    for (const [r0, r1] of [
      [-64, curbWEnd - 4],
      [curbEStart + 4, 146],
    ] as const) {
      for (let sz = r0; sz <= r1; sz += 18) {
        if (Math.abs(sz - 15.5) < 4.8 || Math.abs(sz - 93.5) < 4.8) continue;
        if (cuts.some(([c0, c1]) => sz + 2.5 >= c0 && sz - 2.5 <= c1)) continue;
        const pv = new THREE.Mesh(track(new THREE.PlaneGeometry(1.85, 5.0)), solarMat);
        pv.rotation.x = -Math.PI / 2;
        pv.position.set(pSide * 10.6, 0.189, sz);
        pembangunanGroup.add(pv);
        buildStreetLightPole(pembangunanGroup, pSide * 11.4, 0.18, sz, -pSide);
      }
    }

    // Extended streetlights out to edges (-280..+280)
    for (let sz = -280; sz <= 280; sz += 38) {
      if (sz >= -68 && sz <= 152) continue;
      if (cuts.some(([c0, c1]) => sz + 1.5 >= c0 && sz - 1.5 <= c1)) continue;
      buildStreetLightPole(pembangunanGroup, pSide * 11.4, 0.18, sz, -pSide);
    }
  }
  buildRvmStation(pembangunanGroup, 10.8, 0.18, -32, -Math.PI / 2);
  buildRvmStation(pembangunanGroup, -10.8, 0.18, 122, Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, 11.3, 0.18, -42, -Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, -11.3, 0.18, -28, Math.PI / 2);
  buildDecorativeCctv(pembangunanGroup, 11.3, 0.18, 124, -Math.PI / 2);
  buildSpeedSign(pembangunanGroup, 10.6, 0.18, 14, Math.PI);
  buildSpeedSign(pembangunanGroup, -10.6, 0.18, 100, 0);

  // Extended corridor streetlights along Jalan Pendidikan beyond [-56, 112]
  for (let s = -280; s <= 280; s += 36) {
    if (s >= -64 && s <= 120) continue;
    for (const side of [-1, 1] as const) {
      if (pendSideRoadCuts[side === 1 ? 'ne' : 'sw'].some(([c0, c1]) => s > c0 - 1.5 && s < c1 + 1.5)) continue;
      buildStreetLightPole(jalanGroup, side * 14.0, 0.18, s, -side);
    }
  }

  // 12. Elevated Overpass: Jalan Layang on the widened SW outer half (u = -13.0, width = 7.4m),
  // leaving the full 15.2m ground road (u in [-7.6, +7.6]) flat & unobstructed alongside the ramp!
  const overpassGrp = new THREE.Group();
  overpassGrp.position.set(LAYANG_U, 0, 0);
  jalanGroup.add(overpassGrp);

  const deckMat = track(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72 }));
  const parapetMat = track(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.6 }));

  const deckLen = LAYANG_S_DECK_S - LAYANG_S_DECK_N; // 38m flat elevated span over Jalan Pembangunan
  const deckCenterS = (LAYANG_S_DECK_N + LAYANG_S_DECK_S) / 2;
  const deckWidth = 7.4; // x in [-16.7, -9.3] in jalanGroup (cleanly inside widened SW flyover half)

  const bridgeSpan = new THREE.Mesh(track(new THREE.BoxGeometry(deckWidth, 0.86, deckLen)), deckMat);
  bridgeSpan.position.set(0, LAYANG_DECK_Y - 0.45, deckCenterS);
  bridgeSpan.castShadow = true;
  bridgeSpan.receiveShadow = true;
  overpassGrp.add(bridgeSpan);

  const bridgeAsphalt = new THREE.Mesh(track(new THREE.PlaneGeometry(deckWidth - 0.7, deckLen)), asphaltMat);
  bridgeAsphalt.rotation.x = -Math.PI / 2;
  bridgeAsphalt.position.set(0, LAYANG_DECK_Y, deckCenterS);
  overpassGrp.add(bridgeAsphalt);

  const deckDashCount = Math.floor(deckLen / 6.5);
  const deckDashInst = new THREE.InstancedMesh(dashGeo, whitePaintMat, deckDashCount);
  for (let i = 0; i < deckDashCount; i++) {
    _dashDummy.position.set(0, LAYANG_DECK_Y + 0.02, LAYANG_S_DECK_N + 3.2 + i * 6.5);
    _dashDummy.rotation.set(-Math.PI / 2, 0, 0);
    _dashDummy.scale.setScalar(1);
    _dashDummy.updateMatrix();
    deckDashInst.setMatrixAt(i, _dashDummy.matrix);
  }
  overpassGrp.add(deckDashInst);

  for (const sideX of [-deckWidth / 2 + 0.18, deckWidth / 2 - 0.18]) {
    const parapet = new THREE.Mesh(track(new THREE.BoxGeometry(0.36, 0.92, deckLen)), parapetMat);
    parapet.position.set(sideX, LAYANG_DECK_Y + 0.42, deckCenterS);
    overpassGrp.add(parapet);
  }

  // Sleek hammerhead piers centered under flyover at s=54 (z=47.4 < 48) and s=92 (z=74.2 > 72), strictly clear of Jalan Pembangunan
  for (const ps of [LAYANG_S_DECK_N, LAYANG_S_DECK_S]) {
    const pier = new THREE.Mesh(track(new THREE.CylinderGeometry(0.7, 0.85, 5.9, 14)), deckMat);
    pier.position.set(0, 2.95, ps);
    pier.castShadow = true;
    overpassGrp.add(pier);

    const crossCap = new THREE.Mesh(track(new THREE.BoxGeometry(deckWidth - 0.3, 0.78, 1.25)), deckMat);
    crossCap.position.set(0, 5.5, ps);
    crossCap.castShadow = true;
    overpassGrp.add(crossCap);
  }

  // Smooth sloping North (s=37..54) & South (s=92..112) ramps cleanly inside widened SW outer half
  const rampSpecs: Array<{ sLow: number; sHigh: number; dir: 1 | -1 }> = [
    { sLow: LAYANG_S_RAMP_N0, sHigh: LAYANG_S_DECK_N, dir: 1 },
    { sLow: LAYANG_S_DECK_S, sHigh: LAYANG_S_RAMP_S1, dir: -1 },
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

    for (const sx of [-deckWidth / 2 + 0.18, deckWidth / 2 - 0.18]) {
      const rParapet = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.82, rHyp)), parapetMat);
      rParapet.position.set(sx, rampSlabHalf + 0.38, 0);
      rampSub.add(rParapet);
    }
    overpassGrp.add(rampSub);
  }

  // 12B. Secondary Neighborhood Streets Grid (flush asphalt connections into main roads, zero curb barriers)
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

    const curbW = (seg.roadHalfWidth + seg.sidewalkWidth) * 2;
    const secCurb = new THREE.Mesh(track(new THREE.PlaneGeometry(curbW, len)), secCurbMat);
    secCurb.rotation.x = -Math.PI / 2;
    secCurb.position.y = 0.008;
    secCurb.receiveShadow = true;
    secGrp.add(secCurb);

    const secAsphalt = new THREE.Mesh(track(new THREE.PlaneGeometry(seg.roadHalfWidth * 2, len)), secRoadMat);
    secAsphalt.rotation.x = -Math.PI / 2;
    secAsphalt.position.y = 0.017;
    secAsphalt.receiveShadow = true;
    secGrp.add(secAsphalt);

    worldGroup.add(secGrp);
  }

  // 13. Shade Trees (InstancedMesh across full urban district, strictly outside roads & sidewalks)
  const treePositions: Array<{ x: number; z: number; s: number }> = [];
  for (let s = -220; s <= 220; s += 14) {
    if (s < -28 || s > 39) {
      const p1 = suToWorld(s, 16.5);
      if (isPointClearOfAllRoads(p1.x, p1.z, 1.2)) {
        treePositions.push({ x: p1.x, z: p1.z, s: 0.9 + (Math.abs(s) % 3) * 0.12 });
      }
    }
    const p2 = suToWorld(s, -16.5);
    if (isPointClearOfAllRoads(p2.x, p2.z, 1.2)) {
      treePositions.push({ x: p2.x, z: p2.z, s: 0.85 + (Math.abs(s) % 4) * 0.1 });
    }
  }
  for (let gx = -200; gx <= 200; gx += 32) {
    for (let gz = -200; gz <= 200; gz += 32) {
      if (gx > -25 && gx < 48 && gz > -42 && gz < 22) continue;
      const tx = gx + ((Math.abs(gx * 7 + gz * 3) % 11) - 5);
      const tz = gz + ((Math.abs(gx * 3 + gz * 13) % 11) - 5);
      if (isPointClearOfAllRoads(tx, tz, 1.5)) {
        treePositions.push({ x: tx, z: tz, s: 0.9 + ((Math.abs(gx + gz) % 3) * 0.15) });
      }
    }
  }
  const trunkInst = new THREE.InstancedMesh(
    track(new THREE.CylinderGeometry(0.2, 0.28, 2.2, 7)),
    track(new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.9 })),
    treePositions.length
  );
  const crownInst = new THREE.InstancedMesh(
    track(new THREE.DodecahedronGeometry(1.55, 1)),
    track(new THREE.MeshStandardMaterial({ color: 0x3f8f37, roughness: 0.85 })),
    treePositions.length
  );
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  treePositions.forEach((tp, idx) => {
    dummy.position.set(tp.x, 1.1 * tp.s, tp.z);
    dummy.scale.setScalar(tp.s);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);

    dummy.position.set(tp.x, 3.1 * tp.s, tp.z);
    dummy.scale.set(tp.s * 1.1, tp.s * 0.95, tp.s * 1.1);
    dummy.updateMatrix();
    crownInst.setMatrixAt(idx, dummy.matrix);

    color.setHSL(0.31 + (idx % 3) * 0.015, 0.45, 0.36 + (idx % 2) * 0.04);
    crownInst.setColorAt(idx, color);
  });
  trunkInst.castShadow = true;
  crownInst.castShadow = true;
  trunkInst.computeBoundingSphere();
  crownInst.computeBoundingSphere();
  worldGroup.add(trunkInst, crownInst);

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
    { x: -16, z: -42, w: 12, h: 10.5, d: 9, rotY: Math.PI / 4, style: 'ruko', idx: 4 },
    { x: 10, z: -44, w: 12, h: 14, d: 10, rotY: Math.PI / 4, style: 'office', idx: 5 },
    { x: 76, z: -30, w: 13, h: 13, d: 11, rotY: CITRA_GROUP_ROT_Y, style: 'office', idx: 6 },
    { x: 80, z: 10, w: 12, h: 9, d: 11, rotY: CITRA_GROUP_ROT_Y, style: 'ruko', idx: 7 },
    { x: 90, z: 86, w: 14, h: 14, d: 12, rotY: 0, style: 'office', idx: 8 },
    { x: -34, z: 86, w: 14, h: 9.5, d: 11, rotY: 0, style: 'ruko', idx: 9 },
    { x: -4, z: 88, w: 12, h: 11, d: 10, rotY: Math.PI / 4, style: 'residential', idx: 10 },
    { x: -84, z: 86, w: 13, h: 8, d: 11, rotY: 0, style: 'residential', idx: 11 },
  ];

  // Fill outer city blocks across all 4 quadrants up to ±210m using strict road exclusion checks
  const isInsideSekolahZone = (wx: number, wz: number) =>
    wx > -16 && wx < 48 && wz > -42 && wz < 22;

  for (let bx = -195; bx <= 195; bx += 28) {
    for (let bz = -195; bz <= 195; bz += 26) {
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
      }
    } else {
      const penthouse = new THREE.Mesh(track(new THREE.BoxGeometry(b.w * 0.62, 1.8, b.d * 0.62)), wallStoneMat);
      penthouse.position.y = b.h + 0.9;
      bGrp.add(penthouse);
    }

    worldGroup.add(bGrp);
  }

  // 14. Litter collectible mesh map (populated & toggled dynamically)
  const litterMeshes = new Map<string, THREE.Group>();

  return {
    worldGroup,
    jalanGroup,
    haltes,
    pelicans,
    extraPelicans,
    bollards,
    streetLightLampMat,
    streetPointLights,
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
