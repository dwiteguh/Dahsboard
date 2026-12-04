// Port of App\Services\FinanceDashboardService and App\Http\Controllers\FinanceDashboardController

const addDaysIso = (isoDate, days) => {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days));
  return dt.toISOString().slice(0, 10);
};

const getDayOfMonth = (isoDate) => {
  const parts = String(isoDate || '').split('-');
  return parts.length === 3 ? parseInt(parts[2], 10) || 1 : 1;
};

export function buildDailySeries(transactions, tipe = 'pengeluaran') {
  const grouped = new Map();

  for (const t of transactions) {
    if (String(t.tipe_transaksi || '').toLowerCase() !== tipe) continue;
    const key = String(t.tanggal || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
    grouped.set(key, (grouped.get(key) || 0) + Number(t.nominal || 0));
  }

  if (grouped.size === 0) return [];

  const keys = Array.from(grouped.keys()).sort();
  const minKey = keys[0];
  const maxKey = keys[keys.length - 1];

  const daily = [];
  let cursor = minKey;
  let guard = 0;
  while (cursor <= maxKey && guard < 2000) {
    daily.push({
      tanggal: cursor,
      aktual: grouped.get(cursor) || 0,
    });
    cursor = addDaysIso(cursor, 1);
    guard++;
  }

  return daily;
}

export function buildDailyExpenses(transactions) {
  return buildDailySeries(transactions, 'pengeluaran');
}

export function forecastDual(dailySeries, window = 7, alpha = 0.3, horizon = 7) {
  if (!dailySeries || dailySeries.length === 0) {
    return {
      series: [],
      future_projection: [],
      mae_ma: 0,
      mae_es: 0,
    };
  }

  const win = Math.max(1, Math.trunc(window));
  const alp = Math.min(0.99, Math.max(0.01, Number(alpha)));
  const hor = Math.max(0, Math.trunc(horizon));

  const rows = [];
  let prevSes = null;
  const maErrors = [];
  const sesErrors = [];

  for (let idx = 0; idx < dailySeries.length; idx++) {
    const item = dailySeries[idx];
    const aktual = Number(item.aktual || 0);

    const startIdx = Math.max(0, idx - win + 1);
    const slice = dailySeries.slice(startIdx, idx + 1);
    const sma = slice.reduce((acc, s) => acc + Number(s.aktual || 0), 0) / Math.max(1, slice.length);

    const ses = prevSes === null ? aktual : alp * aktual + (1 - alp) * prevSes;
    prevSes = ses;

    maErrors.push(Math.abs(aktual - sma));
    sesErrors.push(Math.abs(aktual - ses));

    rows.push({
      tanggal: item.tanggal,
      aktual: Math.round(aktual),
      moving_average: Math.round(sma),
      exponential_smoothing: Math.round(ses),
    });
  }

  const lastAktualSeries = dailySeries.map((d) => Number(d.aktual || 0));
  const lastDate = dailySeries[dailySeries.length - 1].tanggal;
  const lastSes = Number(prevSes || 0);
  const future = [];

  for (let h = 1; h <= hor; h++) {
    const startIdx = Math.max(0, lastAktualSeries.length - win);
    const slice = lastAktualSeries.slice(startIdx);
    const nextSma = slice.reduce((a, b) => a + b, 0) / Math.max(1, slice.length);

    future.push({
      tanggal: addDaysIso(lastDate, h),
      prediksi_ma: Math.round(nextSma),
      prediksi_es: Math.round(lastSes),
    });
  }

  return {
    series: rows,
    future_projection: future,
    mae_ma: maErrors.length ? Math.round(maErrors.reduce((a, b) => a + b, 0) / maErrors.length) : 0,
    mae_es: sesErrors.length ? Math.round(sesErrors.reduce((a, b) => a + b, 0) / sesErrors.length) : 0,
  };
}

export function forecastNovember(transactions, window = 7, alpha = 0.3, horizon = 7, tipe = 'pengeluaran') {
  const novTransactions = transactions.filter((t) => String(t.tanggal || '').startsWith('2026-11'));
  const novDaily = buildDailySeries(novTransactions, tipe);
  const result = forecastDual(novDaily, window, alpha, horizon);

  result.future_projection = result.future_projection.map((row, idx) => ({
    ...row,
    tanggal: addDaysIso('2026-11-01', idx),
  }));

  return result;
}

export function computeDashboardMetrics(allTransactions, { bulan = 'semua', window = 7, alpha = 0.3 } = {}) {
  const sortedAll = [...allTransactions].sort((a, b) => {
    const cmp = String(a.tanggal).localeCompare(String(b.tanggal));
    if (cmp !== 0) return cmp;
    return (a.id || 0) - (b.id || 0);
  });

  const transactions =
    bulan !== 'semua' && /^\d{4}-\d{2}$/.test(bulan)
      ? sortedAll.filter((t) => String(t.tanggal || '').startsWith(bulan))
      : sortedAll;

  let totalPemasukan = 0;
  let totalPengeluaran = 0;

  const perKategoriMap = new Map();
  const perKategoriMasukMap = new Map();
  const perMetodeMap = new Map();
  const trenHarianMap = new Map();
  const perMingguMap = new Map();

  for (const t of transactions) {
    const nom = Number(t.nominal || 0);
    const tipe = String(t.tipe_transaksi || '').toLowerCase();
    const kat = String(t.kategori || '').trim().toLowerCase() || 'lainnya';
    const met = String(t.metode_bayar || '').trim() || 'lainnya';
    const tgl = String(t.tanggal || '').slice(0, 10);

    if (tipe === 'pemasukan') {
      totalPemasukan += nom;
      perKategoriMasukMap.set(kat, (perKategoriMasukMap.get(kat) || 0) + nom);
    } else if (tipe === 'pengeluaran') {
      totalPengeluaran += nom;
      perKategoriMap.set(kat, (perKategoriMap.get(kat) || 0) + nom);
    }

    perMetodeMap.set(met, (perMetodeMap.get(met) || 0) + nom);

    if (!trenHarianMap.has(tgl)) {
      trenHarianMap.set(tgl, { tanggal: tgl, pemasukan: 0, pengeluaran: 0 });
    }
    const dayRow = trenHarianMap.get(tgl);
    if (tipe === 'pemasukan') dayRow.pemasukan += nom;
    if (tipe === 'pengeluaran') dayRow.pengeluaran += nom;

    const mingguKey = 'Minggu ' + Math.ceil(getDayOfMonth(tgl) / 7);
    if (!perMingguMap.has(mingguKey)) {
      perMingguMap.set(mingguKey, { minggu: mingguKey, pemasukan: 0, pengeluaran: 0 });
    }
    const weekRow = perMingguMap.get(mingguKey);
    if (tipe === 'pemasukan') weekRow.pemasukan += nom;
    if (tipe === 'pengeluaran') weekRow.pengeluaran += nom;
  }

  const saldoBersih = totalPemasukan - totalPengeluaran;
  const jumlahTransaksi = transactions.length;

  const sortMapDesc = (map) =>
    Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([label, value]) => ({ label, value: Math.round(value) }));

  const perKategori = sortMapDesc(perKategoriMap);
  const perKategoriMasuk = sortMapDesc(perKategoriMasukMap);
  const perMetode = sortMapDesc(perMetodeMap);

  const metodeTanpaSaldo = perMetode.filter((m) => m.label.toLowerCase() !== 'saldo');
  const totalMetodeTanpaSaldo = metodeTanpaSaldo.reduce((acc, m) => acc + m.value, 0);

  const trenHarian = Array.from(trenHarianMap.values()).sort((a, b) => a.tanggal.localeCompare(b.tanggal));
  const perMinggu = Array.from(perMingguMap.values()).sort((a, b) => a.minggu.localeCompare(b.minggu));

  const recentTransactions = [...transactions]
    .sort((a, b) => String(b.tanggal).localeCompare(String(a.tanggal)))
    .slice(0, 30);

  const dailyExpenses = buildDailyExpenses(transactions);
  const forecast = forecastDual(dailyExpenses, window, alpha);
  const forecastNov = forecastNovember(sortedAll, window, alpha, 7);

  const dailyIncome = buildDailySeries(transactions, 'pemasukan');
  const forecastPemasukan = forecastDual(dailyIncome, window, alpha);
  const forecastPemasukanNov = forecastNovember(sortedAll, window, alpha, 7, 'pemasukan');

  // Available months in sortedAll
  const availableMonthsSet = new Set();
  for (const t of sortedAll) {
    const ym = String(t.tanggal || '').slice(0, 7);
    if (/^\d{4}-\d{2}$/.test(ym)) availableMonthsSet.add(ym);
  }
  const availableMonths = Array.from(availableMonthsSet).sort();

  return {
    totalPemasukan,
    totalPengeluaran,
    saldoBersih,
    jumlahTransaksi,
    perKategori,
    perKategoriMasuk,
    perMetode,
    metodeTanpaSaldo,
    totalMetodeTanpaSaldo,
    trenHarian,
    perMinggu,
    recentTransactions,
    forecast,
    forecastNov,
    forecastPemasukan,
    forecastPemasukanNov,
    availableMonths,
  };
}

