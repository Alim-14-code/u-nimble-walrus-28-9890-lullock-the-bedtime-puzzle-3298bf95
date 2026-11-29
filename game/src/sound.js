// The sound of the night: a soft low hum that quiets as the sky dims, a gentle
// chime when a mote settles, and a slow breath of air with the breathing cue.
//
// Everything is synthesised with WebAudio, so the app ships no sound files.
// Audio starts only after the player's first gesture (a click or a key), as
// browsers require, and stays very quiet throughout: this is a wind-down, not
// a soundtrack.

import { HUM_START } from './config.js';

/** Create the sound box; call `unlock()` from the first user gesture. */
export function createSound() {
  return {
    context: null,
    humGain: null,
    humOscillators: [],
    muted: false,
    // The hum's current level, 0 to 1; dimming.js sets it as motes settle.
    level: HUM_START,
  };
}

/** Open the audio context and start the hum. Safe to call more than once. */
export function unlockSound(sound) {
  if (sound.context) {
    if (sound.context.state === 'suspended') void sound.context.resume();
    return;
  }
  const AudioContext = window.AudioContext ?? window.webkitAudioContext;
  if (!AudioContext) return;
  const context = new AudioContext();
  sound.context = context;

  const humGain = context.createGain();
  humGain.gain.value = 0;
  humGain.connect(context.destination);
  sound.humGain = humGain;

  // Two detuned low sines through a lowpass: a warm, barely-there bed.
  const filter = context.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 420;
  filter.connect(humGain);
  for (const frequency of [110, 164.81, 220.5]) {
    const oscillator = context.createOscillator();
    oscillator.type = 'sine';
    oscillator.frequency.value = frequency;
    oscillator.connect(filter);
    oscillator.start();
    sound.humOscillators.push(oscillator);
  }
  applyHumLevel(sound);
}

/** Set the hum to the night's current quiet level (0 to 1). */
export function applyHumLevel(sound) {
  sound.level = Math.max(0, Math.min(1, sound.level));
  if (!sound.context || !sound.humGain) return;
  const target = sound.muted ? 0 : sound.level * 0.06;
  sound.humGain.gain.setTargetAtTime(target, sound.context.currentTime, 1.2);
}

/** A soft chime for a mote settling: one high sine, fading slowly away. */
export function chimeSound(sound, settled) {
  if (!sound.context || sound.muted) return;
  const context = sound.context;
  const gain = context.createGain();
  gain.connect(context.destination);
  // Each settled mote chimes a step up the same soft scale.
  const scale = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77, 1046.5];
  const oscillator = context.createOscillator();
  oscillator.type = 'sine';
  oscillator.frequency.value = scale[Math.min(settled - 1, scale.length - 1)];
  oscillator.connect(gain);
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(0.12, now + 0.05);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.4);
  oscillator.start(now);
  oscillator.stop(now + 2.5);
}

/** A slow breath of air for the breathing cue: filtered noise, in and out. */
export function breathSound(sound, phase) {
  if (!sound.context || sound.muted) return;
  const context = sound.context;
  const duration = phase === 'in' ? 4 : 6;
  const buffer = context.createBuffer(1, context.sampleRate * duration, context.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const source = context.createBufferSource();
  source.buffer = buffer;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = 500;
  filter.Q.value = 0.6;
  const gain = context.createGain();
  const now = context.currentTime;
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.linearRampToValueAtTime(0.05, now + duration / 2);
  gain.gain.linearRampToValueAtTime(0.0001, now + duration);
  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start(now);
  source.stop(now + duration);
}

/** Silence everything (M key or the speaker corner); call again to bring it back. */
export function toggleMute(sound) {
  sound.muted = !sound.muted;
  applyHumLevel(sound);
  return sound.muted;
}
