import * as XLSX from 'xlsx';

const KNOWN_KEYS = [
  'tanggal', 'tgl', 'date', 'waktu', 'datetime',
  'tipe_transaksi', 'tipe trasaksi', 'tipe_trasaksi', 'tipe', 'jenis', 'type', 'arus_kas',
  'kategori', 'category',
  'metode_bayar', 'metode bayar', 'metode', 'pembayaran', 'payment_method', 'akun', 'dompet',
  'keterangan', 'catatan', 'deskripsi', 'judul',
  'nominal', 'jumlah', 'amount', 'total', 'nilai', 'harga', 'saldo',
  'masuk', 'keluar', 'debit', 'kredit',
];

function normalizeHeaderKey(h) {
  const s = String(h || '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
  if (s === 'tipe trasaksi' || s === 'tipe_trasaksi' || s === 'tipe transaksi') return 'tipe_transaksi';
  if (s === 'metode bayar') return 'metode_bayar';
  return s;
}

function matrixToAssocRows(matrix) {
  if (!matrix || matrix.length === 0) return [];

  let headers = null;
  let headerRow = -1;

  for (let rIdx = 0; rIdx < matrix.length; rIdx++) {
    const cols = matrix[rIdx] || [];
    const norm = cols.map((c) => normalizeHeaderKey(c));
    const hasDate = norm.includes('tanggal') || norm.includes('tgl') || norm.includes('date');
    const hasNominal = norm.includes('nominal') || norm.includes('jumlah') || norm.includes('amount');

    if (hasDate && hasNominal) {
      headers = norm;
      headerRow = rIdx;
      break;
    }
  }

  if (headers === null) {
    for (let rIdx = 0; rIdx < matrix.length; rIdx++) {
      const cols = matrix[rIdx] || [];
      const norm = cols.map((c) => normalizeHeaderKey(c));
      const overlap = norm.filter((k) => KNOWN_KEYS.includes(k));
      if (overlap.length >= 2) {
        headers = norm;
        headerRow = rIdx;
        break;
      }
    }
  }

  if (headers === null) {
    headers = ['tanggal', 'tipe_transaksi', 'kategori', 'metode_bayar', 'keterangan', 'nominal'];
    headerRow = -1;
  }

  const out = [];
  for (let rIdx = headerRow + 1; rIdx < matrix.length; rIdx++) {
    const cols = matrix[rIdx] || [];
    const hasNonEmpty = cols.some((c) => c !== null && c !== undefined && String(c).trim() !== '');
    if (!hasNonEmpty) continue;

    const assoc = {};
    for (let i = 0; i < headers.length; i++) {
      const h = headers[i];
      if (!h) continue;
      assoc[h] = cols[i] ?? null;
    }
    out.push(assoc);
  }

  return out;
}

function parseCsvLine(line, delimiter) {
  const result = [];
  let cur = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        result.push(cur);
        cur = '';
      } else {
        cur += ch;
      }
    }
  }
  result.push(cur);
  return result;
}

function parseCsvContent(content) {
  const clean = String(content || '').replace(/^\uFEFF/, '');
  const lines = clean.trim().split(/\r\n|\r|\n/);
  if (lines.length === 0 || (lines.length === 1 && lines[0].trim() === '')) return [];

  const firstLine = lines[0];
  const semiCount = (firstLine.match(/;/g) || []).length;
  const commaCount = (firstLine.match(/,/g) || []).length;
  const delimiter = semiCount > commaCount ? ';' : ',';

  const matrix = [];
  for (const line of lines) {
    if (line.trim() === '') continue;
    const cols = parseCsvLine(line, delimiter);
    if (cols.length === 1 && String(cols[0] || '').trim() === '') continue;
    matrix.push(cols);
  }

  return matrixToAssocRows(matrix);
}

function parseWorkbookBuffer(arrayBuffer) {
  const wb = XLSX.read(arrayBuffer, { type: 'array' });
  const collected = [];

  for (const sheetName of wb.SheetNames) {
    const sheet = wb.Sheets[sheetName];
    if (!sheet) continue;
    const matrix = XLSX.utils.sheet_to_json(sheet, { header: 1, raw: true, defval: null });
    const assocRows = matrixToAssocRows(matrix);
    for (const row of assocRows) {
      collected.push(row);
    }
  }

  return collected;
}

