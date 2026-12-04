import React from 'react';
import { DASHBOARD_MENUS } from './Sidebar';
import { formatBulanLabel } from '../utils/formatters';

export default function TopBar({
  currentTab,
  bulan,
  onChangeBulan,
  availableMonths,
  isImportActive,
  onResetImport,
  onExportCsv,
  onOpenImportModal,
  onOpenMobileSidebar,
}) {
  const menuMeta = DASHBOARD_MENUS.find((m) => m.key === currentTab) || DASHBOARD_MENUS[0];

  const defaultMonths = ['2026-10', '2026-11'];
  const monthOptions = Array.from(new Set([...defaultMonths, ...(availableMonths || [])])).sort();

  return (
    <div className="glass-card flex flex-wrap items-center justify-between gap-3 px-5 py-4 rounded-2xl">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileSidebar}
          title="Buka Menu Navigasi"
          className="md:hidden inline-flex items-center justify-center w-9 h-9 rounded-xl bg-white/75 hover:bg-white border border-white/90 text-slate-800 transition cursor-pointer"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">{menuMeta.title}</h2>
            {isImportActive && (
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-400/30 border border-amber-500/60 text-amber-950">
                Data Import Sementara
              </span>
            )}
          </div>
          <p className="text-xs text-slate-600">{menuMeta.desc}</p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {currentTab === 'utama' ? (
          <>
            <div className="flex items-center gap-2">
              <label htmlFor="filterBulan" className="text-xs font-semibold text-slate-600">
                Periode Data:
              </label>
              <select
                id="filterBulan"
                value={bulan}
                onChange={(e) => onChangeBulan(e.target.value)}
                className="bg-white/75 hover:bg-white/95 backdrop-blur-sm border border-white/90 hover:border-sky-400 text-slate-800 text-xs font-semibold rounded-xl px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-300/60 transition cursor-pointer"
              >
                <option value="semua">Semua Periode (Okt–Nov)</option>
                {monthOptions.map((ym) => (
                  <option key={ym} value={ym}>
                    {formatBulanLabel(ym)}
                  </option>
                ))}
              </select>
            </div>

            <div className="text-xs font-medium px-3 py-1.5 rounded-lg bg-sky-400/15 backdrop-blur-sm text-sky-900 border border-sky-300/60">
              Periode: <span className="font-bold uppercase">{bulan || 'semua'}</span>
            </div>
          </>
        ) : (
          <div className="text-xs font-medium px-3 py-1.5 rounded-lg bg-white/55 backdrop-blur-sm text-slate-700 border border-white/80">
            Tanpa Filter Periode
          </div>
        )}

        {isImportActive && (
          <button
            type="button"
            onClick={onResetImport}
            className="px-3.5 py-2 rounded-xl bg-amber-400 hover:bg-amber-500 text-slate-950 text-xs font-bold shadow-sm transition cursor-pointer"
          >
            Hapus Data Import
          </button>
        )}

        {currentTab === 'utama' && (
          <>
            <button
              type="button"
              onClick={onExportCsv}
              className="px-3.5 py-2 rounded-xl bg-white/80 hover:bg-white text-slate-800 border border-white/90 text-xs font-semibold transition cursor-pointer"
            >
              Export CSV
            </button>

            <button
              type="button"
              onClick={onOpenImportModal}
              className="px-3.5 py-2 rounded-xl bg-blue-700/95 hover:bg-blue-800 text-white text-xs font-semibold shadow-md shadow-blue-700/20 transition cursor-pointer"
            >
              Import Data
            </button>
          </>
        )}
      </div>
    </div>
  );
}
