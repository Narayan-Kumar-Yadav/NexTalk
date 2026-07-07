/**
 * Synthesizes ringtones and calling audio alerts dynamically using the browser's Web Audio API.
 * Keeps NexTalk 100% self-contained without requiring HTTP requests or asset chimes.
 */

export function playIncomingRing() {
  if (typeof window === "undefined") return () => {};
  let audioCtx: AudioContext | null = null;
  let interval: any = null;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  } catch (e) {
    return () => {};
  }

  const playSequence = () => {
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;

    // Premium melodic three-tone sequence
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5 -> E5 -> G5 -> C6
    notes.forEach((freq, index) => {
      if (!audioCtx) return;
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + index * 0.12);

      gain.gain.setValueAtTime(0, now + index * 0.12);
      gain.gain.linearRampToValueAtTime(0.08, now + index * 0.12 + 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.12 + 0.35);

      osc.connect(gain);
      gain.connect(audioCtx.destination);

      osc.start(now + index * 0.12);
      osc.stop(now + index * 0.12 + 0.4);
    });
  };

  playSequence();
  interval = setInterval(playSequence, 1600);

  return () => {
    clearInterval(interval);
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  };
}

export function playOutgoingRing() {
  if (typeof window === "undefined") return () => {};
  let audioCtx: AudioContext | null = null;
  let interval: any = null;

  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    audioCtx = new AudioContextClass();
  } catch (e) {
    return () => {};
  }

  const playRing = () => {
    if (!audioCtx) return;
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    const now = audioCtx.currentTime;

    // Outgoing phone rings have dual frequencies of 440Hz and 480Hz
    const osc1 = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc1.frequency.setValueAtTime(440, now);
    osc2.frequency.setValueAtTime(480, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.05);
    gain.gain.setValueAtTime(0.06, now + 1.0);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.3);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(audioCtx.destination);

    osc1.start(now);
    osc2.start(now);

    osc1.stop(now + 1.4);
    osc2.stop(now + 1.4);
  };

  playRing();
  interval = setInterval(playRing, 3000);

  return () => {
    clearInterval(interval);
    if (audioCtx) {
      audioCtx.close().catch(() => {});
    }
  };
}
