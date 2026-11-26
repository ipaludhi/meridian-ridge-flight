// Seeded randomness. Every run of a mission with the same seed builds the
// same valley, the same rings and the same weather, so a screenshot staged
// with ?shot= is reproducible and two grader runs agree byte for byte.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A smooth 1-D value-noise field: ridges that roll instead of jitter.
export function makeNoise(seed) {
  const rand = mulberry32(seed);
  const grid = new Float64Array(512);
  for (let i = 0; i < grid.length; i += 1) grid[i] = rand() * 2 - 1;
  const smooth = (x) => {
    const xi = Math.floor(x);
    const xf = x - xi;
    const a = grid[((xi % 512) + 512) % 512];
    const b = grid[(((xi + 1) % 512) + 512) % 512];
    const u = xf * xf * (3 - 2 * xf);
    return a + (b - a) * u;
  };
  return (x) => smooth(x * 0.5) * 0.62 + smooth(x * 1.7) * 0.28 + smooth(x * 4.3) * 0.1;
}