function parseHtmlTableContent(content) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(content, 'text/html');
  const matrix = [];
  doc.querySelectorAll('tr').forEach((tr) => {
    const rowCells = [];
    tr.querySelectorAll('td, th').forEach((cell) => {
      rowCells.push(String(cell.textContent || '').trim());
    });
    if (rowCells.length > 0) matrix.push(rowCells);
  });
  return matrixToAssocRows(matrix);
}

const MONTH_MAP = {
  jan: 1, januari: 1, january: 1,
  feb: 2, februari: 2, february: 2,
  mar: 3, maret: 3, march: 3,
  apr: 4, april: 4,
  mei: 5, may: 5,
  jun: 6, juni: 6, june: 6,
  jul: 7, juli: 7, july: 7,
  agu: 8, agt: 8, agustus: 8, aug: 8, august: 8,
  sep: 9, september: 9,
  okt: 10, oktober: 10, oct: 10, october: 10,
  nov: 11, november: 11,
  des: 12, desember: 12, dec: 12, december: 12,
};

function isValidDateParts(y, m, d) {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

function formatYmd(y, m, d) {
  return `${String(y).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

function parseTanggalFlex(val) {
  if (val === null || val === undefined || String(val).trim() === '') return null;
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return val.toISOString().slice(0, 10);
  }

  const str = String(val).trim();

  // Excel serial date
  const num = Number(str);
  if (!Number.isNaN(num) && /^\d+(\.\d+)?$/.test(str) && num > 20000 && num < 80000) {
    const dt = new Date(Date.UTC(1899, 11, 30 + Math.round(num)));
    return dt.toISOString().slice(0, 10);
  }

  // YYYY-MM-DD or YYYY/MM/DD
  let m = str.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    if (isValidDateParts(y, mo, d)) return formatYmd(y, mo, d);
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})/);
  if (m) {
    const d = Number(m[1]), mo = Number(m[2]), y = Number(m[3]);
    if (isValidDateParts(y, mo, d)) return formatYmd(y, mo, d);
  }

  // DD MMM YYYY
  m = str.match(/^(\d{1,2})\s+([a-zA-Z]+)\s+(\d{4})/);
  if (m) {
    const d = Number(m[1]);
    const mo = MONTH_MAP[m[2].toLowerCase()];
    const y = Number(m[3]);
    if (mo && isValidDateParts(y, mo, d)) return formatYmd(y, mo, d);
  }

  const parsed = new Date(str);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return null;
}

function parseNominal(raw) {
  if (typeof raw === 'number' && !Number.isNaN(raw)) return raw;

  let str = String(raw ?? '').trim().replace(/rp|idr|\s/gi, '');

  if (str.includes(',') && str.includes('.')) {
    str = str.replace(/\./g, '').replace(',', '.');
  } else if (str.includes(',')) {
    if (/,\d{1,2}$/.test(str)) {
      str = str.replace(',', '.');
    } else {
      str = str.replace(/,/g, '');
    }
  } else if (/^\d{1,3}(\.\d{3})+$/.test(str)) {
    str = str.replace(/\./g, '');
  }

  const clean = str.replace(/[^0-9.-]/g, '');
  const num = Number(clean);
  return clean !== '' && !Number.isNaN(num) ? num : 0;
}

function parseNominalSmart(raw) {
  if (typeof raw === 'number' && !Number.isNaN(raw)) {
    return Math.round(Math.abs(raw));
  }

  const str = String(raw ?? '0').toLowerCase().trim();
  if (str === '' || str === '-') return 0;

  let multiplier = 1;
  if (/(jt|juta|m)\b/.test(str)) {
    multiplier = 1_000_000;
  } else if (/(rb|ribu|k)\b/.test(str)) {
    multiplier = 1_000;
  }

  if (multiplier > 1) {
    const numPart = str.replace(/[^0-9.,]/g, '').replace(',', '.');
    if (numPart !== '' && !Number.isNaN(Number(numPart))) {
      return Math.round(Math.abs(Number(numPart)) * multiplier);
    }
  }

  return Math.round(Math.abs(parseNominal(raw)));
}

function parseTipe(tipeRaw, kategori, isNegative) {
  const t = String(tipeRaw || '').toLowerCase().trim();
  const k = String(kategori || '').toLowerCase().trim();

  const masukWords = ['pemasukan', 'masuk', 'income', 'debit', 'terima', 'gaji', 'bonus', 'topup', 'top up', '+'];
  const keluarWords = ['pengeluaran', 'keluar', 'expense', 'kredit', 'belanja', 'bayar', 'makan', 'beli', '-'];

  for (const w of masukWords) {
    if (t === w || t.includes(w)) return 'pemasukan';
  }
  for (const w of keluarWords) {
    if (t === w || t.includes(w)) return 'pengeluaran';
  }

  if (isNegative) return 'pengeluaran';

  for (const w of ['gaji', 'uang bulanan', 'sisa bulan lalu', 'bonus', 'freelance', 'hadiah', 'refund', 'pendapatan']) {
    if (k.includes(w)) return 'pemasukan';
  }
  if (k !== '') return 'pengeluaran';

  return null;
}

function normalizeRow(raw) {
  const row = {};
  for (const [k, v] of Object.entries(raw)) {
    if (k === '_raw_cols') continue;
    const key = normalizeHeaderKey(k);
    row[key] = typeof v === 'string' ? v.trim() : v;
  }

  const tanggalVal = row.tanggal ?? row.tgl ?? row.date ?? row.waktu ?? row.datetime ?? null;
  let tipeVal = row.tipe_transaksi ?? row.tipe ?? row.jenis ?? row.type ?? row.arus_kas ?? '';
  const kategoriVal = row.kategori ?? row.category ?? row.judul ?? '';
  const metodeVal = row.metode_bayar ?? row.metode ?? row.pembayaran ?? row.payment_method ?? row.akun ?? row.dompet ?? 'Tunai';
  const ketVal = row.keterangan ?? row.catatan ?? row.deskripsi ?? '';
  let nominalVal =
    row.nominal ??
    row.jumlah ??
    row.amount ??
    row.total ??
    row.nilai ??
    row.harga ??
    row.masuk ??
    row.keluar ??
    row.debit ??
    row.kredit ??
    null;

  if (nominalVal === null || nominalVal === undefined || String(nominalVal).trim() === '') {
    const masukCol = parseNominalSmart(row.masuk ?? row.debit ?? 0);
    const keluarCol = parseNominalSmart(row.keluar ?? row.kredit ?? 0);
    if (masukCol > 0) {
      nominalVal = masukCol;
      if (String(tipeVal) === '') tipeVal = 'pemasukan';
    } else if (keluarCol > 0) {
      nominalVal = keluarCol;
      if (String(tipeVal) === '') tipeVal = 'pengeluaran';
    }
  }

  const rawNomStr = String(nominalVal ?? '0').trim();
  const isNegative =
    parseNominal(nominalVal) < 0 ||
    rawNomStr.includes('-') ||
    (rawNomStr.startsWith('(') && rawNomStr.endsWith(')'));

  const nominal = parseNominalSmart(nominalVal);
  const tanggal = parseTanggalFlex(tanggalVal);
  const tipe = parseTipe(
    String(tipeVal),
    String(kategoriVal) !== '' ? String(kategoriVal) : String(ketVal),
    isNegative
  );

  const kategoriFinal =
    String(kategoriVal).trim() !== ''
      ? String(kategoriVal).trim()
      : String(ketVal).trim() !== ''
        ? String(ketVal).trim()
        : 'Umum';

  return {
    tanggal,
    tipe_transaksi: tipe,
    kategori: kategoriFinal.slice(0, 100),
    metode_bayar: (String(metodeVal).trim() !== '' ? String(metodeVal).trim() : 'Tunai').slice(0, 100),
    keterangan: String(ketVal).trim() || null,
    nominal,
  };
}

function finalizeRows(rawRows) {
  const validRows = [];
  let skippedCount = 0;
  let lastError = '';

  rawRows.forEach((raw, idx) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      skippedCount++;
      return;
    }

    const mapped = normalizeRow(raw);
    if (!mapped.tanggal || !['pemasukan', 'pengeluaran'].includes(mapped.tipe_transaksi)) {
      skippedCount++;
      lastError = `Baris #${idx + 1}: tanggal atau tipe transaksi tidak valid.`;
      return;
    }

    if (!Number.isInteger(mapped.nominal) || mapped.nominal < 0) {
      skippedCount++;
      lastError = `Baris #${idx + 1}: nominal tidak valid.`;
      return;
    }

    validRows.push({
      id: validRows.length + 1,
      ...mapped,
    });
  });

  if (validRows.length === 0) {
    throw new Error('Tidak ada data yang dapat diproses. ' + (lastError || 'File kosong atau format tidak terbaca.'));
  }

  return { validRows, skippedCount };
}

