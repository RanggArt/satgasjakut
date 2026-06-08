// Meminjam peta kelurahan dari file data.js yang sudah ada agar sinkron
import { kelurahanMap, kasatgasData } from './data.js';

// DATA SIMULASI (DUMMY) UTANGA SATU PAKET UNTUK TAMPILAN ELEGAN DI AWAL
const mockBuildingData = [
  { nama: "Gedung Astra International", alamat: "Jl. Gaya Motor Raya No.8, Sunter Terusan", kelurahan: "Sunter II", kecamatan: "Tanjung Priok", fungsi: "Kantor - 6 Lantai", status: "Aman", catatan: "Semua sistem hidran aktif & APAR lengkap terkalibrasi.", tanggal: "2026-06-02", bulan: "Juni", tahun: "2026" },
  { nama: "Apartemen Gading Nias Residences", alamat: "Jl. Pegangsaan Dua No.3", kelurahan: "Pegangsaan Dua", kecamatan: "Kelapa Gading", fungsi: "Hunian - 15 Lantai", status: "Rekomendasi Perbaikan", catatan: "Beberapa nozzle selang hidran di Tower Chrysant hilang.", tanggal: "2026-06-04", bulan: "Juni", tahun: "2026" },
  { nama: "PT. Dok & Perkapalan Kodja Bahari", alamat: "Jl. Sindang Laut No.101", kelurahan: "Cilincing", kecamatan: "Cilincing", fungsi: "Industri - 2 Lantai", status: "Aman", catatan: "Instalasi alarm & detektor panas berfungsi optimal.", tanggal: "2026-05-14", bulan: "Mei", tahun: "2026" },
  { nama: "Mall Artha Gading", alamat: "Jl. Artha Gading Selatan No.1", kelurahan: "Kelapa Gading Barat", kecamatan: "Kelapa Gading", fungsi: "Komersial - 4 Lantai", status: "Aman", catatan: "Sistem sprinkler & pompa utama dalam kondisi prima.", tanggal: "2026-05-20", bulan: "Mei", tahun: "2026" },
  { nama: "Pasar Bersih Pantai Indah Kapuk", alamat: "Jl. Pantai Indah Kapuk", kelurahan: "Kamal Muara", kecamatan: "Penjaringan", fungsi: "Pasar/Komersial", status: "Rekomendasi Perbaikan", catatan: "Tekanan tabung APAR di area blok B menurun di bawah batas.", tanggal: "2026-04-12", bulan: "April", tahun: "2026" },
  { nama: "Hotel Harris Kelapa Gading", alamat: "Jl. Boulevard Barat Raya", kelurahan: "Kelapa Gading Timur", kecamatan: "Kelapa Gading", fungsi: "Hotel - 12 Lantai", status: "Aman", catatan: "Rambu jalur evakuasi jelas & pintu darurat tidak terkunci.", tanggal: "2026-04-22", bulan: "April", tahun: "2026" },
  { nama: "Gudang Logistik Marunda Centro", alamat: "Kawasan Berikat Marunda", kelurahan: "Marunda", kecamatan: "Cilincing", fungsi: "Gudang - 1 Lantai", status: "Rekomendasi Perbaikan", catatan: "Akses menuju box hidran luar terhalang tumpukan palet.", tanggal: "2026-03-08", bulan: "Maret", tahun: "2026" },
  { nama: "Ruko Cordoba PIK", alamat: "Bukit Golf Mediterania, Jl. Kamal Muara", kelurahan: "Kamal Muara", kecamatan: "Penjaringan", fungsi: "Ruko - 3 Lantai", status: "Aman", catatan: "Pemilik menyediakan APAR CO2 di tiap lantai sesuai standar.", tanggal: "2026-02-18", bulan: "Februari", tahun: "2026" }
];

let pieChart, barChart;

