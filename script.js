import { allData, kelurahanMap, masterFireData, kasatgasData } from './data.js';

// ── LOGIKA AKSI GLOBAL ─────────────────────────────────────────────
let kecData     = allData["2026"].kecData;
let monthlyData = allData["2026"].monthlyData;

const COLORS = ['#c0392b','#e67e22','#f39c12','#27ae60','#2980b9','#8e44ad','#16a085','#d35400'];
const months  = Object.keys(monthlyData);
const kecs    = Object.keys(kecData);

let pieChart, barChart;

// Active data Helpers
function getActiveYear() {
  const el = document.getElementById('sel-tahun');
  return el ? el.value : '2026';
}

// ── INIT APLIKASI ─────────────────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  // Bind Event Listeners
  document.getElementById('sel-tahun').addEventListener('change', applyFilter);
  document.getElementById('sel-bulan').addEventListener('change', applyFilter);
  document.getElementById('sel-kec').addEventListener('change', applyFilter);
  
  document.getElementById('pdf-kec').addEventListener('change', onKecChange);
  document.getElementById('pdf-kel').addEventListener('change', updatePreview);
  document.getElementById('pdf-bulan').addEventListener('change', updatePreview);
  document.getElementById('pdf-tahun').addEventListener('change', updatePreview);
  
  document.getElementById('downloadPdfBtn').addEventListener('click', downloadPDFFiltered);
  document.getElementById('logoBtn').addEventListener('click', openPhoto);
  document.getElementById('photoModal').addEventListener('click', closePhoto);

  // Render Awal
  applyFilter();
});

// ── FILTER UTAMA DASHBOARD ────────────────────────────────────────
function applyFilter() {
  const b = document.getElementById('sel-bulan').value;
  const k = document.getElementById('sel-kec').value;
  const t = getActiveYear();

  // Switch active data year
  kecData     = allData[t] ? allData[t].kecData     : allData["2026"].kecData;
  monthlyData = allData[t] ? allData[t].monthlyData : allData["2026"].monthlyData;

  buildPie(b, k); 
  buildBar(b, k); 
  buildTable(b, k);

  document.getElementById('table-filter-label').textContent =
    t + ' · ' + (b === 'all' ? 'Semua Bulan' : b) + ' · ' + (k === 'all' ? 'Semua Kecamatan' : k);

  // Update stat total angka paling atas banner
  const totalFrek = Object.values(kecData).reduce((a, c) => a + c.frek, 0);
  document.getElementById('totalFrekTop').textContent = totalFrek;

  // Hitung jumlah dipadamkan warga dinamis
  const wargaData = allData[t] ? allData[t].wargaData : {};
  let wargaCount = 0;
  if (b === 'all') {
    Object.keys(wargaData).forEach(m => {
      const mData = wargaData[m] || {};
      if (k === 'all') {
        wargaCount += Object.values(mData).reduce((a, v) => a + v, 0);
      } else {
        wargaCount += mData[k] || 0;
      }
    });
  } else {
    const mData = wargaData[b] || {};
    if (k === 'all') {
      wargaCount = Object.values(mData).reduce((a, v) => a + v, 0);
    } else {
      wargaCount = mData[k] || 0;
    }
  }
  document.getElementById('sc-warga').textContent = wargaCount;
  document.getElementById('sc-warga-sub').textContent = 'Dipadamkan warga · ' + (b === 'all' ? 'Semua Bulan' : b) + ' · ' + t;
}

function getFilteredFrek(bulan, kec) {
  const result = {};
  kecs.forEach(k => {
    if (kec !== 'all' && k !== kec) { result[k] = 0; return; }
    result[k] = bulan === 'all' ? kecData[k].frek : (monthlyData[bulan][k] || 0);
  });
  return result;
}

// ── BUILD CHART PIE / DONUT ──────────────────────────────────────

