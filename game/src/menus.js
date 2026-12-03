// menus.js — the screens around the race: title, car and track select,
// results. Every button is drawn here and returned as a hit rect, so the
// main loop can answer mouse clicks and keyboard choices alike.

import { CAR_DEFS } from './cars.js';
import { TRACK_DEFS, sampleLoop } from './tracks.js';
import { TOTAL_LAPS } from './physics.js';
import { formatTime, racePositions } from './race.js';
import { buttonHit } from './input.js';
import { WEATHER_MODES } from './weather.js';

const W = 1280;
const H = 800;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawButton(ctx, b, selected) {
  const hover = buttonHit(b).inside;
  ctx.fillStyle = selected ? '#ffd23e' : hover ? '#2c4a63' : 'rgba(12,16,22,0.85)';
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.fill();
  ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.35)';
  ctx.lineWidth = selected ? 3 : 2;
  roundRect(ctx, b.x, b.y, b.w, b.h, 12);
  ctx.stroke();
  ctx.fillStyle = selected ? '#1a1a1a' : '#fff';
  ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(b.label, b.x + b.w / 2, b.y + b.h / 2 + 9);
}

/** A dark backdrop with the track shape ghosted behind the menus. */
function menuBackdrop(ctx, trackDef, time) {
  const gradient = ctx.createLinearGradient(0, 0, 0, H);
  gradient.addColorStop(0, '#12291b');
  gradient.addColorStop(1, '#0d1a12');
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, W, H);
  const pts = sampleLoop(trackDef.points, 8);
  ctx.save();
  ctx.translate(W / 2, H / 2 + 40);
  ctx.scale(0.42, 0.42);
  ctx.translate(-1000, -550);
  ctx.beginPath();
  ctx.moveTo(pts[0].x, pts[0].y);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i].x, pts[i].y);
  ctx.closePath();
  ctx.strokeStyle = 'rgba(255,255,255,0.10)';
  ctx.lineWidth = 130;
  ctx.lineJoin = 'round';
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,210,62,0.25)';
  ctx.lineWidth = 4;
  ctx.setLineDash([26, 22]);
  ctx.stroke();
  ctx.restore();
  ctx.save();
  ctx.globalAlpha = 0.5 + Math.sin(time * 2) * 0.08;
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 15px "Trebuchet MS", Verdana, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('A COMPLETE RACING GAME · 3 LAPS · 6 CARS · 3 TRACKS · RAIN OR SHINE', W / 2, H - 26);
  ctx.restore();
}

/** Title screen. Returns its buttons. */
export function drawTitle(ctx, game, time) {
  menuBackdrop(ctx, TRACK_DEFS[0], time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 92px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('EMBERLINE GP', W / 2, 190);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Three laps. Six cars. One finish line that means it.', W / 2, 240);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Brake early for the hairpin. Drift the S-curve. Beat the field.', W / 2, 276);

  const buttons = [
    { id: 'race', label: '▶  RACE', x: W / 2 - 170, y: 330, w: 340, h: 70 },
    { id: 'how', label: 'HOW TO PLAY', x: W / 2 - 170, y: 416, w: 340, h: 56 },
  ];
  for (const b of buttons) drawButton(ctx, b, b.id === 'race');
  if (game.showHelp) {
    ctx.fillStyle = 'rgba(12,16,22,0.92)';
    roundRect(ctx, W / 2 - 330, 500, 660, 150, 14);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('↑ / W accelerate · ↓ / S brake & reverse · ← → / A D steer', W / 2, 540);
    ctx.fillText('SPACE handbrake drift · R reset to track · P pause · M mute', W / 2, 574);
    ctx.fillText('Win by crossing the finish line first after 3 laps.', W / 2, 608);
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('Click anywhere to close', W / 2, 636);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Arrows / WASD to drive · Space to drift · Mouse to pick', W / 2, 540);
  }
  return buttons;
}