window.addEventListener('DOMContentLoaded', () => {
  // Event listeners untuk filter dasbor utama
  document.getElementById('sel-tahun').addEventListener('change', applyFilter);
  document.getElementById('sel-bulan').addEventListener('change', applyFilter);
  document.getElementById('sel-kec').addEventListener('change', applyFilter);

  // Event listeners untuk generator PDF
  document.getElementById('pdf-kec').addEventListener('change', onKecPdfChange);
  document.getElementById('pdf-kel').addEventListener('change', updatePdfPreviewText);
  document.getElementById('pdf-bulan').addEventListener('change', updatePdfPreviewText);
  document.getElementById('pdf-tahun').addEventListener('change', updatePdfPreviewText);
  document.getElementById('downloadPdfBtn').addEventListener('click', generatePdfReport);

  // Modal profil zoom
  const avatar = document.getElementById('avatarBtn');
  const modal = document.getElementById('photoModal');
  if(avatar && modal) {
    avatar.addEventListener('click', () => modal.classList.add('open'));
    modal.addEventListener('click', () => modal.classList.remove('open'));
  }

  // Jalankan render awal
  applyFilter();
});

function applyFilter() {
  const fTahun = document.getElementById('sel-tahun').value;
  const fBulan = document.getElementById('sel-bulan').value;
  const fKec = document.getElementById('sel-kec').value;

  // Menyaring array data simulasi awal
  const filtered = mockBuildingData.filter(d => {
    if (d.tahun !== fTahun) return false;
    if (fBulan !== 'all' && d.bulan !== fBulan) return false;
    if (fKec !== 'all' && d.kecamatan !== fKec) return false;
    return true;
  });

  // Hitung metrik data
  const total = filtered.length;
  const aman = filtered.filter(d => d.status === "Aman").length;
  const perbaikan = total - aman;

  // Suntik angka skor ke monitor card
  document.getElementById('totalInspeksiTop').textContent = total;
  document.getElementById('sc-total').textContent = total;
  document.getElementById('sc-aman').textContent = aman;
  document.getElementById('sc-perbaikan').textContent = perbaikan;

  // Update Teks Label Tabel
  document.getElementById('table-filter-label').textContent = `Filter: Sektor ${fKec} (${fBulan === 'all' ? 'Semua Bulan' : fBulan} ${fTahun})`;

  const tbody = document.getElementById('tableBody');
  tbody.innerHTML = '';
  
  if (total === 0) {
    tbody.innerHTML = `<tr><td colspan="7" style="text-align:center; color:#82e0aa; padding:40px;">🟢 Aman. Tidak ditemukan rekam data pemeriksaan bangunan pada sektor dan periode ini.</td></tr>`;
  } else {
    filtered.forEach((d, index) => {
      const tr = document.createElement('tr');
      const badgeClass = d.status === 'Aman' ? 'badge-green' : 'badge-red';
      tr.innerHTML = `
        <td style="font-family:'JetBrains Mono', monospace; text-align:center;">${index + 1}</td>
        <td style="font-weight:600; color:#fff;">${d.nama}</td>
        <td>${d.alamat}, Kela. ${d.kelurahan}</td>
        <td><span class="badge" style="background:rgba(255,255,255,0.04); color:#fff;">${d.fungsi}</span></td>
        <td style="text-align:center;"><span class="badge ${badgeClass}">${d.status}</span></td>
        <td style="font-size:12px; color: ${d.status === 'Aman' ? 'var(--muted)' : '#f1948a'};">${d.catatan}</td>
        <td style="font-family:'JetBrains Mono', monospace; font-size:11px; text-align:center;">${d.tanggal}</td>
      `;
      tbody.appendChild(tr);
    });
  }
  
  updateCharts(filtered);
}

