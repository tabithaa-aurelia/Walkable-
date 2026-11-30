import { AudioLines, EyeOff, Navigation } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { HudSnapshot } from '../game/types';

interface TunanetraVisionOverlayProps {
  hud: HudSnapshot;
}

export function TunanetraVisionOverlay({ hud }: TunanetraVisionOverlayProps) {
  const [pulseActive, setPulseActive] = useState(false);
  const pulseSeq = hud.tunanetraStatus?.audioPulseSeq ?? 0;

  useEffect(() => {
    if (pulseSeq <= 0) return;
    setPulseActive(true);
    const id = window.setTimeout(() => setPulseActive(false), 260);
    return () => window.clearTimeout(id);
  }, [pulseSeq]);

  if (hud.role !== 'tunanetra' || hud.visionMode === 'normal') {
    return null;
  }

  if (hud.visionMode === 'low_vision') {
    return (
      <div
        data-testid="low-vision-overlay"
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[5]"
      >
        {/* Heavy peripheral blur simulating loss of peripheral field & hazy acuity */}
        <div
          className="absolute inset-0"
          style={{
            backdropFilter: 'blur(11px)',
            WebkitBackdropFilter: 'blur(11px)',
            maskImage:
              'radial-gradient(ellipse 46% 42% at 50% 54%, transparent 18%, rgba(0, 0, 0, 0.55) 42%, black 70%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 46% 42% at 50% 54%, transparent 18%, rgba(0, 0, 0, 0.55) 42%, black 70%)',
          }}
        />
        {/* Slight misty low-contrast veil + heavy dark tunnel vignette */}
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 52% 48% at 50% 54%, rgba(190, 210, 235, 0.05) 0%, rgba(8, 12, 22, 0.24) 28%, rgba(3, 6, 14, 0.84) 55%, rgba(1, 2, 6, 0.97) 78%, rgba(0, 0, 0, 0.995) 100%)',
          }}
        />
      </div>
    );
  }

  // Mode 2: Total Blindness (100% Buta Total - Full Audio Navigation)
  const status = hud.tunanetraStatus;
  const isOffPath = Boolean(status && !status.onTactile && !status.onRoad && status.offPathDirection);
  const ringTone = status?.onRoad
    ? 'border-rose-500/70'
    : isOffPath
      ? 'border-rose-400/65'
      : status?.onTactile
        ? 'border-amber-400/75'
        : 'border-sky-400/50';

  const statusHeadline = status?.onRoad
    ? 'Area Jalan Raya — Waspada Lalu Lintas'
    : status?.onTactile
      ? 'Di Atas Jalur Pemandu Kuning'
      : isOffPath
        ? status?.offPathDirection === 'kiri'
          ? 'Keluar Jalur Pemandu · Geser ke Kiri (A)'
          : status?.offPathDirection === 'kanan'
            ? 'Keluar Jalur Pemandu · Geser ke Kanan (D)'
            : 'Keluar Jalur Pemandu · Cari Ubin Kuning'
        : 'Trotoar Reguler · Ikuti Suara Tongkat';

  return (
    <div
      data-testid="total-blindness-overlay"
      role="region"
      aria-label="Simulasi Tunanetra Buta Total Berbasis Audio"
      className="pointer-events-none fixed inset-0 z-[5] flex items-center justify-center bg-black"
    >
      <div className="flex flex-col items-center gap-5 px-6 text-center">
        {/* Reactive Audio-Wave Visualizer Ring */}
        <div className="relative flex h-52 w-52 items-center justify-center">
          <div
            className={`absolute inset-0 rounded-full border transition-all duration-300 ${ringTone} ${
              pulseActive ? 'scale-110 opacity-90' : 'scale-100 opacity-35'
            }`}
          />
          <div
            className={`absolute inset-5 rounded-full border border-dashed transition-all duration-300 ${ringTone} ${
              pulseActive ? 'scale-105 opacity-80' : 'scale-95 opacity-45'
            }`}
          />
          <div
            className={`absolute inset-11 rounded-full border transition-all duration-200 ${ringTone} ${
              pulseActive ? 'scale-105 bg-amber-400/10 opacity-95' : 'scale-100 bg-slate-900/40 opacity-60'
            }`}
          />

          <div className="relative flex h-24 w-24 flex-col items-center justify-center rounded-full border border-slate-700/80 bg-slate-950/95 shadow-2xl">
            {status?.onTactile ? (
              <Navigation
                className={`h-7 w-7 transition-transform duration-150 ${
                  pulseActive ? 'scale-110 text-amber-300' : 'text-amber-400'
                }`}
              />
            ) : (
              <AudioLines
                className={`h-7 w-7 transition-transform duration-150 ${
                  pulseActive
                    ? 'scale-110 text-sky-300'
                    : isOffPath || status?.onRoad
                      ? 'text-rose-400'
                      : 'text-slate-300'
                }`}
              />
            )}
            <span className="mt-1 flex items-center gap-1 text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              <EyeOff className="h-3 w-3" />
              POV
            </span>
          </div>
        </div>

        {/* Minimal Accessibility Indicator */}
        <div className="max-w-md space-y-1.5">
          <div className="font-display text-sm font-bold tracking-wide text-slate-200">
            Mode Buta Total · 100% Navigasi Audio
          </div>
          <div
            className={`font-display text-sm font-semibold ${
              status?.onRoad || isOffPath
                ? 'text-rose-300'
                : status?.onTactile
                  ? 'text-amber-300'
                  : 'text-sky-300'
            }`}
          >
            {statusHeadline}
          </div>
          {status?.lastAudioLabel && (
            <div className="text-xs text-slate-400">
              Sinyal Audio: <span className="text-slate-200">{status.lastAudioLabel}</span>
            </div>
          )}
          <div className="pt-2 text-[11px] text-slate-500">
            WASD Gerak/Geser · Panah Kiri/Kanan Putar Arah · E Interaksi · C Ganti Mode · Esc Kamera Normal
          </div>
        </div>
      </div>
    </div>
  );
}
