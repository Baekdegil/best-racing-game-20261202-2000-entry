// menus.js — the screens around the race: title, car and track select,
// results. Every button is drawn here and returned as a hit rect, so the
// main loop can answer mouse clicks and keyboard choices alike.

import { applySetup, CAR_DEFS, carDefById, CHAMP_POINTS, SETUPS } from './cars.js';
import { TRACK_DEFS, sampleLoop } from './tracks.js';
import { TOTAL_LAPS } from './physics.js';
import { formatTime, racePositions } from './race.js';
import { buttonHit } from './input.js';
import { WEATHER_MODES } from './weather.js';
import { FEAT_DEFS } from './feats.js';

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
  ctx.fillText('A COMPLETE RACING GAME · 3 LAPS · 8 CARS · 3 TRACKS · RAIN OR SHINE', W / 2, H - 26);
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
  ctx.fillText('Three laps. Eight cars. One finish line that means it.', W / 2, 240);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Brake early for the hairpin. Drift the S-curve. Beat the field.', W / 2, 276);

  const featCount = game.feats ? game.feats.size : 0;
  const buttons = [
    { id: 'race', label: '▶  RACE', x: W / 2 - 170, y: 312, w: 340, h: 62 },
    { id: 'champ', label: '🏆  CHAMPIONSHIP', x: W / 2 - 170, y: 386, w: 340, h: 62 },
    { id: 'how', label: 'HOW TO PLAY', x: W / 2 - 170, y: 460, w: 340, h: 50 },
    { id: 'feats', label: `🏆  FEATS  ${featCount}/10`, x: W / 2 - 170, y: 522, w: 340, h: 50 },
  ];
  for (const b of buttons) drawButton(ctx, b, b.id === 'race');
  if (game.showFeats) {
    drawFeatsPanel(ctx, game);
  } else if (game.showHelp) {
    ctx.fillStyle = 'rgba(12,16,22,0.92)';
    roundRect(ctx, W / 2 - 330, 596, 660, 140, 14);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('↑ / W accelerate · ↓ / S brake & reverse · ← → / A D steer', W / 2, 634);
    ctx.fillText('SPACE handbrake drift · R reset to track · P pause · M mute', W / 2, 668);
    ctx.fillText('Win by crossing the finish line first after 3 laps.', W / 2, 702);
    ctx.fillStyle = '#ffd23e';
    ctx.fillText('Click anywhere to close', W / 2, 728);
  } else {
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('Arrows / WASD to drive · Space to drift · Mouse to pick', W / 2, 620);
    ctx.fillText('Championship: all 3 tracks, points per finish, one champion.', W / 2, 650);
  }
  return buttons;
}

