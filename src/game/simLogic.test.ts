import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyComfortDelta,
  BOLLARD_U,
  BOLLARD_ZONE_SPECS,
  canBoardBus,
  CCTV_ZONE_SPECS,
  CITRA_GROUP_X,
  CITRA_GROUP_Z,
  CITRA_JUNCTION_S,
  computeVehicleTargetSpeed,
  createInitialBollards,
  createInitialPelicans,
  evaluateBollardSensor,
  findClearPositionOutward,
  findNearestCctv,
  findNearestIdlePelicanButton,
  findNearestRvm,
  getJalanLayangPose,
  getOfficerReply,
  getStopLineS,
  HALTE_BYPASS_U,
  HALTE_NE_S,
  HALTE_S,
  HALTE_SW_S,
  HALTE_SW_U,
  isFootprintClearOfAllRoads,
  isPointClearOfAllRoads,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_DECK_Y,
  LAYANG_S_DECK_N,
  LAYANG_S_DECK_S,
  LAYANG_U,
  OVERPASS_S,
  purchaseTicket,
  ROAD_HALF_WIDTH,
  ROAD_SEGMENTS,
  RVM_ZONE_SPECS,
  SCHOOL_GATE_S,
  SIDEWALK_INNER_U,
  SIDEWALK_OUTER_U,
  stepBus,
  stepPelican,
  stepVehicles,
  suToWorld,
  triggerPelican,
  WIDE_MEDIAN_U,
  WIDEN_NE_INNER_U,
  worldToSU,
  ZEBRA_1_S,
  ZEBRA_2_S,
} from './simLogic';
import type { BollardClusterState, BusState, VehicleState } from './types';
import {
  buildTactileCornerGraph,
  computeRelativeSide,
  type GuidanceNodeLike,
  VoiceGuidanceController,
} from './tactileGuidance';

test('suToWorld and worldToSU are exact inverses', () => {
  const pt = suToWorld(12.5, -8.25);
  const back = worldToSU(pt.x, pt.z);
  assert.ok(Math.abs(back.s - 12.5) < 1e-6);
  assert.ok(Math.abs(back.u - -8.25) < 1e-6);
});

test('Pelican crossing transitions idle -> warning -> crossing -> cooldown -> idle', () => {
  const [pelican] = createInitialPelicans();
  assert.equal(pelican.phase, 'idle');

  const triggered = triggerPelican(pelican);
  assert.equal(triggered, true);
  assert.equal(pelican.phase, 'warning');

  // Step through 2s warning
  const resWarn = stepPelican(pelican, 2.1);
  assert.equal(resWarn.enteredCrossing, true);
  assert.equal(pelican.phase, 'crossing');

  // Step through 10s crossing
  stepPelican(pelican, 10.1);
  assert.equal(pelican.phase, 'cooldown');

  // Step through 2.5s cooldown
  const resDone = stepPelican(pelican, 2.6);
  assert.equal(resDone.finished, true);
  assert.equal(pelican.phase, 'idle');
});

