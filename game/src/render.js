// Every pixel of Meridian Ridge Run: a chase camera over a pseudo-3D
// valley, the plane in frame, rings and runway ahead, and a lit HUD.
// Pure Canvas 2D, no images, no fonts from the network — the same seed
// always paints the same valley, so screenshots are reproducible.
import { CONFIG } from './config.js';

const SKY_TOP = '#7ec8ee';
const SKY_HORIZON = '#d9eef7';
const RIDGE_COLORS = ['#8fa8c8', '#6f8fb5', '#54749e'];
const GRASS = ['#5d8a4a', '#5a8547'];
const FIELD_COLORS = ['#c9a86a', '#8fae5a', '#b98d4f', '#7ba05b'];
const RIVER = '#4f9fd8';
const RUNWAY = '#4a4a52';
const INK = '#0e1a24';
const HUD_CYAN = '#7df9ff';
const HUD_AMBER = '#ffc857';
const HUD_GREEN = '#8dff6e';
const HUD_RED = '#ff6b5e';

function project(cam, x, y, z, w, h) {
  const dz = Math.max(1, z - cam.z);
  const scale = CONFIG.cameraDepth / dz;
  return {
    x: w / 2 + scale * (x - cam.x) * (w / 2),
    y: cam.horizon + scale * (cam.alt - y) * (h / 2),
    scale,
  };
}