export async function parseImportedFile(file) {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!['csv', 'txt', 'json', 'xls', 'xlsx'].includes(ext)) {
    throw new Error('Format file harus .csv, .txt, .json, .xls, atau .xlsx.');
  }

  let rawRows = [];

  if (ext === 'json') {
    const text = (await file.text()).replace(/^\uFEFF/, '');
    let decoded = JSON.parse(text);
    if (decoded && typeof decoded === 'object' && !Array.isArray(decoded)) {
      for (const wrapper of ['data', 'transactions', 'transaksi', 'items', 'rows']) {
        if (Array.isArray(decoded[wrapper])) {
          decoded = decoded[wrapper];
          break;
        }
      }
    }
    if (Array.isArray(decoded)) {
      rawRows = decoded;
    } else if (decoded && typeof decoded === 'object') {
      rawRows = [decoded];
    }
  } else if (ext === 'xlsx' || ext === 'xls') {
    const buf = await file.arrayBuffer();
    const bytes = new Uint8Array(buf);
    const isZipOrOle =
      (bytes[0] === 0x50 && bytes[1] === 0x4b) || // PK (xlsx)
      (bytes[0] === 0xd0 && bytes[1] === 0xcf); // OLE2 (xls)

    if (isZipOrOle) {
      rawRows = parseWorkbookBuffer(buf);
    } else {
      const content = new TextDecoder('utf-8').decode(bytes);
      if (/<table/i.test(content) && /<tr/i.test(content)) {
        rawRows = parseHtmlTableContent(content);
      } else {
        const normalized =
          content.includes('\t') && (content.match(/\t/g) || []).length > (content.match(/,/g) || []).length
            ? content.replace(/\t/g, ',')
            : content;
        rawRows = parseCsvContent(normalized);
      }
    }
  } else {
    const content = await file.text();
    if (/<table/i.test(content) && /<tr/i.test(content)) {
      rawRows = parseHtmlTableContent(content);
    } else {
      const normalized =
        content.includes('\t') && (content.match(/\t/g) || []).length > (content.match(/,/g) || []).length
          ? content.replace(/\t/g, ',')
          : content;
      rawRows = parseCsvContent(normalized);
    }
  }

  return finalizeRows(rawRows);
}

