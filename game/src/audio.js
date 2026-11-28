// All sound is synthesised with WebAudio: no audio files, nothing to load.
// Short oscillator bleeps shaped per event — a gobble is three falling chirps,
// a corn cob dings, a stumble thuds, and freedom gets a little rising fanfare.

export function createAudio() {
  let context = null;

  /** The context is created lazily on the first user gesture, as browsers require. */
  function ensure() {
    if (context === null) {
      const Ctor = window.AudioContext ?? window.webkitAudioContext;
      if (Ctor === undefined) return null;
      context = new Ctor();
    }
    if (context.state === 'suspended') void context.resume();
    return context;
  }

  /** One shaped tone: frequency glides from `from` to `to` over `seconds`. */
  function tone(from, to, seconds, type, volume, delay = 0) {
    const ctx = ensure();
    if (ctx === null) return;
    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  return {
    unlock() {
      ensure();
    },
    jump() {
      tone(420, 760, 0.14, 'square', 0.08);
    },
    flap() {
      tone(560, 980, 0.12, 'square', 0.07);
      tone(700, 1100, 0.1, 'triangle', 0.06, 0.05);
    },
    gobble() {
      for (let i = 0; i < 3; i += 1) tone(880 - i * 90, 320, 0.09, 'sawtooth', 0.06, i * 0.1);
    },
    corn() {
      tone(1180, 1180, 0.07, 'sine', 0.12);
      tone(1560, 1560, 0.12, 'sine', 0.12, 0.06);
    },
    nearMiss() {
      tone(300, 900, 0.08, 'triangle', 0.05);
    },
    hit() {
      tone(220, 60, 0.25, 'sawtooth', 0.16);
      tone(140, 50, 0.3, 'square', 0.1, 0.03);
    },
    caught() {
      tone(392, 392, 0.18, 'triangle', 0.12);
      tone(330, 330, 0.18, 'triangle', 0.12, 0.16);
      tone(262, 196, 0.4, 'triangle', 0.12, 0.32);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((note, i) => tone(note, note, 0.16, 'triangle', 0.12, i * 0.11));
      tone(1319, 1319, 0.34, 'sine', 0.1, notes.length * 0.11);
    },
  };
}