function drawSky(ctx, w, h, horizon, heading, terrain, seed) {
  const sky = ctx.createLinearGradient(0, 0, 0, horizon + 4);
  sky.addColorStop(0, SKY_TOP);
  sky.addColorStop(1, SKY_HORIZON);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, horizon + 4);
  // Sun, fixed to the late-afternoon west so the light never moves.
  const sunX = w * 0.78 - ((heading % 360) / 360) * 120;
  const sunY = h * 0.16;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 90);
  glow.addColorStop(0, 'rgba(255, 244, 200, 0.95)');
  glow.addColorStop(0.25, 'rgba(255, 226, 140, 0.55)');
  glow.addColorStop(1, 'rgba(255, 226, 140, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 95, sunY - 95, 190, 190);
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 26, 0, Math.PI * 2);
  ctx.fill();
  // Drifting clouds, placed by seed so they never jump between frames.
  // Small, high and soft: they must never sit on top of the instruments.
  ctx.fillStyle = 'rgba(255,255,255,0.7)';
  for (let i = 0; i < 6; i += 1) {
    const cx = (((seed * 37 + i * 173 + heading * 1.4) % 1400) + 1400) % 1400 - 60;
    const cy = 26 + ((i * 37) % 90);
    const cw = 55 + ((i * 47) % 55);
    ctx.beginPath();
    ctx.ellipse(cx, cy, cw, 9 + (i % 3) * 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Three far ridge layers, parallaxed by heading.
  for (let layer = 0; layer < 3; layer += 1) {
    ctx.fillStyle = RIDGE_COLORS[layer];
    ctx.beginPath();
    ctx.moveTo(0, horizon + 2);
    for (let sx = 0; sx <= w; sx += 16) {
      const t = sx / w + heading * 0.002 * (layer + 1);
      const ridge = terrain.skylineRidge(layer, t);
      const y = horizon - 14 - ridge * (52 + layer * 34) - layer * 10;
      ctx.lineTo(sx, y);
    }
    ctx.lineTo(w, horizon + 2);
    ctx.closePath();
    ctx.fill();
  }
}

function drawGround(ctx, w, h, cam, plane, terrain) {
  // Far ground first: a hazy valley floor under the horizon, so there is
  // never a void between the skyline and the farthest strip.
  const haze = ctx.createLinearGradient(0, cam.horizon, 0, h);
  haze.addColorStop(0, '#9db98a');
  haze.addColorStop(1, '#5d8a4a');
  ctx.fillStyle = haze;
  ctx.fillRect(0, Math.max(0, cam.horizon), w, h - Math.max(0, cam.horizon));

  const seg = CONFIG.segmentLength;
  const baseZ = Math.floor(plane.z / seg) * seg;
  // Lateral bands across the valley: floor in the middle, walls rising out
  // to both sides, so the valley reads as a valley instead of a flat ribbon.
  const bands = [
    { x0: -560, x1: -260, color: '#4f7250' },
    { x0: -260, x1: 260, color: null }, // valley floor, coloured per strip
    { x0: 260, x1: 560, color: '#4f7250' },
  ];
  for (let i = CONFIG.drawDistance - 1; i >= 0; i -= 1) {
    const z0 = baseZ + i * seg;
    const z1 = z0 + seg;
    const stripIndex = Math.floor(z0 / seg);
    for (const band of bands) {
      // Height sampled at each corner, so neighbouring bands share an edge
      // and the walls slope instead of floating as flat mesas. The far edge
      // is stretched half a unit past the next strip so antialiasing never
      // opens a hairline crack between strips.
      const z1b = z1 + 0.6;
      const g00 = terrain.groundHeight(band.x0, z0);
      const g01 = terrain.groundHeight(band.x1, z0);
      const g10 = terrain.groundHeight(band.x0, z1b);
      const g11 = terrain.groundHeight(band.x1, z1b);
      const p0l = project(cam, band.x0, g00, z0, w, h);
      const p0r = project(cam, band.x1, g01, z0, w, h);
      const p1l = project(cam, band.x0, g10, z1b, w, h);
      const p1r = project(cam, band.x1, g11, z1b, w, h);
      if (p0l.y < cam.horizon - 2 && p1l.y < cam.horizon - 2) continue;
      let fill = band.color;
      if (!fill) {
        fill = GRASS[stripIndex % 2];
        const shade = terrain.fieldShade(0, z0);
        if (shade >= 0) fill = FIELD_COLORS[Math.floor(shade * FIELD_COLORS.length) % FIELD_COLORS.length];
      }
      ctx.fillStyle = fill;
      ctx.beginPath();
      ctx.moveTo(p0l.x, p0l.y);
      ctx.lineTo(p0r.x, p0r.y);
      ctx.lineTo(p1r.x, p1r.y);
      ctx.lineTo(p1l.x, p1l.y);
      ctx.closePath();
      ctx.fill();
    }
    // Runway: grey strip with centreline dashes and threshold bars.
    if (terrain.isRunway(z0)) {
      const g0 = terrain.groundHeight(0, z0);
      const g1 = terrain.groundHeight(0, z1);
      const a = project(cam, -30, g0, z0, w, h);
      const b = project(cam, 30, g0, z0, w, h);
      const c = project(cam, 30, g1, z1, w, h);
      const d = project(cam, -30, g1, z1, w, h);
      ctx.fillStyle = RUNWAY;
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.lineTo(c.x, c.y);
      ctx.lineTo(d.x, d.y);
      ctx.closePath();
      ctx.fill();
      if (stripIndex % 2 === 0) {
        const m1 = project(cam, -2, g0, z0, w, h);
        const m2 = project(cam, 2, g0, z0, w, h);
        const m3 = project(cam, 2, g1, z1, w, h);
        const m4 = project(cam, -2, g1, z1, w, h);
        ctx.fillStyle = '#f5f5f0';
        ctx.beginPath();
        ctx.moveTo(m1.x, m1.y);
        ctx.lineTo(m2.x, m2.y);
        ctx.lineTo(m3.x, m3.y);
        ctx.lineTo(m4.x, m4.y);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
  // River as a chain of short strokes down the valley, so it reads as
  // water instead of stepping stones. Width follows perspective; far
  // segments first so nearer water overdraws them.
  ctx.strokeStyle = RIVER;
  ctx.lineCap = 'round';
  for (let z = baseZ + CONFIG.drawDistance * seg - seg; z >= baseZ + seg; z -= seg) {
    if (terrain.isRunway(z) || terrain.isRunway(z + seg)) continue;
    const rc0 = terrain.riverCenter(z);
    const rc1 = terrain.riverCenter(z + seg);
    const p0 = project(cam, rc0, terrain.groundHeight(rc0, z) + 4, z, w, h);
    const p1 = project(cam, rc1, terrain.groundHeight(rc1, z + seg) + 4, z + seg, w, h);
    if (p0.y < cam.horizon && p1.y < cam.horizon) continue;
    ctx.lineWidth = Math.max(1.5, 36 * p0.scale * (h / 2) * 0.5);
    ctx.beginPath();
    ctx.moveTo(p0.x, p0.y);
    ctx.lineTo(p1.x, p1.y);
    ctx.stroke();
  }
}

function drawRing(ctx, w, h, cam, ring) {
  const dz = ring.z - cam.z;
  // A ring closer than 60 units fills the whole screen; let the pilot fly
  // through it instead of showing a wall of orange.
  if (dz < 60 || dz > CONFIG.segmentLength * CONFIG.drawDistance) return;
  const c = project(cam, ring.x, ring.altitude, ring.z, w, h);
  const r = Math.max(2, ring.radius * c.scale * (h / 2));
  ctx.lineWidth = Math.max(2, r * 0.09);
  ctx.strokeStyle = ring.passed ? HUD_GREEN : '#ff9f1c';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 1.08, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,159,28,0.16)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 1.08, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = ring.passed ? HUD_GREEN : '#ffffff';
  ctx.font = `bold ${Math.max(11, Math.round(r * 0.24))}px system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(ring.passed ? '✓' : '◯', c.x, c.y - r - 8);
}

function drawDropZone(ctx, w, h, cam, zone, terrain) {
  if (!zone) return;
  const dz = zone.z - cam.z;
  if (dz < 8 || dz > CONFIG.segmentLength * CONFIG.drawDistance) return;
  // On the valley floor at the zone's own spot, not at a fixed height.
  const c = project(cam, zone.x, terrain.groundHeight(zone.x, zone.z) + 6, zone.z, w, h);
  const r = Math.max(3, zone.radius * c.scale * (h / 2));
  ctx.lineWidth = 3;
  ctx.strokeStyle = zone.hit ? HUD_GREEN : '#ff7b00';
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = 'rgba(255,123,0,0.18)';
  ctx.beginPath();
  ctx.ellipse(c.x, c.y, r, r * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawPlane(ctx, w, h, plane) {
  const px = w / 2;
  const py = h * 0.66 - plane.pitch * 2;
  const scale = 1 + Math.max(0, (plane.speed - 120) / 900);
  ctx.save();
  ctx.translate(px, py);
  // Canvas rotation is clockwise: banking right rolls the plane clockwise.
  ctx.rotate((plane.bank * Math.PI) / 180);
  ctx.scale(scale, scale);
  // Wings.
  ctx.fillStyle = '#e8542f';
  ctx.beginPath();
  ctx.moveTo(-118, 6);
  ctx.lineTo(-14, -4);
  ctx.lineTo(-14, 14);
  ctx.lineTo(-118, 26);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(118, 6);
  ctx.lineTo(14, -4);
  ctx.lineTo(14, 14);
  ctx.lineTo(118, 26);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f6f1e7';
  ctx.fillRect(-118, 12, 30, 6);
  ctx.fillRect(88, 12, 30, 6);
  // Fuselage.
  const body = ctx.createLinearGradient(0, -14, 0, 16);
  body.addColorStop(0, '#ffb03a');
  body.addColorStop(0.5, '#f07f2a');
  body.addColorStop(1, '#c95a1e');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(0, -58);
  ctx.quadraticCurveTo(13, -30, 11, 8);
  ctx.quadraticCurveTo(10, 26, 0, 30);
  ctx.quadraticCurveTo(-10, 26, -11, 8);
  ctx.quadraticCurveTo(-13, -30, 0, -58);
  ctx.fill();
  // Cockpit glass, lit.
  ctx.fillStyle = '#bfe9ff';
  ctx.beginPath();
  ctx.ellipse(0, -30, 7, 16, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-2, -36, 2.5, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // Tail.
  ctx.fillStyle = '#e8542f';
  ctx.beginPath();
  ctx.moveTo(-4, 26);
  ctx.lineTo(-26, 44);
  ctx.lineTo(-8, 44);
  ctx.lineTo(0, 32);
  ctx.lineTo(8, 44);
  ctx.lineTo(26, 44);
  ctx.lineTo(4, 26);
  ctx.closePath();
  ctx.fill();
  // Propeller disc and spinner: a faint disc, kept inside the nose
  // silhouette so it never reads as a spike above the plane.
  ctx.fillStyle = 'rgba(200,210,220,0.22)';
  ctx.beginPath();
  ctx.ellipse(0, -56, 5, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Spinner in fuselage orange, so it never reads as a black ball on a stick.
  ctx.fillStyle = '#f07f2a';
  ctx.beginPath();
  ctx.arc(0, -58, 4, 0, Math.PI * 2);
  ctx.fill();
  // Navigation lights: red left, green right, white tail.
  ctx.fillStyle = '#ff3b30';
  ctx.beginPath();
  ctx.arc(-118, 16, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#35e08a';
  ctx.beginPath();
  ctx.arc(118, 16, 4, 0, Math.PI * 2);
  ctx.fill();
  // Gear.
  if (plane.gearDown) {
    ctx.strokeStyle = '#22282e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-8, 22);
    ctx.lineTo(-12, 40);
    ctx.moveTo(8, 22);
    ctx.lineTo(12, 40);
    ctx.stroke();
    ctx.fillStyle = '#22282e';
    ctx.beginPath();
    ctx.arc(-12, 42, 4, 0, Math.PI * 2);
    ctx.arc(12, 42, 4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function bar(ctx, x, y, bw, bh, frac, color, label) {
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  ctx.fillRect(x, y, bw, bh);
  ctx.fillStyle = frac < 0.25 ? HUD_RED : color;
  ctx.fillRect(x + 2, y + 2, Math.max(0, (bw - 4) * Math.max(0, Math.min(1, frac))), bh - 4);
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.strokeRect(x, y, bw, bh);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(label, x, y - 5);
}

function drawHud(ctx, w, h, plane, mission, state) {
  ctx.textBaseline = 'alphabetic';
  // Top-left instrument block: ALT / SPD / HDG, lit.
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  ctx.fillRect(14, 12, 300, 92);
  ctx.strokeStyle = 'rgba(125,249,255,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(14, 12, 300, 92);
  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_CYAN;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('ALT', 26, 34);
  ctx.fillText('SPD', 126, 34);
  ctx.fillText('HDG', 226, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 30px system-ui, monospace';
  ctx.fillText(`${Math.round(plane.altitude)}`, 26, 66);
  ctx.fillText(`${Math.round(plane.speed)}`, 126, 66);
  ctx.fillText(`${String(Math.round(plane.heading)).padStart(3, '0')}°`, 226, 66);
  ctx.fillStyle = HUD_AMBER;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('ft', 26, 88);
  ctx.fillText('kts', 126, 88);
  ctx.fillText('V/S ' + (plane.verticalSpeed >= 0 ? '+' : '') + Math.round(plane.verticalSpeed * 60) + ' fpm', 226, 88);
  // Compass tape across the top centre.
  const cx = w / 2;
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  ctx.fillRect(cx - 190, 12, 380, 34);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 13px system-ui, monospace';
  ctx.textAlign = 'center';
  for (let d = -60; d <= 60; d += 15) {
    const hd = (Math.round(plane.heading) + d + 360) % 360;
    const x = cx + d * 3;
    ctx.fillText(d % 30 === 0 ? `${String(hd).padStart(3, '0')}` : '·', x, 34);
  }
  ctx.fillStyle = HUD_AMBER;
  ctx.fillRect(cx - 1, 12, 2, 34);
  // Top-right: fuel, hull, throttle.
  bar(ctx, w - 224, 30, 210, 14, plane.fuel / 100, HUD_GREEN, `FUEL ${Math.round(plane.fuel)}%`);
  bar(ctx, w - 224, 62, 210, 14, plane.hull / 100, HUD_CYAN, `HULL ${Math.round(plane.hull)}%`);
  bar(ctx, w - 224, 94, 210, 14, plane.throttle / 100, HUD_AMBER, `THR ${Math.round(plane.throttle)}%`);
  // Bottom-left: mission objective, timer, score.
  ctx.fillStyle = 'rgba(10,18,26,0.72)';
  ctx.fillRect(14, h - 86, 340, 72);
  ctx.strokeStyle = 'rgba(125,249,255,0.5)';
  ctx.strokeRect(14, h - 86, 340, 72);
  ctx.textAlign = 'left';
  ctx.fillStyle = HUD_AMBER;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText(mission.def.name.toUpperCase() + '  ·  ' + missionObjectiveText(mission), 26, h - 60);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 22px system-ui, monospace';
  ctx.fillText(`SCORE ${mission.score}`, 26, h - 30);
  ctx.fillStyle = mission.timeLeft < 30 ? HUD_RED : HUD_CYAN;
  ctx.font = 'bold 16px system-ui, monospace';
  ctx.fillText(`T-${Math.max(0, Math.ceil(mission.timeLeft))}s`, 250, h - 30);
  // Bottom-right: gear / flaps state + stall warning.
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(`GEAR ${plane.gearDown ? 'DOWN' : 'UP'}   FLAPS ${plane.flaps ? 'ON' : 'OFF'}`, w - 16, h - 56);
  if (plane.speed < 62 + 8 && !plane.onGround) {
    ctx.fillStyle = HUD_RED;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('⚠ STALL — ADD THROTTLE', w - 16, h - 26);
  } else if (plane.fuel < 15) {
    ctx.fillStyle = HUD_RED;
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.fillText('⚠ LOW FUEL', w - 16, h - 26);
  }
  // Centre message line: set the font before measuring, or the box comes
  // out narrower than the text it holds.
  if (mission.messageTime > 0) {
    ctx.textAlign = 'center';
    ctx.font = 'bold 17px system-ui, sans-serif';
    const tw = ctx.measureText(mission.message).width;
    ctx.fillStyle = 'rgba(10,18,26,0.78)';
    ctx.fillRect(w / 2 - tw / 2 - 16, h * 0.2 - 24, tw + 32, 34);
    ctx.fillStyle = HUD_AMBER;
    ctx.fillText(mission.message, w / 2, h * 0.2);
  }
  void state;
}

function missionObjectiveText(mission) {
  if (mission.def.id === 'rings') return `Rings ${mission.ringsPassed}/${mission.rings.length}`;
  if (mission.def.id === 'landing') return 'Land on the runway';
  if (mission.def.id === 'supply') return mission.dropZone && mission.dropZone.dropped ? 'Drop done' : 'Drop the crate';
  return '';
}

function drawCockpitFrame(ctx, w, h) {
  // Dark canopy struts at the corners: the pilot sits inside something.
  ctx.fillStyle = 'rgba(12,20,28,0.92)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(150, 0);
  ctx.lineTo(0, 110);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(w, 0);
  ctx.lineTo(w - 150, 0);
  ctx.lineTo(w, 110);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(12,20,28,0.55)';
  ctx.fillRect(0, 0, w, 6);
  ctx.fillRect(0, h - 6, w, 6);
}

function drawVignette(ctx, w, h) {
  // Soft darkening at the very edges, after the HUD so it never dims an
  // instrument.
  const vg = ctx.createRadialGradient(w / 2, h / 2, h * 0.46, w / 2, h / 2, h * 0.98);
  vg.addColorStop(0, 'rgba(0,0,0,0)');
  vg.addColorStop(1, 'rgba(0,0,0,0.18)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, w, h);
}

function overlay(ctx, w, h, title, lines, foot) {
  ctx.fillStyle = 'rgba(8,16,24,0.62)';
  ctx.fillRect(0, 0, w, h);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 54px system-ui, sans-serif';
  ctx.fillText(title, w / 2, h * 0.32);
  ctx.font = '20px system-ui, sans-serif';
  lines.forEach((line, i) => {
    ctx.fillStyle = i === 0 ? HUD_AMBER : '#e8f2f8';
    ctx.fillText(line, w / 2, h * 0.32 + 44 + i * 30);
  });
  ctx.fillStyle = HUD_CYAN;
  ctx.font = 'bold 18px system-ui, sans-serif';
  ctx.fillText(foot, w / 2, h * 0.32 + 44 + lines.length * 30 + 26);
}

export function render(ctx, w, h, game) {
  const { plane, mission, terrain, seed, state } = game;
  const cam = {
    x: plane.x,
    z: plane.z,
    alt: plane.altitude + CONFIG.cameraHeight,
    horizon: h * 0.45 - plane.pitch * 5 - (plane.altitude < 200 ? (200 - plane.altitude) * 0.08 : 0),
  };
  drawSky(ctx, w, h, cam.horizon, plane.heading, terrain, seed);
  drawGround(ctx, w, h, cam, plane, terrain);
  // Rings far to near, then the drop zone.
  const sorted = [...mission.rings].sort((a, b) => b.z - a.z);
  for (const ring of sorted) drawRing(ctx, w, h, cam, ring);
  drawDropZone(ctx, w, h, cam, mission.dropZone, terrain);
  drawPlane(ctx, w, h, plane);
  // Canopy frame first, then the instruments on top: the HUD must never
  // hide under a corner strut. Vignette last, kept soft.
  drawCockpitFrame(ctx, w, h);
  drawHud(ctx, w, h, plane, mission, state);
  drawVignette(ctx, w, h);

  if (state === 'title') {
    overlay(ctx, w, h, 'MERIDIAN RIDGE RUN', [
      'A bush plane, one valley, three sorties.',
      '1 — Ring Run: 8 rings, fuel for every clean ring',
      '2 — Runway Landing: gear down, 70–150 kts, gentle sink',
      '3 — Ridge Supply Drop: crate on the orange circle (Space)',
      'W/S throttle · A/D bank · ↑/↓ pitch · G gear · F flaps · mouse drag steers',
    ], 'Press 1, 2 or 3 to fly — or click a mission');
  } else if (state === 'crashed') {
    overlay(ctx, w, h, 'DOWN IN THE VALLEY', [mission.result || 'The plane is scrap. The pilot walks out.', `Score ${mission.score}`], 'Press R to fly again');
  } else if (state === 'landed') {
    overlay(ctx, w, h, 'WHEELS DOWN', [mission.result || 'A landing you can walk away from.', `Score ${mission.score}`], 'Press R to fly again');
  } else if (state === 'complete') {
    overlay(ctx, w, h, 'SORTIE COMPLETE', [mission.result, `Score ${mission.score}`], 'Press R to fly again');
  } else if (state === 'paused') {
    overlay(ctx, w, h, 'PAUSED', ['The valley waits.'], 'Press P to resume');
  }
}