/** The feats panel: all ten feats, unlocked gold, locked grey. */
function drawFeatsPanel(ctx, game) {
  ctx.fillStyle = 'rgba(8,12,10,0.96)';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = 'rgba(12,16,22,0.95)';
  roundRect(ctx, 220, 96, 840, 600, 16);
  ctx.fill();
  ctx.strokeStyle = '#ffd23e';
  ctx.lineWidth = 3;
  roundRect(ctx, 220, 96, 840, 600, 16);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('🏆  FEATS', W / 2, 158);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${game.feats.size} of ${FEAT_DEFS.length} unlocked — they carry over between races`, W / 2, 192);
  FEAT_DEFS.forEach((feat, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 244 + col * 410;
    const y = 214 + row * 88;
    const unlocked = game.feats.has(feat.id);
    ctx.fillStyle = unlocked ? 'rgba(255,210,62,0.14)' : 'rgba(255,255,255,0.05)';
    roundRect(ctx, x, y, 396, 78, 12);
    ctx.fill();
    ctx.strokeStyle = unlocked ? '#ffd23e' : 'rgba(255,255,255,0.25)';
    ctx.lineWidth = unlocked ? 2 : 1;
    roundRect(ctx, x, y, 396, 78, 12);
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.fillStyle = unlocked ? '#ffd23e' : 'rgba(255,255,255,0.45)';
    ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(unlocked ? '✓' : '🔒', x + 16, y + 50);
    ctx.fillStyle = unlocked ? '#fff' : 'rgba(255,255,255,0.6)';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(feat.name, x + 58, y + 32);
    ctx.fillStyle = unlocked ? '#ddd' : 'rgba(255,255,255,0.45)';
    ctx.font = '16px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(feat.desc, x + 58, y + 58);
  });
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '17px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press FEATS again to close', W / 2, 672);
}

/** Car and track select on one screen, plus setup and grid. Returns its buttons. */
export function drawSelect(ctx, game, time) {
  menuBackdrop(ctx, TRACK_DEFS[game.trackIndex], time);
  const champMode = game.mode === 'champ';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 36px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(champMode ? 'CHAMPIONSHIP — PICK YOUR CAR' : 'PICK YOUR CAR', W / 2, 56);
  const buttons = [];
  // Eight cars, four across and two down. Stats shown are the setup's
  // numbers for this car, so the setup choice reads on every card.
  CAR_DEFS.forEach((car, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 16 + col * 316;
    const y = 66 + row * 148;
    const selected = game.carIndex === i;
    const tuned = applySetup(car, game.setupIndex);
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.16)' : 'rgba(12,16,22,0.8)';
    roundRect(ctx, x, y, 300, 140, 14);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, 300, 140, 14);
    ctx.stroke();
    // The car, drawn big, facing right.
    ctx.save();
    ctx.translate(x + 50, y + 40);
    ctx.scale(1.4, 1.4);
    drawCarMini(ctx, car);
    ctx.restore();
    ctx.textAlign = 'left';
    ctx.fillStyle = car.color;
    ctx.font = 'bold 17px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(car.name, x + 100, y + 32);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(car.tag.toUpperCase(), x + 100, y + 52);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`TOP ${tuned.topSpeed} · ACC ${tuned.accel} · GRIP ${Math.round(tuned.grip * 100)}`, x + 150, y + 88);
    ctx.fillStyle = '#ddd';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    wrapText(ctx, car.blurb, x + 150, y + 110, 272, 16);
    ctx.textAlign = 'left';
    buttons.push({ id: `car-${i}`, label: '', x, y, w: 300, h: 140, car: i });
  });

  // Setups: three per car, each changing the numbers above and the drive.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('SETUP  —  press C to cycle', W / 2, 378);
  SETUPS.forEach((setup, i) => {
    const tuned = applySetup(CAR_DEFS[game.carIndex], i);
    const x = 150 + i * 340;
    const y = 386;
    const selected = game.setupIndex === i;
    ctx.fillStyle = selected ? 'rgba(255,210,62,0.2)' : 'rgba(12,16,22,0.8)';
    roundRect(ctx, x, y, 300, 48, 12);
    ctx.fill();
    ctx.strokeStyle = selected ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = selected ? 3 : 2;
    roundRect(ctx, x, y, 300, 48, 12);
    ctx.stroke();
    ctx.fillStyle = selected ? '#ffd23e' : '#fff';
    ctx.font = 'bold 19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(setup.name.toUpperCase(), x + 150, y + 21);
    ctx.fillStyle = '#ddd';
    ctx.font = '14px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`TOP ${tuned.topSpeed} · ACC ${tuned.accel} · GRIP ${Math.round(tuned.grip * 100)}`, x + 150, y + 41);
    buttons.push({ id: `setup-${i}`, label: '', x, y, w: 300, h: 48, setup: i });
  });
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(SETUPS[game.setupIndex].blurb, W / 2, 450);

  // Tracks: pick one for a single race; a championship runs all three
  // in order, so the cards show the rounds instead of a choice.
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 28px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(champMode ? 'CHAMPIONSHIP — 3 RACES IN ORDER' : 'PICK YOUR TRACK', W / 2, 478);
  const TRACK_COLORS = { 'ember-ring': '#ff8a7a', 'cinder-docks': '#9fe8b4', 'sunset-coast': '#ffd23e' };
  TRACK_DEFS.forEach((track, i) => {
    const x = 40 + i * 410;
    const y = 486;
    const selected = game.trackIndex === i;
    ctx.fillStyle = champMode ? 'rgba(12,16,22,0.55)' : selected ? 'rgba(255,210,62,0.16)' : 'rgba(12,16,22,0.8)';
    roundRect(ctx, x, y, 380, 110, 14);
    ctx.fill();
    ctx.strokeStyle = champMode ? 'rgba(255,255,255,0.18)' : selected ? '#ffd23e' : 'rgba(255,255,255,0.3)';
    ctx.lineWidth = selected && !champMode ? 3 : 2;
    roundRect(ctx, x, y, 380, 110, 14);
    ctx.stroke();
    // Mini track shape.
    const pts = sampleLoop(track.points, 6);
    ctx.save();
    ctx.translate(x + 62, y + 55);
    ctx.scale(0.06, 0.06);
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
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${champMode ? `ROUND ${i + 1} · ` : ''}${track.name}`, x + 140, y + 42);
    ctx.fillStyle = '#ddd';
    ctx.font = '13px "Trebuchet MS", Verdana, sans-serif';
    wrapText(ctx, track.blurb, x + 140, y + 64, 225, 16);
    if (!champMode) buttons.push({ id: `track-${i}`, label: '', x, y, w: 380, h: 110, track: i });
  });

  // Weather: dry asphalt or a slick, rainy track. Grid: pole or last.
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WEATHER', W / 2, 618);
  WEATHER_MODES.forEach((mode, i) => {
    const b = { id: `weather-${i}`, label: mode.name, x: W / 2 - 250 + i * 260, y: 626, w: 240, h: 36, weather: i };
    drawButton(ctx, b, game.weatherIndex === i);
    buttons.push(b);
  });
  const grid = { id: 'grid', label: game.gridLast ? 'GRID: LAST (P8)' : 'GRID: POLE (P1)', x: 1050, y: 626, w: 200, h: 36 };
  drawButton(ctx, grid, game.gridLast);
  buttons.push(grid);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`${WEATHER_MODES[game.weatherIndex].blurb}  ·  press V weather, G grid`, W / 2, 678);

  const go = { id: 'go', label: champMode ? 'START CHAMPIONSHIP  ▶' : 'START RACE  ▶', x: W / 2 - 170, y: 692, w: 340, h: 50 };
  drawButton(ctx, go, true);
  buttons.push(go);
  const back = { id: 'back', label: '‹ BACK', x: 24, y: 14, w: 130, h: 44 };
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
  } else if (car.body === 'kart') {
    // Featherweight kart: tiny exposed wheels, a short low body, big rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-13, -13], [-13, 13], [11, -13], [11, 13]]) {
      ctx.fillRect(wx - 6, wy - 4, 12, 8);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-20, -9, 40, 18, 6);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.arc(-2, 0, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-22, -11, 3, 22);
    ctx.fillStyle = car.dark;
    ctx.fillRect(-22, -13, 4, 26);
  } else if (car.body === 'gt') {
    // Heavy GT: long low body, wide stance, huge rear wing.
    ctx.fillStyle = '#111';
    for (const [wx, wy] of [[-16, -14], [-16, 14], [14, -14], [14, 14]]) {
      ctx.fillRect(wx - 7, wy - 5, 14, 10);
    }
    ctx.fillStyle = car.color;
    ctx.beginPath();
    ctx.roundRect(-28, -11, 56, 22, 7);
    ctx.fill();
    ctx.fillStyle = car.dark;
    ctx.beginPath();
    ctx.roundRect(-10, -9, 22, 18, 6);
    ctx.fill();
    ctx.fillStyle = '#cfe8ff';
    ctx.beginPath();
    ctx.roundRect(0, -8, 10, 16, 3);
    ctx.fill();
    ctx.fillStyle = car.accent;
    ctx.fillRect(-28, -11, 3, 22);
    ctx.fillStyle = car.dark;
    ctx.fillRect(-30, -15, 4, 30);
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
  const titles = ['🏆 YOU WIN!', '2ND PLACE', '3RD PLACE', '4TH PLACE', '5TH PLACE', '6TH PLACE', '7TH PLACE', '8TH PLACE'];
  ctx.fillStyle = playerPos === 1 ? '#ffd23e' : '#fff';
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(playerPos === 1 ? '🏆 YOU WIN!' : titles[playerPos - 1], W / 2, 108);
  ctx.fillStyle = '#9fe8b4';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  const champTag = game.champ ? ` · CHAMPIONSHIP ROUND ${game.champ.round + 1}/3` : '';
  ctx.fillText(`${race.track.name} · ${TOTAL_LAPS} laps · ${formatTime(race.cars[0].finishTime)}${champTag}`, W / 2, 146);

  const rows = positions.map((car, i) => ({
    pos: i + 1,
    car,
    time: car.finishTime,
    best: car.bestLap,
  }));
  const y0 = 172;
  ctx.textAlign = 'left';
  rows.forEach((row, i) => {
    const y = y0 + i * 52;
    const isPlayer = row.car === race.cars[0];
    ctx.fillStyle = isPlayer ? 'rgba(255,210,62,0.18)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, W / 2 - 360, y, 720, 46, 12);
    ctx.fill();
    ctx.fillStyle = row.pos === 1 ? '#ffd23e' : '#fff';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.pos}`, W / 2 - 330, y + 32);
    ctx.fillStyle = row.car.def.color;
    ctx.beginPath();
    ctx.arc(W / 2 - 270, y + 23, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.car.def.name}${isPlayer ? '  (YOU)' : ''}`, W / 2 - 240, y + 31);
    ctx.textAlign = 'right';
    if (game.champ) {
      ctx.fillStyle = '#ffd23e';
      ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
      ctx.fillText(`+${CHAMP_POINTS[row.pos - 1]} PTS`, W / 2 + 170, y + 30);
    }
    ctx.font = '19px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ddd';
    ctx.fillText(`TOTAL ${formatTime(row.time)}`, W / 2 + 330, y + 24);
    ctx.fillStyle = '#9fe8b4';
    ctx.font = '15px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${formatTime(row.best)}`, W / 2 + 330, y + 42);
    ctx.textAlign = 'left';
  });

  // Championship standings so far, one line under the table.
  let buttonsY = 620;
  if (game.champ) {
    const standings = Object.entries(game.champ.points)
      .map(([id, pts]) => ({ name: carDefById(id).name, pts }))
      .sort((a, b) => b.pts - a.pts);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(
      `STANDINGS  ${standings.map((s, i) => `${i + 1}. ${s.name} ${s.pts}`).join('   ·   ')}`,
      W / 2, 612,
    );
    buttonsY = 632;
  }

  const buttons = [];
  if (game.champ && game.champ.round < TRACK_DEFS.length - 1) {
    const next = { id: 'next', label: 'NEXT RACE  ▶', x: W / 2 - 350, y: buttonsY, w: 330, h: 52 };
    const quit = { id: 'change', label: 'QUIT CHAMPIONSHIP', x: W / 2 + 20, y: buttonsY, w: 330, h: 52 };
    drawButton(ctx, next, true);
    drawButton(ctx, quit, false);
    buttons.push(next, quit);
  } else if (game.champ) {
    const standings = { id: 'standings', label: 'CHAMPIONSHIP STANDINGS  ▶', x: W / 2 - 350, y: buttonsY, w: 330, h: 52 };
    const quit = { id: 'change', label: 'CHANGE CAR / TRACK', x: W / 2 + 20, y: buttonsY, w: 330, h: 52 };
    drawButton(ctx, standings, true);
    drawButton(ctx, quit, false);
    buttons.push(standings, quit);
  } else {
    const again = { id: 'again', label: 'RACE AGAIN  ▶', x: W / 2 - 350, y: buttonsY, w: 330, h: 52 };
    const change = { id: 'change', label: 'CHANGE CAR / TRACK', x: W / 2 + 20, y: buttonsY, w: 330, h: 52 };
    drawButton(ctx, again, true);
    drawButton(ctx, change, false);
    buttons.push(again, change);
  }
  return buttons;
}