function buildPie(bulan, kec) {
  const t = getActiveYear();
  const ctx = document.getElementById('pieChart').getContext('2d');
  
  let labels = [];
  let vals = [];
  let titleText = "";

  // ── KONDISI 1: JIKA SEMUA KECAMATAN (TAMPILAN AWAL) ──
  if (kec === 'all') {
    const frek = {};
    kecs.forEach(k => {
      frek[k] = bulan === 'all' ? kecData[k].frek : (monthlyData[bulan][k] || 0);
    });
    labels = kecs.filter(k => frek[k] > 0);
    vals = labels.map(k => frek[k]);
    titleText = "Proporsi Per Kecamatan";
  } 
  // ── KONDISI 2: JIKA KECAMATAN DIPILIH (BERUBAH MENJADI DATA PER KELURAHAN) ──
  else {
    const daftarKelurahan = kelurahanMap[kec] || [];
    const allMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
    const targetMonths = bulan === 'all' ? allMonths : [bulan];

    // Hitung frekuensi kejadian per kelurahan dari masterFireData
    daftarKelurahan.forEach(kel => {
      let countKel = 0;
      targetMonths.forEach(m => {
        if (masterFireData[kel] && masterFireData[kel][m]) {
          const kejadianList = masterFireData[kel][m];
          kejadianList.forEach(inc => {
            if (inc.hari !== 'nihil' && inc.tgl !== 'Januari' && inc.jenis !== '-') {
              countKel++;
            }
          });
        }
      });
      if (countKel > 0) {
        labels.push(kel);
        vals.push(countKel);
      }
    });
    titleText = `Proporsi Kelurahan di ${kec}`;
  }

  const total = vals.reduce((a, b) => a + b, 0);
  document.getElementById('sc-total').textContent = total;

  // Render Ulang Chart.js Pie/Doughnut
  if (pieChart) pieChart.destroy();
  
  // Jika tidak ada data sama sekali pada filter tersebut
  if (vals.length === 0) {
    document.getElementById('pieLegend').innerHTML = `<div style="color:var(--muted); font-size:12px; text-align:center; grid-column: 1/-1; padding: 10px;">Nihil data kejadian untuk divisualisasikan.</div>`;
    return;
  }

  pieChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: vals,
        backgroundColor: COLORS.slice(0, labels.length),
        borderColor: '#16181c',
        borderWidth: 3
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '62%',
      plugins: {
        legend: { display: false }
      }
    }
  });

  // Render text legend di bawah grafik pie
  const lg = document.getElementById('pieLegend');
  lg.innerHTML = labels.map((l, i) => {
    const pct = total > 0 ? ((vals[i] / total) * 100).toFixed(1) : '0.0';
    return `
      <div class="legend-item">
        <div class="legend-dot" style="background:${COLORS[i]}"></div>
        <span>${l}: <strong>${vals[i]}</strong> <small style="color:var(--muted)">(${pct}%)</small></span>
      </div>
    `;
  }).join('');

  // Update statistik card atas "Sektor Tertinggi" secara dinamis
  if (labels.length > 0) {
    const ti = vals.indexOf(Math.max(...vals));
    document.getElementById('sc-top').textContent = labels[ti];
    document.getElementById('sc-top-sub').textContent = kec === 'all' ? `${vals[ti]} Kejadian` : `Kelurahan Tertinggi (${vals[ti]} Kasus)`;
  } else {
    document.getElementById('sc-top').textContent = '-';
    document.getElementById('sc-top-sub').textContent = '0 Kejadian';
  }
}