export function computeSidebarMetrics({ saldoBersih, totalPemasukan, trenHarianCount, targetSaldo, sisaHari, estimasiMasuk }) {
  const aktifTarget = Math.max(0, Number(targetSaldo ?? 1000000));
  const aktifHari = Math.max(1, Math.min(60, Math.trunc(Number(sisaHari ?? 15))));
  const aktifMasuk = Math.max(0, Number(estimasiMasuk ?? 0));

  const jumlahHari = Math.max(1, trenHarianCount || 1);
  const rataMasukSidebar = aktifMasuk > 0 ? aktifMasuk : Number(totalPemasukan || 0) / jumlahHari;
  const danaLuarSidebar = Math.max(0, Number(saldoBersih || 0) - aktifTarget);
  const plafonSidebar = 150000;
  const faktorSidebar = Math.min(1.0, aktifHari / 30);

  let batasAdaptifSidebar;
  if (danaLuarSidebar > 0) {
    batasAdaptifSidebar = (danaLuarSidebar / aktifHari) * Math.min(1.0, 0.85 + faktorSidebar * 0.15);
  } else {
    batasAdaptifSidebar = Math.min(rataMasukSidebar * 0.35 * faktorSidebar, plafonSidebar);
  }

  return {
    aktifTargetSidebar: aktifTarget,
    aktifHariSidebar: aktifHari,
    aktifMasukSidebar: aktifMasuk,
    batasAdaptifSidebar: Math.round(Math.max(0, batasAdaptifSidebar)),
  };
}

