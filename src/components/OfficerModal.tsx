import { useEffect, useState } from 'react';
import { MessageCircle, Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import { getOfficerReply } from '../game/simLogic';
import type { BusState, OfficerDialogueReply } from '../game/types';

interface OfficerModalProps {
  mode: 'officer' | 'help_center';
  busesSnapshot: Array<{
    id: string;
    corridor: 'Koridor 1' | 'Koridor 2';
    etaSeconds: number;
  }>;
  onApplyComfort: (delta: number, message: string) => void;
  onClose: () => void;
}

export function OfficerModal({ mode, busesSnapshot, onApplyComfort, onClose }: OfficerModalProps) {
  const [reply, setReply] = useState<OfficerDialogueReply | null>(null);

  const eta1 = busesSnapshot.find((b) => b.corridor === 'Koridor 1')?.etaSeconds ?? 0;
  const eta2 = busesSnapshot.find((b) => b.corridor === 'Koridor 2')?.etaSeconds ?? 0;

  const defaultAnnouncement =
    mode === 'help_center'
      ? `Selamat datang di Mesin Pusat Bantuan Halte Sekolah X. Bus Koridor 2 jurusan Stasiun Kota ${
          eta2 === 0 ? 'sudah tiba di peron' : `akan tiba dalam ${eta2} detik`
        }. Bus Koridor 1 jurusan Terminal Pusat ${
          eta1 === 0 ? 'sudah tiba di halte seberang' : `akan tiba dalam ${eta1} detik`
        }. Pilih menu di bawah untuk mendengar panduan rute atau cara membeli tiket.`
      : 'Selamat datang di Halte Cerdas Sekolah X! Ada yang bisa saya bantu terkait rute bus, tiket inklusif, atau pendampingan naik bus?';

  const currentSpokenText = reply ? reply.officerText : defaultAnnouncement;

  useEffect(() => {
    soundEngine.speakIndonesian(defaultAnnouncement);
    return () => {
      soundEngine.stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectOption = (optionId: 'route' | 'ticket_help' | 'thanks') => {
    const fakeBusStates: BusState[] = busesSnapshot.map((b) => ({
      id: b.id,
      corridor: b.corridor,
      routeName: b.corridor === 'Koridor 1' ? 'Sekolah X – Terminal Pusat' : 'Sekolah X – Stasiun Kota',
      dirSign: b.corridor === 'Koridor 1' ? 1 : -1,
      s: b.etaSeconds === 0 ? 7.5 : 7.5 - b.etaSeconds * 5,
      u: b.corridor === 'Koridor 1' ? -6.25 : 6.25,
      speed: 5,
      maxSpeed: 9,
      phase: b.etaSeconds === 0 ? 'docked' : 'cruising',
      dockTimer: 0,
      doorOpenProgress: 0,
      targetHalteId: b.corridor === 'Koridor 1' ? 'halte_sw' : 'halte_ne',
    }));
    const res = getOfficerReply(optionId, fakeBusStates);
    setReply(res);
    soundEngine.speakIndonesian(res.officerText);
    onApplyComfort(
      res.comfortDelta,
      mode === 'help_center'
        ? 'Panduan suara Mesin Pusat Bantuan Sekolah X aktif.'
        : 'Pelayanan ramah dari Petugas Halte Sekolah X.'
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="officer-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-500/20 text-sky-300">
              {mode === 'help_center' ? <Volume2 className="h-5 w-5" /> : <MessageCircle className="h-5 w-5" />}
            </div>
            <div>
              <p className="text-xs font-semibold text-sky-300">
                {mode === 'help_center' ? 'Panduan Audio & Informasi Real-Time' : 'Layanan Informasi & Keamanan'}
              </p>
              <h2 id="officer-modal-title" className="font-display text-lg font-bold text-white">
                {mode === 'help_center' ? 'Mesin Pusat Bantuan Halte Sekolah X' : 'Petugas Halte Sekolah X'}
              </h2>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => soundEngine.speakIndonesian(currentSpokenText)}
              aria-label="Putar Pengumuman Suara"
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/60 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/70"
            >
              <Volume2 className="h-4 w-4" />
              <span className="hidden sm:inline">Putar Suara</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Dialog Pusat Bantuan"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="mt-4 rounded-xl border border-slate-800 bg-slate-950/70 p-4 text-sm leading-relaxed text-slate-200">
          {currentSpokenText}
        </div>

        <div className="mt-4 space-y-2">
          <button
            type="button"
            onClick={() => handleSelectOption('route')}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-amber-400 hover:bg-slate-800"
          >
            1. Dengarkan Info Rute & Jadwal Bus
          </button>
          <button
            type="button"
            onClick={() => handleSelectOption('ticket_help')}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-left text-sm font-medium text-white transition-colors hover:border-amber-400 hover:bg-slate-800"
          >
            2. Dengarkan Cara Kerja Mesin Tiket
          </button>
          <button
            type="button"
            onClick={() => handleSelectOption('thanks')}
            className="w-full rounded-xl border border-slate-700 bg-slate-800/80 px-4 py-3 text-left text-sm font-medium text-slate-200 transition-colors hover:border-emerald-400 hover:bg-slate-800"
          >
            3. Tidak Jadi Tanya / Terima Kasih
          </button>
        </div>

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="font-display rounded-xl bg-amber-400 px-5 py-2 text-sm font-bold text-slate-950 hover:bg-amber-300"
          >
            Selesai
          </button>
        </div>
      </div>
    </div>
  );
}
