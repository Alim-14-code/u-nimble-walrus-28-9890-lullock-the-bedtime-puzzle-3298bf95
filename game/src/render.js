// The painting: a dusky sky, a slow moon dial, drifting sleep motes, and the
// breathing circle that closes the night. Everything is drawn on one canvas
// with soft shapes and a low-contrast palette that stays readable as it
// darkens; there is nothing that flashes, nothing that rushes.

import { BREATH_HOLD, BREATH_IN, BREATH_OUT, BREATHS, MOTES, PALETTE, SHOT_HEIGHT, SHOT_WIDTH } from './config.js';
import { blend, brightness, NIGHT_BOTTOM, NIGHT_TOP, starShare } from './dimming.js';
import { moteAngle, nestAngle, SCREEN_BREATH, SCREEN_DIAL, SCREEN_NIGHT } from './puzzle.js';
import { range } from './random.js';

/** The breathing cue's phase at a moment inside one breath: in, hold or out. */
export function breathPhase(breathTime) {
  const cycle = BREATH_IN + BREATH_HOLD + BREATH_OUT;
  const t = breathTime % cycle;
  if (t < BREATH_IN) return { name: 'in', progress: t / BREATH_IN };
  if (t < BREATH_IN + BREATH_HOLD) return { name: 'hold', progress: (t - BREATH_IN) / BREATH_HOLD };
  return { name: 'out', progress: (t - BREATH_IN - BREATH_HOLD) / BREATH_OUT };
}

/** Build the renderer for a canvas: the sky's stars are seeded once. */
export function createRenderer(canvas, random) {
  const context = canvas.getContext('2d');
  const stars = Array.from({ length: 90 }, () => ({
    x: random(),
    y: random() * 0.75,
    size: range(random, 0.6, 1.8),
    twinkle: range(random, 0, Math.PI * 2),
  }));
  return { canvas, context, stars };
}

/** Fit the canvas to its window (or to the screenshot size) without stretching. */
export function resizeRenderer(renderer, width, height) {
  const scale = Math.min(window.devicePixelRatio || 1, 2);
  renderer.canvas.width = Math.round(width * scale);
  renderer.canvas.height = Math.round(height * scale);
  renderer.context.setTransform(scale, 0, 0, scale, 0, 0);
}

/** Paint one frame of the night: dial, breath or goodnight, at its dimming. */
export function drawNight(renderer, puzzle, width, height) {
  const { context } = renderer;
  const bright = brightness(puzzle.settled);
  const centreX = width / 2;
  const centreY = height * 0.52;
  const radius = Math.min(width, height) * 0.26;

  // The sky: dusk at the start, deep night by the last mote.
  const dim = 1 - bright;
  const top = blend(PALETTE.skyTop, NIGHT_TOP, dim);
  const bottom = blend(PALETTE.skyBottom, NIGHT_BOTTOM, dim);
  const sky = context.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, `rgb(${top[0]},${top[1]},${top[2]})`);
  sky.addColorStop(1, `rgb(${bottom[0]},${bottom[1]},${bottom[2]})`);
  context.fillStyle = sky;
  context.fillRect(0, 0, width, height);

  // Stars, thinning as the night deepens, each twinkling almost imperceptibly.
  const share = starShare(puzzle.settled);
  const shown = Math.floor(renderer.stars.length * share);
  for (let i = 0; i < shown; i++) {
    const star = renderer.stars[i];
    const glow = 0.25 + 0.2 * Math.sin(puzzle.time * 0.4 + star.twinkle);
    context.globalAlpha = Math.max(0.05, glow) * bright;
    context.fillStyle = '#e8ecff';
    context.beginPath();
    context.arc(star.x * width, star.y * height, star.size, 0, Math.PI * 2);
    context.fill();
  }
  context.globalAlpha = 1;

  // A soft moon in the upper corner, clear of the title, dimming with the sky.
  const moonX = width * 0.14;
  const moonY = height * 0.17;
  const moonR = radius * 0.24;
  const moonGlow = context.createRadialGradient(moonX, moonY, 4, moonX, moonY, moonR * 2.4);
  moonGlow.addColorStop(0, `rgba(244,234,210,${0.4 * bright})`);
  moonGlow.addColorStop(1, 'rgba(244,234,210,0)');
  context.fillStyle = moonGlow;
  context.beginPath();
  context.arc(moonX, moonY, moonR * 2.4, 0, Math.PI * 2);
  context.fill();
  context.fillStyle = PALETTE.moon;
  context.globalAlpha = 0.9 * bright + 0.1;
  context.beginPath();
  context.arc(moonX, moonY, moonR, 0, Math.PI * 2);
  context.fill();
  context.globalAlpha = 1;

  if (puzzle.screen === SCREEN_DIAL) drawDial(renderer, puzzle, centreX, centreY, radius, bright);
  if (puzzle.screen === SCREEN_BREATH) drawBreath(renderer, puzzle, centreX, centreY, radius, bright);
  if (puzzle.screen === SCREEN_NIGHT) drawGoodnight(renderer, puzzle, width, height, bright);
  drawCaption(renderer, puzzle, width, height, bright);
}

