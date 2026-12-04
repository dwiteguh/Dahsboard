import React from 'react';
import { formatNumberId } from '../utils/formatters';

export const DASHBOARD_MENUS = [
  {
    key: 'utama',
    title: 'Dasbor Utama',
    desc: 'Ringkasan arus kas & kategori',
    badge: '01',
  },
  {
    key: 'prediksi',
    title: 'Prediksi (MA & ES)',
    desc: '2 metode dalam 1 grafik',
    badge: '02',
  },
  {
    key: 'optimasi',
    title: 'Optimasi Target',
    desc: 'Target saldo & batas harian',
    badge: '03',
  },
  {
    key: 'adaptif',
    title: 'Dasbor Adaptif',
    desc: 'Penyesuaian anggaran dinamis',
    badge: '04',
  },
];

function MenuIcon({ menuKey, className = 'w-4 h-4' }) {
  switch (menuKey) {
    case 'utama':
      return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 5a1 1 0 011-1h4a1 1 0 011 1v5a1 1 0 01-1 1H5a1 1 0 01-1-1V5zm10 0a1 1 0 011-1h4a1 1 0 011 1v2a1 1 0 01-1 1h-4a1 1 0 01-1-1V5zM4 15a1 1 0 011-1h4a1 1 0 011 1v4a1 1 0 01-1 1H5a1 1 0 01-1-1v-4zm10-3a1 1 0 011-1h4a1 1 0 011 1v7a1 1 0 01-1 1h-4a1 1 0 01-1-1v-7z"
          />
        </svg>
      );
    case 'prediksi':
      return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 17l6-6 4 4 8-8" />
          <path strokeLinecap="round" strokeLinejoin="round" d="M17 7h4v4" />
        </svg>
      );
    case 'optimasi':
      return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="8" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="4" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="12" cy="12" r="1" fill="currentColor" />
        </svg>
      );
    case 'adaptif':
      return (
        <svg className={className} fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M4 7h10M18 7h2M14 5v4M4 12h4M12 12h8M8 10v4M4 17h12M20 17h0M16 15v4"
          />
        </svg>
      );
    default:
      return null;
  }
}

