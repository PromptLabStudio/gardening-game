// Mossbrook Garden — sound: tiny WebAudio synth blips for actions.
// No audio files: every cue is generated, so the game stays plain static files.
// A muted first run (no gesture yet) is normal; browsers unlock audio on click.

/** Lazily-created AudioContext and the last action time, to throttle blips. */
let audioCtx = null;
let lastPlay = 0;

/** Frequencies per action kind: a small musical vocabulary. */
const CUES = {
  water: 520,
  plant: 392,
  harvest: 660,
  sell: 784,
  'end-day': 330,
  refill: 440,
  'pick-seed': 294,
  'pick-tool': 349,
};

/**
 * Attach sound to the world. Returns { play(kind) } that blips per action.
 */
export function attachSound() {
  return {
    play(kind) {
      const freq = CUES[kind];
      if (!freq) return;
      const now = Date.now();
      if (now - lastPlay < 40) return; // throttle rapid same-frame blips
      lastPlay = now;
      try {
        blip(freq);
      } catch {
        // Audio may be blocked before a gesture; playing silently is fine.
      }
    },
  };
}

function blip(freq) {
  if (!audioCtx) {
    const Ctx = window.AudioContext ?? window.webkitAudioContext;
    if (!Ctx) return;
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  osc.type = 'triangle';
  osc.frequency.value = freq;
  const t = audioCtx.currentTime;
  gain.gain.setValueAtTime(0.08, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  osc.connect(gain).connect(audioCtx.destination);
  osc.start(t);
  osc.stop(t + 0.2);
}
