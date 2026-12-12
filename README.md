# Tugas Axon Kelompok 2

[![Axon DevOps](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/workflows/devops.yml/badge.svg)](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/workflows/devops.yml)
[![Release](https://img.shields.io/github/v/release/ammararsyad123/Tugas-Axon-Kelompok-2)](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/releases)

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

Dashboard tersebut dibangun, diuji, dirilis, dijalankan, dan dipantau mengikuti siklus DevOps 8 tahap (Bab 1):

**plan → code → build → test → release → deploy → operate → monitor** → kembali ke plan

### Temuan utama

| Indikator | Nilai |
|---|---|
| Pendapatan (Jan 2003 – Mei 2005, tanpa order batal) | $9,37 jt |
| Laba kotor | $3,73 jt (margin 39,8%) |
| Order valid | 320 dari 326 |
| Pelanggan aktif | 98 dari 122 |
| Pertumbuhan Jan–Mei 2005 vs Jan–Mei 2004 | +48,3% |
| Query asli yang menghasilkan angka keliru | 4 (No. 22, 23, 25, 26) |

## Siklus DevOps

| Tahap | Yang dikerjakan | Bukti |
|---|---|---|
| **Plan** | Pertanyaan bisnis, issue per tahap, threat statement | [Issues](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues), [threat statement](docs/threat-statement.md) |
| **Code** | 9 query analisis, audit 4 query asli, dashboard web; kerja lewat branch dan pull request; Gitleaks dan Semgrep | [`versi-saya/`](versi-saya), [Pull requests](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/pulls?q=is%3Apr) |
| **Build** | Image Nginx Alpine non-root (user 101), read-only, `cap_drop: ALL`; MySQL 8.4 di jaringan internal | [`Dockerfile`](Dockerfile), [`docker-compose.yml`](docker-compose.yml) |
| **Test** | Regresi SQL (KPI harus cocok), smoke test browser Playwright, uji aturan alert dengan promtool, scan image Trivy | [`tests/`](tests), artefak **verification** di [Actions](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions) |
| **Release** | Tag versi, GitHub Release dengan SBOM CycloneDX, image di GHCR bertag commit dan versi | [Releases](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/releases), [`CHANGELOG.md`](CHANGELOG.md) |
| **Deploy** | GitHub Actions: `verify` (staging Compose + semua tes) lalu `publish` hanya jika lulus | [`.github/workflows/devops.yml`](.github/workflows/devops.yml) |
| **Operate** | Healthcheck, restart otomatis, backup dan restore database | [`docs/operasi.md`](docs/operasi.md), [`scripts/database.py`](scripts/database.py) |
| **Monitor** | Prometheus + cAdvisor (metrik), Fluent Bit + Loki (log), Grafana, alert `AxonHttpErrorsHigh` | [`monitor/`](monitor) |
| **Kembali ke Plan** | Temuan monitoring menjadi rencana versi berikutnya | [Issue #2](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues/2) |

## Arsitektur

```
                    ┌──────────────── docker-compose.yml ────────────────┐
 Browser ──:8080──▶ │ dashboard (Nginx, non-root) ── log JSON ──┐        │
                    │ db (MySQL 8.4, jaringan internal)         │        │
                    └───────────────────────────────────────────┼────────┘
                    ┌──────────── docker-compose.monitor.yml ───┼────────┐
                    │ fluent-bit ◀──────────────────────────────┘        │
                    │   ├──▶ loki (log)                                   │
                    │   └──▶ metrik requests_total ──▶ prometheus        │
                    │ cadvisor (CPU/RAM container) ──▶ prometheus        │
 Browser ──:3000──▶ │ grafana ◀── prometheus + loki                      │
                    └────────────────────────────────────────────────────┘
```

## Cara Menjalankan

### Cepat: hanya melihat dashboard

Klik dua kali `versi-saya/web/index.html`. Tidak perlu server dan tidak perlu internet.

### Lengkap: dashboard + database + monitoring

Butuh Docker dengan Compose.

1. Salin `.env.example` menjadi `.env`, lalu isi `MYSQL_ROOT_PASSWORD` dan `GRAFANA_ADMIN_PASSWORD`
   dengan password acak yang berbeda. File `.env` tidak ikut masuk Git.
2. Jalankan:

   ```sh
   docker compose -f docker-compose.yml -f docker-compose.monitor.yml up -d --build --wait
   ```

3. Buka:

   | Layanan | Alamat |
   |---|---|
   | Dashboard Axon | http://127.0.0.1:8080 |
   | Grafana (user `admin`) | http://127.0.0.1:3000 — dashboard **Axon — Operasi** |

   Kalau port 3000 sudah dipakai, tambahkan `GRAFANA_PORT=3001` di `.env`.

4. Matikan:

   ```sh
   docker compose -f docker-compose.yml -f docker-compose.monitor.yml down
   ```

Backup, restore, dan pemeriksaan alert dijelaskan di [`docs/operasi.md`](docs/operasi.md).

### Menjalankan tes secara lokal

Setelah layanan berjalan:

```sh
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
python -m pytest
```

## Struktur Repo

```
.
├── AXON-sales-report/        materi proyek asli (README, dump MySQL, query asli, .pbix, .pptx)
├── versi-saya/               analisis dan dashboard
│   ├── analisis.sql              9 pertanyaan bisnis baru (Q1–Q9)
│   ├── audit_query_asli.sql      4 query asli yang keliru + perbaikannya
│   ├── dashboard_data.sql        data per baris pesanan untuk filter dashboard
│   ├── jalankan_query.py         menjalankan semua query → hasil_query.json + web/data.js
│   ├── buat_data_js.py           membuat web/data.js dari hasil_query.json
│   ├── hasil_query.json          hasil nyata semua query
│   ├── web/                      dashboard (index.html, style.css, app.js, data.js, fonts/)
│   ├── ppt/                      PPT ringkasan + script pembuatnya
│   └── PANDUAN.md                penjelasan query dan tips demo
├── Dockerfile                image dashboard (Nginx non-root)
├── docker/nginx.conf         konfigurasi Nginx: log JSON, header keamanan, /healthz
├── docker-compose.yml        dashboard + MySQL
├── docker-compose.monitor.yml  Prometheus, cAdvisor, Fluent Bit, Loki, Grafana
├── monitor/                  konfigurasi monitoring, aturan alert dan tesnya, dashboard Grafana
├── tests/                    tes SQL dan browser (pytest + Playwright)
├── scripts/database.py       backup dan restore database
├── .github/workflows/        pipeline CI/CD (GitHub Actions)
├── docs/                     threat statement, panduan operasi, serah terima
├── CHANGELOG.md              catatan perubahan per versi
└── .env.example              contoh konfigurasi password (isi di .env)
```

## Dokumen

- [Threat statement](docs/threat-statement.md)
- [Panduan operasi](docs/operasi.md): start/stop, backup/restore, monitoring, bukti CI
- [Serah terima](docs/serah-terima.md): bukti verifikasi dan pekerjaan yang tersisa
- [Panduan analisis](versi-saya/PANDUAN.md): penjelasan query SQL
- [Changelog](CHANGELOG.md)
