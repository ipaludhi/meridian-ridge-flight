// Meridian valley: one valley floor the plane flies down, two ridge walls,
// a river that winds along it, patchwork fields near the runway, and the
// runway itself. All of it is a pure function of (x, z, seed) — no assets,
// no network, the same valley every time for the same seed.
import { makeNoise } from './random.js';
import { CONFIG } from './config.js';

export function makeTerrain(seed) {
  const ridgeNoise = makeNoise(seed);
  const hillNoise = makeNoise(seed + 101);
  const fieldNoise = makeNoise(seed + 207);

  // Ground height in feet at lateral offset x (world units) and distance z.
  function groundHeight(x, z) {
    const ax = Math.abs(x);
    // Valley floor is gentle; the walls rise past 340 units out, high
    // enough to read as mountains but low enough never to tower over the
    // camera and fill the frame.
    const wall = Math.max(0, ax - 340) / 260;
    const wallHeight = wall * wall * 380;
    const ridges = ridgeNoise(z * 0.011 + ax * 0.004) * 220 * (0.35 + wall * 0.5);
    const hills = hillNoise(z * 0.03 + x * 0.02) * 55;
    const floor = Math.sin(z * 0.004) * 40 + hillNoise(z * 0.008) * 30;
    return CONFIG.terrainBase + floor + hills + wallHeight + ridges;
  }

  // Is this strip part of the runway? The runway is flat, at valley level.
  function isRunway(z) {
    return z >= CONFIG.runwayStart && z < CONFIG.runwayStart + CONFIG.runwayLength;
  }

  function runwayHeight() {
    return groundHeight(0, CONFIG.runwayStart + CONFIG.runwayLength / 2);
  }

  // The river: a band that snakes across the valley floor.
  function riverCenter(z) {
    return Math.sin(z * 0.006) * 190 + hillNoise(z * 0.01) * 60;
  }

  function isRiver(x, z) {
    return Math.abs(x - riverCenter(z)) < 26 && !isRunway(z);
  }

  // Field patchwork near the runway, for a recognisable patch of farmland.
  function fieldShade(x, z) {
    if (z < CONFIG.runwayStart - 900 || z > CONFIG.runwayStart + 700) return -1;
    if (Math.abs(x) > 420 || Math.abs(x) < 60) return -1;
    const cell = Math.floor(x / 130) + Math.floor(z / 130) * 7;
    return (fieldNoise(cell * 0.37) + 1) / 2; // 0..1, picks a crop colour
  }

  // Far mountain silhouettes for the skyline, drawn as ridge layers.
  function skylineRidge(layer, t) {
    const n = makeNoise(seed + 500 + layer * 77);
    return n(t * 0.9 + layer * 3.1);
  }

  return { groundHeight, isRunway, runwayHeight, riverCenter, isRiver, fieldShade, skylineRidge };
}
