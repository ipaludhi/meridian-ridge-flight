// Game loop and state machine for Meridian Ridge Run.
// Title -> flying -> landed / crashed / complete, with pause and restart.
// Fixed-step simulation (120 Hz) so the flight model never depends on the
// frame rate; rendering reads the same state the physics wrote.
import { CONFIG } from './config.js';
import { makeTerrain } from './terrain.js';
import { makePlane, stepPlane, landingVerdict } from './plane.js';
import { MISSIONS, makeMission, checkRings, dropCrate, missionObjective } from './missions.js';
import { makeInput, attachInput, readFrameInput, wasPressed } from './input.js';
import { makeAudio, ensureAudio, setEngine, ringChime, thud } from './audio.js';
import { render } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function resize() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}
window.addEventListener('resize', resize);
resize();

function seedFromQuery() {
  const q = new URLSearchParams(window.location.search);
  const s = Number.parseInt(q.get('seed') || '1', 10);
  return Number.isFinite(s) ? s : 1;
}

export function createGame() {
  const seed = seedFromQuery();
  const terrain = makeTerrain(seed);
  const input = makeInput();
  attachInput(input, canvas);
  const audio = makeAudio();
  return {
    seed,
    terrain,
    input,
    audio,
    plane: makePlane(),
    mission: makeMission('rings', seed, terrain),
    state: 'title', // title | flying | paused | landed | crashed | complete
    time: 0,
    last: performance.now(),
    acc: 0,
  };
}

function startMission(game, missionId) {
  game.plane = makePlane();
  game.mission = makeMission(missionId, game.seed, game.terrain);
  game.state = 'flying';
  game.time = 0;
  ensureAudio(game.audio);
}

function update(game, frame, dt) {
  const { plane, mission, terrain } = game;
  game.time += dt;
  mission.timeLeft = Math.max(0, mission.timeLeft - dt);
  if (mission.messageTime > 0) mission.messageTime -= dt;

  stepPlane(plane, frame, terrain, dt);
  setEngine(game.audio, plane.throttle, plane.speed);

  if (wasPressed(frame, 'g', 'G')) plane.gearDown = !plane.gearDown;
  if (wasPressed(frame, 'f', 'F')) plane.flaps = !plane.flaps;
  if (wasPressed(frame, ' ')) {
    if (mission.def.id === 'supply') dropCrate(mission, plane);
  }
  if (wasPressed(frame, 'm', 'M')) game.audio.muted = !game.audio.muted;

  const rung = checkRings(mission, plane);
  if (rung) ringChime(game.audio);

  // Landing: the plane must be touching and slow, on the runway.
  if (plane.altitude <= terrain.groundHeight(plane.x, plane.z) + 14 && plane.speed < 170) {
    const v = landingVerdict(plane, terrain);
    if (v.touching) {
      if (v.ok) {
        plane.onGround = true;
        plane.altitude = terrain.groundHeight(plane.x, plane.z) + 6;
        thud(game.audio);
        if (mission.def.id === 'landing') {
          // Smoothness bonus in fpm: a 0-fpm touchdown pays +210, the
          // 840-fpm gentle limit pays nothing extra.
          const smooth = Math.max(0, Math.round((840 - v.sink * 60) / 4));
          mission.score += CONFIG.landingScore + smooth;
          mission.done = true;
          mission.result = `Greased it — ${Math.round(v.speed)} kts, sink ${Math.round(v.sink * 60)} fpm. +${CONFIG.landingScore + smooth} pts.`;
          game.state = 'complete';
        } else if (!mission.done) {
          game.state = 'landed';
          mission.result = `Down safe on the valley floor. Score ${mission.score}.`;
        }
      } else if (v.speed > 150 || !v.gentle) {
        // Too fast or too hard: the airframe gives up.
        plane.hull = Math.max(0, plane.hull - CONFIG.hardLandingDamage);
        mission.result = v.onRunway
          ? 'Too hard on the runway — the gear folded.'
          : 'Off the runway and into the rough — the plane is scrap.';
        game.state = 'crashed';
      } else if (!v.gearDown) {
        plane.hull = Math.max(0, plane.hull - CONFIG.hardLandingDamage);
        mission.result = 'Belly landing — the gear was up.';
        game.state = 'crashed';
      }
    }
  }

  // Out of fuel over rough ground, out of hull, out of time: the sortie ends.
  if (plane.hull <= 0 && game.state === 'flying') {
    mission.result = 'Hull zero — the plane came apart over the ridge.';
    game.state = 'crashed';
  }
  if (mission.timeLeft <= 0 && game.state === 'flying' && !mission.done) {
    mission.result = `Out of time — ${missionObjective(mission)} unfinished. Score ${mission.score}.`;
    game.state = 'crashed';
  }
  if (mission.done && game.state === 'flying') game.state = 'complete';
  if (plane.z > CONFIG.runwayStart + CONFIG.runwayLength + 2400 && game.state === 'flying' && mission.def.id !== 'rings') {
    mission.result = `Flew past the valley. Score ${mission.score}.`;
    game.state = 'landed';
  }
}

