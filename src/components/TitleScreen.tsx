import { Accessibility, Eye, User } from 'lucide-react';
import { ROLE_CONFIG } from '../game/simLogic';
import type { McRole } from '../game/types';

interface TitleScreenProps {
  selectedRole: McRole;
  onSelectRole: (role: McRole) => void;
  onStart: () => void;
}

const ROLES: Array<{ id: McRole; icon: typeof User }> = [
  { id: 'reguler', icon: User },
  { id: 'kursi_roda', icon: Accessibility },
  { id: 'tunanetra', icon: Eye },
];

export function TitleScreen({ selectedRole, onSelectRole, onStart }: TitleScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-start bg-gradient-to-r from-slate-950/92 via-slate-950/75 to-transparent p-6 md:p-14">
      <div className="max-w-xl space-y-6">
        {/* Custom Inline SVG Emblem & Title Lockup */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <svg
              viewBox="0 0 48 48"
              className="h-12 w-12 shrink-0"
              aria-hidden="true"
            >
              <rect x="2" y="2" width="44" height="44" rx="10" fill="#0f294a" stroke="#38bdf8" strokeWidth="2.5" />
              <path d="M10 34 L22 14 L38 34" fill="none" stroke="#facc15" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
              <rect x="14" y="29" width="20" height="4" rx="1.5" fill="#22c55e" />
              <circle cx="24" cy="14" r="3.5" fill="#38bdf8" />
            </svg>
            <div>
              <p className="text-xs font-semibold tracking-wider text-sky-300 uppercase">
                Simulasi Mobilitas Perkotaan 3D
              </p>
              <h1 className="font-display text-3xl font-extrabold tracking-tight text-white md:text-4xl">
                Walkable Transit: Sekolah X
              </h1>
            </div>
          </div>

          <p className="text-sm leading-relaxed text-slate-300">
            Jelajahi kawasan Sekolah X yang aman, inklusif, dan terintegrasi angkutan umum. Pilih peran pelajar Anda untuk menguji trotoar cerdas, bollard otomatis, RVM, Pelican Crossing, dan Halte Zero-Gap.
          </p>
        </div>

        {/* Character Selector */}
        <div className="space-y-2.5" role="radiogroup" aria-label="Pilih Karakter Pelajar">
          <p className="text-xs font-semibold tracking-wide text-slate-300">
            Pilih Karakter (MC)
          </p>
          <div className="grid gap-2.5">
            {ROLES.map(({ id, icon: Icon }) => {
              const cfg = ROLE_CONFIG[id];
              const active = selectedRole === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  onClick={() => onSelectRole(id)}
                  className={`flex items-start gap-3.5 rounded-xl border px-4 py-3 text-left transition-colors ${
                    active
                      ? 'border-amber-400 bg-slate-900/95 text-white'
                      : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500 hover:text-white'
                  }`}
                >
                  <div
                    className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                      active ? 'bg-amber-400 text-slate-950' : 'bg-slate-800 text-sky-300'
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-display text-sm font-bold">{cfg.label}</div>
                    <div className="mt-0.5 text-xs text-slate-400">{cfg.description}</div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Primary CTA */}
        <div className="flex flex-wrap items-center gap-4 pt-1">
          <button
            type="button"
            data-start="true"
            onClick={onStart}
            className="font-display rounded-xl bg-amber-400 px-7 py-3.5 text-sm font-bold text-slate-950 shadow-lg transition-colors hover:bg-amber-300 focus:outline-none focus:ring-2 focus:ring-amber-300"
          >
            Mulai Simulasi
          </button>
          <span className="text-xs text-slate-400">
            Tekan Enter atau Space untuk memulai
          </span>
        </div>

        {/* Flat Bottom Control Hint */}
        <p className="border-t border-slate-800/90 pt-3 text-xs text-slate-400">
          WASD / Panah Gerak · E Interaksi · Seret Mouse Putar Kamera · Esc Jeda
        </p>
      </div>
    </div>
  );
}
