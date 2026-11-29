// The dimming and the quieting: how the night deepens as the motes settle.
//
// Both move in the same small steps, one per settled mote, so the scene never
// jumps: the sky loses a little light, the stars thin out a little, and the hum
// drops a little, until the dial is full and the night is at its dimmest and
// quietest for the breathing cue.

import { BRIGHT_START, DIM_PER_MOTE, HUM_START, MOTES, QUIET_PER_MOTE } from './config.js';

/** How bright the scene is, 1 at dusk down toward the deep-night floor. */
export function brightness(settled) {
  const dimmed = BRIGHT_START - settled * DIM_PER_MOTE;
  return Math.max(0.3, dimmed);
}

/** How loud the hum is, 1 at dusk down toward the deep-night floor. */
export function humLevel(settled) {
  const quieted = HUM_START - settled * QUIET_PER_MOTE;
  return Math.max(0.08, quieted);
}

/** How many of the sky's stars still show at this dimming (a share, 0 to 1). */
export function starShare(settled) {
  return 1 - (settled / MOTES) * 0.55;
}

/** Blend two rgb colours by t (0 is `from`, 1 is `to`) for the dimming sky. */
export function blend(from, to, t) {
  return from.map((v, i) => Math.round(v + (to[i] - v) * t));
}

/** The night's end colour: the sky the brightness fades toward as motes settle. */
export const NIGHT_TOP = [16, 20, 44];
export const NIGHT_BOTTOM = [42, 38, 66];
