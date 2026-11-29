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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainLevel = 0.08,
    delay = 0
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
    gain.connect(ctx.destination);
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

  public playPelicanCrossTick(): void {
    this.playTone(1480, 0.06, 'sine', 0.045, 0);
    this.playTone(1760, 0.05, 'sine', 0.035, 0.07);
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
      this.playTone(440, 0.11, 'triangle', 0.05, 0);
      this.playTone(349.23, 0.15, 'triangle', 0.05, 0.11);
    } else {
      this.playTactileGuidanceChime(false);
    }

    this.speakIndonesian(text, urgent || true);
  }

  public playHazardAlert(): void {
    this.playTone(220, 0.22, 'sawtooth', 0.05, 0);
  }
}

export const soundEngine = new SoundEngine();