// ── BUILD CHART BAR ──────────────────────────────────────────────
function buildBar(bulan, kec) {
  let labels, vals;
  if (bulan === 'all') {
    labels = months;
    vals   = months.map(m => kec === 'all' ? Object.values(monthlyData[m]).reduce((a, b) => a + b, 0) : (monthlyData[m][kec] || 0));
  } else {
    labels = kecs;
    vals   = kecs.map(k => (kec !== 'all' && k !== kec) ? 0 : (monthlyData[bulan][k] || 0));
  }

  if (barChart) barChart.destroy();
  const ctx = document.getElementById('barChart').getContext('2d');
  barChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        label: 'Frekuensi Kebakaran', data: vals,
        backgroundColor: vals.map((_, i) => COLORS[i % COLORS.length] + 'cc'),
        borderColor: vals.map((_, i) => COLORS[i % COLORS.length]), borderWidth: 1, borderRadius: 6
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: '#1e2128', borderColor: 'rgba(255,255,255,.1)', borderWidth: 1, titleColor: '#fff', bodyColor: '#b0b8cc', padding: 10, cornerRadius: 8 } },
      scales: {
        x: { ticks: { color: '#8a8f9a', font: { size: 10 }, maxRotation: 45 }, grid: { color: 'rgba(255,255,255,.05)' } },
        y: { ticks: { color: '#8a8f9a', stepSize: 1 }, grid: { color: 'rgba(255,255,255,.05)' }, beginAtZero: true }
      }
    }
  });
}

