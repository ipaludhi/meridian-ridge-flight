// Meridian Ridge Run — tuning constants, one place for every number that
// decides how the plane feels. Speeds are knots, altitudes feet, distances
// in world units (1 unit = 10 ft on the ground plane).
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 720,
  // Flight model.
  maxSpeed: 320, // knots at full throttle
  cruiseSpeed: 180,
  stallSpeed: 62, // below this the wing stops flying and the nose drops
  maxThrottle: 100,
  throttleStep: 42, // percent per second held
  // Climb comes from pitch: vertical speed = sin(pitch) x forward speed x
  // 0.6, about 2,600 fpm at cruise and full pitch up (see plane.js).
  turnRate: 34, // degrees of heading per second at full bank
  maxBank: 52, // degrees of roll shown and used
  drag: 0.55, // 1/s pull of speed toward the throttle target
  // Fuel and damage: a sortie is a decision, not a joyride.
  fuelCapacity: 100,
  fuelBurn: 0.55, // percent per second at full throttle
  fuelBurnIdle: 0.12, // percent per second at idle
  ringFuelBonus: 6, // percent back for every ring flown cleanly
  hullMax: 100,
  scrapeDamage: 26, // per second while the belly kisses rock or trees
  hardLandingDamage: 34, // touchdown faster than the safe band
  // World.
  segmentLength: 20, // world units per ground strip
  drawDistance: 70, // strips drawn ahead of the camera
  cameraHeight: 26, // eye height above the plane's own altitude
  cameraDepth: 0.9, // projection constant for the ground plane
  terrainBase: 0, // sea-level ground height in feet
  runwayStart: 2400, // world units from the start line to the runway
  runwayLength: 320,
  // Scoring.
  ringScore: 250,
  ringTimeBonus: 4, // points per second left on the clock, per ring
  landingScore: 1000,
  dropScore: 600,
  missionTimeLimit: 240, // seconds per sortie
};
