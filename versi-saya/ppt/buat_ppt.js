// Membuat PPT ringkasan dari hasil_query.json  ->  Ringkasan_Analisis_Axon.pptx
const pptxgen = require("pptxgenjs");
const path = require("path");
const fs = require("fs");
const { applyTheme } = require(process.env.PPTX_SKILL + "/scripts/apply_theme.js");

const D = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "hasil_query.json"), "utf8"));
const col = (q, n) => { const i = D[q].columns.indexOf(n); return D[q].rows.map(r => r[i]); };

const THEME = {
  // warna & huruf sama dengan web (A2 Showroom aluminium)
  name: "Axon Showroom", headFontFace: "Barlow Condensed", bodyFontFace: "Inter",
  colors: { dk1: "15171A", lt1: "FFFFFF", dk2: "4F5560", lt2: "E9EAEC",
    accent1: "1F4FD1", accent2: "15171A", accent3: "1A7F4B", accent4: "7DA2FF",
    accent5: "AAB0B9", accent6: "4F5560", hlink: "1F4FD1", folHlink: "4F5560" },
};
// blue = data penting, gray = seri lain, ink = teks/seri kedua
const HEX = { ink: "15171A", muted: "4F5560", grid: "E3E6EA", border: "D5D9DE", page: "E9EAEC", blue: "1F4FD1", lightBlue: "7DA2FF", gray: "AAB0B9", green: "1A7F4B" };

const pres = new pptxgen();
pres.layout = "LAYOUT_WIDE"; // 13.33 x 7.5
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
pres.title = "Analisis Penjualan Axon Classic Cars";
const C = pres.SchemeColor;

pres.defineSlideMaster({
  title: "Judul Gelap", background: { color: C.text1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.8, y: 2.3, w: 11.7, h: 1.6, fontSize: 54, bold: true, color: C.background1, fontFace: THEME.headFontFace, valign: "bottom", align: "left" }, text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.8, y: 4.1, w: 11.7, h: 1.6, fontSize: 18, color: C.accent4, valign: "top" }, text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "Konten", background: { color: HEX.page },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.3, w: 12.1, h: 0.9, fontSize: 32, bold: true, color: C.text1, fontFace: THEME.headFontFace, valign: "bottom", align: "left" }, text: "" } },
    { line: { x: 0.6, y: 1.25, w: 12.1, h: 0, line: { color: HEX.ink, width: 2 } } },
    { text: { text: "AXON Classic Models · laporan penjualan SQL", options: { x: 0.6, y: 7.0, w: 8, h: 0.3, fontSize: 10, color: HEX.muted } } },
  ],
  slideNumber: { x: 12.2, y: 7.0, w: 0.6, h: 0.3, fontSize: 10, color: HEX.muted },
});

const chartBase = () => ({
  catAxisLabelColor: HEX.ink, valAxisLabelColor: HEX.muted, catAxisLabelFontSize: 12, valAxisLabelFontSize: 11,
  catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt",
  valGridLine: { color: HEX.grid, size: 0.75 }, catGridLine: { style: "none" },
  showValue: true, dataLabelFontSize: 11, dataLabelColor: HEX.ink,
  titleFontFace: "+mn-lt", titleFontSize: 14, titleColor: HEX.muted,
  // grafik di atas kartu putih bergaris tipis, seperti panel di web
  chartArea: { fill: { color: "FFFFFF" }, border: { pt: 1, color: HEX.border }, roundedCorners: true },
});

