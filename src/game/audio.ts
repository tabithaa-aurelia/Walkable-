import type { TactileVoiceCategory } from './types';

class SoundEngine {
  private ctx: AudioContext | null = null;
  public muted = false;
  public voiceGuidanceEnabled = true;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private connectWithPan(ctx: AudioContext, source: AudioNode, pan = 0): void {
    const clampedPan = Math.max(-1, Math.min(1, pan));
    if (Math.abs(clampedPan) > 0.02 && typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner();
      panner.pan.setValueAtTime(clampedPan, ctx.currentTime);
      source.connect(panner);
      panner.connect(ctx.destination);
    } else {
      source.connect(ctx.destination);
    }
  }

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    delay = 0,
    pan = 0
  ): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainLevel, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    this.connectWithPan(ctx, gain, pan);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public setVoiceGuidanceEnabled(enabled: boolean): void {
    this.voiceGuidanceEnabled = enabled;
    if (!enabled) {
      this.stopSpeech();
    }
  }

  public speakIndonesian(text: string, cancelPrevious = true): void {
    if (this.muted || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    try {
      if (cancelPrevious) {
        window.speechSynthesis.cancel();
      }
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'id-ID';
      const voices = window.speechSynthesis.getVoices();
      const idVoice = voices.find((v) => v.lang.toLowerCase().startsWith('id'));
      if (idVoice) utter.voice = idVoice;
      utter.rate = 1.02;
      utter.pitch = 1.0;
      utter.volume = 0.88;
      window.speechSynthesis.speak(utter);
    } catch {
      // Ignore speechSynthesis failures in headless environments
    }
  }

  public stopSpeech(): void {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore
      }
    }
  }

  public playBollardBeep(): void {
    this.playTone(980, 0.14, 'square', 0.065, 0);
    this.playTone(1320, 0.14, 'square', 0.065, 0.17);
    this.playTone(980, 0.18, 'square', 0.065, 0.34);
  }

  public playCctvAlert(): void {
    this.playTone(1120, 0.1, 'sawtooth', 0.055, 0);
    this.playTone(880, 0.14, 'sawtooth', 0.055, 0.12);
    this.playTone(1120, 0.12, 'sawtooth', 0.055, 0.28);
  }

  public playEEnforcementAnnouncement(): void {
    // Urgent e-enforcement warning siren + Indonesian voice alert
    this.playTone(960, 0.12, 'sawtooth', 0.06, 0);
    this.playTone(1280, 0.12, 'sawtooth', 0.06, 0.14);
    this.playTone(960, 0.12, 'sawtooth', 0.06, 0.28);
    this.playTone(1280, 0.15, 'sawtooth', 0.06, 0.42);
    this.speakIndonesian(
      'Peringatan! Dilarang membuang sampah sembarangan, denda otomatis telah dicatat!'
    );
  }

  public playPelicanTrigger(): void {
    this.playTone(660, 0.12, 'triangle', 0.08, 0);
    this.playTone(880, 0.16, 'triangle', 0.08, 0.11);
  }

  public playPelicanCrossTick(pan = 0): void {
    this.playTone(1480, 0.06, 'sine', 0.055, 0, pan);
    this.playTone(1760, 0.05, 'sine', 0.045, 0.07, pan);
  }

  public playRvmDeposit(): void {
    this.playTone(523.25, 0.12, 'triangle', 0.09, 0);
    this.playTone(659.25, 0.12, 'triangle', 0.09, 0.09);
    this.playTone(783.99, 0.22, 'triangle', 0.1, 0.18);
  }

  public playTicketChime(speakText?: string): void {
    this.playTone(587.33, 0.14, 'sine', 0.09, 0);
    this.playTone(880, 0.25, 'sine', 0.09, 0.12);
    if (speakText) {
      this.speakIndonesian(speakText);
    }
  }

  public playHelpCenterChime(speakText?: string): void {
    this.playTone(523.25, 0.12, 'sine', 0.08, 0);
    this.playTone(659.25, 0.12, 'sine', 0.08, 0.1);
    this.playTone(783.99, 0.18, 'sine', 0.08, 0.2);
    if (speakText) {
      this.speakIndonesian(speakText);
    }
  }

  public playBusDoorChime(): void {
    this.playTone(659.25, 0.16, 'sine', 0.08, 0);
    this.playTone(523.25, 0.24, 'sine', 0.08, 0.16);
  }

  public playOfficerGreeting(speakText?: string): void {
    this.playTone(440, 0.1, 'sine', 0.06, 0);
    this.playTone(554.37, 0.14, 'sine', 0.06, 0.09);
    if (speakText) {
      this.speakIndonesian(speakText);
    }
  }

  public playTactileGuidanceChime(isJunction = false): void {
    this.playTone(783.99, 0.09, 'sine', 0.04, 0);
    this.playTone(1046.5, 0.14, 'sine', 0.045, 0.08);
    if (isJunction) {
      this.playTone(1318.51, 0.13, 'sine', 0.035, 0.16);
    }
  }

  public playTactileDirectionCue(
    text: string,
    category: TactileVoiceCategory,
    urgent = false
  ): void {
    if (!this.voiceGuidanceEnabled || this.muted) return;

    if (category === 'crosswalk') {
      this.playTone(880, 0.09, 'triangle', 0.055, 0);
      this.playTone(1174.66, 0.09, 'triangle', 0.055, 0.09);
      this.playTone(1318.51, 0.14, 'sine', 0.05, 0.18);
    } else if (category === 'turn') {
      this.playTone(659.25, 0.08, 'sine', 0.045, 0);
      this.playTone(880, 0.12, 'sine', 0.045, 0.08);
    } else if (category === 'facility') {
      this.playTone(523.25, 0.09, 'sine', 0.045, 0);
      this.playTone(659.25, 0.09, 'sine', 0.045, 0.08);
      this.playTone(783.99, 0.14, 'sine', 0.045, 0.16);
    } else if (category === 'off_path') {
      this.playTactileVibrationAlert();
    } else {
      this.playTactileGuidanceChime(false);
    }

    this.speakIndonesian(text, urgent || true);
  }

  public playCaneTap(surface: 'tactile' | 'sidewalk' | 'road', pan = 0): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Short filtered noise impulse for realistic cane tip contact
    const bufLen = Math.floor(ctx.sampleRate * 0.035);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufLen * 0.25));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = surface === 'road' ? 'lowpass' : 'bandpass';
    filter.frequency.setValueAtTime(
      surface === 'tactile' ? 2800 : surface === 'sidewalk' ? 1400 : 520,
      now
    );
    filter.Q.setValueAtTime(surface === 'tactile' ? 2.6 : 1.4, now);

    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(surface === 'tactile' ? 0.11 : 0.065, now);
    nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.035);
    noise.connect(filter);
    filter.connect(nGain);
    this.connectWithPan(ctx, nGain, pan);
    noise.start(now);

    if (surface === 'tactile') {
      // Ribbed double-click ping distinct to yellow tactile guiding tiles
      this.playTone(2150, 0.035, 'triangle', 0.055, 0, pan);
      this.playTone(3150, 0.03, 'sine', 0.04, 0.032, pan);
    } else if (surface === 'sidewalk') {
      this.playTone(1180, 0.035, 'triangle', 0.038, 0, pan);
    } else {
      this.playTone(420, 0.05, 'sine', 0.048, 0, pan);
    }
  }

  public playTactileVibrationAlert(pan = 0): void {
    // Crisp haptic vibration double-buzz + optional device vibrate
    this.playTone(118, 0.09, 'sawtooth', 0.075, 0, pan);
    this.playTone(176, 0.09, 'triangle', 0.06, 0, pan);
    this.playTone(118, 0.11, 'sawtooth', 0.075, 0.11, pan);
    this.playTone(165, 0.11, 'triangle', 0.06, 0.11, pan);
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate([75, 45, 85]);
      } catch {
        // Ignore vibrate failures
      }
    }
  }

  public playTrafficHum(pan = 0, closeness = 0.5): void {
    const level = Math.max(0.012, Math.min(0.052, 0.014 + closeness * 0.038));
    this.playTone(95 + closeness * 45, 0.34, 'triangle', level, 0, pan);
    this.playTone(145 + closeness * 60, 0.28, 'sine', level * 0.65, 0.04, pan);
  }

  public playBusArrivalBeacon(pan = 0, closeness = 0.6): void {
    const level = Math.max(0.025, Math.min(0.075, 0.03 + closeness * 0.045));
    this.playTone(587.33, 0.12, 'sine', level, 0, pan);
    this.playTone(783.99, 0.18, 'sine', level, 0.11, pan);
  }

  public playHazardAlert(): void {
    this.playTone(220, 0.22, 'sawtooth', 0.05, 0);
  }
}

export const soundEngine = new SoundEngine();
