// All sound is synthesised with WebAudio: no audio files, no network.
// A soft thruster hum, a scan ping, a discovery chime, a dock clunk and a
// low-fuel alarm. The context is created on the first user gesture.

export function createAudio() {
  const audio = {
    context: null,
    master: null,
    humOsc: null,
    humGain: null,
    muted: false,
  };

  function ensure() {
    if (audio.context) {
      if (audio.context.state === 'suspended') audio.context.resume();
      return true;
    }
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return false;
      audio.context = new Ctx();
      audio.master = audio.context.createGain();
      audio.master.gain.value = 0.35;
      audio.master.connect(audio.context.destination);
      // The thruster hum: a low sawtooth through a low-pass, gain by thrust.
      audio.humOsc = audio.context.createOscillator();
      audio.humOsc.type = 'sawtooth';
      audio.humOsc.frequency.value = 52;
      const filter = audio.context.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 220;
      audio.humGain = audio.context.createGain();
      audio.humGain.gain.value = 0;
      audio.humOsc.connect(filter);
      filter.connect(audio.humGain);
      audio.humGain.connect(audio.master);
      audio.humOsc.start();
      return true;
    } catch {
      return false;
    }
  }

  function blip(freq, at, dur, type, vol) {
    const osc = audio.context.createOscillator();
    const gain = audio.context.createGain();
    osc.type = type || 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, audio.context.currentTime + at);
    gain.gain.linearRampToValueAtTime(vol || 0.25, audio.context.currentTime + at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.context.currentTime + at + dur);
    osc.connect(gain);
    gain.connect(audio.master);
    osc.start(audio.context.currentTime + at);
    osc.stop(audio.context.currentTime + at + dur + 0.05);
  }

  return {
    unlock() { ensure(); },
    setThrust(on) {
      if (!ensure() || !audio.humGain) return;
      const target = on && !audio.muted ? 0.12 : 0;
      audio.humGain.gain.setTargetAtTime(target, audio.context.currentTime, 0.08);
    },
    scan() {
      if (!ensure()) return;
      blip(880, 0, 0.5, 'sine', 0.22);
      blip(1318, 0.12, 0.6, 'sine', 0.16);
    },
    discovery() {
      if (!ensure()) return;
      blip(523, 0, 0.4, 'triangle', 0.28);
      blip(659, 0.1, 0.4, 'triangle', 0.28);
      blip(784, 0.2, 0.7, 'triangle', 0.3);
    },
    dock() {
      if (!ensure()) return;
      blip(196, 0, 0.25, 'square', 0.14);
      blip(147, 0.08, 0.35, 'square', 0.12);
    },
    alarm() {
      if (!ensure()) return;
      blip(440, 0, 0.18, 'square', 0.12);
      blip(440, 0.22, 0.18, 'square', 0.12);
    },
    win() {
      if (!ensure()) return;
      [523, 659, 784, 1046].forEach((f, i) => blip(f, i * 0.14, 0.6, 'triangle', 0.26));
    },
    toggleMute() {
      audio.muted = !audio.muted;
      if (audio.master) audio.master.gain.value = audio.muted ? 0 : 0.35;
      return audio.muted;
    },
  };
}