export function computeOptimasiMetrics({ saldoBersih, totalPemasukan, trenHarianCount, targetSaldo, sisaHari, estimasiMasuk }) {
  const target = Math.max(0, Number(targetSaldo ?? 1000000));
  const durasiHari = Math.max(1, Math.min(365, Math.trunc(Number(sisaHari ?? 15))));
  const manualMasukPerHariDipakai = Number(estimasiMasuk || 0) > 0;
  const manualMasukPerHari = manualMasukPerHariDipakai ? Math.max(0, Number(estimasiMasuk)) : 0;

  const maxKebutuhanHari = Math.max(30, durasiHari);
  const pola = [0.65, 0.9, 1.2, 0.8, 1.35, 1.1, 0.65];

  const selisihSaldoTarget = Number(saldoBersih || 0) - target;
  const kelebihanSaldo = Math.max(0, selisihSaldoTarget);

  let estTerpilih = [];
  let estimasiMasukDipakai = 0;
  let rataMasukPerHari = 0;

  if (manualMasukPerHariDipakai) {
    const listEstHarian = Array.from({ length: maxKebutuhanHari }, (_, idx) =>
      Math.round(manualMasukPerHari * (pola[idx % pola.length] ?? 1.0))
    );
    estTerpilih = listEstHarian.slice(0, durasiHari);
    const sumTerpilih = estTerpilih.reduce((a, b) => a + b, 0);
    const selisihDurasi = Math.round(manualMasukPerHari * durasiHari) - sumTerpilih;
    if (estTerpilih.length > 0 && selisihDurasi !== 0) {
      const lastIdx = estTerpilih.length - 1;
      estTerpilih[lastIdx] = Math.max(0, estTerpilih[lastIdx] + selisihDurasi);
    }
    estimasiMasukDipakai = estTerpilih.reduce((a, b) => a + b, 0);
    rataMasukPerHari = Math.round(manualMasukPerHari);
  } else {
    const jumlahHariData = Math.max(1, trenHarianCount || 1);
    const baseRata = Number(totalPemasukan || 0) / jumlahHariData;
    const listEstHarian = Array.from({ length: maxKebutuhanHari }, (_, idx) =>
      Math.round(baseRata * (pola[idx % pola.length] ?? 1))
    );
    estTerpilih = listEstHarian.slice(0, durasiHari);
    estimasiMasukDipakai = estTerpilih.reduce((a, b) => a + b, 0);
    rataMasukPerHari = durasiHari > 0 ? Math.round(estimasiMasukDipakai / durasiHari) : 0;
  }

  const minEstHarian = estTerpilih.length > 0 ? Math.min(...estTerpilih) : 0;
  const maxEstHarian = estTerpilih.length > 0 ? Math.max(...estTerpilih) : 0;

  const plafonBelanjaHarianTerkunci = 150000;
  const hitungBatasHarian = (hari, rataMasukHari) => {
    const hariAman = Math.max(1, hari);
    const faktorDurasi = Math.min(1.0, hariAman / 30);

    if (kelebihanSaldo > 0) {
      const dariKelebihan = (kelebihanSaldo / hariAman) * faktorDurasi;
      const dariPemasukan = rataMasukHari * 0.35 * faktorDurasi;
      return Math.round(Math.min(Math.max(dariKelebihan, dariPemasukan), plafonBelanjaHarianTerkunci));
    }

    const batasDariPemasukan = rataMasukHari * 0.35 * faktorDurasi;
    return Math.round(Math.min(batasDariPemasukan, plafonBelanjaHarianTerkunci));
  };

  const batasIdeal = hitungBatasHarian(durasiHari, rataMasukPerHari);
  const batasHarian7Hari = hitungBatasHarian(7, rataMasukPerHari);

  const totalProyeksiKeTarget = Number(saldoBersih || 0) + estimasiMasukDipakai;
  const danaTersedia = totalProyeksiKeTarget - target;
  const persenTarget = target > 0 ? Math.min(100, Math.max(0, Math.round((totalProyeksiKeTarget / target) * 100))) : 100;

  const skenario = [7, 14, 30].map((hari) => {
    const estMasukSimulasi = Math.round(rataMasukPerHari * hari);
    const simulasiHarian = hitungBatasHarian(hari, rataMasukPerHari);
    const kurangDanaHari = Math.max(0, target - (Number(saldoBersih || 0) + estMasukSimulasi));
    return {
      hari,
      estMasukSimulasi,
      simulasiHarian,
      kurangDanaHari,
      isAktif: durasiHari === hari,
    };
  });

  return {
    targetSaldo: target,
    durasiHari,
    manualMasukPerHariDipakai,
    manualMasukPerHari,
    estTerpilih,
    estimasiMasukDipakai,
    rataMasukPerHari,
    minEstHarian,
    maxEstHarian,
    batasIdeal,
    batasHarian7Hari,
    totalProyeksiKeTarget,
    danaTersedia,
    persenTarget,
    skenario,
  };
}

