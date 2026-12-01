class AudioEngine {
  constructor() {
    this.ctx = null;
  }

  ensureContext() {
    if (!this.ctx && typeof window !== "undefined") {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  playTone(audioMode, freq, duration = 0.09, type = "sine", volume = 0.18, delay = 0) {
    if (audioMode === "mute") return;
    const ctx = this.ensureContext();
    if (!ctx) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);

    gain.gain.setValueAtTime(0.001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, start + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(start);
    osc.stop(start + duration + 0.02);
  }

  playRepChime(audioMode) {
    this.playTone(audioMode, 880, 0.07, "triangle", 0.2);
    this.playTone(audioMode, 1320, 0.09, "sine", 0.15, 0.045);
  }

  playTick(audioMode) {
    this.playTone(audioMode, 620, 0.06, "sine", 0.14);
  }

  playGoChime(audioMode) {
    this.playTone(audioMode, 587.33, 0.09, "triangle", 0.2, 0);
    this.playTone(audioMode, 880, 0.16, "triangle", 0.24, 0.09);
  }

  playRestChime(audioMode) {
    this.playTone(audioMode, 660, 0.1, "sine", 0.18, 0);
    this.playTone(audioMode, 523.25, 0.16, "sine", 0.18, 0.1);
  }

  playCompleteChime(audioMode) {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(audioMode, n, 0.18, "triangle", 0.2, idx * 0.09);
    });
  }

  speak(audioMode, text, interrupt = false) {
    if (audioMode !== "voice_beep") return;
    if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
    try {
      if (interrupt) window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.15;
      utter.pitch = 1.0;
      utter.volume = 0.95;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore TTS errors on restricted devices
    }
  }
}

export const audioEngine = new AudioEngine();