function updateCharts(data) {
  const kelCounts = {};
  let amanCount = 0, perbaikanCount = 0;

  data.forEach(d => {
    kelCounts[d.kelurahan] = (kelCounts[d.kelurahan] || 0) + 1;
    if (d.status === "Aman") amanCount++; else perbaikanCount++;
  });

  const labels = Object.keys(kelCounts);
  const vals = Object.values(kelCounts);

  if (pieChart) pieChart.destroy();
  const pieCtx = document.getElementById('pieChart').getContext('2d');
  
  if (labels.length === 0) {
    if (barChart) barChart.destroy();
    document.getElementById('pieLegend').innerHTML = `<div style="color:var(--muted); font-size:12px; text-align:center; padding:10px; width:100%;">Nihil data untuk divisualisasikan.</div>`;
    return;
  }

  pieChart = new Chart(pieCtx, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: vals,
        backgroundColor: ['#1abc9c', '#3498db', '#9b59b6', '#e67e22', '#e74c3c', '#f1c40f', '#16a085', '#2980b9'],
        borderColor: '#16181c',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '60%',
      plugins: { legend: { display: false } }
    }
  });

  const legendGrid = document.getElementById('pieLegend');
  legendGrid.innerHTML = labels.map((l, i) => `
    <div class="legend-item">
      <div class="legend-dot" style="background:${pieChart.data.datasets[0].backgroundColor[i]}; width:10px; height:10px; border-radius:50%;"></div>
      <span>Kel. ${l}: <strong>${vals[i]}</strong></span>
    </div>
  `).join('');

  if (barChart) barChart.destroy();
  const barCtx = document.getElementById('barChart').getContext('2d');
  barChart = new Chart(barCtx, {
    type: 'bar',
    data: {
      labels: ['Aman / Layak', 'Rekomendasi Perbaikan'],
      datasets: [{
        data: [amanCount, perbaikanCount],
        backgroundColor: ['#27ae60', '#c0392b'],
        borderRadius: 4
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      scales: {
        y: { grid: { color: 'rgba(255,255,255,0.05)' }, ticks: { color: '#8a8f9a', stepSize: 1 } },
        x: { ticks: { color: '#8a8f9a' } }
      },
      plugins: { legend: { display: false } }
    }
  });
}

function onKecPdfChange() {
  const kec = document.getElementById('pdf-kec').value;
  const kelSelect = document.getElementById('pdf-kel');
  
  kelSelect.innerHTML = '<option value="all">— Semua Kelurahan —</option>';
  
  if (kec === 'all') {
    kelSelect.disabled = true;
  } else {
    kelSelect.disabled = false;
    if (kelurahanMap[kec]) {
      kelurahanMap[kec].forEach(kel => {
        const opt = document.createElement('option');
        opt.value = kel; opt.textContent = kel;
        kelSelect.appendChild(opt);
      });
    }
  }
  updatePdfPreviewText();
}

function updatePdfPreviewText() {
  const t = document.getElementById('pdf-tahun').value;
  const k = document.getElementById('pdf-kec').value;
  const l = document.getElementById('pdf-kel').value;
  const b = document.getElementById('pdf-bulan').value;

  const txtKec = k === 'all' ? 'Semua Sektor' : `Kec. ${k}`;
  const txtKel = l === 'all' ? 'Semua Kelurahan' : `Kel. ${l}`;
  const txtBln = b === 'all' ? 'Semua Bulan' : b;

  document.getElementById('pdf-preview-val').textContent = `${txtKec} · ${txtKel} · ${txtBln} · ${t}`;
}

// LOGIKA CETAK DOKUMEN FISIK PDF (DIWRAP POSISI TENGAH DAN SINKRON DESAIN)
function generatePdfReport() {
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const W = 297, H = 210, ML = 10, TW = 277;

  const t = document.getElementById('pdf-tahun').value;
  const k = document.getElementById('pdf-kec').value;
  const l = document.getElementById('pdf-kel').value;
  const b = document.getElementById('pdf-bulan').value;

  const labelKec = k === 'all' ? 'Jakarta Utara' : k;
  const labelKel = l === 'all' ? 'Semua Kelurahan' : l;
  const labelBln = b === 'all' ? 'Januari – Desember' : b;

  // Filter dari data array lokal (dummy bawaan)
  const printData = mockBuildingData.filter(d => {
    if (d.tahun !== t) return false;
    if (b !== 'all' && d.bulan !== b) return false;
    if (k !== 'all' && d.kecamatan !== k) return false;
    if (l !== 'all' && d.kelurahan !== l) return false;
    return true;
  });

  // BANNER WARNA ATAS (KOP)
  doc.setFillColor(22, 116, 97);  doc.rect(0, 0, W, 20, 'F');
  doc.setFillColor(26, 188, 156); doc.rect(0, 20, W, 6, 'F');
  
  // TEXT JUDUL KOP
  doc.setTextColor(255, 255, 255); 
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12); 
  doc.text('REKAPITULASI DATA PROTEKSI BANGUNAN GEDUNG', W / 2, 8, { align: 'center' });
  doc.setFontSize(10.5); 
  doc.text(`KELURAHAN : ${labelKel.toUpperCase()}`, W / 2, 13, { align: 'center' });
  doc.text(`KECAMATAN : ${labelKec.toUpperCase()}`, W / 2, 18, { align: 'center' });
  
  doc.setFontSize(9);  
  doc.text(`Tahun Anggaran : ${t}   |   Periode Bulan : ${labelBln}`, W / 2, 24, { align: 'center' });

  let y = 34;
  doc.setTextColor(30, 30, 30); doc.setFontSize(8.5);
  doc.setFont('helvetica', 'bold');   doc.text('Unit Kerja', ML, y);
  doc.setFont('helvetica', 'normal'); doc.text(': Suku Dinas Penanggulangan Kebakaran dan Penyelamatan Kota Administrasi Jakarta Utara', ML + 22, y);
  y += 6;

  // STRUKTUR LEBAR KOLOM TABEL
  const COLS = [
    { h: 'No', w: 10 }, { h: 'Nama Gedung / Instansi Terperiksa', w: 55 },
    { h: 'Alamat Lengkap / Lokasi Objek', w: 68 }, { h: 'Fungsi & Tinggi Bangunan', w: 34 },
    { h: 'Kondisi Proteksi', w: 32 }, { h: 'Rekomendasi / Catatan Khusus Petugas Lapangan', w: 58 },
    { h: 'Tgl Inspeksi', w: 20 }
  ];

  const H1 = 8; // Tinggi Header Tabel

  // RENDER HEADER TABEL
  doc.setFillColor(44, 62, 80); doc.rect(ML, y, TW, H1, 'F');
  doc.setTextColor(255, 255, 255); doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
  
  let headerX = ML;
  COLS.forEach(c => {
    doc.text(c.h, headerX + c.w / 2, y + H1 / 2 + 1.2, { align: 'center' });
    doc.setDrawColor(255, 255, 255); doc.setLineWidth(0.2);
    doc.line(headerX + c.w, y, headerX + c.w, y + H1);
    headerX += c.w;
  });
  y += H1;

  doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5);
  
  if (printData.length === 0) {
    const emptyRowH = 10;
    doc.setFillColor(255, 255, 255); doc.rect(ML, y, TW, emptyRowH, 'F');
    doc.text("Tidak ditemukan arsip data pemeriksaan proteksi bangunan pada parameter filter cetak ini.", W / 2, y + emptyRowH / 2 + 1, { align: 'center' });
    y += emptyRowH;
  } else {
    printData.forEach((d, ri) => {
      const padW = 4;
      const linesNama    = doc.splitTextToSize(d.nama, COLS[1].w - padW);
      const linesAlamat  = doc.splitTextToSize(`${d.alamat}, Kela. ${d.kelurahan}`, COLS[2].w - padW);
      const linesFungsi  = doc.splitTextToSize(d.fungsi, COLS[3].w - padW);
      const linesCatatan = doc.splitTextToSize(d.catatan, COLS[5].w - padW);

      const maxLines = Math.max(linesNama.length, linesAlamat.length, linesFungsi.length, linesCatatan.length, 1);
      const lineHeightSpace = 3.8;
      const RH = Math.max(7.5, (maxLines * lineHeightSpace) + 2);

      if (y + RH > H - 38) {
        doc.setFillColor(26, 188, 156); doc.rect(0, H - 3, W, 3, 'F');
        doc.addPage(); y = 15;
      }

      const bg = ri % 2 === 0 ? [246, 248, 248] : [255, 255, 255];
      doc.setFillColor(...bg); doc.rect(ML, y, TW, RH, 'F');
      
      let cx = ML;
      doc.setTextColor(30, 30, 30);

      // NO
      doc.text(`${ri + 1}`, cx + COLS[0].w / 2, y + RH / 2 + 1, { align: 'center' }); cx += COLS[0].w;
      
      // NAMA GEDUNG WRAP
      doc.setFont('helvetica', 'bold');
      let startY_Nama = y + (RH - (linesNama.length * lineHeightSpace)) / 2 + 2.5;
      linesNama.forEach((line, li) => { doc.text(line, cx + COLS[1].w / 2, startY_Nama + (li * lineHeightSpace), { align: 'center' }); });
      doc.setFont('helvetica', 'normal'); cx += COLS[1].w;
      
      // ALAMAT WRAP
      let startY_Alamat = y + (RH - (linesAlamat.length * lineHeightSpace)) / 2 + 2.5;
      linesAlamat.forEach((line, li) => { doc.text(line, cx + COLS[2].w / 2, startY_Alamat + (li * lineHeightSpace), { align: 'center' }); }); cx += COLS[2].w;
      
      // FUNGSI WRAP
      let startY_Fungsi = y + (RH - (linesFungsi.length * lineHeightSpace)) / 2 + 2.5;
      linesFungsi.forEach((line, li) => { doc.text(line, cx + COLS[3].w / 2, startY_Fungsi + (li * lineHeightSpace), { align: 'center' }); }); cx += COLS[3].w;

      // STATUS KONDISI
      if (d.status === 'Aman') { doc.setTextColor(39, 174, 96); doc.setFont('helvetica', 'bold'); }
      else { doc.setTextColor(192, 57, 43); doc.setFont('helvetica', 'bold'); }
      doc.text(d.status, cx + COLS[4].w / 2, y + RH / 2 + 1, { align: 'center' });
      doc.setFont('helvetica', 'normal'); doc.setTextColor(30, 30, 30); cx += COLS[4].w;

      // CATATAN WRAP
      if (d.status !== 'Aman') doc.setTextColor(150, 40, 40);
      let startY_Catatan = y + (RH - (linesCatatan.length * lineHeightSpace)) / 2 + 2.5;
      linesCatatan.forEach((line, li) => { doc.text(line, cx + COLS[5].w / 2, startY_Catatan + (li * lineHeightSpace), { align: 'center' }); });
      doc.setTextColor(30, 30, 30); cx += COLS[5].w;
      
      // TANGGAL
      doc.text(d.tanggal, cx + COLS[6].w / 2, y + RH / 2 + 1, { align: 'center' });
      
      doc.setDrawColor(220, 225, 225); doc.setLineWidth(0.15);
      doc.line(ML, y + RH, ML + TW, y + RH);
      y += RH;
    });
  }

  doc.setDrawColor(44, 62, 80); doc.setLineWidth(0.4); doc.line(ML, y, ML + TW, y);

  // LOGIKA TANDA TANGAN (TTD) KANAN BAWAH KERTAS
  const targetKel = l !== 'all' ? l : 'Sukapura';
  const pejabat = kasatgasData[targetKel] || { nama: "Rangga Riswanto", nip: "Satgas Kel. Sukapura" };

  let signY = y + 10;
  if (signY > H - 35) {
    doc.setFillColor(26, 188, 156); doc.rect(0, H - 3, W, 3, 'F');
    doc.addPage(); signY = 20;
  }

  const signX = 236; 
  doc.setFontSize(8.5); doc.setTextColor(40, 40, 40);
  
  doc.setFont('helvetica', 'normal');
  doc.text(`Jakarta, 05 Juni 2026`, signX, signY, { align: 'center' });
  doc.text(`Mengetahui,`, signX, signY + 4.5, { align: 'center' });
  doc.text(`Kepala Satuan Tugas Kelurahan ${targetKel}`, signX, signY + 9, { align: 'center' });
  
  // NAMA BOLD
  doc.setFont('helvetica', 'bold'); doc.setFontSize(9.5); 
  doc.text(pejabat.nama, signX, signY + 25, { align: 'center' });
  
  // NIP NORMAL
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.5); 
  doc.text(`NIP. ${pejabat.nip}`, signX, signY + 29, { align: 'center' });

  doc.setFillColor(26, 188, 156); doc.rect(0, H - 3, W, 3, 'F');

  const fileOutputName = `LOGBOOK_INSPEKSI_BANGUNAN_SEKTOR_${labelKec.toUpperCase().replace(/\s+/g, '_')}_${t}.pdf`;
  doc.save(fileOutputName);
}