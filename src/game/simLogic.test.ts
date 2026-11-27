import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyComfortDelta,
  BOLLARD_U,
  BOLLARD_ZONE_SPECS,
  canBoardBus,
  CCTV_ZONE_SPECS,
  CITRA_GROUP_Z,
  computeVehicleTargetSpeed,
  createInitialBollards,
  createInitialPelicans,
  evaluateBollardSensor,
  findClearPositionOutward,
  findNearestCctv,
  findNearestRvm,
  getJalanLayangPose,
  getOfficerReply,
  getStopLineS,
  HALTE_BYPASS_U,
  HALTE_S,
  isFootprintClearOfAllRoads,
  isPointClearOfAllRoads,
  JALAN_PEMBANGUNAN_Z,
  LAYANG_DECK_Y,
  LAYANG_U,
  OVERPASS_S,
  purchaseTicket,
  ROAD_HALF_WIDTH,
  ROAD_SEGMENTS,
  RVM_ZONE_SPECS,
  SIDEWALK_INNER_U,
  SIDEWALK_OUTER_U,
  stepBus,
  stepPelican,
  stepVehicles,
  suToWorld,
  triggerPelican,
  WIDEN_SW_INNER_U,
  worldToSU,
  ZEBRA_1_S,
} from './simLogic';
import type { BollardClusterState, BusState, VehicleState } from './types';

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
    dirSign: -1,
    s: HALTE_S + 8,
    u: 6.25,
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

  // Verify Sekolah X U-buildings (Main + North Wing + South Wing) clear all roads + sidewalks + 3m
  const mainWorld = suToWorld(2.0, 35.3);
  assert.equal(isFootprintClearOfAllRoads(mainWorld.x, mainWorld.z, 6.2, 11.2, Math.PI / 4, 3.0), true);
  const northWingWorld = suToWorld(-5.6, 28.1);
  assert.equal(isFootprintClearOfAllRoads(northWingWorld.x, northWingWorld.z, 8.2, 4.0, Math.PI / 4, 3.0), true);
  const southWingWorld = suToWorld(9.5, 28.1);
  assert.equal(isFootprintClearOfAllRoads(southWingWorld.x, southWingWorld.z, 8.2, 3.8, Math.PI / 4, 3.0), true);

  // Verify continuous edge-to-edge road network and revised road hierarchy
  const pendSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_pendidikan')!;
  const pembSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_pembangunan')!;
  const citraSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_citra_bakti')!;
  const layangSeg = ROAD_SEGMENTS.find((r) => r.id === 'jalan_layang')!;
  assert.ok(Math.hypot(pendSeg.bx - pendSeg.ax, pendSeg.bz - pendSeg.az) >= 580, 'Jalan Pendidikan must span edge-to-edge');
  assert.ok(pembSeg.ax <= -300 && pembSeg.bx >= 300, 'Jalan Pembangunan must span -300..+300');
  assert.ok(citraSeg.az <= -290, 'Jalan Citra Bakti must extend continuously north');
  assert.equal(citraSeg.bz, CITRA_GROUP_Z, 'Jalan Citra Bakti south end must terminate at its Jalan Pendidikan junction');
  assert.ok(Math.abs(citraSeg.bx - citraSeg.bz) < 1e-6, 'Jalan Citra Bakti south end must merge directly onto Jalan Pendidikan centerline');
  assert.ok(citraSeg.bz < JALAN_PEMBANGUNAN_Z - 7.5, 'There must be a clean gap between Jalan Citra Bakti junction and Jalan Pembangunan');
  // Jalan Layang runs longitudinally over the widened SW outer half (u = LAYANG_U = -13.0)
  // while the parallel ground half (u in [-7.6, +7.6]) stays 100% flat alongside the ramp
  assert.ok(WIDEN_SW_INNER_U < -ROAD_HALF_WIDTH - 8.0, 'Main corridor must widen significantly to split into ground + overpass halves');
  const layangA = worldToSU(layangSeg.ax, layangSeg.az);
  const layangB = worldToSU(layangSeg.bx, layangSeg.bz);
  assert.ok(Math.abs(layangA.u - LAYANG_U) < 1e-6 && Math.abs(layangB.u - LAYANG_U) < 1e-6, 'Jalan Layang must run along widened SW half');
  assert.ok(layangA.s < OVERPASS_S && layangB.s > OVERPASS_S, 'Jalan Layang must bridge across Jalan Pembangunan');
  assert.ok(getJalanLayangPose(OVERPASS_S, LAYANG_U, 1).y >= LAYANG_DECK_Y, 'SW flyover deck must be elevated over Jalan Pembangunan');
  assert.equal(getJalanLayangPose(OVERPASS_S, -3.5, 1).y, 0.03, 'Ground half directly beside the overpass ramp must stay flat');
  assert.equal(getJalanLayangPose(OVERPASS_S, 4.0, 1).y, 0.03, 'NE turning-lane half must stay at ground level');
  const widenedWingPt = suToWorld(96.0, -16.5);
  assert.equal(isPointClearOfAllRoads(widenedWingPt.x, widenedWingPt.z, 1.5), false, 'Widened SW wing must be protected from trees/buildings');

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
});
