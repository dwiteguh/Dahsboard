import React, { useMemo } from 'react';
import { Line, Pie, Bar } from 'react-chartjs-2';
import { formatNumberId, formatTanggalPendek, rpFullRaw, rpShort } from '../utils/formatters';

const PIE_COLORS = ['#1e3a8a', '#ea580c', '#64748b', '#0284c7', '#10b981', '#8b5cf6'];

export default function TabUtama({ metrics }) {
  const {
    totalPemasukan,
    totalPengeluaran,
    saldoBersih,
    jumlahTransaksi,
    perKategori,
    perKategoriMasuk,
    metodeTanpaSaldo,
    totalMetodeTanpaSaldo,
    trenHarian,
    perMinggu,
    recentTransactions,
  } = metrics;

  const trenChartData = useMemo(() => {
    return {
      labels: trenHarian.map((d) => (d.tanggal || '').slice(5)),
      datasets: [
        {
          label: 'Pemasukan',
          data: trenHarian.map((d) => Number(d.pemasukan || 0)),
          borderColor: '#0284c7',
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            const bottom = chartArea ? chartArea.bottom : 260;
            const grad = ctx.createLinearGradient(0, 0, 0, bottom);
            grad.addColorStop(0, 'rgba(14, 165, 233, 0.32)');
            grad.addColorStop(1, 'rgba(14, 165, 233, 0.01)');
            return grad;
          },
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: 2.5,
          pointHoverRadius: 6,
          pointBackgroundColor: '#0284c7',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
        },
        {
          label: 'Pengeluaran',
          data: trenHarian.map((d) => Number(d.pengeluaran || 0)),
          borderColor: '#1e3a8a',
          backgroundColor: (context) => {
            const { ctx, chartArea } = context.chart;
            const bottom = chartArea ? chartArea.bottom : 260;
            const grad = ctx.createLinearGradient(0, 0, 0, bottom);
            grad.addColorStop(0, 'rgba(30, 58, 138, 0.24)');
            grad.addColorStop(1, 'rgba(30, 58, 138, 0.01)');
            return grad;
          },
          borderWidth: 2.5,
          fill: true,
          tension: 0.35,
          pointRadius: 2.5,
          pointHoverRadius: 6,
          pointBackgroundColor: '#1e3a8a',
          pointBorderColor: '#ffffff',
          pointBorderWidth: 1.5,
        },
      ],
    };
  }, [trenHarian]);

  const trenChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: 'index',
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          titleColor: '#f8fafc',
          bodyColor: '#e2e8f0',
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            title: (items) => `Tanggal ${items[0]?.label || ''}`,
            label: (ctx) => ` ${ctx.dataset.label}: ${rpFullRaw(ctx.raw)}`,
            afterBody: (items) => {
              const idx = items[0]?.dataIndex ?? 0;
              const row = trenHarian[idx] || {};
              const selisih = Number(row.pemasukan || 0) - Number(row.pengeluaran || 0);
              const tanda = selisih >= 0 ? '+' : '-';
              return [` Selisih Hari: ${tanda}${rpFullRaw(Math.abs(selisih))}`];
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxRotation: 40,
            minRotation: 0,
            autoSkip: true,
            maxTicksLimit: 12,
            color: '#475569',
            font: { size: 10 },
          },
        },
        y: {
          beginAtZero: true,
          border: { display: false },
          grid: { color: 'rgba(148, 163, 184, 0.22)' },
          ticks: {
            color: '#475569',
            font: { size: 10 },
            callback: rpFullRaw,
          },
        },
      },
    }),
    [trenHarian]
  );

  const metodeChartData = useMemo(
    () => ({
      labels: metodeTanpaSaldo.map((m) => m.label),
      datasets: [
        {
          data: metodeTanpaSaldo.map((m) => m.value),
          backgroundColor: metodeTanpaSaldo.map((_, i) => PIE_COLORS[i % PIE_COLORS.length]),
          borderWidth: 2,
          borderColor: 'rgba(255, 255, 255, 0.85)',
        },
      ],
    }),
    [metodeTanpaSaldo]
  );

  const metodeChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: '#0f172a',
          padding: 10,
          cornerRadius: 8,
          callbacks: {
            label: (ctx) => ` ${ctx.label}: ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
    }),
    []
  );

  const katKeluarChartData = useMemo(
    () => ({
      labels: perKategori.map((k) => k.label),
      datasets: [
        {
          label: 'Pengeluaran',
          data: perKategori.map((k) => k.value),
          backgroundColor: '#1e3a8a',
          borderRadius: 5,
          maxBarThickness: 16,
        },
      ],
    }),
    [perKategori]
  );

  const katKeluarOptions = useMemo(
    () => ({
      indexAxis: 'y',
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.20)' },
          ticks: { font: { size: 9 }, color: '#475569', callback: rpShort },
        },
        y: {
          grid: { display: false },
          ticks: { font: { size: 10 }, color: '#334155' },
        },
      },
    }),
    []
  );

  const katMasukChartData = useMemo(
    () => ({
      labels: perKategoriMasuk.map((k) => k.label),
      datasets: [
        {
          label: 'Pemasukan',
          data: perKategoriMasuk.map((k) => k.value),
          backgroundColor: '#0284c7',
          borderRadius: 5,
          maxBarThickness: 28,
        },
      ],
    }),
    [perKategoriMasuk]
  );

  const katMasukOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 9 }, color: '#334155', maxRotation: 25, minRotation: 0 },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.20)' },
          ticks: { font: { size: 9 }, color: '#475569', callback: rpShort },
        },
      },
    }),
    []
  );

  const mingguChartData = useMemo(
    () => ({
      labels: perMinggu.map((d) => String(d.minggu || '').replace('Minggu ', 'M')),
      datasets: [
        {
          label: 'Pemasukan',
          data: perMinggu.map((d) => d.pemasukan),
          backgroundColor: '#0284c7',
          borderRadius: 4,
        },
        {
          label: 'Pengeluaran',
          data: perMinggu.map((d) => d.pengeluaran),
          backgroundColor: '#1e3a8a',
          borderRadius: 4,
        },
      ],
    }),
    [perMinggu]
  );

  const mingguChartOptions = useMemo(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: 'bottom',
          labels: { boxWidth: 10, font: { size: 10 } },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${rpFullRaw(ctx.raw)}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { font: { size: 10 }, color: '#334155' },
        },
        y: {
          beginAtZero: true,
          grid: { color: 'rgba(148, 163, 184, 0.20)' },
          ticks: { font: { size: 9 }, color: '#475569', callback: rpShort },
        },
      },
    }),
    []
  );

  return (
    <div className="space-y-4">
      {/* 4 Kartu KPI Utama */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Pemasukan</div>
          <div className="text-2xl font-bold text-emerald-700 mt-2">
            Rp {formatNumberId(totalPemasukan)}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Pengeluaran</div>
          <div className="text-2xl font-bold text-rose-700 mt-2">
            Rp {formatNumberId(totalPengeluaran)}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Saldo</div>
          <div className="text-2xl font-bold text-blue-800 mt-2">
            Rp {formatNumberId(saldoBersih)}
          </div>
        </div>
        <div className="glass-card rounded-2xl p-5">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-600">Jumlah Transaksi</div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{jumlahTransaksi}</div>
        </div>
      </div>

      {/* Baris Tengah: Tren Harian & Metode Bayar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className="lg:col-span-7 glass-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Tren Arus Kas Harian</h3>
              <p className="text-[11px] text-slate-600">
                Pemasukan vs Pengeluaran per Tanggal (hover untuk detail Rupiah)
              </p>
            </div>
            <div className="flex items-center gap-3 text-[11px] font-medium text-slate-700">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-sky-500" /> Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-blue-900" /> Pengeluaran
              </span>
            </div>
          </div>
          <div className="relative h-64">
            <Line data={trenChartData} options={trenChartOptions} />
          </div>
        </div>

        <div className="lg:col-span-5 glass-card rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Nominal per Metode Bayar</h3>
              <p className="text-[11px] text-slate-600">Distribusi mbanking, cash &amp; qris</p>
            </div>
            <div className="text-right shrink-0">
              <div className="text-[10px] font-semibold uppercase tracking-wide text-slate-500">Total Nominal</div>
              <div className="text-base font-bold text-blue-800">
                Rp {formatNumberId(totalMetodeTanpaSaldo)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-4 my-auto">
            <div className="sm:col-span-6 relative h-44 max-w-[190px] w-full mx-auto">
              <Pie data={metodeChartData} options={metodeChartOptions} />
            </div>

            <div className="sm:col-span-6 space-y-2">
              {metodeTanpaSaldo.map((item) => {
                const persen =
                  totalMetodeTanpaSaldo > 0 ? Math.round((item.value / totalMetodeTanpaSaldo) * 100) : 0;
                return (
                  <div key={item.label} className="glass-soft px-3 py-2 rounded-xl">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="uppercase font-semibold text-slate-700">{item.label}</span>
                      <span className="text-[10px] font-semibold text-sky-800">{persen}%</span>
                    </div>
                    <div className="text-xs font-bold text-slate-900 mt-0.5">
                      Rp {formatNumberId(item.value)}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Baris Bawah: 3 Grafik Ringkasan & Riwayat Transaksi Terbaru */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="glass-card rounded-2xl p-4 flex flex-col">
          <div className="mb-2">
            <h3 className="text-xs font-bold text-slate-900">Pengeluaran per Kategori</h3>
            <p className="text-[11px] text-slate-600">Urutan nominal terbesar</p>
          </div>
          <div className="relative h-56">
            <Bar data={katKeluarChartData} options={katKeluarOptions} />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex flex-col">
          <div className="mb-2">
            <h3 className="text-xs font-bold text-slate-900">Pemasukan per Kategori</h3>
            <p className="text-[11px] text-slate-600">Sumber dana masuk</p>
          </div>
          <div className="relative h-56">
            <Bar data={katMasukChartData} options={katMasukOptions} />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex flex-col">
          <div className="mb-2">
            <h3 className="text-xs font-bold text-slate-900">Arus Kas per Minggu</h3>
            <p className="text-[11px] text-slate-600">Pemasukan vs Pengeluaran</p>
          </div>
          <div className="relative h-56">
            <Bar data={mingguChartData} options={mingguChartOptions} />
          </div>
        </div>

        <div className="glass-card rounded-2xl p-4 flex flex-col h-72">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-bold text-slate-900">Riwayat Transaksi Terbaru</h3>
            <span className="text-[10px] font-medium text-slate-500">Scroll</span>
          </div>
          <div className="overflow-y-auto flex-1 pr-1">
            <table className="w-full text-[11px] text-left">
              <thead className="sticky top-0 bg-white/75 backdrop-blur-md border-b border-white/80 text-slate-600">
                <tr>
                  <th className="py-1.5 font-semibold">Tanggal</th>
                  <th className="py-1.5 font-semibold">Kategori</th>
                  <th className="py-1.5 font-semibold text-right">Nominal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/60">
                {recentTransactions.length > 0 ? (
                  recentTransactions.map((trx, idx) => (
                    <tr key={trx.id ?? idx} className="hover:bg-white/40 transition">
                      <td className="py-1.5 whitespace-nowrap text-slate-700">
                        {formatTanggalPendek(trx.tanggal)}
                      </td>
                      <td className="py-1.5 capitalize text-slate-800 truncate max-w-[90px]" title={trx.kategori}>
                        <span
                          className={`inline-block w-1.5 h-1.5 rounded-full mr-1 ${
                            trx.tipe_transaksi === 'pemasukan' ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {trx.kategori}
                      </td>
                      <td className="py-1.5 text-right font-semibold whitespace-nowrap text-slate-900">
                        Rp {formatNumberId(trx.nominal)}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="3" className="py-6 text-center text-slate-500">
                      Belum ada data transaksi.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
