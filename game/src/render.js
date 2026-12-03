// render.js — everything the player sees: the world, the cars, the HUD.
//
// The camera chases the player's car; the track, kerbs, gantry, tyre marks
// and particles are drawn in world space, the HUD and menus in screen
// space, always off the road.

import { TOTAL_LAPS } from './physics.js';
import { formatShortTime, formatTime, racePositions } from './race.js';
import { sampleHeading } from './tracks.js';
import { drawRain, drawRainTint } from './weather.js';

const VIEW_W = 1280;
const VIEW_H = 800;

/** Seeded decoration for a track, computed once: trees and rocks off the road. */
function trackDecor(track) {
  if (track._decor) return track._decor;
  let seed = 1234567;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const decor = { trees: [], rocks: [], grassTufts: [] };
  const bounds = track.samples.reduce(
    (b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minY: Math.min(b.minY, p.y), maxY: Math.max(b.maxY, p.y) }),
    { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 },
  );
  for (let i = 0; i < 900; i++) {
    const x = bounds.minX - 80 + rnd() * (bounds.maxX - bounds.minX + 160);
    const y = bounds.minY - 80 + rnd() * (bounds.maxY - bounds.minY + 160);
    let dmin = 1e9;
    for (let j = 0; j < track.samples.length; j += 4) {
      const dx = track.samples[j].x - x;
      const dy = track.samples[j].y - y;
      const d = dx * dx + dy * dy;
      if (d < dmin) dmin = d;
    }
    if (Math.sqrt(dmin) < track.width / 2 + 46) continue;
    if (track.sea && y > 880) continue; // nothing grows on the beach or in the sea
    const r = rnd();
    if (r < 0.55) decor.trees.push({ x, y, r: 12 + rnd() * 16 });
    else if (r < 0.7) decor.rocks.push({ x, y, r: 5 + rnd() * 8 });
    else decor.grassTufts.push({ x, y, r: 4 + rnd() * 6 });
  }
  track._decor = decor;
  return decor;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Draw one car at its position, rotated to its heading. */
