import React, { useMemo, useState } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { formatTanggalIndo, rpFullRaw } from '../utils/formatters';

function lengkapiRentangNov(rows) {
  const mapByDate = new Map((rows || []).map((r) => [r.tanggal, r]));
  const result = [];
  for (let d = 1; d <= 7; d++) {
    const tgl = `2026-11-0${d}`;
    const item = mapByDate.get(tgl) || {};
    result.push({
      tanggal: tgl,
      aktual: Number(item.aktual || 0),
      moving_average: Number(item.moving_average || 0),
      exponential_smoothing: Number(item.exponential_smoothing || 0),
    });
  }
  return result;
}

function seriesKePerbandinganBawah(seriesRows) {
  return (seriesRows || []).map((r) => ({
    tanggal: r.tanggal,
    aktual: Number(r.aktual || 0),
    prediksi_ma: Number(r.moving_average || 0),
    prediksi_es: Number(r.exponential_smoothing || 0),
  }));
}

export default function TabPrediksi({ forecast, forecastPemasukan, windowVal = 7, alphaVal = 0.3 }) {
  const [mode, setMode] = useState('pengeluaran');

  const { activeSeries, activeFuture, hasNovData } = useMemo(() => {
    const keluarAll = forecast?.series || [];
    const masukAll = forecastPemasukan?.series || [];

    const hasNov =
      keluarAll.some((r) => (r.tanggal || '').startsWith('2026-11')) ||
      masukAll.some((r) => (r.tanggal || '').startsWith('2026-11'));

    const pickSlice = (all) => {
      if (hasNov) {
        return lengkapiRentangNov(
          all.filter((r) => {
            const tgl = r.tanggal || '';
            return tgl >= '2026-11-01' && tgl <= '2026-11-07';
          })
        );
      }
      return all.slice(-7);
    };

    const chosenSeries = mode === 'pemasukan' ? pickSlice(masukAll) : pickSlice(keluarAll);
    return {
      activeSeries: chosenSeries,
      activeFuture: seriesKePerbandinganBawah(chosenSeries),
      hasNovData: hasNov,
    };
  }, [forecast, forecastPemasukan, mode]);

  const labelKapital = mode === 'pemasukan' ? 'Pemasukan' : 'Pengeluaran';
  const labelKecil = mode === 'pemasukan' ? 'pemasukan' : 'pengeluaran';
  const rangeDesc = hasNovData ? '01–07 November 2026' : '7 hari terakhir';
  const rangeShort = hasNovData ? '01–07 Nov 2026' : '7 hari terakhir';

  const lineChartData = useMemo(
    () => ({
      labels: activeSeries.map((r) => (r.tanggal || '').slice(5)),
      datasets: [
        {
          label: `${labelKapital} Aktual`,
          data: activeSeries.map((r) => Number(r.aktual || 0)),
          borderColor: '#334155',
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            const bottom = chartArea ? chartArea.bottom : 280;
            const grad = ctx.createLinearGradient(0, 0, 0, bottom);
            grad.addColorStop(0, 'rgba(30, 41, 59, 0.22)');
            grad.addColorStop(1, 'rgba(30, 41, 59, 0.01)');
            return grad;
          },
          borderWidth: 1.8,
          fill: true,
          tension: 0.25,
          pointRadius: 2.5,
          pointHoverRadius: 5,
        },
        {
          label: 'Moving Average',
          data: activeSeries.map((r) => Number(r.moving_average || 0)),
          borderColor: '#2563eb',
          borderWidth: 2.5,
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 5,
        },
        {
          label: 'Exponential Smoothing',
          data: activeSeries.map((r) => Number(r.exponential_smoothing || 0)),
          borderColor: '#ea580c',
          borderWidth: 2.5,
          borderDash: [6, 4],
          tension: 0.35,
          pointRadius: 0,
          pointHoverRadius: 5,
        },
      ],
    }),
    [activeSeries, labelKapital]
  );

  const lineChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            title: (items) => `Tanggal ${items[0]?.label || ''}`,
            label: (ctx) => ` ${ctx.dataset.label}: ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { autoSkip: false, color: '#475569', font: { size: 10 } },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: 'rgba(148, 163, 184, 0.22)' },
          ticks: { color: '#475569', font: { size: 10 }, callback: rpFullRaw },
        },
      },
    }),
    []
  );

  const futureChartData = useMemo(
    () => ({
      labels: activeFuture.map((r) => (r.tanggal || '').slice(5)),
      datasets: [
        {
          label: `${labelKapital} Aktual`,
          data: activeFuture.map((r) => Number(r.aktual || 0)),
          backgroundColor: '#10b981',
          borderRadius: 6,
          maxBarThickness: 18,
        },
        {
          label: 'Moving Average',
          data: activeFuture.map((r) => Number(r.prediksi_ma || 0)),
          backgroundColor: '#2563eb',
          borderRadius: 6,
          maxBarThickness: 18,
        },
        {
          label: 'Exponential Smoothing',
          data: activeFuture.map((r) => Number(r.prediksi_es || 0)),
          backgroundColor: '#ea580c',
          borderRadius: 6,
          maxBarThickness: 18,
        },
      ],
    }),
    [activeFuture, labelKapital]
  );

  const futureChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 12, font: { size: 11 } },
        },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#334155', font: { size: 10 } },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: 'rgba(148, 163, 184, 0.22)' },
          ticks: { color: '#475569', font: { size: 10 }, callback: rpFullRaw },
        },
      },
    }),
    []
  );

  return (
    <div className="space-y-5">
      {/* Grafik Perbandingan Utama dengan Filter Pengeluaran / Pemasukan */}
      <div className="glass-card p-5 rounded-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
          <div>
            <h3 className="font-bold text-sm text-slate-900">
              Kurva Perbandingan: {labelKapital} Aktual vs Moving Average vs Exponential Smoothing
            </h3>
            <p className="text-[11px] text-slate-600">
              Menampilkan respons kedua metode terhadap fluktuasi {labelKecil} harian Anda
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl bg-white/55 backdrop-blur-sm p-1 border border-white/80">
              <button
                type="button"
                onClick={() => setMode('pengeluaran')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === 'pengeluaran'
                    ? 'bg-blue-700 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                Pengeluaran
              </button>
              <button
                type="button"
                onClick={() => setMode('pemasukan')}
                className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                  mode === 'pemasukan'
                    ? 'bg-sky-600 text-white shadow-xs'
                    : 'text-slate-700 hover:text-slate-950'
                }`}
              >
                Pemasukan
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-emerald-500" /> Aktual
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 bg-blue-600" /> Moving Average
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-3 h-0.5 border-t-2 border-dashed border-orange-600" /> Exponential Smoothing
              </span>
            </div>
          </div>
        </div>

        <div className="relative h-72">
          <Line data={lineChartData} options={lineChartOptions} />
        </div>
      </div>

      {/* Baris Bawah: Grafik 3 Batang (Aktual vs MA vs ES) & Tabel Harian */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 glass-card p-5 rounded-2xl">
          <div className="flex flex-wrap items-start justify-between gap-2 mb-3">
            <div>
              <h3 className="font-bold text-sm text-slate-900">
                Perbandingan Harian {labelKapital} (Aktual vs MA vs ES)
              </h3>
              <p className="text-[11px] text-slate-600">
                Nilai harian {rangeDesc} selaras dengan kurva di atas
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-sky-400/15 text-sky-900 border border-sky-300/60 backdrop-blur-sm text-[10px] font-bold">
              {hasNovData ? 'DATA NOVEMBER' : 'DATA TERBARU'}
            </span>
          </div>
          <div className="relative h-56">
            <Bar data={futureChartData} options={futureChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-5 glass-card p-5 rounded-2xl flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-2">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Tabel Harian (MA vs ES)</h3>
              <p className="text-[11px] text-slate-600">
                Angka harian {labelKecil} ({rangeShort})
              </p>
            </div>
            <span className="text-[10px] font-semibold text-sky-900 bg-sky-400/15 border border-sky-300/60 px-2 py-0.5 rounded">
              {hasNovData ? 'Nov 2026' : '7 Hari'}
            </span>
          </div>
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-xs text-left">
              <thead className="border-b border-slate-300/60 text-slate-600">
                <tr>
                  <th className="py-2 font-semibold">Tanggal</th>
                  <th className="py-2 font-semibold text-right text-blue-800">MA (n={windowVal})</th>
                  <th className="py-2 font-semibold text-right text-orange-800">ES (α={alphaVal})</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {activeFuture.length === 0 ? (
                  <tr>
                    <td colSpan="3" className="py-6 text-center text-slate-500">
                      Belum ada data {labelKecil} {hasNovData ? 'November' : 'harian'}.
                    </td>
                  </tr>
                ) : (
                  activeFuture.map((r) => (
                    <tr key={r.tanggal} className="hover:bg-white/45 transition">
                      <td className="py-2 text-slate-800 font-medium">{formatTanggalIndo(r.tanggal)}</td>
                      <td className="py-2 text-right font-semibold text-blue-950">{rpFullRaw(r.prediksi_ma)}</td>
                      <td className="py-2 text-right font-semibold text-orange-950">{rpFullRaw(r.prediksi_es)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
