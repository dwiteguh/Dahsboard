import React, { useEffect, useMemo, useState } from 'react';
import defaultTransactions from './data/defaultTransactions.json';
import { computeDashboardMetrics, computeSidebarMetrics } from './services/financeService';
import { exportTransactionsToCsv, parseGoogleSheetsUrl, parseImportedFile } from './services/importExportService';
import Sidebar from './components/Sidebar';
import TopBar from './components/TopBar';
import ImportModal from './components/ImportModal';
import TabUtama from './components/TabUtama';
import TabPrediksi from './components/TabPrediksi';
import TabOptimasi from './components/TabOptimasi';
import TabAdaptif from './components/TabAdaptif';

const SIDEBAR_STORAGE_KEY = 'dashboard_sidebar_collapsed';
const IMPORT_ACTIVE_KEY = 'finance_import_active';
const IMPORT_ROWS_KEY = 'finance_sim_rows';
const VALID_TABS = ['utama', 'prediksi', 'optimasi', 'adaptif'];

function readInitialQuery() {
  const params = new URLSearchParams(window.location.search);
  const rawTab = params.get('tab') || 'utama';
  const tab = VALID_TABS.includes(rawTab) ? rawTab : 'utama';
  const bulan = params.get('bulan') || 'semua';
  const windowVal = Math.max(1, parseInt(params.get('window') || '7', 10) || 7);
  const alphaVal = Math.min(0.99, Math.max(0.01, parseFloat(params.get('alpha') || '0.3') || 0.3));
  const targetSaldo = Math.max(0, parseFloat(params.get('target_saldo') || '1000000') || 0);
  const estimasiMasuk = Math.max(0, parseFloat(params.get('estimasi_masuk') || '0') || 0);
  const sisaHari = Math.max(1, parseInt(params.get('sisa_hari') || '15', 10) || 15);
  return { tab, bulan, windowVal, alphaVal, targetSaldo, estimasiMasuk, sisaHari };
}

function readInitialImportState() {
  try {
    const active = localStorage.getItem(IMPORT_ACTIVE_KEY) === '1';
    if (!active) return { active: false, rows: null };
    const raw = localStorage.getItem(IMPORT_ROWS_KEY);
    const parsed = raw ? JSON.parse(raw) : null;
    if (Array.isArray(parsed) && parsed.length > 0) {
      return { active: true, rows: parsed };
    }
  } catch {
    // ignore corrupted localStorage
  }
  return { active: false, rows: null };
}

