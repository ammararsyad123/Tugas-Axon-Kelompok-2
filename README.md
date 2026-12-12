# Tugas Axon Kelompok 2

Tugas Akhir Mata Kuliah DevOps — Analisis Penjualan Axon (database `classicmodels`).

## Anggota Kelompok

| No | Nama |
|---|---|
| 1 | Daffi' Achmad Wijayanto |
| 2 | Yusuf Ramadhani Arianto |
| 3 | Andi Muhammad Ammar Arsyad |

## Tentang Proyek

Axon adalah peritel miniatur mobil klasik yang kesulitan mengolah data penjualannya.
Proyek ini menganalisis database MySQL `classicmodels` dengan SQL, memeriksa ulang
query proyek asli, lalu menyajikan hasilnya dalam dashboard web interaktif.

Proyek dikerjakan mengikuti siklus DevOps 8 tahap (Bab 1):
**plan → code → build → test → release → deploy → operate → monitor**.

## Struktur Repo

```
.
├── AXON-sales-report/   materi proyek asli (README, dump MySQL, query asli, .pbix, .pptx)
└── versi-saya/          pekerjaan kelompok
    ├── analisis.sql          9 pertanyaan bisnis baru (Q1–Q9)
    ├── audit_query_asli.sql  4 query asli yang keliru + perbaikannya
    ├── dashboard_data.sql    data per baris pesanan untuk filter dashboard
    ├── jalankan_query.py     menjalankan semua query → hasil_query.json + web/data.js
    ├── buat_data_js.py       membuat web/data.js dari hasil_query.json
    ├── hasil_query.json      hasil nyata semua query
    ├── web/                  dashboard (index.html, style.css, app.js, data.js, fonts/)
    ├── ppt/                  PPT ringkasan + script pembuatnya
    └── PANDUAN.md            cara menjalankan dan merekam demo
```

## Cara Membuka Dashboard

Klik dua kali `versi-saya/web/index.html`. Tidak perlu server dan tidak perlu internet.

## Siklus DevOps

- **Plan dan Code** — analisis bisnis, [threat statement](docs/threat-statement.md), dan pemeriksaan secret.
- **Build dan Test** — Docker Compose, regresi SQL, smoke test Chromium, dan scan keamanan.
- **Release dan Deploy** — GitHub Actions menguji deployment staging dan memublikasikan image terverifikasi ke GHCR dari `main` atau tag versi.
- **Operate dan Monitor** — health check, backup/restore, dan dashboard Grafana. Langkah lengkap ada di [panduan operasi](docs/operasi.md).