/** Championship standings screen. Returns its buttons. */
export function drawChampion(ctx, game) {
  const champ = game.champ;
  ctx.fillStyle = 'rgba(8,12,10,0.88)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  const finalRound = champ.round >= TRACK_DEFS.length - 1;
  const standings = Object.entries(champ.points)
    .map(([id, pts]) => ({ id, def: carDefById(id), pts }))
    .sort((a, b) => b.pts - a.pts);
  const playerId = game.carDefs[game.carIndex].id;
  const playerPos = standings.findIndex((s) => s.id === playerId) + 1;
  const champion = standings[0];
  const playerWon = champion.id === playerId;

  ctx.fillStyle = playerWon ? '#ffd23e' : '#fff';
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(
    finalRound
      ? playerWon ? '🏆 YOU ARE THE CHAMPION!' : `🏆 ${champion.def.name.toUpperCase()} WINS`
      : 'CHAMPIONSHIP STANDINGS',
    W / 2, 108,
  );
  ctx.fillStyle = '#9fe8b4';
  ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(
    finalRound
      ? `Emberline GP Championship · ${playerWon ? 'you take the crown' : `you finish ${playerPos}${['', 'st', 'nd', 'rd'][playerPos] ?? 'th'} with ${champ.points[playerId]} points`}`
      : `After round ${champ.round + 1} of 3 — the title is still to play for`,
    W / 2, 146,
  );

  const y0 = 172;
  ctx.textAlign = 'left';
  standings.forEach((row, i) => {
    const y = y0 + i * 52;
    const isPlayer = row.id === playerId;
    const isChampion = finalRound && i === 0;
    ctx.fillStyle = isChampion ? 'rgba(255,210,62,0.22)' : isPlayer ? 'rgba(255,210,62,0.12)' : 'rgba(255,255,255,0.06)';
    roundRect(ctx, W / 2 - 360, y, 720, 46, 12);
    ctx.fill();
    ctx.fillStyle = i === 0 ? '#ffd23e' : '#fff';
    ctx.font = 'bold 26px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${i + 1}`, W / 2 - 330, y + 32);
    ctx.fillStyle = row.def.color;
    ctx.beginPath();
    ctx.arc(W / 2 - 270, y + 23, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.def.name}${isPlayer ? '  (YOU)' : ''}${isChampion ? '  👑' : ''}`, W / 2 - 240, y + 31);
    ctx.textAlign = 'right';
    // Points per round, then the total.
    const perRound = champ.rounds.map((order) => CHAMP_POINTS[order.indexOf(row.id)] ?? 0);
    ctx.fillStyle = '#ddd';
    ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(perRound.join(' + '), W / 2 + 180, y + 30);
    ctx.fillStyle = '#ffd23e';
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`${row.pts} PTS`, W / 2 + 330, y + 31);
    ctx.textAlign = 'left';
  });

  const again = { id: 'champ-again', label: 'NEW CHAMPIONSHIP  ▶', x: W / 2 - 350, y: 632, w: 330, h: 52 };
  const change = { id: 'champ-change', label: 'CHANGE CAR / TRACK', x: W / 2 + 20, y: 632, w: 330, h: 52 };
  drawButton(ctx, again, true);
  drawButton(ctx, change, false);
  return [again, change];
}