export function computeAdaptifMetrics({ saldoBersih, totalPemasukan, trenHarianCount, targetSaldo, sisaHari, estimasiMasuk }) {
  const targetRencana = Math.max(0, Number(targetSaldo ?? 1000000));
  const hariSimulasi = Math.max(1, Math.min(60, Math.trunc(Number(sisaHari ?? 15))));
  const inputMasukHarian = Math.max(0, Number(estimasiMasuk ?? 0));

  const jumlahHariData = Math.max(1, trenHarianCount || 1);
  const rataMasukHarian = inputMasukHarian > 0 ? inputMasukHarian : Number(totalPemasukan || 0) / jumlahHariData;

  const danaLuarTarget = Math.max(0, Number(saldoBersih || 0) - targetRencana);
  const kurangKeTarget = Math.max(0, targetRencana - Number(saldoBersih || 0));
  const plafonHarian = 150000;
  const faktorDurasi = Math.min(1.0, hariSimulasi / 30);

  let batasAdaptifRaw;
  if (danaLuarTarget > 0) {
    batasAdaptifRaw = (danaLuarTarget / hariSimulasi) * Math.min(1.0, 0.85 + faktorDurasi * 0.15);
  } else {
    batasAdaptifRaw = Math.min(rataMasukHarian * 0.35 * faktorDurasi, plafonHarian);
  }

  const batasHarianTetap = Math.round(Math.max(0, batasAdaptifRaw));

  const barisMundur = [];
  const labelsMundur = [];
  let kumulatif = 0;

  for (let step = 1; step <= hariSimulasi; step++) {
    const sisaHariMundur = hariSimulasi - step + 1;
    kumulatif += batasHarianTetap;

    labelsMundur.push(`Hari ${step} (Sisa ${sisaHariMundur}h)`);
    barisMundur.push({
      hari_ke: step,
      sisa_mundur: sisaHariMundur,
      batas_harian: batasHarianTetap,
      kumulatif,
    });
  }

  const totalRencanaSimulasi = batasHarianTetap * hariSimulasi;
  const persenTarget =
    targetRencana > 0 ? Math.min(100, Math.max(0, Math.round((Number(saldoBersih || 0) / targetRencana) * 100))) : 100;

  const statusAdaptif =
    danaLuarTarget > 0 ? 'Dana Aman' : rataMasukHarian > 0 ? 'Mode Hemat' : 'Perlu Tambah Dana';

  return {
    targetRencana,
    hariSimulasi,
    inputMasukHarian,
    danaLuarTarget,
    kurangKeTarget,
    batasHarianTetap,
    barisMundur,
    labelsMundur,
    seriesKumulatifMundur: barisMundur.map((b) => b.kumulatif),
    totalRencanaSimulasi,
    persenTarget,
    statusAdaptif,
  };
}