function bullets(slide, items, opts) {
  slide.addText(items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1 } })),
    { isTextBox: true, fontSize: 16, color: C.text1, paraSpaceAfter: 10, valign: "top", ...opts });
}
function insightBox(slide, items, { x, y, w, h, title = "Insight" }) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, fill: { color: "FFFFFF" }, line: { color: HEX.border, width: 1 }, rectRadius: 0.1, objectName: "Kotak insight" });
  slide.addText(title.toUpperCase(), { isTextBox: true, x: x + 0.25, y: y + 0.15, w: w - 0.5, h: 0.4, fontSize: 16, bold: true, color: C.text1, fontFace: THEME.headFontFace, charSpacing: 1, margin: 0 });
  bullets(slide, items, { x: x + 0.25, y: y + 0.6, w: w - 0.5, h: h - 0.75, margin: 0 });
}
function reco(slide, text, y = 6.15) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.6, y, w: 12.1, h: 0.7, fill: { color: HEX.ink }, line: { color: HEX.ink, width: 1 }, rectRadius: 0.1, objectName: "Kotak rekomendasi" });
  slide.addText([{ text: "REKOMENDASI   ", options: { bold: true, color: HEX.lightBlue, fontSize: 12, charSpacing: 1 } }, { text, options: { color: "FFFFFF" } }],
    { isTextBox: true, x: 0.85, y, w: 11.6, h: 0.7, fontSize: 15, valign: "middle", margin: 0 });
}
function stat(slide, big, label, { x, y, w, color = C.accent1 }) {
  slide.addText(big, { isTextBox: true, x, y, w, h: 0.95, fontSize: 46, bold: true, color, fontFace: THEME.headFontFace, margin: 0 });
  slide.addText(label, { isTextBox: true, x, y: y + 0.95, w, h: 0.6, fontSize: 13, color: HEX.muted, margin: 0, valign: "top" });
}
const content = (sec, title) => { const s = pres.addSlide({ masterName: "Konten", sectionTitle: sec }); s.addText(title, { placeholder: "title" }); return s; };
const juta = v => (v / 1e6).toFixed(2).replace(".", ",");

/* 1. Judul */
pres.addSection({ title: "Pembuka" });
let s = pres.addSlide({ masterName: "Judul Gelap", sectionTitle: "Pembuka" });
s.addText("Analisis Penjualan Axon Classic Cars", { placeholder: "title" });
s.addText("9 pertanyaan bisnis baru dengan SQL + audit query proyek asli\nDatabase MySQL classicmodels · order Jan 2003 – Mei 2005", { placeholder: "body" });
s.addNotes("Pembuka. Proyek ini menganalisis database classicmodels milik Axon, peritel miniatur mobil klasik. Saya menulis 9 query baru dan memeriksa ulang query di proyek asli.");

/* 2. Ringkasan */
const rev = col("Q1", "pendapatan").reduce((a, b) => a + b, 0), prof = col("Q1", "laba_kotor").reduce((a, b) => a + b, 0);
s = content("Pembuka", "Gambaran bisnis dalam empat angka");
[["$" + juta(rev) + " jt", "Pendapatan (tanpa order batal)"], ["$" + juta(prof) + " jt", "Laba kotor, margin " + (100 * prof / rev).toFixed(1).replace(".", ",") + "%"],
 ["320", "Order valid dari 326 (6 dibatalkan)"], ["98 / 122", "Pelanggan yang pernah order"]].forEach((k, i) => {
  const x = 0.6 + i * 3.1;
  if (i) s.addShape(pres.shapes.LINE, { x: x - 0.12, y: 1.75, w: 0, h: 1.75, line: { color: HEX.border, width: 1 }, objectName: "Pembatas KPI " + i });
  stat(s, k[0], k[1], { x: x + 0.05, y: 1.85, w: 2.8, color: i < 2 ? C.accent1 : C.text1 });
});
s.addText("Definisi yang dipakai", { isTextBox: true, x: 0.6, y: 4.15, w: 6, h: 0.45, fontSize: 18, bold: true, color: C.text1, margin: 0 });
bullets(s, ["Pendapatan = quantityOrdered × priceEach", "Modal = quantityOrdered × buyPrice", "Laba kotor = pendapatan − modal", "Order berstatus Cancelled tidak dihitung"], { x: 0.6, y: 4.7, w: 6, h: 2.0, margin: 0 });
s.addText("Catatan periode", { isTextBox: true, x: 7.0, y: 4.15, w: 5.7, h: 0.45, fontSize: 18, bold: true, color: C.text1, margin: 0 });
s.addText("Data order mencakup 29 bulan. Tahun 2005 hanya berisi Januari–Mei, sehingga perbandingan antartahun harus memakai periode yang setara.", { isTextBox: true, x: 7.0, y: 4.7, w: 5.7, h: 1.6, fontSize: 16, color: C.text1, margin: 0, valign: "top" });
s.addNotes("Empat angka utama dihitung langsung dari tabel orderdetails, orders dan products. Order yang batal dikeluarkan.");

