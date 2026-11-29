// A small seeded random source, so a screenshot seed replays the same sky:
// the same motes in the same places, the same stars, night after night.

/** Mulberry32: a tiny deterministic generator with a 32-bit seed. */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A value in [min, max) from the generator. */
export function range(random, min, max) {
  return min + random() * (max - min);
}

/** Pick one item from an array with the generator. */
export function pick(random, items) {
  return items[Math.floor(random() * items.length)];
}
