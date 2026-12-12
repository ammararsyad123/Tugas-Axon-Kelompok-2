# Panduan: Analisis Penjualan Axon (versi saya)

## Isi folder

| File | Fungsi |
|---|---|
| `analisis.sql` | 9 query analisis baru (Q1–Q9), dengan komentar |
| `audit_query_asli.sql` | 4 query asli yang keliru + versi perbaikannya |
| `dashboard_data.sql` | Data per baris pesanan untuk filter tahun di dashboard |
| `jalankan_query.py` | Menjalankan semua query di MySQL → `hasil_query.json`, lalu membuat `web/data.js` |
| `buat_data_js.py` | Mengubah `hasil_query.json` menjadi `web/data.js` (dipanggil otomatis oleh `jalankan_query.py`) |
| `hasil_query.json` | Hasil nyata semua query (dipakai web & PPT) |
| `web/` | **Dashboard utama** untuk direkam (lihat di bawah) |
| `ppt/Ringkasan_Analisis_Axon.pptx` | PPT ringkasan 12 slide (ada speaker notes) |
| `ppt/buat_ppt.js` | Script pembuat PPT |

### Isi folder `web/`

```
web/
├── index.html   kerangka halaman saja (header, tab, wadah konten)
├── style.css    seluruh tampilan: warna, huruf, tata letak
├── app.js       logika: format angka, grafik SVG, isi tiap tab, perpindahan tab
├── data.js      hasil query (window.AXON_DATA) - dibuat otomatis, jangan diedit manual
└── fonts/       Barlow Condensed, Inter, JetBrains Mono (woff2) + LISENSI.txt
```

Data disimpan sebagai `data.js` (bukan `.json`) supaya halaman bisa dibuka dengan **klik dua kali**
tanpa server: browser memblokir `fetch()` file JSON lokal, tetapi tetap mau memuat `<script src="data.js">`.
Font juga disimpan lokal, jadi tampilan tetap sama walau internet mati.

## Cara membuka web

Klik dua kali `web/index.html`. Tidak perlu server, tidak perlu internet.
Kelima file/folder di `web/` harus tetap bersama dalam satu folder.

## Cara menjalankan ulang query di laptop sendiri

1. Import database ke MySQL Anda (sekali saja), lewat MySQL Workbench: *Server → Data Import*, pilih `Axon sales - Mysql Database.sql`.
2. Jalankan semua query; `web/data.js` ikut diperbarui otomatis:

```powershell
cd versi-saya
$env:MYSQL_PWD = "<password MySQL Anda>"
python jalankan_query.py 3306 root
```

## Tips merekam video demo

- Buka `web/index.html` di Chrome dalam layar penuh (F11), zoom 100% di monitor 1080p.
- Pindah tab dengan klik menu di header atau tombol **← / →** di keyboard (halaman tidak reload).
- Urutan cerita yang disarankan:
  1. **Ringkasan**: bacakan judul temuan, tunjukkan 4 KPI, lalu klik chip tahun **2003 → 2004 → 2005 → Semua tahun**
     (perhatikan 2005 dibandingkan dengan Jan–Mei 2004). Arahkan kursor ke grafik bulanan untuk tooltip.
     Klik *Lihat semua temuan →* pada kartu gelap untuk masuk ke tab Audit.
  2. **Produk**, **Pelanggan**, **Tim sales**: tiap tab dibuka dengan judul berupa temuan utamanya.
  3. **Audit query**: query asli vs perbaikan berdampingan, lengkap dengan hasil dan dampaknya.
  4. **Query SQL**: Data & definisi → Q1 sampai Q9 → Sumber data web → Kesimpulan (daftar isi di kiri).
- Untuk setiap query: baca *pertanyaan bisnis*, jelaskan *cara kerja*, tunjuk kode SQL (tombol **Salin** menyalin kode),
  tunjukkan tabel & grafik, lalu bacakan *insight* dan *rekomendasi*.

## Warna dan huruf (sama di web dan PPT)

| Elemen | Nilai |
|---|---|
| Latar halaman / kartu / header | `#e9eaec` / `#ffffff` / `#15171a` |
| Teks / teks redup | `#15171a` / `#4f5560` |
| Aksen (hanya data penting) | `#1f4fd1`; di latar gelap `#7da2ff` |
| Naik / positif | `#1a7f4b` |
| Huruf | Barlow Condensed 700 (judul & angka besar), Inter (teks), JetBrains Mono (kode) |

## Konsep SQL yang perlu Anda kuasai (untuk tanya-jawab dosen)

| Konsep | Dipakai di | Penjelasan singkat |
|---|---|---|
| `JOIN` | semua | Menggabungkan tabel lewat kolom kunci (mis. `orderNumber`) |
| `LEFT JOIN` | Q4, Q5 | Seperti JOIN, tetapi baris tabel kiri tetap muncul walau tak ada pasangannya |
| `GROUP BY` + `SUM/COUNT` | semua | Merangkum banyak baris menjadi satu baris per kelompok |
| `COUNT(DISTINCT ...)` | Q3, Q6, audit | Menghitung nilai unik, bukan jumlah baris |
| `CASE WHEN` | Q2, Q4, audit | "Jika … maka …" di dalam query |
| CTE (`WITH ... AS`) | Q2, Q4, Q5, Q8 | Tabel sementara bernama, supaya query panjang lebih mudah dibaca |
| `LAG() OVER` | Q2 | Mengambil nilai baris sebelumnya (tahun lalu) |
| `RANK() OVER` | Q6 | Memberi nomor peringkat |
| `SUM() OVER ()` | Q8 | Total keseluruhan / kumulatif tanpa menghilangkan baris |
| `NULLIF`, `COALESCE` | Q4, Q5 | Mencegah pembagian dengan nol / mengganti NULL dengan 0 |

**Kesalahan paling penting dari query asli:** JOIN `orders` dengan `payments` sekaligus membuat setiap baris order
dikali jumlah pembayaran pelanggan, sehingga total menjadi 2×. Solusinya: hitung masing-masing di CTE terpisah, baru gabungkan (lihat Q4).
