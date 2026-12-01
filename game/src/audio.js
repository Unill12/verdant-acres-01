// Procedural sound only: short WebAudio blips, no audio files and no network.
// The context is created on the first user gesture, so it never blocks the load.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context === null) {
      try {
        const Ctor = window.AudioContext || window.webkitAudioContext;
        context = new Ctor();
      } catch {
        context = null;
      }
    }
    if (context && context.state === 'suspended') context.resume();
    return context;
  }

  function tone(freq, start, dur, type, gain) {
    const ctx = ensure();
    if (!ctx || muted) return;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ctx.currentTime + start);
    amp.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    amp.gain.exponentialRampToValueAtTime(gain, ctx.currentTime + start + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(ctx.currentTime + start);
    osc.stop(ctx.currentTime + start + dur + 0.05);
  }

  return {
    unlock() {
      ensure();
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    get muted() {
      return muted;
    },
    plant() {
      tone(220, 0, 0.12, 'sine', 0.18);
      tone(330, 0.06, 0.14, 'sine', 0.14);
    },
    water() {
      tone(880, 0, 0.1, 'sine', 0.08);
      tone(660, 0.07, 0.12, 'sine', 0.08);
      tone(520, 0.14, 0.16, 'sine', 0.08);
    },
    harvest() {
      tone(523, 0, 0.12, 'triangle', 0.18);
      tone(659, 0.08, 0.12, 'triangle', 0.18);
      tone(784, 0.16, 0.2, 'triangle', 0.18);
    },
    buy() {
      tone(1046, 0, 0.08, 'square', 0.06);
      tone(1318, 0.06, 0.12, 'square', 0.06);
    },
    day() {
      tone(392, 0, 0.16, 'sine', 0.15);
      tone(523, 0.12, 0.2, 'sine', 0.15);
      tone(659, 0.24, 0.26, 'sine', 0.12);
    },
    error() {
      tone(160, 0, 0.16, 'sawtooth', 0.08);
    },
  };
}
