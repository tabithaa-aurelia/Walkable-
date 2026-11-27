import { CheckCircle2 } from 'lucide-react';

interface PauseModalProps {
  comfort: number;
  rvmPoints: number;
  tripsCompleted: number;
  onResume: () => void;
  onReturnTitle: () => void;
}

export function PauseModal({
  comfort,
  rvmPoints,
  tripsCompleted,
  onResume,
  onReturnTitle,
}: PauseModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pause-modal-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <h2 id="pause-modal-title" className="font-display text-2xl font-bold text-white">
          Simulasi Dijeda
        </h2>
        <p className="mt-1 text-sm text-slate-400">
          Kawasan Sekolah X · Mobilitas Aman & Inklusif
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Kenyamanan</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-emerald-300">{comfort}%</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Poin RVM</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-sky-300">{rvmPoints}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Perjalanan</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-amber-300">{tripsCompleted}</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="font-display w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Lanjutkan Simulasi
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Ganti Karakter / Menu Awal
          </button>
        </div>
      </div>
    </div>
  );
}

interface TripCompleteModalProps {
  summary: {
    corridor: string;
    routeName: string;
    comfort: number;
    rvmPoints: number;
    tripsCompleted: number;
  };
  onContinueExplore: () => void;
  onReturnTitle: () => void;
}

export function TripCompleteModal({
  summary,
  onContinueExplore,
  onReturnTitle,
}: TripCompleteModalProps) {
  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="trip-complete-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-500/60 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-center gap-3">
          <CheckCircle2 className="h-8 w-8 shrink-0 text-emerald-400" />
          <div>
            <p className="text-xs font-semibold text-emerald-300">Level Boarding Zero-Gap Berhasil</p>
            <h2 id="trip-complete-title" className="font-display text-xl font-bold text-white">
              Perjalanan Transit Selesai!
            </h2>
          </div>
        </div>

        <p className="mt-3 text-sm text-slate-300">
          Anda berhasil menaiki <strong>{summary.corridor}</strong> ({summary.routeName}) melalui Pintu Peron Otomatis dengan aman, setara, dan tepat waktu.
        </p>

        <div className="mt-5 grid grid-cols-3 gap-2.5 text-center">
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Kenyamanan</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-emerald-300">{summary.comfort}%</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Poin RVM</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-sky-300">{summary.rvmPoints}</div>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400">Total Trip</div>
            <div className="font-mono-tabular mt-1 text-lg font-bold text-amber-300">{summary.tripsCompleted}</div>
          </div>
        </div>

        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onContinueExplore}
            className="font-display w-full rounded-xl bg-amber-400 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Lanjutkan Jelajah Kawasan
          </button>
          <button
            type="button"
            onClick={onReturnTitle}
            className="w-full rounded-xl border border-slate-700 py-2.5 text-sm font-semibold text-slate-300 hover:bg-slate-800"
          >
            Coba Peran Karakter Lain
          </button>
        </div>
      </div>
    </div>
  );
}