test('All map Pelican crossings register cleanly and trigger via standardized nearest-button proximity', () => {
  const pelicans = createInitialPelicans();
  assert.deepEqual(
    pelicans.map((p) => p.id),
    ['zebra_1', 'zebra_2', 'zebra_citra', 'zebra_pemb_w', 'zebra_pemb_e']
  );

  const buttons = [
    { id: 'zebra_1-pole-pos', pelicanId: 'zebra_1' as const, x: 7.9, z: -17.7 },
    { id: 'zebra_2-pole-neg', pelicanId: 'zebra_2' as const, x: 40.8, z: 52.3 },
    { id: 'zebra_citra-pole-pos', pelicanId: 'zebra_citra' as const, x: 62.5, z: 0.0 },
    { id: 'zebra_pemb_w-pole-neg', pelicanId: 'zebra_pemb_w' as const, x: 18.0, z: 67.8 },
    { id: 'zebra_pemb_e-pole-pos', pelicanId: 'zebra_pemb_e' as const, x: 107.0, z: 52.2 },
  ];

  for (const btn of buttons) {
    const hit = findNearestIdlePelicanButton(btn.x + 2.5, btn.z - 2.0, buttons, pelicans, 3.8);
    assert.ok(hit !== null, `Button ${btn.id} must be detected within 3.8 units`);
    assert.equal(hit.pelican.id, btn.pelicanId);
  }

  // Triggering a side-road crossing must transition it without falsely stopping Jalan Pendidikan vehicles
  const citraHit = findNearestIdlePelicanButton(62.5, 0.5, buttons, pelicans, 3.8)!;
  assert.equal(triggerPelican(citraHit.pelican), true);
  assert.equal(citraHit.pelican.phase, 'warning');
  assert.equal(findNearestIdlePelicanButton(62.5, 0.5, buttons, pelicans, 3.8), null);

  const { targetSpeed } = computeVehicleTargetSpeed(-20, 1, 10, pelicans, Infinity);
  assert.equal(targetSpeed, 10, 'Jalan Citra Bakti crossing must not block Jalan Pendidikan traffic');
});

test('Vehicles decelerate gradually and stop strictly behind the white stop line', () => {
  const pelicans = createInitialPelicans();
  triggerPelican(pelicans[0]);

  const stopLineSE = getStopLineS(ZEBRA_1_S, 1);
  const car: VehicleState = {
    id: 'car-1',
    kind: 'car',
    dirSign: 1,
    s: stopLineSE - 14,
    u: -3.2,
    baseU: -3.2,
    speed: 11,
    maxSpeed: 11,
    colorHex: 0xffffff,
    isViolator: false,
    violatorState: 'cruising',
    violatorCooldown: 0,
    targetBollardId: null,
  };

  const bollards: BollardClusterState[] = [];
  for (let i = 0; i < 60; i++) {
    stepVehicles([car], pelicans, bollards, 0.1);
    stepPelican(pelicans[0], 0.1);
  }

  // Front bumper is at s + 1.8m; vehicle center must stay behind stopLineSE - 1.8
  assert.ok(car.s <= stopLineSE - 1.75, `Car s=${car.s} encroached past stop line ${stopLineSE}`);
  assert.equal(car.speed, 0);

  // Also verify right-side (-s / dirSign = -1) vehicle stops behind sCenter + STOP_LINE_OFFSET
  const stopLineNW = getStopLineS(ZEBRA_1_S, -1);
  assert.ok(stopLineNW > ZEBRA_1_S && stopLineSE < ZEBRA_1_S);
  const carRight: VehicleState = {
    id: 'car-right',
    kind: 'car',
    dirSign: -1,
    s: stopLineNW + 14,
    u: -2.7,
    baseU: -2.7,
    speed: 11,
    maxSpeed: 11,
    colorHex: 0x3b82f6,
    isViolator: false,
    violatorState: 'cruising',
    violatorCooldown: 0,
    targetBollardId: null,
  };
  for (let i = 0; i < 60; i++) {
    stepVehicles([carRight], pelicans, bollards, 0.1);
  }
  assert.ok(carRight.s >= stopLineNW + 1.75, `Right-lane car s=${carRight.s} encroached past stop line ${stopLineNW}`);
  assert.equal(carRight.speed, 0);
});

test('computeVehicleTargetSpeed ignores vehicles that already passed the stop line', () => {
  const pelicans = createInitialPelicans();
  triggerPelican(pelicans[0]);
  const { targetSpeed } = computeVehicleTargetSpeed(ZEBRA_1_S + 2, 1, 10, pelicans, Infinity);
  assert.equal(targetSpeed, 10);
});