/** The moon dial: its ring, its eight nests, and the motes drifting above it. */
function drawDial(renderer, puzzle, centreX, centreY, radius, bright) {
  const { context } = renderer;
  context.save();
  context.globalAlpha = 0.75 * bright + 0.25;

  // The ring itself, thin and pale, with a soft inner glow.
  context.strokeStyle = PALETTE.dial;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(centreX, centreY, radius, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 0.18 * bright + 0.05;
  context.lineWidth = 10;
  context.beginPath();
  context.arc(centreX, centreY, radius, 0, Math.PI * 2);
  context.stroke();
  context.globalAlpha = 0.75 * bright + 0.25;

  // The nests: small open crescents riding the ring, lit once their mote is home.
  for (let nest = 0; nest < MOTES; nest++) {
    const angle = nestAngle(puzzle, nest);
    const x = centreX + Math.cos(angle) * radius;
    const y = centreY + Math.sin(angle) * radius;
    const mote = puzzle.motes[nest];
    context.beginPath();
    context.arc(x, y, mote.settled ? 13 : 9, 0, Math.PI * 2);
    if (mote.settled) {
      context.fillStyle = PALETTE.nest;
      context.fill();
      context.strokeStyle = '#fff6d8';
      context.lineWidth = 1.5;
      context.stroke();
    } else {
      context.strokeStyle = PALETTE.nest;
      context.lineWidth = 1.5;
      context.stroke();
    }
  }

  // The motes: warm sparks drifting above the ring, gliding home when settled.
  for (const mote of puzzle.motes) {
    const angle = moteAngle(mote, puzzle.time);
    const orbit = radius * mote.orbit;
    let x = centreX + Math.cos(angle) * orbit;
    let y = centreY + Math.sin(angle) * orbit;
    if (mote.settled) {
      const nestX = centreX + Math.cos(nestAngle(puzzle, mote.nest)) * radius;
      const nestY = centreY + Math.sin(nestAngle(puzzle, mote.nest)) * radius;
      const ease = mote.glide * mote.glide * (3 - 2 * mote.glide);
      x += (nestX - x) * ease;
      y += (nestY - y) * ease;
    }
    const pulse = 0.75 + 0.25 * Math.sin(puzzle.time * 0.8 + mote.phase);
    const glow = context.createRadialGradient(x, y, 1, x, y, 16);
    glow.addColorStop(0, `rgba(255,233,168,${0.85 * pulse})`);
    glow.addColorStop(1, 'rgba(255,233,168,0)');
    context.fillStyle = glow;
    context.beginPath();
    context.arc(x, y, 16, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = PALETTE.mote;
    context.beginPath();
    context.arc(x, y, 4.5, 0, Math.PI * 2);
    context.fill();
  }
  context.restore();
}

/** The breathing cue: one slow circle, swelling as you breathe in, easing out. */
function drawBreath(renderer, puzzle, centreX, centreY, radius, bright) {
  const { context } = renderer;
  const phase = breathPhase(puzzle.breathTime);
  const smallest = radius * 0.45;
  const largest = radius * 1.05;
  let size = smallest;
  if (phase.name === 'in') size = smallest + (largest - smallest) * phase.progress;
  else if (phase.name === 'hold') size = largest;
  else size = largest - (largest - smallest) * phase.progress;

  context.save();
  context.globalAlpha = 0.85 * bright + 0.15;
  const glow = context.createRadialGradient(centreX, centreY, size * 0.2, centreX, centreY, size);
  glow.addColorStop(0, 'rgba(232,220,187,0.28)');
  glow.addColorStop(1, 'rgba(232,220,187,0)');
  context.fillStyle = glow;
  context.beginPath();
  context.arc(centreX, centreY, size, 0, Math.PI * 2);
  context.fill();
  context.strokeStyle = PALETTE.dial;
  context.lineWidth = 2;
  context.beginPath();
  context.arc(centreX, centreY, size, 0, Math.PI * 2);
  context.stroke();

  const words = phase.name === 'in' ? 'breathe in…' : phase.name === 'hold' ? 'hold…' : 'breathe out…';
  context.fillStyle = PALETTE.ink;
  context.font = '300 30px Georgia, serif';
  context.textAlign = 'center';
  context.fillText(words, centreX, centreY + 10);
  context.font = '300 15px Georgia, serif';
  context.globalAlpha = 0.7;
  context.fillText(`breath ${Math.min(puzzle.breathsDone + 1, BREATHS)} of ${BREATHS}`, centreX, centreY + radius * 1.45);
  context.restore();
}

/** The goodnight screen: the dial gone, the sky at its dimmest, one soft line. */
function drawGoodnight(renderer, puzzle, width, height, bright) {
  const { context } = renderer;
  context.save();
  context.globalAlpha = 0.9 * bright + 0.1;
  context.fillStyle = PALETTE.ink;
  context.font = '300 34px Georgia, serif';
  context.textAlign = 'center';
  context.fillText('goodnight', width / 2, height * 0.46);
  context.font = 'italic 300 17px Georgia, serif';
  context.globalAlpha = 0.65;
  context.fillText('the motes are home, the night is quiet — sleep well', width / 2, height * 0.46 + 36);
  context.font = '300 14px Georgia, serif';
  context.fillText('press R or click to begin another night', width / 2, height * 0.46 + 72);
  context.restore();
}

/** The small caption under the scene: what to do, and how far the night has gone. */
function drawCaption(renderer, puzzle, width, height, bright) {
  const { context } = renderer;
  context.save();
  context.globalAlpha = 0.75 * bright + 0.2;
  context.fillStyle = PALETTE.ink;
  context.textAlign = 'center';
  if (puzzle.screen === SCREEN_DIAL) {
    context.font = '300 20px Georgia, serif';
    context.fillText('Lullock', width / 2, height * 0.09);
    context.font = 'italic 300 15px Georgia, serif';
    context.globalAlpha = 0.6 * bright + 0.15;
    const remaining = MOTES - puzzle.settled;
    const line = puzzle.settled === 0
      ? 'turn the dial slowly — drag in a circle, or hold ← → — and guide each mote home'
      : remaining === 1
        ? 'one mote still drifts — turn the dial gently until its nest finds it'
        : `${remaining} motes still drift — turn the dial gently until each nest finds its mote`;
    context.fillText(line, width / 2, height * 0.09 + 26);
    context.font = '300 13px Georgia, serif';
    context.fillText(`${puzzle.settled} of ${MOTES} motes home · M mutes the hum`, width / 2, height - 22);
  } else if (puzzle.screen === SCREEN_BREATH) {
    context.font = '300 20px Georgia, serif';
    context.fillText('Lullock', width / 2, height * 0.09);
    context.font = 'italic 300 15px Georgia, serif';
    context.globalAlpha = 0.6 * bright + 0.15;
    context.fillText('all eight motes are home — now breathe with the circle', width / 2, height * 0.09 + 26);
  }
  context.restore();
}

/** The staged sizes for screenshots, so shots match the app's own layout. */
export { SHOT_WIDTH, SHOT_HEIGHT };