export async function parseGoogleSheetsUrl(sheetsUrl) {
  const url = String(sheetsUrl || '').trim();
  const gidMatch = url.match(/[#&?]gid=(\d+)/);
  const hasExplicitGid = Boolean(gidMatch);
  const gid = gidMatch ? gidMatch[1] : '0';

  const candidateUrls = [];
  const pubMatch = url.match(/\/spreadsheets\/d\/e\/([a-zA-Z0-9-_]+)/);
  const idMatch = url.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/);

  if (pubMatch) {
    const pubId = pubMatch[1];
    let pubCsv = `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=csv`;
    if (hasExplicitGid) pubCsv += `&single=true&gid=${gid}`;
    candidateUrls.push(pubCsv);
  } else if (idMatch) {
    const sheetId = idMatch[1];
    if (!hasExplicitGid) {
      candidateUrls.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`);
    }
    candidateUrls.push(`https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`);
    candidateUrls.push(`https://docs.google.com/spreadsheets/d/${sheetId}/gviz/tq?tqx=out:csv&gid=${gid}`);
  } else {
    throw new Error('Link Google Sheets tidak valid. Pastikan formatnya /spreadsheets/d/{ID} atau /spreadsheets/d/e/{PUB_ID}.');
  }

  let fetchedBuffer = null;
  let fetchedUrl = null;
  let lastFetchError = '';

  for (const candUrl of candidateUrls) {
    try {
      const resp = await fetch(candUrl);
      if (!resp.ok) {
        lastFetchError = `HTTP ${resp.status}`;
        continue;
      }

      const buf = await resp.arrayBuffer();
      if (!buf || buf.byteLength === 0) {
        lastFetchError = 'Respon kosong';
        continue;
      }

      const bytes = new Uint8Array(buf);
      const isXlsx = candUrl.includes('format=xlsx') && bytes[0] === 0x50 && bytes[1] === 0x4b;
      if (!isXlsx) {
        const textPreview = new TextDecoder('utf-8').decode(bytes.slice(0, 512)).trimStart().toLowerCase();
        if (
          textPreview.startsWith('<!doctype html') ||
          textPreview.startsWith('<html') ||
          textPreview.includes('accounts.google.com/servicelogin')
        ) {
          lastFetchError =
            'Link mengarah ke halaman login/akses Google (pastikan akses "Siapa saja yang memiliki link dapat melihat" atau Publikasikan ke web).';
          continue;
        }
      }

      fetchedBuffer = buf;
      fetchedUrl = candUrl;
      break;
    } catch (err) {
      lastFetchError = err?.message || 'Gagal mengambil data (CORS / jaringan)';
    }
  }

  if (!fetchedBuffer) {
    const detail = lastFetchError ? ` Detail: ${lastFetchError}` : '';
    throw new Error(
      'Gagal mengambil data dari Google Sheets. Pastikan akses link diatur ke "Siapa saja yang memiliki link dapat melihat".' +
        detail
    );
  }

  const bytes = new Uint8Array(fetchedBuffer);
  const rawRows =
    fetchedUrl.includes('format=xlsx') && bytes[0] === 0x50 && bytes[1] === 0x4b
      ? parseWorkbookBuffer(fetchedBuffer)
      : parseCsvContent(new TextDecoder('utf-8').decode(bytes));

  return finalizeRows(rawRows);
}

function escapeCsvCell(val) {
  const str = String(val ?? '');
  if (/[",\n\r]/.test(str)) {
    return '"' + str.replace(/"/g, '""') + '"';
  }
  return str;
}

export function exportTransactionsToCsv(allTransactions, { tab = 'utama', bulan = 'semua' } = {}) {
  let rows = [...allTransactions].sort((a, b) => {
    const cmp = String(a.tanggal).localeCompare(String(b.tanggal));
    if (cmp !== 0) return cmp;
    return (a.id || 0) - (b.id || 0);
  });

  if (tab === 'utama' && bulan && bulan !== 'semua') {
    rows = rows.filter((r) => String(r.tanggal || '').startsWith(bulan));
  }

  const lines = ['tanggal,tipe_transaksi,kategori,metode_bayar,nominal'];
  for (const trx of rows) {
    lines.push(
      [
        escapeCsvCell(trx.tanggal ?? ''),
        escapeCsvCell(trx.tipe_transaksi ?? ''),
        escapeCsvCell(trx.kategori ?? 'lainnya'),
        escapeCsvCell(trx.metode_bayar ?? 'cash'),
        escapeCsvCell(trx.nominal ?? 0),
      ].join(',')
    );
  }

  const csvContent = '\uFEFF' + lines.join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=UTF-8;' });
  const suffixPeriode = tab === 'utama' && bulan && bulan !== 'semua' ? bulan : 'semua';
  const today = new Date().toISOString().slice(0, 10);
  const fileName = `transaksi-${suffixPeriode}-${today}.csv`;

  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