test('Smart bollard sensor distinguishes pedestrian from violating motorcycle', () => {
  const bollard: BollardClusterState = {
    id: 'b-1',
    side: 'ne',
    s: 16,
    sMin: 13.6,
    sMax: 21.0,
    u: 8.42,
    raisedProgress: 0,
    alarmTimer: 0,
    detectedType: 'none',
  };

  // Pedestrian only: no alarm, bollards stay retracted
  evaluateBollardSensor(bollard, false, true, 0.5);
  assert.equal(bollard.detectedType, 'pedestrian');
  assert.equal(bollard.alarmTimer, 0);
  assert.equal(bollard.raisedProgress, 0);

  // Motorcycle encroaching: alarm activates and bollards rise
  evaluateBollardSensor(bollard, true, false, 0.5);
  assert.equal(bollard.detectedType, 'vehicle');
  assert.ok(bollard.alarmTimer > 0);
  assert.ok(bollard.raisedProgress > 0.5);
});

test('Comfort meter scales positively by role and clamps between 0 and 100', () => {
  assert.equal(applyComfortDelta(95, 10, 'tunanetra'), 100);
  assert.equal(applyComfortDelta(4, -10, 'reguler'), 0);
});

test('Ticket machine supports RVM point redemption and validates insufficient points', () => {
  const fail = purchaseTicket({
    corridor: 'Koridor 1',
    paymentMethod: 'Poin RVM',
    rvmPoints: 5,
    now: 1000,
  });
  assert.equal(fail.ok, false);

  const ok = purchaseTicket({
    corridor: 'Koridor 2',
    paymentMethod: 'Poin RVM',
    rvmPoints: 20,
    now: 1000,
  });
  assert.equal(ok.ok, true);
  assert.equal(ok.remainingRvmPoints, 5);
  assert.equal(ok.ticket?.corridor, 'Koridor 2');
});

test('Bus docks flush at Halte Sekolah X, opens doors, and allows boarding with valid ticket', () => {
  const pelicans = createInitialPelicans();
  const bus: BusState = {
    id: 'bus-2',
    corridor: 'Koridor 2',
    routeName: 'Sekolah X – Stasiun Kota',
    dirSign: 1,
    s: HALTE_S - 8,
    u: 16.25,
    speed: 6,
    maxSpeed: 9,
    phase: 'cruising',
    dockTimer: 0,
    doorOpenProgress: 0,
    targetHalteId: 'halte_ne',
  };

  let docked = false;
  for (let i = 0; i < 60; i++) {
    const res = stepBus(bus, pelicans, 0.1);
    if (res.justDocked) docked = true;
  }
  assert.equal(docked, true);
  assert.equal(bus.phase, 'docked');
  assert.ok(bus.doorOpenProgress >= 0.8);

  const denied = canBoardBus(null, bus);
  assert.equal(denied.allowed, false);

  const ticketRes = purchaseTicket({
    corridor: 'Koridor 2',
    paymentMethod: 'QRIS',
    rvmPoints: 0,
    now: 1234,
  });
  assert.equal(canBoardBus(ticketRes.ticket ?? null, bus).allowed, true);
});

test('Officer dialogue returns warm Indonesian replies for all 3 choices', () => {
  const reply1 = getOfficerReply('route', []);
  const reply2 = getOfficerReply('ticket_help', []);
  const reply3 = getOfficerReply('thanks', []);
  assert.ok(reply1.officerText.includes('Koridor 1'));
  assert.ok(reply2.officerText.includes('Mesin Tiket'));
  assert.ok(reply3.officerText.includes('Hati-hati'));
});

