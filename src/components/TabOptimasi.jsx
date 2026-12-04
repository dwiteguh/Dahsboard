import React, { useEffect, useMemo, useState } from 'react';
import { computeOptimasiMetrics } from '../services/financeService';
import { formatNumberId } from '../utils/formatters';

export default function TabOptimasi({
  saldoBersih,
  totalPemasukan,
  trenHarianCount,
  targetSaldo,
  estimasiMasuk,
  sisaHari,
  onApplyOptimasi,
}) {
  const [draftTarget, setDraftTarget] = useState(String(Math.round(targetSaldo)));
  const [draftEstimasiMasuk, setDraftEstimasiMasuk] = useState(String(Math.round(estimasiMasuk)));
  const [draftSisaHari, setDraftSisaHari] = useState(String(Math.round(sisaHari)));

  useEffect(() => {
    setDraftTarget(String(Math.round(targetSaldo)));
    setDraftEstimasiMasuk(String(Math.round(estimasiMasuk)));
    setDraftSisaHari(String(Math.round(sisaHari)));
  }, [targetSaldo, estimasiMasuk, sisaHari]);

  const opt = useMemo(
    () =>
      computeOptimasiMetrics({
        saldoBersih,
        totalPemasukan,
        trenHarianCount,
        targetSaldo,
        sisaHari,
        estimasiMasuk,
      }),
    [saldoBersih, totalPemasukan, trenHarianCount, targetSaldo, sisaHari, estimasiMasuk]
  );

  const handleSubmit = (e) => {
    e.preventDefault();
    onApplyOptimasi({
      targetSaldo: Math.max(0, Number(draftTarget || 0)),
      estimasiMasuk: Math.max(0, Number(draftEstimasiMasuk || 0)),
      sisaHari: Math.max(1, Math.min(365, Math.trunc(Number(draftSisaHari || 15)))),
    });
  };

  const handleSetDurasi = (hari, autoSubmit = false) => {
    setDraftSisaHari(String(hari));
    if (autoSubmit) {
      onApplyOptimasi({
        targetSaldo: Math.max(0, Number(draftTarget || 0)),
        estimasiMasuk: Math.max(0, Number(draftEstimasiMasuk || 0)),
        sisaHari: hari,
      });
    }
  };

  return (
    <div className="space-y-5">
      {/* Bagian Atas: Form Input Target, Estimasi Pendapatan Harian & Jangka Hari */}
      <div className="glass-card p-5 rounded-2xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Optimasi Target Saldo &amp; Tabungan</h3>
            <p className="text-[11px] text-slate-600">
              Tentukan target tabungan, estimasi pendapatan per hari (opsional; kosongkan atau 0 untuk otomatis), dan jangka hari, lalu klik Hitung Optimasi.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleSetDurasi(7, false)}
            className="px-3 py-1.5 rounded-xl bg-sky-500/15 hover:bg-sky-500/25 text-sky-900 border border-sky-300/70 backdrop-blur-sm text-xs font-semibold transition cursor-pointer"
          >
            Set 7 Hari (1 Minggu)
          </button>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
          <div className="md:col-span-4">
            <label htmlFor="inputTargetSaldo" className="block text-[11px] font-semibold text-slate-700 mb-1">
              Target Saldo / Tabungan (Rp)
            </label>
            <input
              id="inputTargetSaldo"
              type="number"
              min="0"
              step="10000"
              value={draftTarget}
              onChange={(e) => setDraftTarget(e.target.value)}
              className="w-full bg-white/75 backdrop-blur-sm border border-white/90 focus:border-sky-500 focus:ring-2 focus:ring-sky-300/60 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-4">
            <label htmlFor="inputEstimasiMasuk" className="block text-[11px] font-semibold text-slate-700 mb-1">
              Estimasi Pendapatan / Hari (Rp)
            </label>
            <input
              id="inputEstimasiMasuk"
              type="number"
              min="0"
              step="10000"
              placeholder="Otomatis jika 0"
              value={draftEstimasiMasuk}
              onChange={(e) => setDraftEstimasiMasuk(e.target.value)}
              className="w-full bg-white/75 backdrop-blur-sm border border-white/90 focus:border-sky-500 focus:ring-2 focus:ring-sky-300/60 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="inputSisaHari" className="block text-[11px] font-semibold text-slate-700 mb-1">
              Jangka Waktu (Hari)
            </label>
            <input
              id="inputSisaHari"
              type="number"
              min="1"
              max="365"
              value={draftSisaHari}
              onChange={(e) => setDraftSisaHari(e.target.value)}
              className="w-full bg-white/75 backdrop-blur-sm border border-white/90 focus:border-sky-500 focus:ring-2 focus:ring-sky-300/60 rounded-xl px-3.5 py-2 text-sm font-semibold text-slate-900 outline-none"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="submit"
              className="w-full bg-blue-700/95 hover:bg-blue-800 text-white px-4 py-2.5 rounded-xl text-sm font-semibold shadow-md shadow-blue-700/20 transition cursor-pointer"
            >
              Hitung Optimasi
            </button>
          </div>
        </form>
      </div>

      {/* Bagian Bawah: Hasil Perhitungan Target, Estimasi Pemasukan & Batas Harian */}
      <div className="glass-card p-5 rounded-2xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="font-bold text-sm text-slate-900">Hasil Perhitungan Target Tabungan</h4>
            <p className="text-[11px] text-slate-600">
              Target: <span className="font-semibold text-slate-800">Rp {formatNumberId(opt.targetSaldo)}</span> dalam{' '}
              <span className="font-semibold text-slate-800">{opt.durasiHari} hari</span>
              {opt.manualMasukPerHariDipakai && (
                <>
                  {' '}
                  ·{' '}
                  <span className="font-semibold text-emerald-800">
                    Est. Pendapatan Harian: Rp {formatNumberId(opt.manualMasukPerHari)}/hari
                  </span>
                </>
              )}
            </p>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-bold backdrop-blur-sm ${
              opt.danaTersedia >= 0
                ? 'bg-emerald-500/15 text-emerald-900 border border-emerald-300/70'
                : 'bg-rose-500/15 text-rose-900 border border-rose-300/70'
            }`}
          >
            {opt.danaTersedia >= 0 ? 'Target Aman Dicapai' : 'Butuh Tambahan Dana'}
          </span>
        </div>

        {/* 2 Kartu Hasil Utama */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="glass-soft p-4 rounded-2xl">
            <div className="text-[11px] font-semibold text-slate-600">Selisih Proyeksi Dana Terhadap Target</div>
            <div className={`text-2xl font-bold mt-1 ${opt.danaTersedia >= 0 ? 'text-slate-900' : 'text-rose-700'}`}>
              Rp {formatNumberId(opt.danaTersedia)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              (Saldo Rp {formatNumberId(saldoBersih)} + Est. Masuk {opt.durasiHari}h Rp{' '}
              {formatNumberId(opt.estimasiMasukDipakai)}) − Target Rp {formatNumberId(opt.targetSaldo)}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-sky-400/15 backdrop-blur-md border border-sky-300/65">
            <div className="text-[11px] font-semibold text-sky-900">
              Batas Pengeluaran Harian Ideal ({opt.durasiHari} Hari)
            </div>
            <div className="text-2xl font-bold text-sky-950 mt-1">
              Rp {formatNumberId(opt.batasIdeal)}{' '}
              <span className="text-xs font-semibold text-sky-800">/ hari</span>
            </div>
            <div className="text-[11px] text-sky-800/90 mt-1">
              Semakin pendek durasi, batas belanja harian makin kecil &amp; terkunci sesuai pemasukan
            </div>
          </div>
        </div>

        {/* Rincian Komponen Dana */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="glass-soft p-3.5 rounded-xl">
            <div className="text-[11px] font-semibold text-slate-600">Saldo Bersih Saat Ini</div>
            <div className="text-base font-bold text-slate-900 mt-0.5">Rp {formatNumberId(saldoBersih)}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Posisi kas aktif</div>
          </div>

          <div className="p-3.5 rounded-xl bg-emerald-400/15 backdrop-blur-sm border border-emerald-300/60">
            <div className="text-[11px] font-semibold text-emerald-900">Estimasi Pendapatan per Hari</div>
            <div className="text-base font-bold text-emerald-800 mt-0.5">
              + Rp {formatNumberId(opt.rataMasukPerHari)}{' '}
              <span className="text-[11px] font-normal text-emerald-800/80">/ hari (rata-rata)</span>
            </div>
            <div className="text-[10px] text-emerald-800/85 mt-0.5">
              Rentang: +Rp {formatNumberId(opt.minEstHarian)} – +Rp {formatNumberId(opt.maxEstHarian)} · Total{' '}
              {opt.durasiHari}h: +Rp {formatNumberId(opt.estimasiMasukDipakai)}
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {opt.estTerpilih.slice(0, 7).map((nomHari, idx) => (
                <span
                  key={idx}
                  className="px-1.5 py-0.5 rounded bg-white/70 border border-emerald-300/60 text-[10px] font-semibold text-emerald-950"
                >
                  H{idx + 1}: +Rp {formatNumberId(nomHari)}
                </span>
              ))}
            </div>
          </div>

          <div className="glass-soft p-3.5 rounded-xl">
            <div className="text-[11px] font-semibold text-slate-600">Target Tabungan Dikunci</div>
            <div className="text-base font-bold text-indigo-800 mt-0.5">Rp {formatNumberId(opt.targetSaldo)}</div>
            <div className="text-[10px] text-slate-500 mt-0.5">Disisihkan selama {opt.durasiHari} hari</div>
          </div>
        </div>

        {/* Progress Kesiapan Target Tabungan */}
        <div className="glass-soft p-4 rounded-2xl space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-slate-800">Kesiapan Dana Terhadap Target Tabungan</span>
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                opt.totalProyeksiKeTarget >= opt.targetSaldo
                  ? 'bg-emerald-500/20 text-emerald-900 border border-emerald-300/60'
                  : 'bg-amber-400/20 text-amber-900 border border-amber-300/60'
              }`}
            >
              {opt.totalProyeksiKeTarget >= opt.targetSaldo ? 'Target Terpenuhi' : `${opt.persenTarget}% Tercapai`}
            </span>
          </div>
          <div className="w-full h-2.5 bg-white/60 rounded-full overflow-hidden border border-white/70">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                opt.totalProyeksiKeTarget >= opt.targetSaldo
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-r from-blue-600 to-sky-500'
              }`}
              style={{ width: `${opt.persenTarget}%` }}
            />
          </div>
          <div className="flex justify-between text-[11px] text-slate-600">
            <span>
              Saldo + Est. Masuk ({opt.durasiHari}h): Rp {formatNumberId(opt.totalProyeksiKeTarget)}
            </span>
            <span>Target: Rp {formatNumberId(opt.targetSaldo)}</span>
          </div>
        </div>

        {/* Perbandingan Cepat Durasi (7, 14, 30 Hari) */}
        <div>
          <div className="mb-2.5">
            <h5 className="text-xs font-bold text-slate-900">Perbandingan Batas Harian per Jangka Waktu</h5>
            <p className="text-[11px] text-slate-600">
              Semakin pendek durasi, batas belanja harian makin kecil (1 minggu = Rp{' '}
              {formatNumberId(opt.batasHarian7Hari)}/hari)
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {opt.skenario.map((s) => (
              <button
                key={s.hari}
                type="button"
                onClick={() => handleSetDurasi(s.hari, true)}
                className={`text-left p-3.5 rounded-xl border transition cursor-pointer backdrop-blur-sm ${
                  s.isAktif
                    ? 'bg-sky-400/20 border-sky-400/70 ring-1 ring-sky-300/60'
                    : 'glass-soft hover:bg-white/70'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-800">
                    {s.hari} Hari {s.hari === 7 ? '(1 Minggu)' : ''}
                  </span>
                  {s.isAktif && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-700 text-white">Aktif</span>
                  )}
                </div>
                <div className="text-sm font-bold text-slate-950 mt-1">
                  Rp {formatNumberId(s.simulasiHarian)}{' '}
                  <span className="text-[11px] font-normal text-slate-600">/ hari</span>
                </div>
                <div className="text-[10px] text-emerald-800 mt-0.5">
                  Est. masuk/hari: +Rp {formatNumberId(opt.rataMasukPerHari)} · Total ({s.hari}h): +Rp{' '}
                  {formatNumberId(s.estMasukSimulasi)}
                </div>
                {s.kurangDanaHari > 0 && (
                  <div className="text-[10px] font-semibold text-rose-700 mt-0.5">
                    Kurang Rp {formatNumberId(s.kurangDanaHari)} ke target
                  </div>
                )}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
