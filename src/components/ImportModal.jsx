import React, { useState, useRef } from 'react';

export default function ImportModal({ isOpen, onClose, onSubmitImport, isProcessing }) {
  const [sheetsUrl, setSheetsUrl] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await onSubmitImport({ file: selectedFile, sheetsUrl: sheetsUrl.trim() });
    if (ok) {
      setSheetsUrl('');
      setSelectedFile(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 backdrop-blur-xs p-4">
      <div className="glass-card w-full max-w-md rounded-2xl p-5 space-y-4 text-slate-800">
        <div className="flex items-center justify-between border-b border-white/70 pb-3">
          <div>
            <h3 className="text-sm font-bold text-slate-900">Import Data Transaksi (Sementara)</h3>
            <p className="text-[11px] text-slate-600">
              Format didukung: .csv, .txt, .json, .xls, .xlsx atau link Google Sheets
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-500 hover:text-slate-900 text-sm font-bold cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Pilih File Data</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.txt,.json,.xls,.xlsx"
              onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
              className="w-full text-xs bg-white/75 border border-white/90 rounded-xl px-3 py-2 text-slate-800 file:mr-3 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-sky-500/20 file:text-sky-900 hover:file:bg-sky-500/30"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Link Google Sheets (Opsional)
            </label>
            <input
              type="url"
              value={sheetsUrl}
              onChange={(e) => setSheetsUrl(e.target.value)}
              placeholder="https://docs.google.com/spreadsheets/d/..."
              className="w-full text-xs bg-white/75 border border-white/90 rounded-xl px-3 py-2 text-slate-800 focus:outline-none focus:ring-2 focus:ring-sky-300/60"
            />
            <p className="text-[10px] text-slate-500 mt-1">
              Pastikan akses link Google Sheets diatur ke "Siapa saja yang memiliki link dapat melihat".
            </p>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isProcessing}
              className="px-3.5 py-1.5 rounded-xl text-xs font-semibold bg-white/60 hover:bg-white/85 border border-white/80 text-slate-700 cursor-pointer disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isProcessing}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white cursor-pointer disabled:opacity-50"
            >
              {isProcessing ? 'Memproses...' : 'Proses & Preview'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