test('Dense bollards sit strictly on sidewalk edge, rear halte bypass is >=3.5m wide, and full-corridor CCTVs/RVMs exist', () => {
  assert.ok(BOLLARD_U > SIDEWALK_INNER_U + 0.5, 'Bollards must sit on sidewalk surface, not in road');
  assert.ok(HALTE_BYPASS_U >= 12.0 && HALTE_BYPASS_U < SIDEWALK_OUTER_U, 'Rear promenade behind halte must be spacious');
  assert.ok(SIDEWALK_OUTER_U - 10.42 >= 3.5, 'Clear walkway behind halte must be at least 3.5 meters wide');
  const bollards = createInitialBollards();
  assert.ok(bollards.length >= 10);
  assert.ok(CCTV_ZONE_SPECS.length >= 10);
  assert.ok(RVM_ZONE_SPECS.length >= 6);
  assert.equal(findNearestRvm(16.0, 12.0).id, 'rvm-ne-main');
  assert.equal(findNearestCctv(-10.0, 12.0).id, 'cctv-gate');
  const gateCctv = CCTV_ZONE_SPECS.find((c) => c.id === 'cctv-gate')!;
  assert.ok(
    Math.abs(gateCctv.s - SCHOOL_GATE_S) >= 3.2,
    `cctv-gate (s=${gateCctv.s}) must sit beside the gate pillar, leaving main entrance unobstructed`
  );
});

