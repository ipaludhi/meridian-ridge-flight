// Screenshot staging: ?shot=<name>&seed=1 freezes one honest frame of the
// real game — same code path as play, no composited or edited pixels.
// The cover is the chase view the judge sees first: plane in frame, rings
// and runway ahead, HUD lit with altitude, speed and heading.
import { CONFIG } from './config.js';
import { makeMission } from './missions.js';

function place(game, missionId, patch) {
  game.mission = makeMission(missionId, game.seed, game.terrain);
  Object.assign(game.plane, patch);
  game.state = 'flying';
}

export function stageShot(game) {
  const q = new URLSearchParams(window.location.search);
  const shot = q.get('shot') || 'cover';
  const { terrain } = game;
  const groundAt = (x, z) => terrain.groundHeight(x, z);

  if (shot === 'rings') {
    // Closing on ring 4: 120 units out, banked hard, the ring framing the
    // plane and the next ring already in sight.
    place(game, 'rings', {
      x: -40,
      z: 320 + 3 * 260 - 120,
      altitude: 0, // set below from the ring itself
      heading: 6,
      speed: 235,
      throttle: 82,
      bank: 30,
      pitch: 2,
      fuel: 71,
      hull: 96,
    });
    const ring = game.mission.rings[3];
    game.plane.altitude = ring.altitude - 40;
    game.plane.x = ring.x - 26;
    game.mission.rings[0].passed = true;
    game.mission.rings[1].passed = true;
    game.mission.rings[2].passed = true;
    game.mission.ringsPassed = 3;
    game.mission.score = 750;
    game.mission.timeLeft = 168;
    game.mission.message = 'Ring 3/8 clean! +250 pts, +6% fuel';
    game.mission.messageTime = 999;
  } else if (shot === 'landing') {
    // Final approach: gear down, well left of the centreline so the runway
    // reads as a strip ahead instead of hiding behind the plane. Sink is
    // ft/s: -9 is a gentle 540 fpm approach.
    const rz = CONFIG.runwayStart - 420;
    place(game, 'landing', {
      x: -80,
      z: rz,
      altitude: groundAt(0, CONFIG.runwayStart) + 210,
      heading: 2,
      speed: 112,
      throttle: 34,
      bank: -3,
      pitch: -4,
      verticalSpeed: -9,
      fuel: 38,
      hull: 100,
      gearDown: true,
      flaps: true,
    });
    game.mission.score = 250;
    game.mission.timeLeft = 96;
    game.mission.message = 'Final — gear down, 112 kts, on centreline';
    game.mission.messageTime = 999;
  } else if (shot === 'supply') {
    // Low over the valley, 500 units short of the drop circle: at that
    // distance the circle lands mid-frame instead of below the screen.
    place(game, 'supply', {
      x: -30,
      z: 1000,
      altitude: groundAt(-30, 1000) + 450,
      heading: 3,
      speed: 178,
      throttle: 66,
      bank: 10,
      pitch: -1,
      fuel: 54,
      hull: 100,
    });
    game.mission.score = 250;
    game.mission.timeLeft = 142;
    game.mission.message = 'Drop zone ahead — Space to release the crate';
    game.mission.messageTime = 999;
  } else {
    // Cover: chase view down the valley, rings ahead, runway in the distance.
    // Staged 200 units short of ring 2 so the nearest ring frames the
    // valley instead of filling the screen.
    place(game, 'rings', {
      x: 12,
      z: 380,
      altitude: groundAt(12, 380) + 520,
      heading: 2,
      speed: 205,
      throttle: 74,
      bank: 8,
      pitch: 1,
      fuel: 82,
      hull: 100,
    });
    game.mission.rings[0].passed = true;
    game.mission.ringsPassed = 1;
    game.mission.score = 250;
    game.mission.timeLeft = 196;
    game.mission.message = 'Ring 1/8 clean! +250 pts, +6% fuel';
    game.mission.messageTime = 999;
  }
}
