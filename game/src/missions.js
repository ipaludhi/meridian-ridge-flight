// Three sorties over the same valley, each with a different goal, so the
// game rewards different flying: ring discipline, a lined-up landing, and
// a low pass with a well-timed drop. Rings and the drop zone are placed
// from the mission seed, never hand-tuned per run.
import { CONFIG } from './config.js';
import { mulberry32 } from './random.js';

export const MISSIONS = [
  {
    id: 'rings',
    name: 'Ring Run',
    key: '1',
    brief: 'Fly 8 rings down the valley. Each clean ring pays 250 pts and 6% fuel. Mind the ridges.',
    goal: 'Rings 0/8',
  },
  {
    id: 'landing',
    name: 'Runway Landing',
    key: '2',
    brief: 'Line up on Meridian runway (2400u down the valley). Gear down, 70-150 kts, gentle sink. A smooth touchdown pays 1000 pts.',
    goal: 'Land on the runway',
  },
  {
    id: 'supply',
    name: 'Ridge Supply Drop',
    key: '3',
    brief: 'Cross the valley low and drop the crate (Space) inside the orange circle at 1500u. Then land anywhere flat or fly on.',
    goal: 'Drop the crate on target',
  },
];

export function makeMission(missionId, seed, terrain) {
  const def = MISSIONS.find((m) => m.id === missionId) || MISSIONS[0];
  const rand = mulberry32(seed * 31 + def.id.length * 977);
  const rings = [];
  if (def.id === 'rings') {
    // Eight rings weaving down the valley, each inside the walls.
    for (let i = 0; i < 8; i += 1) {
      const z = 320 + i * 260;
      const x = (rand() * 2 - 1) * 150;
      const alt = terrain.groundHeight(x, z) + 320 + rand() * 260;
      rings.push({ x, z, altitude: alt, radius: 90, passed: false });
    }
  }
  const dropZone =
    def.id === 'supply'
      ? { x: (rand() * 2 - 1) * 90, z: 1500, radius: 70, dropped: false, hit: false }
      : null;
  return {
    def,
    rings,
    ringsPassed: 0,
    dropZone,
    score: 0,
    timeLeft: CONFIG.missionTimeLimit,
    done: false,
    result: '',
    message: def.brief,
    messageTime: 6,
  };
}

// A ring counts when the plane's nose crosses its plane inside its radius.
export function checkRings(mission, plane) {
  for (const ring of mission.rings) {
    if (ring.passed) continue;
    if (Math.abs(plane.z - ring.z) > 14) continue;
    const dx = plane.x - ring.x;
    const da = plane.altitude - ring.altitude;
    if (dx * dx + da * da < ring.radius * ring.radius) {
      ring.passed = true;
      mission.ringsPassed += 1;
      const bonus = CONFIG.ringScore + Math.round(mission.timeLeft) * 0; // flat per ring
      mission.score += bonus;
      plane.fuel = Math.min(CONFIG.fuelCapacity, plane.fuel + CONFIG.ringFuelBonus);
      mission.message = `Ring ${mission.ringsPassed}/8 clean! +${bonus} pts, +6% fuel`;
      mission.messageTime = 3;
      if (mission.ringsPassed >= mission.rings.length) {
        mission.done = true;
        mission.result = `Ring Run complete — ${mission.score} pts. Every ring, fuel to spare.`;
      }
      return ring;
    }
  }
  return null;
}

// The crate falls straight down from the drop point; the verdict is distance.
export function dropCrate(mission, plane) {
  const zone = mission.dropZone;
  if (!zone || zone.dropped) return null;
  zone.dropped = true;
  const dx = plane.x - zone.x;
  const dz = plane.z - zone.z;
  const dist = Math.sqrt(dx * dx + dz * dz);
  zone.hit = dist <= zone.radius;
  if (zone.hit) {
    mission.score += CONFIG.dropScore;
    mission.done = true;
    mission.result = `Supply on target — +${CONFIG.dropScore} pts. The valley clinic eats tonight.`;
    mission.message = `Direct hit! +${CONFIG.dropScore} pts`;
  } else {
    mission.message = `Crate missed by ${Math.round(dist)}u — the circle was ${zone.radius}u wide`;
  }
  mission.messageTime = 4;
  return zone;
}

export function missionObjective(mission) {
  if (mission.def.id === 'rings') return `Rings ${mission.ringsPassed}/${mission.rings.length}`;
  if (mission.def.id === 'landing') return 'Land on Meridian runway';
  if (mission.def.id === 'supply') {
    return mission.dropZone.dropped
      ? mission.dropZone.hit
        ? 'Drop complete — land or fly on'
        : 'Drop missed — land at the runway'
      : 'Drop the crate on the orange circle';
  }
  return '';
}