test('Road exclusion checks reject road points and all Sekolah X buildings & props stay clear of all roads', () => {
  assert.ok(ROAD_SEGMENTS.length >= 4);
  // Point on Jalan Pendidikan centerline must be rejected
  const onPendidikan = suToWorld(0, 0);
  assert.equal(isPointClearOfAllRoads(onPendidikan.x, onPendidikan.z, 3.0), false);
  // Point on Jalan Pembangunan centerline must be rejected
  assert.equal(isPointClearOfAllRoads(-20, JALAN_PEMBANGUNAN_Z, 3.0), false);
  // Shifting an overlapping building finds a valid clear spot
  const shifted = findClearPositionOutward(0, 0, 10, 10, 0, 3.0);
  assert.ok(shifted !== null && isFootprintClearOfAllRoads(shifted.x, shifted.z, 10, 10, 0, 3.0));

  // Verify Sekolah X U-buildings (Main + North Wing + South Wing, shifted +10m NE) clear all roads + sidewalks + 3m
  const mainWorld = suToWorld(2.0, 45.3);
  assert.equal(isFootprintClearOfAllRoads(mainWorld.x, mainWorld.z, 6.2, 11.2, Math.PI / 4, 3.0), true);
  const northWingWorld = suToWorld(-5.6, 38.1);
  assert.equal(isFootprintClearOfAllRoads(northWingWorld.x, northWingWorld.z, 8.2, 4.0, Math.PI / 4, 3.0), true);
  const southWingWorld = suToWorld(9.5, 38.1);
  assert.equal(isFootprintClearOfAllRoads(southWingWorld.x, southWingWorld.z, 8.2, 3.8, Math.PI / 4, 3.0), true);

  // Verify continuous edge-to-edge road network and revised road hierarchy
  const pendSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_pendidikan')!;
  const pembSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_pembangunan')!;
  const citraSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_citra_bakti')!;
  const layangSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_layang')!;
  assert.ok(Math.hypot(pendSeg.bx - pendSeg.ax, pendSeg.bz - pendSeg.az) >= 580, 'Jalan Pendidikan must span edge-to-edge');
  assert.ok(pembSeg.ax <= -300 && pembSeg.bx >= 300, 'Jalan Pembangunan must span -300..+300');
  assert.ok(citraSeg.az <= -290, 'Jalan Citra Bakti must extend continuously north');
  assert.equal(citraSeg.bx, CITRA_GROUP_X, 'Jalan Citra Bakti south end must terminate at its widened NE junction X');
  assert.equal(citraSeg.bz, CITRA_GROUP_Z, 'Jalan Citra Bakti south end must terminate at its widened NE junction Z');
  const citraEndSU = worldToSU(citraSeg.bx, citraSeg.bz);
  assert.ok(Math.abs(citraEndSU.s - CITRA_JUNCTION_S) < 1e-6 && Math.abs(citraEndSU.u - WIDEN_NE_INNER_U) < 1e-6, 'Jalan Citra Bakti must merge onto widened NE curb');
  assert.ok(citraSeg.bz < JALAN_PEMBANGUNAN_Z - 7.5, 'There must be a clean gap between Jalan Citra Bakti junction and Jalan Pembangunan');
  // Jalan Layang runs longitudinally over the left half of widened NE carriageway (u = LAYANG_U = 5.5)
  // while the parallel right-hand Halte/Citra lane (u in [10.0, 17.6]) and SW lanes (u in [-7.6, -1.2]) stay 100% flat
  assert.ok(WIDEN_NE_INNER_U > ROAD_HALF_WIDTH + 8.0, 'NE corridor must widen significantly to split into overpass + Halte bus lane');
  const layangA = worldToSU(layangSeg.ax, layangSeg.az);
  const layangB = worldToSU(layangSeg.bx, layangSeg.bz);
  assert.ok(Math.abs(layangA.u - LAYANG_U) < 1e-6 && Math.abs(layangB.u - LAYANG_U) < 1e-6, 'Jalan Layang must run along left half of widened NE side');
  assert.ok(layangA.s < OVERPASS_S && layangB.s > OVERPASS_S, 'Jalan Layang must bridge across Jalan Pembangunan');
  assert.ok(LAYANG_S_DECK_N >= 55 && LAYANG_S_DECK_N <= 65, 'NW ramp must merge cleanly into elevated deck before Zebra 2');
  const northRampPose = getJalanLayangPose(40, LAYANG_U, -1);
  assert.ok(northRampPose.y > 1.0 && northRampPose.y < LAYANG_DECK_Y, 'North ramp in front of Sekolah X must slope smoothly upward');
  assert.notEqual(northRampPose.pitchX, 0, 'North ramp must retain ramp pitch angle');
  assert.ok(LAYANG_S_DECK_S >= 300, 'SE end of Jalan Layang deck must extend straight to far map edge');
  for (const sCheck of [62, OVERPASS_S, 118, 180, 300]) {
    const pose = getJalanLayangPose(sCheck, LAYANG_U, -1);
    assert.ok(pose.y >= LAYANG_DECK_Y, `Elevated SE deck at s=${sCheck} must remain full height`);
    assert.equal(pose.pitchX, 0, `Elevated SE deck at s=${sCheck} must remain horizontal`);
  }
  assert.equal(getJalanLayangPose(OVERPASS_S, 14.2, 1).y, 0.03, 'Right-side Halte/Citra ground lane beside green median must stay flat');
  assert.equal(getJalanLayangPose(OVERPASS_S, -3.5, 1).y, 0.03, 'SW lanes beside center line must stay at ground level');
  assert.ok(WIDE_MEDIAN_U - (LAYANG_U + 3.7) >= 1.2, 'Green grass median at u=9.6 must sit cleanly clear of Jalan Layang deck');
  const widenedWingPt = suToWorld(96.0, 14.0);
  assert.equal(isPointClearOfAllRoads(widenedWingPt.x, widenedWingPt.z, 1.5), false, 'Widened NE wing must be protected from trees/buildings');
  const extendedNorthPt = suToWorld(-120.0, 14.0);
  const extendedSouthPt = suToWorld(200.0, 14.0);
  assert.equal(isPointClearOfAllRoads(extendedNorthPt.x, extendedNorthPt.z, 1.5), false, 'Extended NE Halte road must continue cleanly north');
  assert.equal(isPointClearOfAllRoads(extendedSouthPt.x, extendedSouthPt.z, 1.5), false, 'Extended NE Halte road must continue cleanly south');

  // Verify no bollard zone, RVM, or CCTV overlaps Jalan Pembangunan roadway (z in [53, 67])
  const pembZMin = JALAN_PEMBANGUNAN_Z - 7.0;
  const pembZMax = JALAN_PEMBANGUNAN_Z + 7.0;
  for (const bz of BOLLARD_ZONE_SPECS) {
    const u = bz.u ?? (bz.side === 'ne' ? BOLLARD_U : -BOLLARD_U);
    for (const s of [bz.sMin, (bz.sMin + bz.sMax) / 2, bz.sMax]) {
      const { z } = suToWorld(s, u);
      assert.ok(z < pembZMin || z > pembZMax, `Bollard ${bz.id} at s=${s}, u=${u} (z=${z.toFixed(2)}) overlaps Jalan Pembangunan`);
    }
  }
  for (const r of RVM_ZONE_SPECS) {
    const { z } = suToWorld(r.s, r.u);
    assert.ok(z < pembZMin || z > pembZMax, `RVM ${r.id} (z=${z.toFixed(2)}) overlaps Jalan Pembangunan`);
  }
  for (const c of CCTV_ZONE_SPECS) {
    const { z } = suToWorld(c.s, c.u);
    assert.ok(z < pembZMin || z > pembZMax, `CCTV ${c.id} (z=${z.toFixed(2)}) overlaps Jalan Pembangunan`);
  }

  // Verify Zebra 2 sits underneath flat Jalan Layang bridge deck and moved Halte SW docks cleanly north of Jalan Pembangunan
  assert.equal(ZEBRA_1_S, -4.5);
  assert.equal(HALTE_NE_S, 7.5);
  assert.ok(
    ZEBRA_2_S > LAYANG_S_DECK_N && ZEBRA_2_S < LAYANG_S_DECK_S,
    'Zebra 2 must sit underneath the flat elevated Jalan Layang bridge deck'
  );
  assert.ok(
    getJalanLayangPose(ZEBRA_2_S, LAYANG_U, 1).y >= LAYANG_DECK_Y,
    'Jalan Layang deck directly above Zebra 2 must be at full bridge elevation'
  );
  const halteSwWorld = suToWorld(HALTE_SW_S, HALTE_SW_U);
  assert.ok(
    halteSwWorld.z < pembZMin - 2.0,
    `Moved Halte SW (z=${halteSwWorld.z.toFixed(2)}) must stay clear north of Jalan Pembangunan`
  );
  assert.ok(
    ZEBRA_2_S - HALTE_SW_S > 12.0,
    'Moved Halte SW must have clean sidewalk spacing before Zebra 2'
  );

  const pelicans = createInitialPelicans();
  const busSw: BusState = {
    id: 'bus-1',
    corridor: 'Koridor 1',
    routeName: 'Stasiun Kota – Sekolah X',
    dirSign: -1,
    s: HALTE_SW_S + 8,
    u: -6.25,
    speed: 6,
    maxSpeed: 9,
    phase: 'cruising',
    dockTimer: 0,
    doorOpenProgress: 0,
    targetHalteId: 'halte_sw',
  };
  let dockedSw = false;
  for (let i = 0; i < 60; i++) {
    const res = stepBus(busSw, pelicans, 0.1);
    if (res.justDocked) dockedSw = true;
  }
  assert.equal(dockedSw, true, 'Koridor 1 bus must dock cleanly at moved Halte SW');
});

