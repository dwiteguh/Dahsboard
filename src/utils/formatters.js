export const formatNumberId = (val) => {
  const n = Math.round(Number(val || 0));
  return n.toLocaleString('id-ID');
};

export const rpFull = (val) => {
  const n = Number(val || 0);
  if (n < 0) {
    return '-Rp ' + Math.abs(Math.round(n)).toLocaleString('id-ID');
  }
  return 'Rp ' + Math.round(n).toLocaleString('id-ID');
};

export const rpFullRaw = (val) => {
  return 'Rp ' + Number(val || 0).toLocaleString('id-ID');
};

export const rpShort = (val) => {
  const n = Number(val || 0);
  if (Math.abs(n) >= 1_000_000) {
    return 'Rp ' + (n / 1_000_000).toFixed(1).replace('.', ',') + 'jt';
  }
  if (Math.abs(n) >= 1_000) {
    return 'Rp ' + Math.round(n / 1_000).toLocaleString('id-ID') + 'rb';
  }
  return 'Rp ' + n.toLocaleString('id-ID');
};

const BULAN_SINGKAT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];

export const formatTanggalIndo = (isoDate) => {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return isoDate || '-';
  const thn = parts[0];
  const blnIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  const tgl = parts[2].padStart(2, '0');
  return `${tgl} ${BULAN_SINGKAT[blnIdx]} ${thn}`;
};

export const formatTanggalPendek = (isoDate) => {
  const parts = String(isoDate || '').split('-');
  if (parts.length !== 3) return isoDate || '-';
  const blnIdx = Math.max(0, Math.min(11, parseInt(parts[1], 10) - 1));
  const tgl = parts[2].padStart(2, '0');
  return `${tgl} ${BULAN_SINGKAT[blnIdx]}`;
};

export const formatBulanLabel = (ym) => {
  if (!ym || ym === 'semua') return 'Semua Periode';
  const [y, m] = ym.split('-');
  const bulanNama = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
  ];
  const idx = parseInt(m, 10) - 1;
  if (idx >= 0 && idx < 12) {
    return `${bulanNama[idx]} ${y}`;
  }
  return ym;
};
