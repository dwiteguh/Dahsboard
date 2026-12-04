import React, { useMemo } from 'react';
import { Line } from 'react-chartjs-2';
import { computeAdaptifMetrics } from '../services/financeService';
import { formatNumberId } from '../utils/formatters';

export default function TabAdaptif({
  saldoBersih,
  totalPemasukan,
  trenHarianCount,
  targetSaldo,
  estimasiMasuk,
  sisaHari,
  onGoToOptimasi,
}) {
  const adaptif = useMemo(
    () =>
      computeAdaptifMetrics({
        saldoBersih,
        totalPemasukan,
        trenHarianCount,
        targetSaldo,
        sisaHari,
        estimasiMasuk,
      }),
    [saldoBersih, totalPemasukan, trenHarianCount, targetSaldo, sisaHari, estimasiMasuk]
  );

  const chartData = useMemo(
    () => ({
      labels: adaptif.labelsMundur,
      datasets: [
        {
          label: 'Kumulatif Rencana Belanja',
          data: adaptif.seriesKumulatifMundur,
          borderColor: '#1d4ed8',
          backgroundColor: 'rgba(59, 130, 246, 0.16)',
          borderWidth: 2.5,
          fill: true,
          tension: 0.25,
          pointRadius: adaptif.labelsMundur.length <= 21 ? 3 : 1.5,
        },
      ],
    }),
    [adaptif]
  );

  const chartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          callbacks: {
            label: (ctx) => ' Kumulatif: Rp ' + Number(ctx.raw || 0).toLocaleString('id-ID'),
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#475569', font: { size: 10 } },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.22)' },
          ticks: {
            color: '#475569',
            font: { size: 10 },
            callback: (val) => 'Rp ' + Number(val).toLocaleString('id-ID'),
          },
        },
      },
    }),
    []
  );

  return (
    <div className="space-y-5">
      {/* Kartu Utama Penyesuaian Anggaran Adaptif */}
      <div className="glass-card p-5 rounded-2xl space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="font-bold text-sm text-slate-900">Penyesuaian Anggaran Adaptif</h3>
            <p className="text-[11px] text-slate-600">
              Hitungan mundur {adaptif.hariSimulasi} hari menuju target Rp{' '}
              {formatNumberId(adaptif.targetRencana)} dengan batas belanja harian yang terjaga.
            </p>
          </div>
          <span className="px-3 py-1 rounded-full text-xs font-bold bg-sky-500/15 text-sky-900 border border-sky-300/70">
            {adaptif.statusAdaptif}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-2xl bg-sky-400/15 border border-sky-300/65">
            <div className="text-[11px] font-semibold text-sky-900">Batas Harian Adaptif</div>
            <div className="text-2xl font-bold text-sky-950 mt-1">
              Rp {formatNumberId(adaptif.batasHarianTetap)}{' '}
              <span className="text-xs font-semibold text-sky-800">/ hari</span>
            </div>
            <div className="text-[11px] text-sky-800/90 mt-1">
              Hitung mundur {adaptif.hariSimulasi} → 1 hari
            </div>
          </div>

          <div className="glass-soft p-4 rounded-2xl">
            <div className="text-[11px] font-semibold text-slate-600">Dana di Luar Target</div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              Rp {formatNumberId(adaptif.danaLuarTarget)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              Target saldo: Rp {formatNumberId(adaptif.targetRencana)}
            </div>
          </div>

          <div className="glass-soft p-4 rounded-2xl">
            <div className="text-[11px] font-semibold text-slate-600">
              Total Rencana {adaptif.hariSimulasi} Hari
            </div>
            <div className="text-2xl font-bold text-slate-900 mt-1">
              Rp {formatNumberId(adaptif.totalRencanaSimulasi)}
            </div>
            <div className="text-[11px] text-slate-500 mt-1">
              {adaptif.kurangKeTarget > 0
                ? `Kurang Rp ${formatNumberId(adaptif.kurangKeTarget)} ke target`
                : 'Target tabungan sudah terpenuhi'}
            </div>
          </div>
        </div>

        {/* Progress Kesiapan Target */}
        <div className="glass-soft p-4 rounded-2xl space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-800">
              Kesiapan Saldo terhadap Target ({adaptif.persenTarget}%)
            </span>
            <span className="text-slate-600">
              Saldo: <strong className="text-slate-900">Rp {formatNumberId(saldoBersih)}</strong> / Target:{' '}
              <strong className="text-slate-900">Rp {formatNumberId(adaptif.targetRencana)}</strong>
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-slate-200/80 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-sky-500 to-blue-700 transition-all duration-300"
              style={{ width: `${adaptif.persenTarget}%` }}
            />
          </div>
        </div>

        {/* Ringkasan Saldo & Tombol ke Optimasi */}
        <div className="glass-soft px-4 py-3.5 rounded-2xl flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-700">
            Saldo bersih saat ini: <span className="font-bold text-slate-950">Rp {formatNumberId(saldoBersih)}</span> ·
            Sisa waktu: <span className="font-bold text-slate-950">{adaptif.hariSimulasi} hari</span>
          </div>

          <button
            type="button"
            onClick={onGoToOptimasi}
            className="px-4 py-2 rounded-xl bg-blue-700 hover:bg-blue-800 text-white font-semibold transition cursor-pointer"
          >
            Ubah Target di Optimasi
          </button>
        </div>
      </div>

      {/* Grafik Kumulatif Hitungan Mundur & Tabel Rincian Mundur */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 glass-card p-5 rounded-2xl space-y-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h4 className="font-bold text-sm text-slate-900">
                Proyeksi Kumulatif Hitungan Mundur ({adaptif.hariSimulasi} → 1 Hari)
              </h4>
              <p className="text-[11px] text-slate-600">
                Akumulasi rencana belanja Rp {formatNumberId(adaptif.batasHarianTetap)}/hari selama{' '}
                {adaptif.hariSimulasi} hari
              </p>
            </div>
            <span className="text-[10px] font-bold px-2.5 py-1 rounded-lg bg-sky-400/15 text-sky-900 border border-sky-300/60">
              COUNTDOWN
            </span>
          </div>
          <div className="h-56 w-full">
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-5 rounded-2xl flex flex-col justify-between space-y-3">
          <div>
            <h4 className="font-bold text-sm text-slate-900">Rincian Hitungan Mundur</h4>
            <p className="text-[11px] text-slate-600">
              Urutan hari berjalan dan sisa hari menuju target Rp {formatNumberId(adaptif.targetRencana)}
            </p>
          </div>

          <div className="overflow-y-auto max-h-56 flex-1">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-300/60 text-slate-600 sticky top-0 bg-white/75 backdrop-blur-xs">
                <tr>
                  <th className="py-2 font-semibold">Hari / Sisa</th>
                  <th className="py-2 font-semibold text-right">Batas/Hari</th>
                  <th className="py-2 font-semibold text-right">Kumulatif</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {adaptif.barisMundur.map((row) => (
                  <tr key={row.hari_ke} className="hover:bg-white/45 transition">
                    <td className="py-2 font-medium text-slate-800">
                      Hari {row.hari_ke}{' '}
                      <span className="text-[10px] text-sky-800 font-semibold">(sisa {row.sisa_mundur}h)</span>
                    </td>
                    <td className="py-2 text-right font-semibold text-slate-900">
                      Rp {formatNumberId(row.batas_harian)}
                    </td>
                    <td className="py-2 text-right text-slate-700">Rp {formatNumberId(row.kumulatif)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