/* 3. Audit */
pres.addSection({ title: "Audit query asli" });
s = content("Audit query asli", "Empat query asli menghasilkan angka yang keliru");
const hdr = t => ({ text: t, options: { bold: true, color: "FFFFFF", fill: { color: HEX.ink } } });
s.addShape(pres.shapes.RECTANGLE, { x: 0.6, y: 1.5, w: 12.1, h: 3.75, fill: { color: "FFFFFF" }, line: { color: HEX.border, width: 1 }, objectName: "Latar tabel audit" });
s.addTable([
  [hdr("Query asli"), hdr("Masalah"), hdr("Dampak pada hasil")],
  ["No. 25 · order On Hold", "JOIN ke payments menggandakan setiap baris order", "3 dari 4 order bernilai 2×; order 10414 tercatat $101.614, seharusnya $50.807"],
  ["No. 23 · produk dengan pelanggan terbanyak", "COUNT(*) menghitung baris order, bukan pelanggan", "Ferrari 360: 53 → 40 pelanggan; peringkat 2 dan 3 berganti produk"],
  ["No. 22 · pelanggan pembeli produk terbanyak", "COUNT(*) menghitung baris order", "Angka 259 tidak bermakna; seharusnya 106 jenis produk atau 9.327 unit"],
  ["No. 26 · kategori limit kredit", "Tidak menghitung jumlah; batas 10.000/75.000 jatuh ke NULL", "24 pelanggan berlimit 0 (tak pernah order) tercampur ke kategori Low"],
], { x: 0.6, y: 1.5, w: 12.1, colW: [3.2, 4.2, 4.7], fontSize: 14, color: HEX.ink, border: { type: "solid", color: HEX.grid, pt: 1 }, rowH: 0.75, valign: "middle", margin: 0.1 });
s.addText("Klaim di PPT asli yang juga tidak sesuai data: Jerman disebut \"following closely\" di belakang USA, padahal pelanggannya 13 berbanding 36. Pemberian reward sales berdasarkan jumlah pelanggan juga keliru, karena peringkat pendapatan berbeda (lihat Q6).",
  { isTextBox: true, x: 0.6, y: 5.55, w: 12.1, h: 1.2, fontSize: 15, color: HEX.muted, margin: 0, valign: "top" });
s.addNotes("Sebelum membuat analisis baru, saya menjalankan ulang query asli. Kesalahan utamanya ada dua: JOIN dengan tabel 'banyak' yang menggandakan baris, dan COUNT(*) yang menghitung baris, bukan objek yang dimaksud. Perbaikannya: hapus JOIN yang tidak perlu dan gunakan COUNT(DISTINCT ...).");

/* 4. Q1 */
pres.addSection({ title: "Analisis baru" });
s = content("Analisis baru", "Q1 · Laba terbesar Classic Cars, margin tertinggi Motorcycles");
s.addChart(pres.charts.BAR, [{ name: "Laba kotor", labels: col("Q1", "lini_produk"), values: col("Q1", "laba_kotor") }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 6.6, h: 4.6, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [HEX.blue, HEX.gray, HEX.gray, HEX.gray, HEX.gray, HEX.gray, HEX.gray],
  showTitle: true, title: "Laba kotor per lini produk ($)", showLegend: false, dataLabelFormatCode: "$#,##0", valAxisLabelFormatCode: "$#,##0", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 1900000, objectName: "Grafik laba per lini" });