export default function Sidebar({
  currentTab,
  onSelectTab,
  isCollapsed,
  onToggleCollapse,
  isMobileOpen,
  onCloseMobile,
  isImportActive,
  saldoBersih,
  jumlahTransaksi,
  aktifTargetSidebar,
  aktifHariSidebar,
  batasAdaptifSidebar,
}) {
  return (
    <>
      {/* Backdrop Mobile saat Drawer Terbuka */}
      <div
        onClick={onCloseMobile}
        className={`fixed inset-0 bg-slate-950/50 backdrop-blur-xs z-30 md:hidden transition-opacity ${
          isMobileOpen ? '' : 'hidden'
        }`}
      />

      {/* SIDEBAR NAVIGATION FLEKSIBEL & ADAPTIF */}
      <aside
        className={`fixed md:sticky top-0 left-0 z-40 h-screen glass-sidebar text-slate-100 flex flex-col justify-between p-4 md:p-5 shadow-2xl shrink-0 transition-all duration-200 md:translate-x-0 overflow-y-auto ${
          isCollapsed ? 'is-collapsed w-72 md:w-20' : 'w-72 md:w-72'
        } ${isMobileOpen ? 'translate-x-0' : '-translate-x-full'}`}
      >
        <div className="space-y-6">
          {/* Brand / Header Sidebar + Tombol Collapse Desktop */}
          <div className="relative border-b border-white/10 pb-4">
            <div className={`flex items-center gap-2 ${isCollapsed ? 'md:flex-col md:justify-center' : 'justify-between'}`}>
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-blue-600 flex items-center justify-center text-slate-950 shadow-lg shadow-sky-500/25 ring-1 ring-sky-200/50 shrink-0">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2.2" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                    />
                  </svg>
                </div>
                <div className="sidebar-label inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-sky-400/15 border border-sky-300/25 text-sky-300 text-[11px] font-semibold uppercase tracking-wider truncate">
                  <span className="w-1.5 h-1.5 rounded-full bg-sky-400 animate-pulse shrink-0" />
                  Finance Analytics
                </div>
              </div>

              <button
                type="button"
                onClick={onToggleCollapse}
                title="Lipat / Lebarkan Sidebar"
                className="hidden md:inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-slate-200 transition cursor-pointer shrink-0"
              >
                <svg
                  className="w-4 h-4 transition-transform duration-200"
                  style={{ transform: isCollapsed ? 'rotate(180deg)' : 'rotate(0deg)' }}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  viewBox="0 0 24 24"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
              </button>

              <button
                type="button"
                onClick={onCloseMobile}
                title="Tutup Menu"
                className="md:hidden inline-flex items-center justify-center w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 text-slate-200 transition cursor-pointer shrink-0"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <h1 className="sidebar-label text-xl font-bold text-white mt-2.5 leading-snug tracking-tight">
              Keuangan &amp; Prediksi
            </h1>
            <p className="sidebar-desc text-xs text-slate-400 mt-1">
              {isImportActive ? 'Mode Simulasi Data Import' : 'Laporan Okt – Nov 2026'}
            </p>
          </div>

          {/* Menu Navigasi 4 Dashboard */}
          <div>
            <div className="sidebar-section-title text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2.5 px-1">
              Menu Dashboard
            </div>
            <nav className="space-y-1.5">
              {DASHBOARD_MENUS.map((item) => {
                const active = currentTab === item.key;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      onSelectTab(item.key);
                      onCloseMobile();
                    }}
                    title={`${item.title} — ${item.desc}`}
                    className={`w-full text-left sidebar-nav-link group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-150 cursor-pointer ${
                      active
                        ? 'bg-gradient-to-r from-sky-400/95 to-sky-500/95 text-slate-950 font-semibold shadow-lg shadow-sky-500/25 ring-1 ring-sky-200/70'
                        : 'text-slate-300 hover:bg-white/10 hover:text-white hover:translate-x-0.5'
                    }`}
                  >
                    <span
                      className={`w-8 h-8 rounded-lg flex items-center justify-center transition shrink-0 ${
                        active
                          ? 'bg-slate-950 text-sky-300 shadow-xs'
                          : 'bg-white/10 text-slate-200 group-hover:bg-white/15 group-hover:text-sky-300'
                      }`}
                    >
                      <MenuIcon menuKey={item.key} className="w-4 h-4" />
                    </span>
                    <div className="sidebar-label leading-tight flex-1 min-w-0">
                      <div className="text-sm flex items-center justify-between gap-2">
                        <span className="truncate">{item.title}</span>
                        <span
                          className={`text-[10px] font-bold px-1.5 py-0.5 rounded shrink-0 ${
                            active ? 'bg-slate-950/15 text-slate-950' : 'text-slate-400'
                          }`}
                        >
                          {item.badge}
                        </span>
                      </div>
                      <div
                        className={`sidebar-desc text-[11px] mt-0.5 truncate ${
                          active ? 'text-slate-900/85 font-medium' : 'text-slate-400 group-hover:text-slate-200'
                        }`}
                      >
                        {item.desc}
                      </div>
                    </div>
                  </button>
                );
              })}
            </nav>
          </div>
        </div>

        {/* Ringkasan Adaptif di Bawah Sidebar */}
        <div className="mt-8 pt-4 border-t border-white/10">
          <div className="bg-white/10 backdrop-blur-md border border-white/15 rounded-2xl p-3.5 space-y-1 shadow-inner">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-slate-300 font-semibold">
              <span className="sidebar-label">Saldo Bersih Aktif</span>
              <span className={isImportActive ? 'text-amber-300' : 'text-emerald-400'}>
                {isImportActive ? 'Import' : 'Live'}
              </span>
            </div>
            <div className="text-sm md:text-base font-bold text-emerald-400 truncate">
              Rp {formatNumberId(saldoBersih)}
            </div>
            <div className="sidebar-summary-detail text-[11px] text-slate-400 space-y-0.5 pt-0.5">
              <div>Total {jumlahTransaksi} transaksi tercatat</div>
              {currentTab === 'optimasi' && (
                <div className="text-sky-300 font-medium">
                  Target: Rp {formatNumberId(aktifTargetSidebar)} ({aktifHariSidebar}h)
                </div>
              )}
              {currentTab === 'adaptif' && (
                <div className="text-sky-300 font-medium">
                  Batas adaptif: Rp {formatNumberId(batasAdaptifSidebar)}/hari
                </div>
              )}
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