export function drawCar(ctx, car, isPlayer, time) {
  const def = car.def;
  ctx.save();
  ctx.translate(car.x, car.y);
  ctx.rotate(car.angle);
  if (isPlayer) {
    ctx.fillStyle = 'rgba(255,210,62,0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 34, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(2, 3, 24, 13, 0, 0, Math.PI * 2);
  ctx.fill();

  if (def.body === 'openwheel') {
    // Long nose, exposed wheels, wide rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-14, -15], [-14, 15], [12, -15], [12, 15]]) {
      roundRect(ctx, wx - 7, wy - 5, 14, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.dark;
    ctx.fillRect(-26, -5, 46, 10); // nose + spine
    ctx.beginPath();
    ctx.moveTo(20, -6); ctx.lineTo(30, 0); ctx.lineTo(20, 6); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = def.color;
    roundRect(ctx, -12, -9, 22, 18, 5);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.fillRect(-26, -13, 5, 26); // rear wing
    ctx.fillStyle = def.accent;
    ctx.fillRect(-26, -13, 2, 26);
    ctx.fillStyle = '#1b2b3a';
    ctx.beginPath();
    ctx.arc(-2, 0, 5.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (def.body === 'coupe') {
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-15, -13], [-15, 13], [13, -13], [13, 13]]) {
      roundRect(ctx, wx - 7, wy - 5, 14, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -24, -11, 48, 22, 8);
    ctx.fill();
    ctx.fillStyle = def.dark;
    roundRect(ctx, -8, -9, 20, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, 2, -8, 9, 16, 3);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-24, -11, 3, 22);
    ctx.fillStyle = def.dark;
    ctx.fillRect(20, -13, 4, 26); // spoiler
  } else if (def.body === 'pickup') {
    // Pickup truck: long bonnet, cab, open bed with rails, chunky wheels.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-15, -14], [-15, 14], [14, -14], [14, 14]]) {
      roundRect(ctx, wx - 8, wy - 5, 16, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -26, -12, 52, 24, 6);
    ctx.fill();
    ctx.fillStyle = def.dark;
    roundRect(ctx, -26, -10, 18, 20, 4); // open bed
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-26, -12, 18, 2);
    ctx.fillRect(-26, 10, 18, 2);
    ctx.fillStyle = def.dark;
    roundRect(ctx, -6, -10, 16, 20, 4); // cab
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, 4, -8, 6, 16, 2); // windshield
    ctx.fill();
    ctx.fillStyle = def.color;
    ctx.fillRect(10, -12, 16, 24); // bonnet
  } else if (def.body === 'roadster') {
    // Low, wide roadster: long bonnet, twin humps, big rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-15, -14], [-15, 14], [13, -14], [13, 14]]) {
      roundRect(ctx, wx - 7, wy - 5, 14, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -26, -10, 52, 20, 9);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-4, -5, 6, 0, Math.PI * 2);
    ctx.arc(-4, 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, 2, -8, 9, 16, 3);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-26, -10, 3, 20);
    ctx.fillStyle = def.dark;
    ctx.fillRect(-28, -14, 4, 28); // rear wing
  } else if (def.body === 'muscle') {
    // Wide muscle car: long hood scoop, chunky stance, rear spoiler.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-15, -15], [-15, 15], [14, -15], [14, 15]]) {
      roundRect(ctx, wx - 8, wy - 5, 16, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -27, -13, 54, 26, 7);
    ctx.fill();
    ctx.fillStyle = def.dark;
    roundRect(ctx, 8, -7, 14, 14, 3); // hood scoop
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, -6, -10, 10, 20, 3); // windshield
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-27, -13, 54, 3);
    ctx.fillStyle = def.dark;
    ctx.fillRect(-27, -15, 4, 30); // rear spoiler
  } else if (def.body === 'kart') {
    // Featherweight kart: tiny exposed wheels, short low body, big rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-13, -13], [-13, 13], [11, -13], [11, 13]]) {
      roundRect(ctx, wx - 6, wy - 4, 12, 8, 2);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -20, -9, 40, 18, 6);
    ctx.fill();
    ctx.fillStyle = def.dark;
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-22, -11, 3, 22);
    ctx.fillStyle = def.dark;
    ctx.fillRect(-22, -13, 4, 26); // rear wing
  } else if (def.body === 'gt') {
    // Heavy GT: long low body, wide stance, huge rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-16, -14], [-16, 14], [14, -14], [14, 14]]) {
      roundRect(ctx, wx - 7, wy - 5, 14, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -28, -11, 56, 22, 7);
    ctx.fill();
    ctx.fillStyle = def.dark;
    roundRect(ctx, -10, -9, 22, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, 0, -8, 10, 16, 3);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-28, -11, 3, 22);
    ctx.fillStyle = def.dark;
    ctx.fillRect(-30, -15, 4, 30); // rear wing
  } else {
    // Rally hatch: boxy, roof rails, chunky wheels.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-15, -14], [-15, 14], [14, -14], [14, 14]]) {
      roundRect(ctx, wx - 8, wy - 5, 16, 10, 3);
      ctx.fill();
    }
    ctx.fillStyle = def.color;
    roundRect(ctx, -24, -12, 48, 24, 6);
    ctx.fill();
    ctx.fillStyle = def.dark;
    roundRect(ctx, -10, -10, 22, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    roundRect(ctx, 0, -9, 10, 18, 3);
    ctx.fill();
    ctx.fillStyle = def.accent;
    ctx.fillRect(-24, -13, 48, 2);
    ctx.fillRect(-24, 11, 48, 2);
  }
  ctx.restore();

  if (isPlayer) {
    // Chevron above the player's car so it is findable in a crowd.
    ctx.save();
    ctx.translate(car.x, car.y - 34 + Math.sin(time * 5) * 2);
    ctx.fillStyle = '#ffd23e';
    ctx.strokeStyle = '#222';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 8); ctx.lineTo(-8, -4); ctx.lineTo(8, -4); ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }
}