function frame(game, now) {
  const dtMs = Math.min(100, now - game.last);
  game.last = now;
  const frameInput = readFrameInput(game.input);

  // R restarts from any state: flying, paused, or an ended sortie.
  if (wasPressed(frameInput, 'r', 'R') && game.state !== 'title') {
    game.state = 'title';
    game.plane = makePlane();
    game.mission = makeMission('rings', game.seed, game.terrain);
  }

  if (game.state === 'title') {
    if (wasPressed(frameInput, '1')) startMission(game, 'rings');
    else if (wasPressed(frameInput, '2')) startMission(game, 'landing');
    else if (wasPressed(frameInput, '3')) startMission(game, 'supply');
  } else if (game.state === 'flying') {
    if (wasPressed(frameInput, 'p', 'P')) {
      game.state = 'paused';
    } else {
      game.acc += dtMs / 1000;
      const step = 1 / 120;
      let guard = 0;
      while (game.acc >= step && guard < 40) {
        update(game, frameInput, step);
        game.acc -= step;
        guard += 1;
        if (game.state !== 'flying') break;
      }
    }
  } else if (game.state === 'paused') {
    if (wasPressed(frameInput, 'p', 'P')) game.state = 'flying';
  }

  render(ctx, canvas.width, canvas.height, game);
  requestAnimationFrame((t) => frame(game, t));
}

const game = createGame();

// Clicking a mission row on the title screen starts it. The rows are the
// overlay's lines 1..3, drawn at h*0.32 + 44 + i*30, so hit-test the same.
canvas.addEventListener('click', (e) => {
  if (game.state !== 'title') return;
  const h = window.innerHeight;
  const rowY = (i) => h * 0.32 + 44 + i * 30;
  const y = e.clientY;
  if (Math.abs(y - rowY(1)) < 15) startMission(game, 'rings');
  else if (Math.abs(y - rowY(2)) < 15) startMission(game, 'landing');
  else if (Math.abs(y - rowY(3)) < 15) startMission(game, 'supply');
});

if (new URLSearchParams(window.location.search).has('shot')) {
  // Screenshot staging is applied by shots.js before the first paint.
  import('./shots.js').then((m) => {
    m.stageShot(game);
    render(ctx, canvas.width, canvas.height, game);
  });
} else {
  requestAnimationFrame((t) => frame(game, t));
}

// Screen-reader status line, updated once a second.
const status = document.getElementById('status');
setInterval(() => {
  if (!status) return;
  const { plane, mission } = game;
  status.textContent =
    `${mission.def.name}. Altitude ${Math.round(plane.altitude)} feet, ` +
    `speed ${Math.round(plane.speed)} knots, heading ${Math.round(plane.heading)} degrees. ` +
    `${missionObjective(mission)}. Score ${mission.score}.`;
}, 1000);
