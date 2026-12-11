/**
 * Dual Music Engine:
 * 1. Tries playing user's custom MP3 (assets/audio/song.mp3) if present.
 * 2. Falls back cleanly to a warm polyphonic Web Audio birthday music-box & pad synthesizer.
 */
window.BirthdayMusic = (() => {
  let ctx = null;
  let masterGain = null;
  let muted = false;
  let playing = false;
  let usingCustom = false;
  let loopTimer = null;
  let stepIndex = 0;

  // Notes in Hz (F Major warm birthday arrangement)
  const N = {
    C4: 261.63, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392.00,
    A4: 440.00, Bb4: 466.16, C5: 523.25, D5: 587.33, E5: 659.25,
    F5: 698.46, G5: 783.99, A5: 880.00,
    F3: 174.61, C3: 130.81, Bb3: 233.08, G3: 196.00
  };

  // [melodyNote, durationBeats, bassChordRootOrNull]
  const SCORE = [
    // "Happy birthday to you"
    [N.C4, 0.75, N.F3], [N.C4, 0.25, null], [N.D4, 1.0, null], [N.C4, 1.0, null], [N.F4, 1.0, null], [N.E4, 2.0, N.C3],
    // "Happy birthday to you"
    [N.C4, 0.75, N.C3], [N.C4, 0.25, null], [N.D4, 1.0, null], [N.C4, 1.0, null], [N.G4, 1.0, null], [N.F4, 2.0, N.F3],
    // "Happy birthday dear Didi"
    [N.C4, 0.75, N.F3], [N.C4, 0.25, null], [N.C5, 1.0, null], [N.A4, 1.0, null], [N.F4, 1.0, N.Bb3], [N.E4, 1.0, null], [N.D4, 1.5, N.G3],
    // "Happy birthday to you"
    [N.Bb4, 0.75, N.Bb3], [N.Bb4, 0.25, null], [N.A4, 1.0, null], [N.F4, 1.0, N.C3], [N.G4, 1.0, null], [N.F4, 2.2, N.F3],
    // Gentle dreamy harp interlude before looping
    [N.A4, 0.5, N.F3], [N.C5, 0.5, null], [N.F5, 1.0, null], [N.E5, 0.5, N.C3], [N.C5, 0.5, null], [N.G4, 1.0, null],
    [N.D5, 0.5, N.Bb3], [N.Bb4, 0.5, null], [N.F4, 1.0, null], [N.A4, 1.0, N.C3], [N.F4, 1.5, N.F3]
  ];

  const BEAT_MS = 480;

  function ensureContext() {
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.7;
      masterGain.connect(ctx.destination);
    }
    if (ctx.state === "suspended") {
      ctx.resume();
    }
  }

  function playBell(freq, durationSec) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const oscOver = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, now);

    // Subtle harmonic shimmer an octave up
    oscOver.type = "sine";
    oscOver.frequency.setValueAtTime(freq * 2, now);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.14, now);
    overGain.gain.exponentialRampToValueAtTime(0.001, now + Math.min(0.6, durationSec));

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.22, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 0.45);

    osc.connect(gain);
    oscOver.connect(overGain);
    overGain.connect(gain);
    gain.connect(masterGain);

    osc.start(now);
    oscOver.start(now);
    osc.stop(now + durationSec + 0.5);
    oscOver.stop(now + durationSec + 0.5);
  }

  function playWarmPad(rootFreq, durationSec) {
    if (!ctx || !masterGain) return;
    const now = ctx.currentTime;
    const freqs = [rootFreq, rootFreq * 1.5, rootFreq * 2];

    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const filter = ctx.createBiquadFilter();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(f, now);

      filter.type = "lowpass";
      filter.frequency.setValueAtTime(750, now);

      const peak = idx === 0 ? 0.08 : 0.045;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.25);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + durationSec + 0.6);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      osc.start(now);
      osc.stop(now + durationSec + 0.65);
    });
  }

  function scheduleNext() {
    if (!playing || usingCustom) return;
    const [freq, beats, padRoot] = SCORE[stepIndex];
    const durMs = beats * BEAT_MS;
    const durSec = durMs / 1000;

    if (!muted) {
      playBell(freq, durSec * 1.15);
      if (padRoot) {
        playWarmPad(padRoot, durSec * 2.2);
      }
    }

    stepIndex = (stepIndex + 1) % SCORE.length;
    loopTimer = setTimeout(scheduleNext, durMs);
  }

  function startSynth() {
    usingCustom = false;
    ensureContext();
    playing = true;
    clearTimeout(loopTimer);
    scheduleNext();
  }

  function start(customPath) {
    if (playing) return;
    const audioEl = document.getElementById("custom-audio");

    if (customPath && audioEl) {
      audioEl.src = customPath;
      audioEl.volume = muted ? 0 : 0.75;

      const fallback = () => {
        audioEl.removeEventListener("error", fallback);
        if (!usingCustom) startSynth();
      };

      audioEl.addEventListener("error", fallback, { once: true });
      const playPromise = audioEl.play();
      if (playPromise && typeof playPromise.then === "function") {
        playPromise
          .then(() => {
            usingCustom = true;
            playing = true;
          })
          .catch(() => {
            fallback();
          });
      } else {
        usingCustom = true;
        playing = true;
      }
    } else {
      startSynth();
    }
  }

  function toggleMute() {
    muted = !muted;
    const audioEl = document.getElementById("custom-audio");
    if (usingCustom && audioEl) {
      audioEl.muted = muted;
    }
    if (masterGain && ctx) {
      masterGain.gain.setTargetAtTime(muted ? 0 : 0.7, ctx.currentTime, 0.08);
    }
    return muted;
  }

  function setPaused(paused) {
    const audioEl = document.getElementById("custom-audio");
    if (usingCustom && audioEl) {
      if (paused) audioEl.pause();
      else audioEl.play().catch(() => {});
      return;
    }
    if (paused) {
      playing = false;
      clearTimeout(loopTimer);
    } else if (!playing) {
      playing = true;
      ensureContext();
      scheduleNext();
    }
  }

  return {
    start,
    toggleMute,
    setPaused,
    isMuted: () => muted
  };
})();
