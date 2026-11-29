// The puzzle itself: one slow moon dial and eight sleep motes.
//
// The dial is a ring of eight nests turning at a gentle pace. Each mote drifts
// in the sky above its own nest's home angle. Turn the dial until a nest slides
// under its mote and the mote settles into it with a soft chime. Nothing is
// timed, nothing can fail, and a mote that is missed simply keeps drifting
// until the dial comes round again. When the last mote settles, the night is
// ready for its breathing cue.

import { BREATHS, DRIFT_RATE, MOTES, SETTLE_ARC } from './config.js';

/** The puzzle's screens: the dial, then the breathing cue, then goodnight. */
export const SCREEN_DIAL = 'dial';
export const SCREEN_BREATH = 'breath';
export const SCREEN_NIGHT = 'night';

/** A full turn, so nest angles wrap cleanly. */
const FULL_TURN = Math.PI * 2;

/** The smallest distance between two angles, always in [0, PI]. */
function angleGap(a, b) {
  let gap = (a - b) % FULL_TURN;
  if (gap > Math.PI) gap -= FULL_TURN;
  if (gap < -Math.PI) gap += FULL_TURN;
  return Math.abs(gap);
}

/** One mote: where it drifts, which nest is its home, whether it has settled. */
function createMote(random, index) {
  return {
    // Its home angle around the dial, spread evenly with a soft random offset.
    home: (index / MOTES) * FULL_TURN + (random() - 0.5) * 0.5,
    // How far out it drifts from the dial's ring, as a share of the dial radius.
    orbit: 1.35 + random() * 0.55,
    // Its own slow wander phase, so no two motes move alike.
    phase: random() * FULL_TURN,
    nest: index,
    settled: false,
    // 0 while drifting, easing to 1 as it glides into its nest.
    glide: 0,
  };
}

/** The puzzle's whole state, fresh for one night. */
export function createPuzzle(random) {
  return {
    screen: SCREEN_DIAL,
    // The dial's angle; the player turns it, never the motes.
    dial: 0,
    motes: Array.from({ length: MOTES }, (_, i) => createMote(random, i)),
    settled: 0,
    // Seconds since the night began; the motes drift on it.
    time: 0,
    // Seconds spent in the breathing cue; the goodnight screen follows it.
    breathTime: 0,
    breathsDone: 0,
  };
}

/** Where a mote floats right now, as an angle around the dial's centre. */
export function moteAngle(mote, time) {
  return mote.home + Math.sin(time * DRIFT_RATE + mote.phase) * 0.35;
}

/** Where a nest sits right now: its home angle plus the dial's turn. */
export function nestAngle(puzzle, nest) {
  return puzzle.dial + (nest / MOTES) * FULL_TURN;
}

/**
 * Advance the night by dt seconds. `turn` is -1, 0 or 1 from the player's
 * keys, scaled by the dial's turn rate by the caller. Returns the motes that
 * settled on this step, so the caller can chime once for each.
 */
export function stepPuzzle(puzzle, dt, turn) {
  const settledNow = [];
  if (puzzle.screen !== SCREEN_DIAL) return settledNow;
  puzzle.time += dt;
  puzzle.dial = (puzzle.dial + turn * dt) % FULL_TURN;

  for (const mote of puzzle.motes) {
    if (mote.settled) {
      if (mote.glide < 1) mote.glide = Math.min(1, mote.glide + dt * 0.8);
      continue;
    }
    const gap = angleGap(nestAngle(puzzle, mote.nest), moteAngle(mote, puzzle.time));
    if (gap <= SETTLE_ARC) {
      mote.settled = true;
      mote.glide = 0;
      puzzle.settled += 1;
      settledNow.push(mote);
    }
  }

  if (puzzle.settled >= MOTES) {
    puzzle.screen = SCREEN_BREATH;
    puzzle.breathTime = 0;
    puzzle.breathsDone = 0;
  }
  return settledNow;
}

/** Advance the breathing cue by dt seconds; returns true when the night ends. */
export function stepBreath(puzzle, dt, breathSeconds) {
  puzzle.breathTime += dt;
  puzzle.breathsDone = Math.floor(puzzle.breathTime / breathSeconds);
  if (puzzle.breathsDone >= BREATHS) {
    puzzle.screen = SCREEN_NIGHT;
    return true;
  }
  return false;
}

/** Start a fresh night, keeping the same sky. */
export function resetPuzzle(puzzle, random) {
  const fresh = createPuzzle(random);
  puzzle.screen = fresh.screen;
  puzzle.dial = fresh.dial;
  puzzle.motes = fresh.motes;
  puzzle.settled = fresh.settled;
  puzzle.time = fresh.time;
  puzzle.breathTime = fresh.breathTime;
  puzzle.breathsDone = fresh.breathsDone;
}