/** Car and track select on one screen. Returns its buttons. */
export function drawSelect(ctx, game, time) {
  menuBackdrop(ctx, TRACK_DEFS[game.trackIndex], time);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PICK YOUR CAR', W / 2, 84);
  const buttons = [];
  CAR_DEFS.forEach((car, i) => {
    const x = 16 + i * 210;
    const y = 110;
    const selected = game.carIndex === i;
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.16)' : 'rgba(12,16,22,0.8)';
    roundRect(ctx, x, y, 200, 250, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, 200, 250, 14);
    ctx.stroke();
    // The car, drawn big, facing right.
    ctx.save();
    ctx.translate(x + 100, y + 72);
    ctx.scale(1.7, 1.7);
    drawCarMini(ctx, car);
    ctx.restore();
    ctx.fillStyle = car.color;
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(car.name, x + 100, y + 168);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(car.tag.toUpperCase(), x + 100, y + 192);
    ctx.fillStyle = '#ddd';
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    wrapText(ctx, car.blurb, x + 100, y + 214, 180, 17);
    ctx.textAlign = 'left';
    buttons.push({ id: `car-${i}`, label: '', x, y, w: 200, h: 250, car: i });
  });

  ctx.fillStyle = '#fff';
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PICK YOUR TRACK', W / 2, 440);
  const TRACK_COLORS = { 'ember-ring': '#ff8a7a', 'cinder-docks': '#9fe8b4', 'sunset-coast': '#ffd23e' };
  TRACK_DEFS.forEach((track, i) => {
    const x = 40 + i * 410;
    const y = 458;
    const selected = game.trackIndex === i;
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.16)' : 'rgba(12,16,22,0.8)';
    roundRect(ctx, x, y, 380, 158, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, 380, 158, 14);
    ctx.stroke();
    // Mini track shape.
    const pts = sampleLoop(track.points, 6);
    ctx.save();
    ctx.translate(x + 70, y + 79);
    ctx.scale(0.075, 0.075);
    ctx.translate(-1000, -550);
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let j = 1; j < pts.length; j++) ctx.lineTo(pts[j].x, pts[j].y);
    ctx.closePath();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 130;
    ctx.lineJoin = 'round';
    ctx.stroke();
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = TRACK_COLORS[track.id] ?? '#fff';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(track.name, x + 150, y + 50);
    ctx.fillStyle = '#ddd';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    wrapText(ctx, track.blurb, x + 150, y + 76, 215, 18);
    buttons.push({ id: `track-${i}`, label: '', x, y, w: 380, h: 158, track: i });
  });

  // Weather: dry asphalt or a slick, rainy track.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WEATHER', W / 2, 628);
  WEATHER_MODES.forEach((mode, i) => {
    const b = { id: `weather-${i}`, label: mode.name, x: W / 2 - 250 + i * 260, y: 636, w: 240, h: 40, weather: i };
    drawButton(ctx, b, game.weatherIndex === i);
    buttons.push(b);
  });
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${WEATHER_MODES[game.weatherIndex].blurb}  ·  press V to toggle`, W / 2, 694);

  const go = { id: 'go', label: 'START RACE  ▶', x: W / 2 - 170, y: 706, w: 340, h: 52 };
  drawButton(ctx, go, true);
  buttons.push(go);
  const back = { id: 'back', label: '‹ BACK', x: 24, y: 24, w: 130, h: 46 };
  drawButton(ctx, back, false);
  buttons.push(back);
  return buttons;
}

/** A small top-down car drawing for the select cards. */
function drawCarMini(ctx, car) {
  ctx.fillStyle = '#111';
  if (car.body === 'openwheel') {
    for (const [wx, wy] of [[-14, -15], [-14, 15], [12, -15], [12, 15]]) {
      ctx.fillRect(wx - 7, wy - 5, 14, 10);
    }
    ctx.fillStyle = car.dark;
    ctx.fillRect(-26, -5, 46, 10);
    ctx.beginPath();
    ctx.moveTo(20, -6); ctx.lineTo(30, 0); ctx.lineTo(20, 6); ctx.closePath();
    ctx.fill();
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-12, -9, 22, 18, 5);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.fillRect(-26, -13, 5, 26);
  } else if (car.body === 'coupe') {
    for (const [wx, wy] of [[-15, -13], [-15, 13], [13, -13], [13, 13]]) {
      ctx.fillRect(wx - 7, wy - 5, 14, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-24, -11, 48, 22, 8);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-8, -9, 20, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(2, -8, 9, 16, 3);
    ctx.fill();
  } else if (car.body === 'pickup') {
    for (const [wx, wy] of [[-15, -14], [-15, 14], [14, -14], [14, 14]]) {
      ctx.fillRect(wx - 8, wy - 5, 16, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-26, -12, 52, 24, 6);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-26, -10, 18, 20, 4);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-6, -10, 16, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(4, -8, 6, 16, 2);
    ctx.fill();
  } else if (car.body === 'roadster') {
    for (const [wx, wy] of [[-15, -14], [-15, 14], [13, -14], [13, 14]]) {
      ctx.fillRect(wx - 7, wy - 5, 14, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-26, -10, 52, 20, 9);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.arc(-4, -5, 6, 0, Math.PI * 2);
    ctx.arc(-4, 5, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(2, -8, 9, 16, 3);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.fillRect(-28, -14, 4, 28);
  } else if (car.body === 'muscle') {
    for (const [wx, wy] of [[-15, -15], [-15, 15], [14, -15], [14, 15]]) {
      ctx.fillRect(wx - 8, wy - 5, 16, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-27, -13, 54, 26, 7);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(8, -7, 14, 14, 3);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(-6, -10, 10, 20, 3);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.fillRect(-27, -15, 4, 30);
  } else {
    for (const [wx, wy] of [[-15, -14], [-15, 14], [14, -14], [14, 14]]) {
      ctx.fillRect(wx - 8, wy - 5, 16, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-24, -12, 48, 24, 6);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-10, -10, 22, 20, 4);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(0, -9, 10, 18, 3);
    ctx.fill();
  }
}

function wrapText(ctx, text, x, y, maxW, lineH) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = word;
      yy += lineH;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

/** Results screen after the race. Returns its buttons. */
export function drawResults(ctx, game) {
  const race = game.race;
  ctx.fillStyle = 'rgba(8,12,10,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const positions = racePositions(race);
  const playerPos = positions.indexOf(race.cars[0]) + 1;
  const titles = ['🏆 YOU WIN!', '2ND PLACE', '3RD PLACE', '4TH PLACE', '5TH PLACE', '6TH PLACE'];
  ctx.fillStyle = playerPos === 1 ? '#ffd23e' : '#fff';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(playerPos === 1 ? '🏆 YOU WIN!' : titles[playerPos - 1], W / 2, 120);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${race.track.name} · ${TOTAL_LAPS} laps · ${formatTime(race.cars[0].finishTime)}`, W / 2, 164);

  const rows = positions.map((car, i) => ({
    pos: i + 1,
    car,
    time: car.finishTime,
    best: car.bestLap,
  }));
  const y0 = 196;
  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    const y = y0 + i * 62;
    const isPlayer = row.car === race.cars[0];
    ctx.fillStyle = isPlayer ? 'rgba(255,210,62,0.18)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, W / 2 - 360, y, 720, 54, 12);
    ctx.fill();
    ctx.fillStyle = row.pos === 1 ? '#ffd23e' : '#fff';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.pos}`, W / 2 - 330, y + 37);
    ctx.fillStyle = row.car.def.color;
    ctx.beginPath();
    ctx.arc(W / 2 - 270, y + 27, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.car.def.name}${isPlayer ? '  (YOU)' : ''}`, W / 2 - 240, y + 35);
    ctx.textAlign = 'right';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ddd';
    ctx.fillText(`TOTAL ${formatTime(row.time)}`, W / 2 + 330, y + 26);
    ctx.fillStyle = '#9fe8b4';
    ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${formatTime(row.best)}`, W / 2 + 330, y + 48);
    ctx.textAlign = 'left';
  });

  const again = { id: 'again', label: 'RACE AGAIN  ▶', x: W / 2 - 350, y: 600, w: 330, h: 56 };
  const change = { id: 'change', label: 'CHANGE CAR / TRACK', x: W / 2 + 20, y: 600, w: 330, h: 56 };
  drawButton(ctx, again, true);
  drawButton(ctx, change, false);
  return [again, change];
}