export default function App() {
  const initialQuery = useMemo(() => readInitialQuery(), []);
  const initialImport = useMemo(() => readInitialImportState(), []);

  const [tab, setTab] = useState(initialQuery.tab);
  const [bulan, setBulan] = useState(initialQuery.bulan);
  const [windowVal] = useState(initialQuery.windowVal);
  const [alphaVal] = useState(initialQuery.alphaVal);
  const [targetSaldo, setTargetSaldo] = useState(initialQuery.targetSaldo);
  const [estimasiMasuk, setEstimasiMasuk] = useState(initialQuery.estimasiMasuk);
  const [sisaHari, setSisaHari] = useState(initialQuery.sisaHari);

  const [isImportActive, setIsImportActive] = useState(initialImport.active);
  const [importedRows, setImportedRows] = useState(initialImport.rows);

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem(SIDEBAR_STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  const [successMsg, setSuccessMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Sync URL query params
  useEffect(() => {
    const params = new URLSearchParams();
    params.set('tab', tab);
    if (tab === 'utama' && bulan && bulan !== 'semua') {
      params.set('bulan', bulan);
    }
    params.set('window', String(windowVal));
    params.set('alpha', String(alphaVal));
    params.set('target_saldo', String(Math.round(targetSaldo)));
    params.set('sisa_hari', String(Math.round(sisaHari)));
    if (estimasiMasuk > 0) {
      params.set('estimasi_masuk', String(Math.round(estimasiMasuk)));
    }
    const nextUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.replaceState(null, '', nextUrl);
  }, [tab, bulan, windowVal, alphaVal, targetSaldo, sisaHari, estimasiMasuk]);

  const activeTransactions = useMemo(() => {
    if (isImportActive && Array.isArray(importedRows) && importedRows.length > 0) {
      return importedRows;
    }
    return defaultTransactions;
  }, [isImportActive, importedRows]);

  // Tab selain 'utama' selalu "Tanpa Filter Periode" seperti versi Laravel
  const effectiveBulan = tab === 'utama' ? bulan : 'semua';

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(activeTransactions, {
        bulan: effectiveBulan,
        window: windowVal,
        alpha: alphaVal,
      }),
    [activeTransactions, effectiveBulan, windowVal, alphaVal]
  );

  const sidebarMetrics = useMemo(
    () =>
      computeSidebarMetrics({
        saldoBersih: metrics.saldoBersih,
        totalPemasukan: metrics.totalPemasukan,
        trenHarianCount: metrics.trenHarian.length,
        targetSaldo,
        sisaHari,
        estimasiMasuk,
      }),
    [metrics.saldoBersih, metrics.totalPemasukan, metrics.trenHarian.length, targetSaldo, sisaHari, estimasiMasuk]
  );

  const handleToggleCollapse = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? '1' : '0');
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleSelectTab = (nextTab) => {
    setTab(nextTab);
    if (nextTab !== 'utama') {
      setBulan('semua');
    }
  };

  const handleApplyOptimasi = ({ targetSaldo: nextTarget, estimasiMasuk: nextMasuk, sisaHari: nextHari }) => {
    setTargetSaldo(nextTarget);
    setEstimasiMasuk(nextMasuk);
    setSisaHari(nextHari);
  };

  const handleSubmitImport = async ({ file, sheetsUrl }) => {
    setErrorMsg('');
    setSuccessMsg('');

    if (!file && !sheetsUrl) {
      setErrorMsg('Pilih file (.csv, .txt, .json, .xls, .xlsx) atau masukkan link Google Sheets terlebih dahulu.');
      return false;
    }

    setIsImporting(true);
    try {
      const { validRows, skippedCount } =
        sheetsUrl && !file ? await parseGoogleSheetsUrl(sheetsUrl) : await parseImportedFile(file);

      setImportedRows(validRows);
      setIsImportActive(true);
      setBulan('semua');

      try {
        localStorage.setItem(IMPORT_ACTIVE_KEY, '1');
        localStorage.setItem(IMPORT_ROWS_KEY, JSON.stringify(validRows));
      } catch {
        // ignore quota errors
      }

      let msg = `Dasbor sementara menampilkan ${validRows.length} data hasil import. Data asli Anda tetap aman — klik "Hapus Data Import" kapan saja untuk kembali ke awal.`;
      if (skippedCount > 0) {
        msg += ` (${skippedCount} baris ringkasan/kosong dilewati.)`;
      }
      setSuccessMsg(msg);
      return true;
    } catch (err) {
      setErrorMsg(err?.message || 'Gagal memproses sumber impor.');
      return false;
    } finally {
      setIsImporting(false);
    }
  };

  const handleResetImport = () => {
    setIsImportActive(false);
    setImportedRows(null);
    setBulan('semua');
    try {
      localStorage.removeItem(IMPORT_ACTIVE_KEY);
      localStorage.removeItem(IMPORT_ROWS_KEY);
    } catch {
      // ignore
    }
    setErrorMsg('');
    setSuccessMsg('Data import sementara dihapus. Dasbor kembali menampilkan data asli Anda.');
  };

  const handleExportCsv = () => {
    exportTransactionsToCsv(activeTransactions, { tab, bulan });
  };

  return (
    <div className="min-h-screen flex relative">
      <Sidebar
        currentTab={tab}
        onSelectTab={handleSelectTab}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleCollapse}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        isImportActive={isImportActive}
        saldoBersih={metrics.saldoBersih}
        jumlahTransaksi={metrics.jumlahTransaksi}
        aktifTargetSidebar={sidebarMetrics.aktifTargetSidebar}
        aktifHariSidebar={sidebarMetrics.aktifHariSidebar}
        batasAdaptifSidebar={sidebarMetrics.batasAdaptifSidebar}
      />

      <main className="flex-1 p-4 md:p-7 overflow-x-hidden w-full">
        <div className="max-w-6xl mx-auto space-y-6">
          <TopBar
            currentTab={tab}
            bulan={bulan}
            onChangeBulan={setBulan}
            availableMonths={metrics.availableMonths}
            isImportActive={isImportActive}
            onResetImport={handleResetImport}
            onExportCsv={handleExportCsv}
            onOpenImportModal={() => setIsImportModalOpen(true)}
            onOpenMobileSidebar={() => setIsMobileSidebarOpen(true)}
          />

          {/* Banner Info Saat Mode Import Sementara Aktif */}
          {isImportActive && (
            <div className="glass-soft px-4 py-3 rounded-2xl border border-amber-400/80 bg-amber-300/20 text-amber-950 text-xs flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-bold">Mode Tampilan Data Import Aktif:</span> Dasbor sedang menampilkan data
                hasil import sementara (data asli Anda tetap aman).
              </div>
              <button
                type="button"
                onClick={handleResetImport}
                className="underline font-bold text-amber-950 hover:text-amber-800 cursor-pointer"
              >
                Kembali ke Data Asli →
              </button>
            </div>
          )}

          {/* Notifikasi Sukses */}
          {successMsg && (
            <div className="glass-soft px-4 py-3 rounded-2xl border border-emerald-300/80 bg-emerald-400/15 text-emerald-950 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{successMsg}</span>
              <button
                type="button"
                onClick={() => setSuccessMsg('')}
                className="text-emerald-800 hover:text-emerald-950 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {/* Notifikasi Error */}
          {errorMsg && (
            <div className="glass-soft px-4 py-3 rounded-2xl border border-rose-300/80 bg-rose-400/15 text-rose-950 text-xs font-semibold flex items-center justify-between gap-2">
              <span>{errorMsg}</span>
              <button
                type="button"
                onClick={() => setErrorMsg('')}
                className="text-rose-800 hover:text-rose-950 font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>
          )}

          {tab === 'utama' && <TabUtama metrics={metrics} />}
          {tab === 'prediksi' && (
            <TabPrediksi
              forecast={metrics.forecast}
              forecastPemasukan={metrics.forecastPemasukan}
              windowVal={windowVal}
              alphaVal={alphaVal}
            />
          )}
          {tab === 'optimasi' && (
            <TabOptimasi
              saldoBersih={metrics.saldoBersih}
              totalPemasukan={metrics.totalPemasukan}
              trenHarianCount={metrics.trenHarian.length}
              targetSaldo={targetSaldo}
              estimasiMasuk={estimasiMasuk}
              sisaHari={sisaHari}
              onApplyOptimasi={handleApplyOptimasi}
            />
          )}
          {tab === 'adaptif' && (
            <TabAdaptif
              saldoBersih={metrics.saldoBersih}
              totalPemasukan={metrics.totalPemasukan}
              trenHarianCount={metrics.trenHarian.length}
              targetSaldo={targetSaldo}
              estimasiMasuk={estimasiMasuk}
              sisaHari={sisaHari}
              onGoToOptimasi={() => setTab('optimasi')}
            />
          )}
        </div>
      </main>

      <ImportModal
        isOpen={isImportModalOpen}
        onClose={() => setIsImportModalOpen(false)}
        onSubmitImport={handleSubmitImport}
        isProcessing={isImporting}
      />
    </div>
  );
}
