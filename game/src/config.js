// Lullock's tuning: every number that decides how slow, how dim and how quiet
// the session feels. Nothing here is a score, a timer or a fail state: the dial
// turns gently, the sky dims a little with each mote that settles, and the hum
// quiets with it, until the breathing cue closes the night.

/** How many sleep motes drift in the sky, and how many nests the dial carries. */
export const MOTES = 8;

/** The dial never spins faster than this (radians per second, arrow keys held). */
export const TURN_RATE = 0.35;

/** A mote settles when its nest drifts within this angle of it (radians). */
export const SETTLE_ARC = 0.22;

/** How slowly a mote wanders around the dial on its own (radians per second). */
export const DRIFT_RATE = 0.02;

/** The sky's brightness with nothing settled, and how much each settled mote dims it. */
export const BRIGHT_START = 1;
export const DIM_PER_MOTE = 0.085;

/** The hum's volume with nothing settled, and how much each settled mote quiets it. */
export const HUM_START = 0.5;
export const QUIET_PER_MOTE = 0.055;

/** The breathing cue: seconds for one breath in, the still hold, and one breath out. */
export const BREATH_IN = 4;
export const BREATH_HOLD = 2;
export const BREATH_OUT = 6;

/** How many slow breaths close the session before the goodnight screen. */
export const BREATHS = 3;

/** Canvas size the screenshots are staged at (the app itself fills the window). */
export const SHOT_WIDTH = 1280;
export const SHOT_HEIGHT = 800;

/** The soft dusk palette, from the bright opening to the dim end. */
export const PALETTE = {
  skyTop: [58, 74, 128],
  skyBottom: [148, 122, 158],
  moon: '#f4ead2',
  dial: '#e8dcbb',
  mote: '#ffe9a8',
  nest: '#cfd8ff',
  ink: '#f2ead8',
};