insightBox(s, ["Classic Cars: laba $1,49 jt, yaitu 40% dari total laba", "Margin tertinggi: Motorcycles 41,9% dan Vintage Cars 41,0%", "Trains terlemah: margin 34,8%, pendapatan hanya 1,9%"], { x: 7.5, y: 1.4, w: 5.2, h: 4.5 });
reco(s, "Pertahankan Classic Cars, dorong Motorcycles & Vintage Cars, dan evaluasi lini Trains.");
s.addNotes("Query Q1 menggabungkan orderdetails, orders dan products. Laba kotor = (harga jual - harga modal) x jumlah unit, dijumlahkan per lini produk dengan GROUP BY.");

/* 5. Q2 */
s = content("Analisis baru", "Q2 · 2005 bukan turun 59%, melainkan naik 48%");
const yrs = col("Q2", "tahun").map(String);
s.addChart(pres.charts.BAR, [
  { name: "Setahun penuh", labels: yrs, values: col("Q2", "pendapatan_setahun") },
  { name: "Hanya Jan–Mei", labels: yrs, values: col("Q2", "pendapatan_jan_mei") }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 7.0, h: 4.6, barDir: "col", barGapWidthPct: 60, chartColors: [HEX.gray, HEX.blue],
  showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: HEX.ink, dataLabelFormatCode: "$#,##0,\"rb\"", valAxisLabelFormatCode: "$#,##0.0,,\"jt\"", objectName: "Grafik pendapatan tahunan" });
stat(s, "▲ 33,7%", "Pertumbuhan 2004 vs 2003 (setahun penuh)", { x: 8.0, y: 1.5, w: 4.7, color: C.text1 });
stat(s, "▲ 48,3%", "Jan–Mei 2005 vs Jan–Mei 2004 (perbandingan adil)", { x: 8.0, y: 3.1, w: 4.7, color: C.accent3 });
s.addText("Angka −59% hanya muncul karena data 2005 baru 5 bulan.", { isTextBox: true, x: 8.0, y: 4.75, w: 4.7, h: 0.9, fontSize: 15, color: HEX.muted, margin: 0, valign: "top" });
reco(s, "Bandingkan periode yang setara (year-to-date) bila data tahun berjalan belum lengkap.");
s.addNotes("Q2 memakai CTE dan window function LAG untuk mengambil nilai tahun sebelumnya. SUM(CASE WHEN MONTH <= 5) menghitung pendapatan Januari-Mei saja supaya 2005 bisa dibandingkan secara adil.");

/* 6. Q3 */
s = content("Analisis baru", "Q3 · November selalu menjadi puncak penjualan");
const months = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const ser = { 2003: Array(12).fill(null), 2004: Array(12).fill(null), 2005: Array(12).fill(null) };
D.Q3.rows.forEach(r => { const [y, m] = r[0].split("-"); ser[y][+m - 1] = r[2]; });
s.addChart(pres.charts.LINE, ["2003", "2004", "2005"].map(y => ({ name: y, labels: months, values: ser[y] })), {
  ...chartBase(), showValue: false, x: 0.6, y: 1.4, w: 8.2, h: 4.6, chartColors: [HEX.gray, HEX.blue, HEX.ink], lineSize: 3, lineDataSymbolSize: 7,
  showLegend: true, legendPos: "t", legendFontFace: "+mn-lt", legendFontSize: 12, legendColor: HEX.ink, valAxisLabelFormatCode: "$#,##0,\"rb\"", objectName: "Grafik pendapatan bulanan" });
