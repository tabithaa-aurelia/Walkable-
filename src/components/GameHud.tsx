import {
  AudioLines,
  Camera,
  Eye,
  EyeOff,
  Pause,
  Recycle,
  ShieldCheck,
  Ticket,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { ROLE_CONFIG } from '../game/simLogic';
import type { HudSnapshot, TimeOfDay, TunanetraVisionMode } from '../game/types';
import { MinimapRadar } from './MinimapRadar';

interface GameHudProps {
  hud: HudSnapshot;
  cameraPreset: 'follow' | 'overview';
  onChangeTime: (t: TimeOfDay) => void;
  onToggleCamera: () => void;
  onToggleVoiceGuidance: () => void;
  onSelectVisionMode: (mode: TunanetraVisionMode) => void;
  onCycleVisionMode: () => void;
  onToggleMute: () => void;
  onPause: () => void;
  onTriggerInteract: () => void;
}

export function GameHud({
  hud,
  cameraPreset,
  onChangeTime,
  onToggleCamera,
  onToggleVoiceGuidance,
  onSelectVisionMode,
  onCycleVisionMode,
  onToggleMute,
  onPause,
  onTriggerInteract,
}: GameHudProps) {
  const roleLabel = ROLE_CONFIG[hud.role].shortLabel;
  const comfortTone =
    hud.comfort >= 75
      ? 'bg-emerald-400'
      : hud.comfort >= 45
        ? 'bg-amber-400'
        : 'bg-rose-500';

  const latestNotif = hud.notifications[0];
  const activePelican = hud.pelicans.find((p) => p.phase !== 'idle');

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex flex-col justify-between p-4">
      {/* Floating World-Projected E-Enforcement Fine Badges above Littering NPCs */}
      {hud.visionMode !== 'total_blindness' &&
        hud.activeFines
          .filter((f) => f.visible)
          .map((fine) => (
          <div
            key={fine.id}
            data-testid={`fine-badge-${fine.id}`}
            style={{
              left: `${Math.round(fine.screenX)}px`,
              top: `${Math.round(fine.screenY)}px`,
            }}
            className="pointer-events-none fixed z-20 -translate-x-1/2 -translate-y-full pb-2"
          >
            <div className="rounded-lg border border-rose-400 bg-rose-950/95 px-2.5 py-1.5 text-center shadow-lg">
              <div className="font-display text-[11px] font-extrabold tracking-wide text-rose-200 whitespace-nowrap">
                {fine.label}
              </div>
              <div className="text-[10px] font-medium text-amber-200 whitespace-nowrap">
                {fine.sublabel}
              </div>
            </div>
          </div>
        ))}

      {/* Top Row: Left Status Cluster + Right Utility & Time Toggle */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        {/* Top-Left: MC Role, Comfort Meter, Ticket & RVM Status */}
        <div className="pointer-events-auto flex flex-col gap-2 rounded-xl border border-slate-700/85 bg-slate-950/90 px-4 py-3 shadow-lg">
          <div className="flex items-center gap-2 text-xs text-slate-300">
            <span className="font-display font-bold text-white">{roleLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Perjalanan: <strong className="font-mono-tabular text-sky-300">{hud.tripsCompleted}</strong></span>
          </div>

          {/* Comfort & Safety Meter */}
          <div className="w-60 space-y-1">
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-medium text-slate-200">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" />
                Tingkat Kenyamanan
              </span>
              <span
                className="font-mono-tabular text-sm font-bold text-white"
                data-testid="comfort-value"
              >
                {hud.comfort}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className={`h-full transition-all duration-200 ${comfortTone}`}
                style={{ width: `${hud.comfort}%` }}
              />
            </div>
          </div>

          {/* Ticket & RVM Points */}
          <div className="flex items-center gap-4 border-t border-slate-800 pt-2 text-xs">
            <div className="flex items-center gap-1.5 text-slate-200">
              <Recycle className="h-3.5 w-3.5 text-emerald-400" />
              <span>Poin RVM:</span>
              <strong className="font-mono-tabular text-emerald-300" data-testid="rvm-points">
                {hud.rvmPoints}
              </strong>
            </div>
            <div className="flex items-center gap-1.5 text-slate-200">
              <Ticket className="h-3.5 w-3.5 text-amber-400" />
              <span data-testid="ticket-status">
                {hud.ticket ? (
                  <strong className="text-amber-300">{hud.ticket.corridor}</strong>
                ) : (
                  <span className="text-slate-400">Belum ada tiket</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* Top-Center: Tunanetra Vision Selector (exclusive) + Active Pelican / Notification Banner */}
        <div className="flex max-w-xl flex-col items-center gap-2">
          {hud.role === 'tunanetra' && (
            <div
              data-testid="tunanetra-vision-bar"
              className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 rounded-xl border border-amber-400/70 bg-slate-950/94 p-1.5 shadow-xl"
              role="group"
              aria-label="Mode Simulasi Penglihatan Tunanetra"
            >
              <button
                type="button"
                data-testid="vision-mode-low"
                onClick={() => onSelectVisionMode('low_vision')}
                aria-pressed={hud.visionMode === 'low_vision'}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  hud.visionMode === 'low_vision'
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Eye className="h-3.5 w-3.5" />
                <span>Low Vision</span>
              </button>

              <button
                type="button"
                data-testid="vision-mode-blind"
                onClick={() => onSelectVisionMode('total_blindness')}
                aria-pressed={hud.visionMode === 'total_blindness'}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  hud.visionMode === 'total_blindness'
                    ? 'bg-sky-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <EyeOff className="h-3.5 w-3.5" />
                <span>Buta Total</span>
              </button>

              <button
                type="button"
                data-testid="cycle-vision-mode"
                onClick={onCycleVisionMode}
                title="Ganti Mode Penglihatan Tunanetra [C]"
                aria-label="Ganti Mode Penglihatan [C]"
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-semibold text-slate-200 hover:bg-slate-800"
              >
                <span>Mode</span>
                <span className="font-mono-tabular rounded bg-slate-800 px-1 py-0.5 text-[10px] font-bold text-amber-300">
                  C
                </span>
              </button>

              {hud.visionMode !== 'normal' && (
                <button
                  type="button"
                  data-testid="exit-fpv-button"
                  onClick={() => onSelectVisionMode('normal')}
                  title="Keluar dari POV Tunanetra ke Kamera Normal [Esc]"
                  className="flex items-center gap-1.5 rounded-lg border border-rose-400/70 bg-rose-950/80 px-2.5 py-1.5 text-xs font-semibold text-rose-100 transition-colors hover:bg-rose-900"
                >
                  <Camera className="h-3.5 w-3.5 text-rose-300" />
                  <span>Kembali ke Kamera Normal</span>
                  <span className="font-mono-tabular rounded bg-rose-900/90 px-1 py-0.5 text-[10px] font-bold text-rose-100">
                    Esc
                  </span>
                </button>
              )}
            </div>
          )}

          {activePelican && (
            <div className="rounded-lg border border-amber-400/80 bg-slate-950/92 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-md">
              {activePelican.phase === 'warning' &&
                `Pelican Crossing: Peringatan Amber (${activePelican.countdown}s) — Kendaraan Mengerem`}
              {activePelican.phase === 'crossing' &&
                `Pelican Crossing Hijau (${activePelican.countdown}s) — Silakan Menyeberang Aman`}
              {activePelican.phase === 'cooldown' &&
                'Pelican Crossing Selesai — Lalu Lintas Kembali Normal'}
            </div>
          )}

          {hud.tactileGuidanceBanner && (
            <div
              data-testid="smart-tactile-banner"
              className="rounded-lg border border-amber-400/75 bg-slate-950/92 px-3.5 py-1.5 text-xs font-semibold text-amber-200 shadow-md"
              role="status"
            >
              {hud.tactileGuidanceBanner.text}
            </div>
          )}

          {latestNotif && (
            <div
              className={`rounded-xl border px-3.5 py-2 text-xs shadow-lg ${
                latestNotif.tone === 'warning'
                  ? 'border-rose-500/80 bg-slate-950/92 text-rose-100'
                  : latestNotif.tone === 'positive'
                    ? 'border-emerald-500/75 bg-slate-950/92 text-emerald-100'
                    : 'border-sky-500/75 bg-slate-950/92 text-sky-100'
              }`}
              role="status"
            >
              <div className="font-display font-bold">{latestNotif.title}</div>
              <div className="mt-0.5 text-slate-300">{latestNotif.detail}</div>
            </div>
          )}
        </div>

        {/* Top-Right: Time of Day Toggle + Camera + Mute + Pause */}
        <div className="pointer-events-auto flex items-center gap-2">
          <div
            className="flex items-center gap-1 rounded-xl border border-slate-700/85 bg-slate-950/90 p-1 shadow-lg"
            role="group"
            aria-label="Pengaturan Waktu"
          >
            {(['siang', 'sore', 'malam'] as TimeOfDay[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => onChangeTime(t)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors ${
                  hud.timeOfDay === t
                    ? 'bg-amber-400 text-slate-950'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                {t === 'siang' ? 'Siang' : t === 'sore' ? 'Sore' : 'Malam'}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onToggleCamera}
            aria-label={cameraPreset === 'follow' ? 'Lihat Peta Menyeluruh' : 'Ikuti Karakter'}
            title={cameraPreset === 'follow' ? 'Kamera Overview' : 'Kamera Ikuti'}
            className="flex h-9 items-center gap-1.5 rounded-xl border border-slate-700/85 bg-slate-950/90 px-3 text-xs font-semibold text-slate-200 shadow-lg hover:bg-slate-800"
          >
            <Camera className="h-4 w-4 text-sky-300" />
            <span>{cameraPreset === 'follow' ? 'Ikuti' : 'Overview'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleVoiceGuidance}
            data-testid="voice-guidance-toggle"
            aria-pressed={hud.voiceGuidanceEnabled}
            aria-label={
              hud.voiceGuidanceEnabled
                ? 'Matikan Audio Penunjuk Arah (V)'
                : 'Nyalakan Audio Penunjuk Arah (V)'
            }
            title="Audio Penunjuk Arah Jalur Pemandu [V]"
            className={`flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-lg transition-colors ${
              hud.voiceGuidanceEnabled
                ? 'border-amber-400/80 bg-slate-950/92 text-amber-300 hover:bg-slate-800'
                : 'border-slate-700/85 bg-slate-950/90 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
            }`}
          >
            <AudioLines
              className={`h-4 w-4 ${hud.voiceGuidanceEnabled ? 'text-amber-400' : 'text-slate-500'}`}
            />
            <span className="hidden sm:inline">Pemandu</span>
            <span className="font-mono-tabular rounded bg-slate-800 px-1 py-0.5 text-[10px] font-bold text-slate-200">
              V
            </span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={hud.muted ? 'Nyalakan Suara' : 'Bisukan Suara'}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/85 bg-slate-950/90 text-slate-200 shadow-lg hover:bg-slate-800"
          >
            {hud.muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Jeda Simulasi"
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-700/85 bg-slate-950/90 text-slate-200 shadow-lg hover:bg-slate-800"
          >
            <Pause className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Bottom Row: Compact ETA Bar (Left) + Contextual [E] Prompt (Center) + Mini-Map Radar (Right) */}
      <div className="flex items-end justify-between gap-4">
        {/* Bottom-Left: Live Bus ETA Strip */}
        <div className="pointer-events-auto hidden rounded-xl border border-slate-700/85 bg-slate-950/90 px-3.5 py-2.5 text-xs shadow-lg sm:block">
          <div className="mb-1.5 font-display font-bold text-sky-300">Kedatangan Halte Sekolah X</div>
          <div className="space-y-1">
            {hud.buses.map((b) => (
              <div key={b.id} className="flex items-center justify-between gap-4">
                <span className="font-medium text-slate-200">{b.corridor}</span>
                <span className="font-mono-tabular font-bold text-amber-300">
                  {b.phase === 'docked' ? 'DI PERON' : `${b.etaSeconds} dtk`}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom-Center: Active Voice Guidance Subtitle + Interactive [E] Action Button */}
        <div className="mx-auto flex max-w-xl flex-col items-center gap-2">
          {hud.voiceGuidanceSubtitle && (
            <div
              data-testid="voice-guidance-subtitle"
              role="status"
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-medium shadow-lg ${
                hud.voiceGuidanceSubtitle.category === 'crosswalk'
                  ? 'border-amber-400/90 bg-slate-950/95 text-amber-200'
                  : hud.voiceGuidanceSubtitle.category === 'off_path'
                    ? 'border-rose-400/85 bg-slate-950/95 text-rose-200'
                    : hud.voiceGuidanceSubtitle.category === 'facility'
                      ? 'border-emerald-400/85 bg-slate-950/95 text-emerald-200'
                      : hud.voiceGuidanceSubtitle.category === 'turn'
                        ? 'border-sky-400/85 bg-slate-950/95 text-sky-200'
                        : 'border-amber-300/70 bg-slate-950/92 text-slate-100'
              }`}
            >
              <Volume2 className="h-4 w-4 shrink-0 text-amber-400" />
              <span>
                <strong className="font-display text-white">Audio Pemandu:</strong>{' '}
                &ldquo;{hud.voiceGuidanceSubtitle.text}&rdquo;
              </span>
            </div>
          )}

          {hud.activePrompt && (
            <button
              type="button"
              onClick={onTriggerInteract}
              data-testid="interact-button"
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-amber-400 bg-slate-950/95 px-4 py-2.5 text-left shadow-xl transition-transform hover:scale-[1.02] active:scale-[0.98]"
            >
              <span className="font-mono-tabular flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-amber-400 text-sm font-extrabold text-slate-950">
                E
              </span>
              <div>
                <div className="font-display text-sm font-bold text-white">
                  {hud.activePrompt.label}
                </div>
                {hud.activePrompt.sublabel && (
                  <div className="text-xs text-slate-300">{hud.activePrompt.sublabel}</div>
                )}
              </div>
            </button>
          )}
        </div>

        {/* Bottom-Right: Mini-Map Radar */}
        <MinimapRadar hud={hud} />
      </div>
    </div>
  );
}