test('Directional voice guidance computes relative left/right turns, landmarks, off-path warning, and anti-spam cooldowns', () => {
  // Facing North (-Z, yaw = Math.PI): East (+X) is right ('kanan'), West (-X) is left ('kiri')
  assert.equal(computeRelativeSide(0, 0, Math.PI, 5, 0), 'kanan');
  assert.equal(computeRelativeSide(0, 0, Math.PI, -5, 0), 'kiri');

  // Facing SE (+s, yaw = Math.PI/4): NE (+u) is left ('kiri'), SW (-u) is right ('kanan')
  const nePt = suToWorld(10, 23);
  const onPath = suToWorld(10, 19);
  assert.equal(computeRelativeSide(onPath.x, onPath.z, Math.PI / 4, nePt.x, nePt.z), 'kiri');

  // Build synthetic L-corner: straight_a (x = 0..9.8) turning right (+Z) onto corner_b (x = 10.6, z = 0.8..5.0)
  const nodes: GuidanceNodeLike[] = [
    {
      id: 0,
      chainId: 'straight_a',
      seqIndex: 0,
      worldPos: { x: 0, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 1,
      chainId: 'straight_a',
      seqIndex: 1,
      worldPos: { x: 1.4, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 2,
      chainId: 'straight_a',
      seqIndex: 2,
      worldPos: { x: 5.6, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 3,
      chainId: 'straight_a',
      seqIndex: 3,
      worldPos: { x: 9.8, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 4,
      chainId: 'corner_b',
      seqIndex: 0,
      worldPos: { x: 10.6, z: 0.8 },
      dirVec: { x: 0, z: 1 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 5,
      chainId: 'corner_b',
      seqIndex: 1,
      worldPos: { x: 10.6, z: 2.2 },
      dirVec: { x: 0, z: 1 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 6,
      chainId: 'corner_b',
      seqIndex: 2,
      worldPos: { x: 10.6, z: 3.6 },
      dirVec: { x: 0, z: 1 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 7,
      chainId: 'corner_b',
      seqIndex: 3,
      worldPos: { x: 10.6, z: 5.0 },
      dirVec: { x: 0, z: 1 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 8,
      chainId: 'z1_lead_ne',
      seqIndex: 0,
      worldPos: { x: 22.0, z: 0 },
      dirVec: { x: 0, z: 1 },
      isJunction: true,
      zoneLabel: 'crosswalk',
    },
  ];

  const halteLandmarks = [{ id: 'halte_ne', x: 30, z: 20 }];
  const rvmLandmarks = [{ id: 'rvm-1', x: 1.4, z: -2.0 }];
  const pelicanButtons = [{ id: 'z1-btn', pelicanId: 'zebra_1' as const, x: 22.5, z: 0.5 }];
  const corners = buildTactileCornerGraph(nodes, halteLandmarks);
  assert.ok(corners.length >= 1, 'Corner graph must detect perpendicular tactile junction');

  const controller = new VoiceGuidanceController();

  // 1. Stepping onto straight path triggers straight prompt once and does NOT repeat endlessly
  const cue1 = controller.evaluate({
    nowSec: 10.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 0,
    playerZ: 0,
    playerYaw: Math.PI / 2, // facing +X
    steppedNode: nodes[0],
    nearestNodeDist: 0.1,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks: [],
    pelicanButtons,
  });
  assert.equal(cue1?.category, 'straight');
  assert.equal(cue1?.speakText, 'Jalur lurus, ikuti ubin pemandu');

  const repeatStraight = controller.evaluate({
    nowSec: 16.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 1.4,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[1],
    nearestNodeDist: 0.1,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks: [],
    pelicanButtons,
  });
  assert.equal(repeatStraight, null, 'Must not repeat straight prompt while still on same segment');

  // 2. Approaching corner while facing +X toward corner_b (+Z = right) triggers Belok kanan
  const turnCue = controller.evaluate({
    nowSec: 18.5,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 7.5,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[3],
    nearestNodeDist: 0.4,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks: [],
    pelicanButtons,
  });
  assert.equal(turnCue?.category, 'turn');
  assert.ok(turnCue?.speakText.startsWith('Belok kanan'));

  // 3. Urgent crosswalk warning cancels/overrides immediately
  const cwCue = controller.evaluate({
    nowSec: 19.6,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 22.0,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[8],
    nearestNodeDist: 0.1,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks: [],
    pelicanButtons,
  });
  assert.equal(cwCue?.category, 'crosswalk');
  assert.equal(cwCue?.urgent, true);
  assert.ok(cwCue?.speakText.includes('zebra cross'));

  // 4. Facility RVM left/right cue (facing +X, RVM at z=-2.0 is to the left)
  const rvmCue = controller.evaluate({
    nowSec: 25.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 1.4,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[1],
    nearestNodeDist: 0.1,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks,
    pelicanButtons,
  });
  assert.equal(rvmCue?.category, 'facility');
  assert.equal(rvmCue?.speakText, 'Zona Reverse Vending Machine di sebelah kiri');

  // 5. Stepping off onto regular sidewalk triggers off-path warning
  const offCue = controller.evaluate({
    nowSec: 28.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 1.4,
    playerZ: 3.2,
    playerYaw: Math.PI / 2,
    steppedNode: null,
    nearestNodeDist: 2.2,
    nodes,
    corners,
    halteLandmarks,
    rvmLandmarks: [],
    pelicanButtons,
  });
  assert.equal(offCue?.category, 'off_path');
  assert.equal(offCue?.speakText, 'Anda keluar dari jalur pemandu');
});

test('Tunanetra POV voice guidance immediately tells player to slide left or right when off guiding block and announces Halte arrival', () => {
  const nodes: GuidanceNodeLike[] = [
    {
      id: 0,
      chainId: 'main_path',
      seqIndex: 0,
      worldPos: { x: 0, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'sidewalk',
    },
    {
      id: 1,
      chainId: 'halte_zone',
      seqIndex: 0,
      worldPos: { x: 20, z: 0 },
      dirVec: { x: 1, z: 0 },
      isJunction: false,
      zoneLabel: 'halte',
    },
  ];
  const controller = new VoiceGuidanceController();

  // Facing +X (yaw = Math.PI/2): right is +Z, left is -Z.
  // 1. Player steps on guiding block
  controller.evaluate({
    nowSec: 1.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 0,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[0],
    nearestNodeDist: 0,
    tunanetraPov: true,
    nearestNodePos: nodes[0].worldPos,
    nodes,
    corners: [],
    halteLandmarks: [],
    rvmLandmarks: [],
    pelicanButtons: [],
  });

  // 2. Player drifts right (+Z = 2.0) -> nearest node at z=0 is to the left -> "geser ke kiri"
  const driftRightCue = controller.evaluate({
    nowSec: 1.4,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 0,
    playerZ: 2.0,
    playerYaw: Math.PI / 2,
    steppedNode: null,
    nearestNodeDist: 2.0,
    tunanetraPov: true,
    nearestNodePos: nodes[0].worldPos,
    nodes,
    corners: [],
    halteLandmarks: [],
    rvmLandmarks: [],
    pelicanButtons: [],
  });
  assert.equal(driftRightCue?.category, 'off_path');
  assert.equal(driftRightCue?.speakText, 'Keluar dari jalur pemandu, geser ke kiri');

  // 3. Player drifts left (-Z = -2.0) -> nearest node at z=0 is to the right -> "geser ke kanan"
  const driftLeftCue = controller.evaluate({
    nowSec: 6.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 0,
    playerZ: -2.0,
    playerYaw: Math.PI / 2,
    steppedNode: null,
    nearestNodeDist: 2.0,
    tunanetraPov: true,
    nearestNodePos: nodes[0].worldPos,
    nodes,
    corners: [],
    halteLandmarks: [],
    rvmLandmarks: [],
    pelicanButtons: [],
  });
  assert.equal(driftLeftCue?.category, 'off_path');
  assert.equal(driftLeftCue?.speakText, 'Keluar dari jalur pemandu, geser ke kanan');

  // 4. Arriving at Halte zone announces "Tiba di Halte Bus"
  const halteCue = controller.evaluate({
    nowSec: 12.0,
    dt: 0.05,
    onRoad: false,
    isMoving: true,
    playerX: 20,
    playerZ: 0,
    playerYaw: Math.PI / 2,
    steppedNode: nodes[1],
    nearestNodeDist: 0,
    tunanetraPov: true,
    nearestNodePos: nodes[1].worldPos,
    nodes,
    corners: [],
    halteLandmarks: [{ id: 'halte_ne', x: 20, z: 0 }],
    rvmLandmarks: [],
    pelicanButtons: [],
  });
  assert.equal(halteCue?.category, 'facility');
  assert.equal(halteCue?.speakText, 'Tiba di Halte Bus');
});