insightBox(s, ["Nov 2003: $965 rb, Nov 2004: $979 rb", "Okt+Nov = 44% pendapatan 2003 dan 34% pendapatan 2004", "Bulan biasa ikut naik: Jan 2003 $117 rb → Jan 2005 $308 rb"], { x: 9.1, y: 1.4, w: 3.6, h: 4.5 });
reco(s, "Siapkan stok, tim sales dan kampanye sejak September; buat promo untuk bulan sepi Maret–Juni.");
s.addNotes("Q3 mengelompokkan order per bulan memakai DATE_FORMAT(orderDate, '%Y-%m') lalu menjumlahkan pendapatan. Hasilnya 29 baris yang digambar sebagai satu garis per tahun.");

/* 7. Q4 */
s = content("Analisis baru", "Q4 · Tiga pelanggan melewati limit kredit, ordernya tertahan");
const q4 = D.Q4.rows.slice(0, 8);
s.addChart(pres.charts.BAR, [{ name: "Piutang", labels: q4.map(r => r[0]), values: q4.map(r => r[4]) }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 7.4, h: 4.6, barDir: "bar", catAxisOrientation: "maxMin", catAxisLabelFontSize: 11,
  chartColors: q4.map(r => r[6] === "Melebihi limit" ? HEX.blue : HEX.gray), showTitle: true, title: "8 piutang terbesar (biru = melebihi limit)", showLegend: false,
  dataLabelFormatCode: "$#,##0", valAxisHidden: true, valAxisMinVal: 0, valAxisMaxVal: 100000, objectName: "Grafik piutang" });
stat(s, "$511 rb", "Total piutang dari 16 pelanggan", { x: 8.4, y: 1.5, w: 4.3, color: C.text1 });
s.addText("The Sharp Gifts Warehouse, Gifts4AllAges.com dan Tekni Collectables melebihi limit. Ketiganya pemilik order \"On Hold\" dengan catatan \"Customer credit limit exceeded\".",
  { isTextBox: true, x: 8.4, y: 3.2, w: 4.3, h: 2.4, fontSize: 15, color: C.text1, margin: 0, valign: "top" });
reco(s, "Tagih 3 pelanggan tersebut lebih dulu agar order tertahan senilai ±$146 rb bisa dikirim.");
s.addNotes("Q4 menghitung total belanja dan total bayar per pelanggan di dua CTE terpisah, lalu menggabungkannya. Dengan cara ini baris tidak berlipat ganda seperti di query asli no. 25. Piutang = belanja - bayar.");

/* 8. Q5 */
s = content("Analisis baru", "Q5 · Stok gudang cukup untuk ±13 tahun penjualan");
stat(s, "$30,5 jt", "Nilai modal stok (555.131 unit)", { x: 0.6, y: 1.5, w: 3.8 });
stat(s, "13 tahun", "Rata-rata stok cukup (penjualan ±3.548 unit/bulan)", { x: 0.6, y: 3.1, w: 3.8 });
stat(s, "0 unit", "Terjual dari 1985 Toyota Supra (stok 7.733)", { x: 0.6, y: 4.7, w: 3.8, color: C.text1 });
const q5 = D.Q5.rows.filter(r => r[6] != null).slice(0, 8);
s.addChart(pres.charts.BAR, [{ name: "Bulan", labels: q5.map(r => r[1]), values: q5.map(r => r[6]) }], {
  ...chartBase(), x: 4.8, y: 1.4, w: 7.9, h: 4.6, barDir: "bar", catAxisOrientation: "maxMin", catAxisLabelFontSize: 11, chartColors: [HEX.blue],
  showTitle: true, title: "Stok cukup untuk … bulan (8 produk teratas)", showLegend: false, valAxisHidden: true, objectName: "Grafik stok menumpuk" });
reco(s, "Hentikan pembelian ulang produk berstok > 5 tahun; clearance/bundling untuk Toyota Supra.");
s.addNotes("Q5: total unit terjual dibagi 29 bulan = kecepatan jual. Stok dibagi kecepatan jual = stok cukup berapa bulan. LEFT JOIN memastikan produk yang tidak pernah laku tetap muncul, dan NULLIF mencegah pembagian dengan nol.");

