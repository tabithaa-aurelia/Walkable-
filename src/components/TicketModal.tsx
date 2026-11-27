import { useEffect, useState } from 'react';
import { CheckCircle2, CreditCard, QrCode, Recycle, Volume2, X } from 'lucide-react';
import { soundEngine } from '../game/audio';
import type { McRole } from '../game/types';

interface TicketModalProps {
  rvmPoints: number;
  role: McRole;
  onBuy: (corridor: 'Koridor 1' | 'Koridor 2', payment: 'QRIS' | 'Kartu Pelajar' | 'Poin RVM') => {
    ok: boolean;
    error?: string;
  };
  onClose: () => void;
}

export function TicketModal({ rvmPoints, role, onBuy, onClose }: TicketModalProps) {
  const [corridor, setCorridor] = useState<'Koridor 1' | 'Koridor 2'>('Koridor 2');
  const [payment, setPayment] = useState<'QRIS' | 'Kartu Pelajar' | 'Poin RVM'>('Kartu Pelajar');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [purchased, setPurchased] = useState(false);

  const speakGuide = () => {
    soundEngine.speakIndonesian(
      `Mesin Tiket Otomatis Halte Sekolah X. Poin RVM Anda saat ini ${rvmPoints} poin. Langkah satu, pilih rute Koridor 2 arah Stasiun Kota atau Koridor 1 arah Terminal Pusat. Langkah dua, pilih pembayaran QRIS, Kartu Pelajar, atau Poin RVM, lalu tekan tombol Bayar dan Cetak Tiket.`
    );
  };

  useEffect(() => {
    speakGuide();
    return () => {
      soundEngine.stopSpeech();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCorridor = (nextCorridor: 'Koridor 1' | 'Koridor 2') => {
    setCorridor(nextCorridor);
    const dest = nextCorridor === 'Koridor 1' ? 'Terminal Pusat' : 'Stasiun Kota';
    soundEngine.speakIndonesian(`Dipilih ${nextCorridor}, jurusan Sekolah X menuju ${dest}.`);
  };

  const handleSelectPayment = (nextPay: 'QRIS' | 'Kartu Pelajar' | 'Poin RVM') => {
    setPayment(nextPay);
    soundEngine.speakIndonesian(`Metode pembayaran ${nextPay} dipilih.`);
  };

  const handleConfirm = () => {
    setErrorMsg(null);
    const res = onBuy(corridor, payment);
    if (!res.ok) {
      const msg = res.error || 'Pembayaran gagal.';
      setErrorMsg(msg);
      soundEngine.speakIndonesian(msg);
      return;
    }
    setPurchased(true);
    soundEngine.speakIndonesian(
      `Tiket ${corridor} dengan pembayaran ${payment} berhasil dicetak. Silakan ikuti jalur ubin kuning menuju Pintu Peron Otomatis untuk naik bus.`
    );
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="ticket-modal-title"
    >
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <p className="text-xs font-semibold text-sky-300">
              Akses Kursi Roda · Tombol Braille · Panduan Audio Bahasa Indonesia
            </p>
            <h2 id="ticket-modal-title" className="font-display mt-1 text-xl font-bold text-white">
              Mesin Tiket Otomatis Halte Sekolah X
            </h2>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={speakGuide}
              aria-label="Putar Panduan Audio"
              className="flex items-center gap-1.5 rounded-lg border border-sky-500/40 bg-sky-950/60 px-2.5 py-1.5 text-xs font-semibold text-sky-200 hover:bg-sky-900/70"
            >
              <Volume2 className="h-4 w-4" />
              <span className="hidden sm:inline">Panduan Suara</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup Mesin Tiket"
              className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {purchased ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-xl border border-emerald-500/60 bg-emerald-950/50 p-4">
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-400" />
              <div>
                <h3 className="font-display font-bold text-emerald-200">
                  Tiket Digital Berhasil Dicetak!
                </h3>
                <p className="mt-1 text-sm text-emerald-100/90">
                  {corridor} ({corridor === 'Koridor 1' ? 'Sekolah X – Terminal Pusat' : 'Sekolah X – Stasiun Kota'}) via {payment}.
                  {role === 'tunanetra' && ' Panduan suara aktif: ikuti guiding block menuju Pintu Peron Otomatis.'}
                </p>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="font-display rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Lanjut ke Pintu Peron
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-5 space-y-5">
            {/* Corridor Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                1. Pilih Rute Koridor Tujuan
              </label>
              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => handleSelectCorridor('Koridor 2')}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    corridor === 'Koridor 2'
                      ? 'border-amber-400 bg-slate-800 text-white'
                      : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="font-display text-sm font-bold">Koridor 2 (Sisi Sekolah)</div>
                  <div className="mt-0.5 text-xs text-slate-400">Sekolah X – Stasiun Kota</div>
                </button>
                <button
                  type="button"
                  onClick={() => handleSelectCorridor('Koridor 1')}
                  className={`rounded-xl border p-3 text-left transition-colors ${
                    corridor === 'Koridor 1'
                      ? 'border-amber-400 bg-slate-800 text-white'
                      : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                  }`}
                >
                  <div className="font-display text-sm font-bold">Koridor 1 (Sisi Seberang)</div>
                  <div className="mt-0.5 text-xs text-slate-400">Sekolah X – Terminal Pusat</div>
                </button>
              </div>
            </div>

            {/* Payment Method */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300">
                2. Pilih Metode Pembayaran (Poin RVM Anda: <span className="font-mono-tabular text-emerald-300">{rvmPoints}</span>)
              </label>
              <div className="grid gap-2 sm:grid-cols-3">
                {[
                  { id: 'QRIS' as const, label: 'QRIS', sub: 'Rp 3.500', icon: QrCode },
                  { id: 'Kartu Pelajar' as const, label: 'Kartu Pelajar', sub: 'Rp 2.000', icon: CreditCard },
                  { id: 'Poin RVM' as const, label: 'Poin RVM', sub: '15 Poin', icon: Recycle },
                ].map(({ id, label, sub, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectPayment(id)}
                    className={`flex flex-col items-start rounded-xl border p-3 text-left transition-colors ${
                      payment === id
                        ? 'border-sky-400 bg-slate-800 text-white'
                        : 'border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <Icon className="mb-1.5 h-4 w-4 text-sky-300" />
                    <div className="font-display text-xs font-bold">{label}</div>
                    <div className="text-[11px] text-slate-400">{sub}</div>
                  </button>
                ))}
              </div>
            </div>

            {errorMsg && (
              <p className="rounded-lg border border-rose-500/70 bg-rose-950/60 px-3 py-2 text-xs text-rose-200">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-3 border-t border-slate-800 pt-4">
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl border border-slate-700 px-4 py-2 text-xs font-semibold text-slate-300 hover:bg-slate-800"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirm}
                className="font-display rounded-xl bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                Bayar & Cetak Tiket
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