function drawTrack(ctx, track, time) {
  const s = track.samples;
  const path = () => {
    ctx.beginPath();
    ctx.moveTo(s[0].x, s[0].y);
    for (let i = 1; i < s.length; i++) ctx.lineTo(s[i].x, s[i].y);
    ctx.closePath();
  };
  // Grass with mowing stripes, far wider than any camera view.
  ctx.fillStyle = track.grass;
  ctx.fillRect(-2600, -2600, 9000, 7000);
  ctx.save();
  ctx.fillStyle = `rgba(255,255,255,${track.stripe ?? 0.05})`;
  for (let y = -2600; y < 4400; y += 160) ctx.fillRect(-2600, y, 9000, 80);
  ctx.restore();

  const decor = trackDecor(track);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  for (const t of decor.grassTufts) {
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const r of decor.rocks) {
    ctx.fillStyle = '#8a8f96';
    ctx.beginPath();
    ctx.arc(r.x, r.y, r.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9adb3';
    ctx.beginPath();
    ctx.arc(r.x - 2, r.y - 2, r.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const t of decor.trees) {
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    ctx.beginPath();
    ctx.arc(t.x + 4, t.y + 5, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#2c7a3f';
    ctx.beginPath();
    ctx.arc(t.x, t.y, t.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4cb56a';
    ctx.beginPath();
    ctx.arc(t.x - t.r * 0.25, t.y - t.r * 0.25, t.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  // Asphalt: white edge, dark surface, dashed centre line.
  // (A coastal track also gets its sea: beach, then blue water with waves,
  // along the south edge of the world, drawn before the asphalt so the
  // road paints over the shoreline where they meet.)
  if (track.sea) {
    ctx.fillStyle = '#e8d5a4';
    ctx.fillRect(-2600, 880, 9000, 40);
    ctx.fillStyle = '#2f7fb8';
    ctx.fillRect(-2600, 920, 9000, 3480);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)';
    ctx.lineWidth = 3;
    for (let y = 980; y < 4400; y += 130) {
      ctx.beginPath();
      for (let x = -2600; x < 6400; x += 90) {
        const yy = y + Math.sin(x * 0.01 + y * 0.7) * 6;
        if (x === -2600) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
  }
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  path();
  ctx.strokeStyle = '#e9e9e9';
  ctx.lineWidth = track.width + 10;
  ctx.stroke();
  path();
  ctx.strokeStyle = '#3a3f4a';
  ctx.lineWidth = track.width;
  ctx.stroke();
  path();
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 4;
  ctx.setLineDash([34, 30]);
  ctx.stroke();
  ctx.setLineDash([]);

  // Kerbs on the corners: red/white blocks along both edges.
  if (track.kerb) {
    for (let i = 0; i < s.length; i += 2) {
      if (Math.abs(track.curve[i]) < 0.055) continue;
      const p = s[i];
      const h = sampleHeading(track, i);
      const nx = -Math.sin(h);
      const ny = Math.cos(h);
      const red = Math.floor(i / 2) % 2 === 0;
      for (const side of [-1, 1]) {
        ctx.fillStyle = red ? '#d7263d' : '#f4f4f4';
        ctx.beginPath();
        ctx.arc(p.x + nx * side * (track.width / 2 + 1), p.y + ny * side * (track.width / 2 + 1), 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  drawStartLine(ctx, track);
}

function drawStartLine(ctx, track) {
  const s = track.samples[0];
  const h = sampleHeading(track, 0);
  const nx = -Math.sin(h);
  const ny = Math.cos(h);
  const half = track.width / 2;
  // Checkered band across the track.
  const cell = 9;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(h);
  for (let r = -2; r < 2; r++) {
    for (let c = -Math.floor(half / cell); c < Math.floor(half / cell); c++) {
      ctx.fillStyle = (r + c) % 2 === 0 ? '#111' : '#fff';
      ctx.fillRect(r * cell, c * cell, cell, cell);
    }
  }
  ctx.restore();
  // Gantry posts and a banner beam across the track, just past the line.
  for (const side of [-1, 1]) {
    ctx.fillStyle = '#22252b';
    ctx.fillRect(s.x + nx * side * (half + 20) - 8, s.y + ny * side * (half + 20) - 8, 16, 16);
    ctx.fillStyle = '#ffd23e';
    ctx.fillRect(s.x + nx * side * (half + 20) - 8, s.y + ny * side * (half + 20) - 8, 16, 6);
  }
  ctx.save();
  ctx.translate(s.x + Math.cos(h) * 34, s.y + Math.sin(h) * 34);
  ctx.rotate(h);
  ctx.fillStyle = '#22252b';
  ctx.fillRect(-13, -half - 16, 26, 2 * half + 32);
  ctx.fillStyle = '#ffd23e';
  ctx.fillRect(-13, -half - 16, 26, 4);
  ctx.fillRect(-13, half + 12, 26, 4);
  ctx.restore();
  ctx.save();
  ctx.translate(s.x + Math.cos(h) * 34, s.y + Math.sin(h) * 34);
  ctx.rotate(h + Math.PI / 2);
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.fillText('FINISH', 0, 7);
  ctx.restore();
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.rotate(h + Math.PI / 2);
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.fillText('START · FINISH', 0, -half - 26);
  ctx.fillStyle = '#fff';
  ctx.fillText('START · FINISH', 0, -half - 28);
  ctx.restore();
}

function drawTyreMarks(ctx, marks) {
  ctx.strokeStyle = 'rgba(15,15,15,0.55)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  for (const m of marks) {
    ctx.globalAlpha = Math.max(0, m.alpha);
    ctx.beginPath();
    ctx.moveTo(m.x1, m.y1);
    ctx.lineTo(m.x2, m.y2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
}

function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSlipstreamStreaks(ctx, race, time) {
  // Wind streaks trailing behind any car riding in another's wake.
  for (const car of race.cars) {
    if (!car.slipstream) continue;
    const fx = Math.cos(car.angle);
    const fy = Math.sin(car.angle);
    const lx = -fy;
    const ly = fx;
    ctx.save();
    ctx.strokeStyle = 'rgba(190,230,255,0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    for (const side of [-14, 0, 14]) {
      const bx = car.x - fx * 26 + lx * side;
      const by = car.y - fy * 26 + ly * side;
      const len = 34 + ((time * 240 + side * 13) % 26);
      ctx.beginPath();
      ctx.moveTo(bx, by);
      ctx.lineTo(bx - fx * len, by - fy * len);
      ctx.stroke();
    }
    ctx.restore();
  }
}

function drawSpeedLines(ctx, speed, maxSpeed) {
  const strength = Math.max(0, (speed - maxSpeed * 0.55) / (maxSpeed * 0.45));
  if (strength <= 0) return;
  ctx.save();
  ctx.strokeStyle = `rgba(255,255,255,${0.45 * strength})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const edge = i % 4;
    let x;
    let y;
    const t = (performance.now() / 22 + i * 97) % 1;
    if (edge === 0) { x = 20 + t * 240; y = 30 + i * 36; }
    else if (edge === 1) { x = VIEW_W - 20 - t * 240; y = 60 + i * 36; }
    else if (edge === 2) { x = 40 + i * 56; y = 20 + t * 200; }
    else { x = 80 + i * 56; y = VIEW_H - 20 - t * 200; }
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (edge < 2 ? 64 * strength : 0), y + (edge >= 2 ? 64 * strength : 0));
    ctx.stroke();
  }
  ctx.restore();
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(12,16,22,0.78)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
}

function drawHud(ctx, game) {
  const race = game.race;
  const player = race.cars[0];
  const positions = racePositions(race);
  const pos = positions.indexOf(player) + 1;
  const kmh = Math.round(Math.abs(player.speed) * 0.32);
  const lap = Math.min(player.lap, TOTAL_LAPS);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Top-left: lap and position.
  panel(ctx, 16, 14, 250, 96);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 34px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`LAP ${lap}/${TOTAL_LAPS}`, 32, 52);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`POS ${pos}/${race.cars.length}`, 32, 90);

  // Top-right: speed.
  panel(ctx, VIEW_W - 216, 14, 200, 96);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 52px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${kmh}`, VIEW_W - 40, 66);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('km/h', VIEW_W - 40, 94);
  ctx.textAlign = 'left';

  // Bottom-left: race timer and best lap.
  panel(ctx, 16, VIEW_H - 84, 300, 68);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`TIME  ${formatShortTime(race.raceTime)}`, 32, VIEW_H - 50);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`BEST LAP  ${formatTime(player.bestLap)}`, 32, VIEW_H - 26);

  // Top-centre: where you are racing, in what weather — and which
  // championship round, when a championship is running.
  panel(ctx, VIEW_W / 2 - 190, 14, 380, 40);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  const champTag = game.champ ? `  ·  ROUND ${game.champ.round + 1}/3` : '';
  ctx.fillText(`${race.track.name.toUpperCase()}${race.weather && race.weather.rain ? '  ·  RAIN' : ''}${champTag}`, VIEW_W / 2, 42);
  ctx.textAlign = 'left';

  // Slipstream callout: the player is drafting the car ahead.
  if (player.slipstream && race.state === 'racing') {
    panel(ctx, VIEW_W / 2 - 150, 70, 300, 36);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#aee6ff';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('≫ SLIPSTREAM +7% TOP SPEED', VIEW_W / 2, 95);
    ctx.textAlign = 'left';
  }

  // Feat-unlock toast, under the slipstream callout.
  if (game.featToastT > 0 && game.featToast) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.featToastT);
    panel(ctx, VIEW_W / 2 - 280, 116, 560, 40);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(game.featToast, VIEW_W / 2, 143);
    ctx.restore();
    ctx.textAlign = 'left';
  }

  drawMinimap(ctx, game);

  // Flash messages: lap, final lap, finish.
  if (game.flashT > 0 && game.flashText) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.flashT * 2);
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = 'rgba(0,0,0,0.5)';
    ctx.fillText(game.flashText, VIEW_W / 2 + 3, 148);
    ctx.fillStyle = '#ffd23e';
    ctx.fillText(game.flashText, VIEW_W / 2, 145);
    ctx.restore();
  }

  if (player.offTrack && race.state === 'racing') {
    ctx.save();
    ctx.textAlign = 'center';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ff5a4e';
    ctx.fillText('OFF TRACK — SLOWING DOWN', VIEW_W / 2, VIEW_H - 110);
    ctx.restore();
  }
}

function drawMinimap(ctx, game) {
  const track = game.race.track;
  const w = 190;
  const h = 130;
  const x0 = VIEW_W - w - 16;
  const y0 = VIEW_H - h - 16;
  panel(ctx, x0, y0, w, h);
  const bounds = track.samples.reduce(
    (b, p) => ({ minX: Math.min(b.minX, p.x), maxX: Math.max(b.maxX, p.x), minY: Math.min(b.minY, p.y), maxY: Math.max(b.maxY, p.y) }),
    { minX: 1e9, maxX: -1e9, minY: 1e9, maxY: -1e9 },
  );
  const sx = (w - 24) / (bounds.maxX - bounds.minX);
  const sy = (h - 24) / (bounds.maxY - bounds.minY);
  const sc = Math.min(sx, sy);
  const ox = x0 + 12 + ((w - 24) - (bounds.maxX - bounds.minX) * sc) / 2 - bounds.minX * sc;
  const oy = y0 + 12 + ((h - 24) - (bounds.maxY - bounds.minY) * sc) / 2 - bounds.minY * sc;
  ctx.beginPath();
  ctx.moveTo(track.samples[0].x * sc + ox, track.samples[0].y * sc + oy);
  for (const p of track.samples) ctx.lineTo(p.x * sc + ox, p.y * sc + oy);
  ctx.closePath();
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.stroke();
  for (let i = 0; i < game.race.cars.length; i++) {
    const car = game.race.cars[i];
    ctx.fillStyle = car.def.color;
    ctx.beginPath();
    ctx.arc(car.x * sc + ox, car.y * sc + oy, i === 0 ? 6 : 4.5, 0, Math.PI * 2);
    ctx.fill();
    if (i === 0) {
      ctx.strokeStyle = '#ffd23e';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  }
}

function drawCountdown(ctx, game) {
  const race = game.race;
  ctx.save();
  ctx.textAlign = 'center';
  const cx = VIEW_W / 2;
  const cy = 120;
  panel(ctx, cx - 190, cy - 46, 380, 92);
  for (let i = 0; i < 3; i++) {
    const lit = race.lights > i;
    ctx.fillStyle = lit ? '#ff2e2e' : '#3a1518';
    ctx.beginPath();
    ctx.arc(cx - 90 + i * 90, cy, 30, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = 'rgba(255,80,80,0.5)';
      ctx.beginPath();
      ctx.arc(cx - 90 + i * 90, cy, 38, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  if (race.lights === 0) ctx.fillText('GET READY…', cx, cy + 78);
  else if (race.lights < 3) ctx.fillText(`${3 - race.lights}…`, cx, cy + 78);
  ctx.restore();
  if (game.goT > 0) {
    ctx.save();
    ctx.globalAlpha = Math.min(1, game.goT * 1.5);
    ctx.textAlign = 'center';
    ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#37e05a';
    ctx.fillText('GO!', VIEW_W / 2, 260);
    ctx.restore();
  }
}

/** Draw the whole race scene. */
export function drawRace(ctx, game, time) {
  const race = game.race;
  const player = race.cars[0];
  const maxSpeed = Math.max(...race.cars.map((c) => c.def.topSpeed));

  // Camera: chase the player with a lookahead, zoom out a touch at speed.
  // On the start lights the camera sweeps in from wide, so the start
  // feels like a start.
  let zoom = 0.76 - Math.min(0.16, Math.abs(player.speed) * 0.00016);
  if (race.state === 'countdown') {
    zoom = 0.54 + Math.min(1, race.countdownT / 2.4) * 0.22;
  }
  const look = 70;
  const camX = player.x + Math.cos(player.angle) * look;
  const camY = player.y + Math.sin(player.angle) * look;
  const shake = game.shakeT > 0 ? game.shakeT * 7 : 0;
  const shX = shake ? (Math.random() - 0.5) * shake : 0;
  const shY = shake ? (Math.random() - 0.5) * shake : 0;

  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX + shX, -camY + shY);

  drawTrack(ctx, race.track, time);
  drawTyreMarks(ctx, game.tyreMarks);
  drawParticles(ctx, game.particles);
  drawSlipstreamStreaks(ctx, race, time);
  // Cars furthest back first so the leader draws on top.
  const order = racePositions(race);
  for (let i = order.length - 1; i >= 0; i--) {
    drawCar(ctx, order[i], order[i] === player, time);
  }
  ctx.restore();

  drawSpeedLines(ctx, Math.abs(player.speed), maxSpeed);
  if (race.weather && race.weather.rain) {
    drawRainTint(ctx, VIEW_W, VIEW_H);
    drawRain(ctx, time, VIEW_W, VIEW_H);
  }
  drawHud(ctx, game);
  if (race.state === 'countdown') drawCountdown(ctx, game);
  if (game.paused) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Press P to keep racing', VIEW_W / 2, VIEW_H / 2 + 36);
    ctx.restore();
  }
}