/* 9. Q6 */
s = content("Analisis baru", "Q6 · Juara sales bukan yang pelanggannya terbanyak");
const q6 = D.Q6.rows;
s.addChart(pres.charts.BAR, [{ name: "Pendapatan", labels: q6.map(r => r[1] + " (" + r[2] + ")"), values: q6.map(r => r[5]) }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 7.4, h: 4.6, barDir: "bar", catAxisOrientation: "maxMin", catAxisLabelFontSize: 10, dataLabelFontSize: 10,
  chartColors: q6.map(r => (r[0] === 1 || r[1] === "Pamela Castillo") ? HEX.blue : HEX.gray), showLegend: false,
  dataLabelFormatCode: "$#,##0,\"rb\"", valAxisHidden: true, objectName: "Grafik sales rep" });
insightBox(s, ["Gerard Hernandez #1: $1,21 jt dari 7 pelanggan", "Pamela Castillo: 10 pelanggan, tetapi peringkat 3", "Kantor Paris: $3,04 jt (32% pendapatan)"], { x: 8.3, y: 1.4, w: 4.4, h: 4.5 });
reco(s, "Ukur kinerja sales dari pendapatan dan nilai rata-rata order, bukan jumlah pelanggan.");
s.addNotes("Q6 merangkai employees, offices, customers, orders dan orderdetails. RANK() OVER memberi peringkat berdasarkan pendapatan. COUNT(DISTINCT) dipakai agar pelanggan dan order tidak terhitung berulang.");

/* 10. Q7 + Q8 */
s = content("Analisis baru", "Q7 & Q8 · Diskon pukul rata, pendapatan cukup tersebar");
s.addChart(pres.charts.BAR, [{ name: "Diskon %", labels: col("Q7", "lini_produk"), values: col("Q7", "diskon_persen") }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 5.9, h: 3.3, barDir: "bar", catAxisOrientation: "maxMin", chartColors: [HEX.gray], showLegend: false,
  showTitle: true, title: "Q7 · Diskon dari harga katalog (MSRP)", dataLabelFormatCode: "0.0\"%\"", valAxisHidden: true, valAxisMinVal: 0, objectName: "Grafik diskon" });
s.addText("Diskon seragam ±10% di semua lini, totalnya $1,05 jt atau setara 28% laba kotor.", { isTextBox: true, x: 0.6, y: 4.85, w: 5.9, h: 1.0, fontSize: 15, color: C.text1, margin: 0, valign: "top" });
const q8 = D.Q8.rows.slice(0, 6);
s.addChart(pres.charts.BAR, [{ name: "Porsi %", labels: q8.map(r => r[1]), values: q8.map(r => r[3]) }], {
  ...chartBase(), x: 6.9, y: 1.4, w: 5.8, h: 3.3, barDir: "bar", catAxisOrientation: "maxMin", catAxisLabelFontSize: 11, chartColors: [HEX.blue, HEX.blue, HEX.gray, HEX.gray, HEX.gray, HEX.gray], showLegend: false,
  showTitle: true, title: "Q8 · Porsi pendapatan per pelanggan", dataLabelFormatCode: "0.0\"%\"", valAxisHidden: true, valAxisMinVal: 0, objectName: "Grafik konsentrasi pelanggan" });
s.addText("2 pelanggan teratas = 14,6%. Untuk mencapai 80% pendapatan dibutuhkan 61 dari 98 pelanggan, jadi aturan 80/20 tidak berlaku.", { isTextBox: true, x: 6.9, y: 4.85, w: 5.8, h: 1.0, fontSize: 15, color: C.text1, margin: 0, valign: "top" });
reco(s, "Diskon selektif (bukan pukul rata) dan account manager khusus untuk 2 pelanggan kunci.");
s.addNotes("Q7: selisih MSRP dan priceEach dikali jumlah unit = total diskon. Q8: SUM() OVER () menghitung total semua pelanggan tanpa menghilangkan baris, dan SUM() OVER (ORDER BY ...) menghasilkan total kumulatif untuk analisis Pareto.");

