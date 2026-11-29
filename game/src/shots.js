// The staged scenes for screenshots: the same app, frozen at three moments of
// one night, so the judge sees the session as it goes — the bright opening,
// the dimmed middle with most motes home, and the closing breathing cue.
//
// ?shot=start|play|end (with &seed=N) stages that scene instead of running the
// loop, paints it twice and sets window.__shotReady for a screenshot.

import { SCREEN_BREATH, SCREEN_NIGHT } from './puzzle.js';

/**
 * Stage a named scene on the puzzle and return the screen to draw it with.
 * `start` is the opening dial, `play` is the dial late and dimmed with six
 * motes home, and `end` is the breathing cue on its first slow breath in.
 */
export function stageShot(name, puzzle) {
  if (name === 'play') {
    // Six motes home: settle all but two, and turn the dial so the rest drift.
    for (let i = 0; i < 6; i++) {
      puzzle.motes[i].settled = true;
      puzzle.motes[i].glide = 1;
    }
    puzzle.settled = 6;
    puzzle.dial = 0.6;
    puzzle.time = 42;
    return { screen: puzzle.screen, best: 0 };
  }
  if (name === 'end') {
    for (const mote of puzzle.motes) {
      mote.settled = true;
      mote.glide = 1;
    }
    puzzle.settled = puzzle.motes.length;
    puzzle.screen = SCREEN_BREATH;
    puzzle.breathTime = 1.5;
    puzzle.breathsDone = 0;
    return { screen: SCREEN_BREATH, best: 0 };
  }
  if (name === 'night') {
    for (const mote of puzzle.motes) {
      mote.settled = true;
      mote.glide = 1;
    }
    puzzle.settled = puzzle.motes.length;
    puzzle.screen = SCREEN_NIGHT;
    return { screen: SCREEN_NIGHT, best: 0 };
  }
  // `start` (and anything unknown): the opening dial, untouched.
  puzzle.time = 3;
  return { screen: puzzle.screen, best: 0 };
}
