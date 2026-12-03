// weather.js — the race conditions: clear skies or rain.
//
// Rain is a real mode difference, not a filter: the track gets slick, so
// every car grips less and runs a lower top speed, and the rain streaks
// across the frame. Clear is the fast, grippy default.

export const WEATHER_MODES = [
  {
    id: 'clear',
    name: 'CLEAR',
    blurb: 'Dry asphalt. Full grip, full speed.',
    grip: 1.0,
    top: 1.0,
    rain: false,
  },
  {
    id: 'rain',
    name: 'RAIN',
    blurb: 'Slick track. Less grip, lower top speed — brake earlier.',
    grip: 0.82,
    top: 0.96,
    rain: true,
  },
];

export function weatherByIndex(i) {
  return WEATHER_MODES[i % WEATHER_MODES.length];
}

/** Rain streaks in screen space, slanting with the wind. */
export function drawRain(ctx, time, width, height) {
  ctx.save();
  ctx.strokeStyle = 'rgba(200,220,255,0.4)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  const t = (time * 900) % 60;
  for (let i = 0; i < 70; i++) {
    const x = ((i * 173 + t * 3) % (width + 120)) - 60;
    const y = ((i * 97 + t * 11) % (height + 60)) - 30;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 9, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}

/** A cold, wet tint over the whole frame while it rains. */
export function drawRainTint(ctx, width, height) {
  ctx.fillStyle = 'rgba(40,70,120,0.10)';
  ctx.fillRect(0, 0, width, height);
}