// ── BUILD TABLE VIEW ─────────────────────────────────────────────
function buildTable(bulan, kec) {
  const t = getActiveYear();
  const tableBody = document.getElementById('tableBody');

  // JIKA TAMPILAN AWAL (Filter Kecamatan masih "all"), SEMBUNYIKAN/KOSONGKAN TABEL
  if (kec === 'all') {
    tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: var(--muted); padding: 30px;">⚠️ Silakan tentukan filter Sektor/Kecamatan terlebih dahulu untuk melihat daftar kelurahan dan rincian data lapangan.</td></tr>`;
    return;
  }

  // JIKA FILTER KECAMATAN DIPILIH, CARI DATA KELURAHAN DARI KECAMATAN TERSEBUT
  const daftarKelurahan = kelurahanMap[kec] || [];
  const allMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const targetMonths = bulan === 'all' ? allMonths : [bulan];

  let rowsHtml = [];
  let no = 1;

  // Looping mencari data kejadian per kelurahan & per bulan yang dipilih
  daftarKelurahan.forEach(kel => {
    targetMonths.forEach(m => {
      // Ambil data dari masterFireData di data.js
      if (masterFireData[kel] && masterFireData[kel][m]) {
        const kejadianList = masterFireData[kel][m];
        
        kejadianList.forEach(inc => {
          // Lewati jika datanya nihil
          if (inc.hari === 'nihil' || inc.tgl === 'Januari' || inc.jenis === '-') return;

          rowsHtml.push(`
            <tr>
              <td style="color: var(--muted); font-family: 'JetBrains Mono', monospace;">${no++}</td>
              <td style="white-space: nowrap;"><strong>${inc.hari}</strong>, ${inc.tgl}</td>
              <td><span class="badge badge-red" style="font-size: 11px;">${inc.jenis}</span></td>
              <td><strong>${kel}</strong> - ${inc.alamat}</td>
              <td style="font-family: 'JetBrains Mono', monospace;">${inc.rt || '-'}</td>
              <td style="font-family: 'JetBrains Mono', monospace;">${inc.rw || '-'}</td>
              <td style="color: #e8988f;">${inc.penyebab}</td>
              <td><span class="badge badge-amber">${inc.jmlUnit || '-'} Unit</span></td>
            </tr>
          `);
        });
      }
    });
  });

  // Jika setelah difilter ternyata tidak ada kasus kebakaran sama sekali (Nihil)
  if (rowsHtml.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="8" style="text-align: center; color: #82e0aa; padding: 30px;">🟢 Aman. Tidak ditemukan riwayat kejadian kebakaran pada sektor dan periode ini.</td></tr>`;
  } else {
    tableBody.innerHTML = rowsHtml.join('');
  }
}

// ── SELECTION KECAMATAN / KELURAHAN DOWNLOAD FORM ──────────────────
function onKecChange() {
  const kec = document.getElementById('pdf-kec').value;
  const sel = document.getElementById('pdf-kel');
  
  sel.innerHTML = '<option value="all">— Semua Kelurahan —</option>';
  if (kec !== 'all' && kelurahanMap[kec]) {
    kelurahanMap[kec].forEach(k => {
      const o = document.createElement('option');
      o.value = k; o.textContent = k;
      sel.appendChild(o);
    });
    sel.disabled = false;
  } else {
    sel.disabled = true;
  }
  updatePreview();
}

function updatePreview() {
  const kec = document.getElementById('pdf-kec').value;
  const kel = document.getElementById('pdf-kel').value;
  const bln = document.getElementById('pdf-bulan').value;
  const thn = document.getElementById('pdf-tahun').value;
  document.getElementById('pdf-preview-val').textContent = [
    kec === 'all' ? 'Semua Kecamatan' : kec,
    kel === 'all' ? 'Semua Kelurahan' : kel,
    bln === 'all' ? 'Semua Bulan' : bln,
    thn
  ].join(' · ');
}

// ── GENERATE OFFICIAL DOKUMEN LAPORAN PDF ──────────────────────────
async function downloadPDFFiltered() {
  const kec   = document.getElementById('pdf-kec').value;
  const kel   = document.getElementById('pdf-kel').value;
  const bulan = document.getElementById('pdf-bulan').value;
  const tahun = document.getElementById('pdf-tahun').value;

  const labelKec = kec === 'all' ? 'Jakarta Utara' : kec;
  const labelBln = bulan === 'all' ? 'Januari – Desember' : bulan;
  const areaTitle = kel !== 'all' ? 'KELURAHAN ' + kel.toUpperCase() : 'KECAMATAN ' + labelKec.toUpperCase();

  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297, H = 210, ML = 10, MR = 10, TW = 277;

  // Header Rapih
  doc.setFillColor(146, 43, 33); doc.rect(0, 0, W, 18, 'F');
  doc.setFillColor(192, 57, 43); doc.rect(0, 18, W, 8, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold');
  doc.setFontSize(13); doc.text('REKAPITULASI KEJADIAN KEBAKARAN', W / 2, 9, { align: 'center' });
  doc.setFontSize(10); doc.text(areaTitle, W / 2, 15, { align: 'center' });
  doc.setFontSize(9);  doc.text('Tahun Anggaran : ' + tahun + '   |   Sektor : ' + labelKec, W / 2, 23, { align: 'center' });

  let y = 32;
  doc.setTextColor(30, 30, 30); doc.setFont('helvetica', 'normal'); doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');   doc.text('Unit Kerja', ML, y);
  doc.setFont('helvetica', 'normal'); doc.text(': Suku Dinas Penanggulangan Kebakaran dan Penyelamatan Kota Administrasi Jakarta Utara', ML + 22, y);
  y += 5;
  doc.setFont('helvetica', 'bold');   doc.text('Periode', ML, y);
  doc.setFont('helvetica', 'normal'); doc.text(': ' + labelBln + ' ' + tahun, ML + 22, y);
  y += 6;

  const COLS = [
    { h: 'No', w: 8, a: 'C' }, { h: 'Hari', w: 14, a: 'C' }, { h: 'Tanggal/Bulan', w: 20, a: 'C' },
    { h: 'Jenis Kejadian', w: 24, a: 'C' }, { h: 'Alamat/Jalan', w: 42, a: 'L' }, { h: 'RT', w: 8, a: 'C' },
    { h: 'RW', w: 8, a: 'C' }, { h: 'Dugaan Penyebab', w: 22, a: 'C' }, { h: 'Luas (m2)', w: 14, a: 'C' },
    { h: 'KK', w: 10, a: 'C' }, { h: 'Jiwa', w: 10, a: 'C' }, { h: 'Luka', w: 10, a: 'C' },
    { h: 'Meninggal', w: 14, a: 'C' }, { h: 'Taksiran Kerugian', w: 22, a: 'C' }, { h: 'Jml Unit', w: 12, a: 'C' },
    { h: 'Petugas', w: 12, a: 'C' }, { h: 'Warga', w: 10, a: 'C' }
  ];

  const GRPS = [
    { label: '', cols: 9 }, { label: 'Terdampak', cols: 2 }, { label: 'Kerugian Jiwa', cols: 2 },
    { label: 'Taksiran Kerugian', cols: 1 }, { label: 'Jml Unit', cols: 1 }, { label: 'Dipadamkan Oleh', cols: 2 }
  ];

  const H1 = 6, H2 = 7, RH = 6.5;

  // Render Group Header Rows
  doc.setFillColor(44, 62, 80); doc.rect(ML, y, TW, H1, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(7);
  let x = ML, gi = 0;
  GRPS.forEach(g => {
    const gw = COLS.slice(gi, gi + g.cols).reduce((a, c) => a + c.w, 0);
    if (g.label) doc.text(g.label, x + gw / 2, y + H1 / 2 + 1.2, { align: 'center' });
    doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.2);
    doc.line(x + gw, y, x + gw, y + H1);
    x += gw; gi += g.cols;
  });
  y += H1;

  // Render Column Header Rows
  doc.setFillColor(60, 80, 100); doc.rect(ML, y, TW, H2, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(6.2);
  x = ML;
  COLS.forEach(c => {
    if (c.a === 'C') doc.text(c.h, x + c.w / 2, y + H2 / 2 + 1.2, { align: 'center' });
    else doc.text(c.h, x + 1.5, y + H2 / 2 + 1.2);
    doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.2);
    doc.line(x + c.w, y, x + c.w, y + H2);
    x += c.w;
  });
  y += H2;

  // Build Data
  const rows = buildFireRows(kec, kel, bulan);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(6.8);
  rows.forEach((row, ri) => {
    if (y + RH > H - 28) {
      doc.setFillColor(192, 57, 43); doc.rect(0, H - 3, W, 3, 'F');
      doc.addPage(); y = 15;
    }
    const bg = ri % 2 === 0 ? [245, 245, 245] : [255, 255, 255];
    doc.setFillColor(...bg); doc.rect(ML, y, TW, RH, 'F');
    doc.setDrawColor(200, 200, 200); doc.setLineWidth(0.15);
    doc.rect(ML, y, TW, RH);
    doc.setTextColor(30, 30, 30);
    x = ML;
    row.forEach((cell, ci) => {
      const c = COLS[ci];
      const t = String(cell ?? '-');
      const displayT = doc.splitTextToSize(t.split('\n')[0], c.w - 2)[0] || '-';
      if (c.a === 'C') {
        doc.text(displayT, x + c.w / 2, y + RH / 2 + 1.2, { align: 'center' });
      } else {
        doc.text(displayT, x + 1.5, y + RH / 2 + 1.2);
      }
      doc.setDrawColor(200, 200, 200); doc.line(x + c.w, y, x + c.w, y + RH);
      x += c.w;
    });
    y += RH;
  });

  doc.setDrawColor(44, 62, 80); doc.setLineWidth(0.5); doc.line(ML, y, ML + TW, y);
  y += 5;

  doc.setFont('helvetica', 'italic'); doc.setFontSize(7); doc.setTextColor(100, 100, 100);
  doc.text('Sumber Data : Seksi Operasi, Suku Dinas Penanggulangan Kebakaran dan Penyelamatan Kota Administrasi Jakarta Utara', ML, y);
  y += 6;

  // TTD Dinamis Sesuai Kelurahan
  const kasatgas = kel !== 'all' && kasatgasData[kel] ? kasatgasData[kel] : { nama: '( ................................ )', nip: 'NIP ................................' };
  const namaKelTTD = kel !== 'all' ? kel : '................................';
  const sigX = W - MR - 65;

  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); doc.setTextColor(30, 30, 30);
  doc.text('Jakarta, ' + labelBln + ' ' + tahun, sigX + 32, y, { align: 'center' }); y += 5;
  doc.text('Kepala Satuan Tugas', sigX + 32, y, { align: 'center' }); y += 5;
  doc.text('Kelurahan ' + namaKelTTD, sigX + 32, y, { align: 'center' }); y += 18;
  doc.setFont('helvetica', 'bold'); doc.text(kasatgas.nama, sigX + 32, y, { align: 'center' }); y += 4;
  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.text('NIP ' + kasatgas.nip, sigX + 32, y, { align: 'center' });

  doc.setFillColor(192, 57, 43); doc.rect(0, H - 3, W, 3, 'F');

  const fn = 'Rekap_Kebakaran_' + labelKec.replace(/ /g, '_') + '_' + (kel !== 'all' ? kel.replace(/ /g, '_') + '_' : '') + '_' + labelBln + '_' + tahun + '.pdf';
  doc.save(fn);
  showToast('✅ PDF berhasil diunduh!');
}

function buildFireRows(kec, kel, bulan) {
  const allMonths = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
  const monthList = bulan === 'all' ? allMonths : [bulan];
  let kelList = [];

  if (kec === 'all') {
    kelList = Object.keys(masterFireData);
  } else if (kel === 'all') {
    kelList = (kelurahanMap[kec] || []);
  } else {
    kelList = [kel];
  }

  let rows = [], no = 1;
  kelList.forEach(k => {
    monthList.forEach(m => {
      const incs = (masterFireData[k] && masterFireData[k][m]) || [{ hari: "nihil", tgl: m, jenis: "-", alamat: "-", rt: "-", rw: "-", penyebab: "-", luas: "-", kk: "-", jiwa: "-", luka: "-", meninggal: "-", kerugian: "-", petugas: "-", warga: "-", jmlUnit: "-" }];
      incs.forEach(inc => {
        const fmtUnit = v => (v && v !== '-') ? '1' : '-';
        rows.push([no++, inc.hari, inc.tgl, inc.jenis, inc.alamat, inc.rt, inc.rw, inc.penyebab, inc.luas, inc.kk, inc.jiwa, inc.luka, inc.meninggal, inc.kerugian, inc.jmlUnit || '-', fmtUnit(inc.petugas), fmtUnit(inc.warga)]);
      });
    });
  });
  return rows;
}

// ── UTILITIES (MODAL & TOAST) ──────────────────────────────────────
function openPhoto()  { document.getElementById('photoModal').classList.add('open'); }
function closePhoto() { document.getElementById('photoModal').classList.remove('open'); }

let _tt;
function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('show');
  clearTimeout(_tt); _tt = setTimeout(() => t.classList.remove('show'), 3200);
}

// ── UTILITIES (MODAL & TOAST) ───────────────────────────────────────
window.addEventListener('DOMContentLoaded', () => {
  const modal    = document.getElementById('photoModal');
  const modalImg = document.getElementById('modalImg');
  
  // 1. Logika Zoom untuk Logo Damkar (Bawaan)
  const logoBtn = document.getElementById('logoBtn');
  if (logoBtn) {
    logoBtn.addEventListener('click', () => {
      modalImg.src = "logo.png";
      modal.classList.add('open');
    });
  }

  // 2. LOGIKA ZOOM BARU UNTUK FOTO PROFILE RANGGA RISWANTO
  const avatarBtn = document.getElementById('avatarBtn');
  if (avatarBtn) {
    avatarBtn.addEventListener('click', () => {
      modalImg.src = "ranggariswanto.png"; // Mengisi gambar modal dengan fotomu
      modal.classList.add('open'); // Membuka modal di tengah layar
    });
  }

  // Close modal saat diklik di mana saja
  if (modal) {
    modal.addEventListener('click', () => modal.classList.remove('open'));
  }
});