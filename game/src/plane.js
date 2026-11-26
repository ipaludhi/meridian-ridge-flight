// Flight model for one little bush plane: throttle, bank, pitch, fuel and
// hull. Heading is degrees clockwise from north; x is lateral offset from
// the valley centreline, z is distance down the valley. All numbers are
// chosen so the plane answers at every speed and a landing reads as one.
import { CONFIG } from './config.js';

export function makePlane() {
  return {
    x: 0,
    z: 0,
    altitude: 900, // feet above sea level
    heading: 0, // degrees
    speed: 120, // knots
    throttle: 55, // percent
    bank: 0, // degrees, + rolls right
    pitch: 0, // degrees, + nose up
    fuel: CONFIG.fuelCapacity,
    hull: CONFIG.hullMax,
    gearDown: false,
    flaps: false,
    onGround: false,
    verticalSpeed: 0, // ft/s, + climbing
  };
}

export function stepPlane(plane, input, terrain, dt) {
  const c = CONFIG;
  if (plane.onGround) {
    // Rolling out: brakes with S / Down, throttle still spools for a go-around.
    plane.throttle = clamp(plane.throttle + input.throttle * c.throttleStep * dt, 0, c.maxThrottle);
    plane.speed = Math.max(0, plane.speed + (plane.throttle * 0.9 - 26 - (input.brake ? 90 : 0)) * dt * 0.28);
    plane.z += (plane.speed * 1.6878 * dt) / 10; // knots -> ft/s -> world units
    if (plane.throttle > 78 && plane.speed > 95) {
      plane.onGround = false; // go-around: the wing takes over again
      plane.altitude = terrain.groundHeight(plane.x, plane.z) + 12;
    }
    return plane;
  }

  // Throttle spools toward the target speed; drag pulls it back.
  plane.throttle = clamp(plane.throttle + input.throttle * c.throttleStep * dt, 0, c.maxThrottle);
  const targetSpeed = (plane.throttle / 100) * c.maxSpeed;
  plane.speed += (targetSpeed - plane.speed) * Math.min(1, c.drag * dt);
  if (plane.fuel <= 0) {
    plane.throttle = 0;
    plane.speed += (40 - plane.speed) * Math.min(1, 0.4 * dt); // dead-stick glide
  }

  // Bank turns the nose; pitch trades speed for altitude and back.
  const bankTarget = clamp(input.turn * c.maxBank, -c.maxBank, c.maxBank);
  plane.bank += (bankTarget - plane.bank) * Math.min(1, 6 * dt);
  plane.heading = (plane.heading + (plane.bank / c.maxBank) * c.turnRate * dt + 360) % 360;
  const pitchTarget = clamp(input.pitch * 14, -14, 14);
  plane.pitch += (pitchTarget - plane.pitch) * Math.min(1, 5 * dt);

  // Vertical speed in ft/s: the pitch angle trades forward speed for
  // climb, the way a real wing does. At cruise this gives about 2,600 fpm
  // at full pitch up — responsive, not a rocket.
  const speedFps = plane.speed * 1.6878;
  const speedFactor = clamp(plane.speed / c.cruiseSpeed, 0.35, 1.4);
  plane.verticalSpeed = Math.sin((plane.pitch * Math.PI) / 180) * speedFps * 0.6 * speedFactor;
  if (plane.speed < c.stallSpeed) {
    // Stalled: the nose drops no matter what the stick says.
    plane.verticalSpeed = -55;
    plane.pitch += (-10 - plane.pitch) * Math.min(1, 2 * dt);
  }
  plane.altitude += plane.verticalSpeed * dt;

  // Move down the valley; heading steers the lateral position.
  const headingRad = (plane.heading * Math.PI) / 180;
  const forward = (plane.speed * 1.6878 * dt) / 10; // world units this step
  plane.z += forward * Math.cos(headingRad);
  plane.x += forward * Math.sin(headingRad) + plane.bank * 0.02 * dt * speedFactor * 10;

  // Fuel is the sortie's clock: full throttle drinks, idle sips.
  const burn = c.fuelBurnIdle + (c.fuelBurn - c.fuelBurnIdle) * (plane.throttle / 100);
  plane.fuel = Math.max(0, plane.fuel - burn * dt);

  // Terrain contact: a scrape costs hull every second it lasts.
  const ground = terrain.groundHeight(plane.x, plane.z);
  if (plane.altitude <= ground + 6) {
    plane.altitude = ground + 6;
    if (plane.speed > 40) {
      plane.hull = Math.max(0, plane.hull - c.scrapeDamage * dt);
      plane.speed = Math.max(0, plane.speed - 60 * dt);
    }
  }
  return plane;
}

// Touchdown verdict: speed band, descent rate, on the runway, gear down.
// Sink is in ft/s here (about 840 fpm is the gentle limit for a bush strip).
export function landingVerdict(plane, terrain) {
  const ground = terrain.groundHeight(plane.x, plane.z);
  const onRunway = terrain.isRunway(plane.z) && Math.abs(plane.x) < 34;
  const sink = -plane.verticalSpeed;
  if (plane.altitude > ground + 14) return { touching: false };
  const gentle = sink <= 14 && plane.speed >= 70 && plane.speed <= 150;
  const ok = onRunway && gentle && plane.gearDown;
  return {
    touching: true,
    ok,
    onRunway,
    gentle,
    gearDown: plane.gearDown,
    speed: plane.speed,
    sink,
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}