/* 11. Q9 */
s = content("Analisis baru", "Q9 · Pengiriman cepat dan hampir selalu tepat waktu");
const q9 = D.Q9.rows;
s.addChart(pres.charts.BAR, [{ name: "Hari", labels: q9.map(r => String(r[0])), values: q9.map(r => r[2]) }], {
  ...chartBase(), x: 0.6, y: 1.4, w: 6.4, h: 4.6, barDir: "col", chartColors: [HEX.blue], showLegend: false, barGapWidthPct: 80,
  showTitle: true, title: "Rata-rata hari dari order sampai dikirim", dataLabelFormatCode: "0.0", valAxisMinVal: 0, objectName: "Grafik waktu kirim" });
stat(s, "1 dari 312", "Order terlambat (order 10165, tahun 2003)", { x: 7.5, y: 1.5, w: 5.2 });
stat(s, "0", "Keterlambatan sejak 2004", { x: 7.5, y: 3.1, w: 5.2, color: C.accent3 });
s.addText("Logistik bukan masalah, berbeda dengan rekomendasi di PPT asli.", { isTextBox: true, x: 7.5, y: 4.75, w: 5.2, h: 0.9, fontSize: 15, color: HEX.muted, margin: 0, valign: "top" });
reco(s, "Jadikan pengiriman < 4 hari sebagai nilai jual; arahkan perbaikan ke stok dan piutang.");
s.addNotes("Q9: DATEDIFF menghitung selisih hari. Ekspresi shippedDate > requiredDate bernilai 1 atau 0, sehingga SUM-nya adalah jumlah order terlambat.");

/* 12. Penutup */
pres.addSection({ title: "Penutup" });
s = pres.addSlide({ masterName: "Judul Gelap", sectionTitle: "Penutup" });
s.addText("Tiga prioritas untuk Axon", { placeholder: "title" });
[["Kurangi stok", "$30,5 jt modal tertahan; hentikan reorder produk berstok > 5 tahun"],
 ["Tagih piutang", "$511 rb; 3 pelanggan melebihi limit menahan order ±$146 rb"],
 ["Diskon selektif", "Diskon 10% pukul rata memakan 28% laba kotor"]].forEach((p, i) => {
  const x = 0.8 + i * 4.0;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 4.2, w: 3.7, h: 2.4, fill: { color: HEX.ink }, line: { color: "3A3E45", width: 1 }, rectRadius: 0.1, objectName: "Prioritas " + (i + 1) });
  s.addText("0" + (i + 1), { isTextBox: true, x: x + 0.3, y: 4.35, w: 0.8, h: 0.8, fontSize: 36, bold: true, color: C.accent4, fontFace: THEME.headFontFace, margin: 0 });
  s.addText(p[0], { isTextBox: true, x: x + 0.3, y: 5.1, w: 3.2, h: 0.45, fontSize: 18, bold: true, color: C.background1, margin: 0 });
  s.addText(p[1], { isTextBox: true, x: x + 0.3, y: 5.55, w: 3.2, h: 0.95, fontSize: 13, color: "D5D9DE", margin: 0, valign: "top" });
});
s.addNotes("Penutup. Bisnis tumbuh sehat (+48% Jan-Mei 2005, margin 39,8%, pengiriman cepat). Tiga hal yang perlu diperbaiki: stok berlebih, piutang, dan diskon pukul rata.");

(async () => {
  const out = path.join(__dirname, "Ringkasan_Analisis_Axon.pptx");
  await pres.writeFile({ fileName: out });
  await applyTheme(out, THEME);
  console.log("OK", out);
})();
