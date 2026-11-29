// Boot and the one loop: input is read every frame, the puzzle advances in
// fixed 1/60 s steps, and the renderer paints what is there. The night moves
// between three screens: the dial, the breathing cue, and goodnight.
//
// ?seed=N fixes the night's sky. ?shot=start|play|end (with &seed=N) stages
// that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BREATH_HOLD, BREATH_IN, BREATH_OUT, TURN_RATE } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, resetPuzzle, SCREEN_BREATH, SCREEN_DIAL, SCREEN_NIGHT, stepBreath, stepPuzzle } from './puzzle.js';
import { humLevel } from './dimming.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_RESTART, createInput, takeActions, takeDragTurn } from './input.js';
import { applyHumLevel, breathSound, chimeSound, createSound, toggleMute, unlockSound } from './sound.js';
import { createRenderer, drawNight, resizeRenderer } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall is dropped. */
const MAX_FRAME = 0.25;
/** The puzzle's fixed step: 1/60 s, several in a slow frame, none in a fast one. */
const STEP = 1 / 60;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const puzzle = createPuzzle(random);
const renderer = createRenderer(canvas, createRandom(seed + 1));
const sound = createSound();

function fitCanvas() {
  resizeRenderer(renderer, window.innerWidth, window.innerHeight);
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

function announce(message) {
  status.textContent = message;
}

function runShot(name) {
  stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    drawNight(renderer, puzzle, window.innerWidth, window.innerHeight);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let accumulator = 0;
  let last = performance.now();

  function settleMotes(settledNow) {
    for (const mote of settledNow) {
      chimeSound(sound, puzzle.settled);
      sound.level = humLevel(puzzle.settled);
      applyHumLevel(sound);
    }
    if (settledNow.length > 0) {
      const remaining = puzzle.motes.length - puzzle.settled;
      if (puzzle.screen === SCREEN_BREATH) {
        announce('All eight motes are home. Breathe with the circle.');
        breathSound(sound, 'in');
      } else if (remaining === 1) announce('One mote still drifts.');
      else announce(`${remaining} motes still drift.`);
    }
  }

  function step() {
    if (puzzle.screen === SCREEN_DIAL) {
      // The keys turn at the dial's gentle rate; a drag is an angle swept since
      // the last step, capped so even a fast swipe never spins the dial.
      const dragRate = takeDragTurn(input) / STEP;
      const capped = Math.max(-2, Math.min(2, dragRate));
      const turn = input.direction * TURN_RATE + capped;
      const settledNow = stepPuzzle(puzzle, STEP, turn);
      settleMotes(settledNow);
    } else if (puzzle.screen === SCREEN_BREATH) {
      const breathSeconds = BREATH_IN + BREATH_HOLD + BREATH_OUT;
      const before = puzzle.breathTime;
      stepBreath(puzzle, STEP, breathSeconds);
      // A soft breath of air at the start of each in-breath and out-breath.
      const phase = puzzle.breathTime % breathSeconds;
      const was = before % breathSeconds;
      if (was < BREATH_IN && phase >= BREATH_IN) breathSound(sound, 'out');
      if (phase < was) breathSound(sound, 'in');
      if (puzzle.screen === SCREEN_NIGHT) announce('Goodnight. The night is quiet.');
    }
  }

  function handleActions() {
    const actions = takeActions(input);
    if (actions & ACTION_CONFIRM) unlockSound(sound);
    if (actions & ACTION_MUTE) {
      const muted = toggleMute(sound);
      announce(muted ? 'The hum is muted.' : 'The hum is back, soft as before.');
    }
    if (actions & (ACTION_CONFIRM | ACTION_RESTART) && puzzle.screen === SCREEN_NIGHT) {
      resetPuzzle(puzzle, createRandom(seed));
      sound.level = humLevel(0);
      applyHumLevel(sound);
      announce('A new night. Turn the dial slowly, and guide each mote home.');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP) {
      step();
      accumulator -= STEP;
    }
    drawNight(renderer, puzzle, window.innerWidth, window.innerHeight);
  }

  // Leaving the tab quiets the hum until the player comes back.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      sound.level = 0;
      applyHumLevel(sound);
    } else {
      sound.level = humLevel(puzzle.settled);
      applyHumLevel(sound);
    }
  });

  announce('Lullock. Turn the dial slowly, and guide each mote home.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
