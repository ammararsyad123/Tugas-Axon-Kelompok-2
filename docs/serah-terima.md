# Serah terima Axon Kelompok 2

Diperbarui 12 Desember 2026. Dashboard, pipeline, dan monitoring sudah masuk ke `main` lewat [PR #1](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/pull/1) dan [PR #11](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/pull/11). PR #11 berasal dari branch `fix/axon-release-readiness` dengan merge commit `2799608`. Daftar tahap dan statusnya ada di [GitHub Issues](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues).

## Bukti yang sudah diverifikasi

| Bagian | Hasil dan tempat mengambil bukti |
| --- | --- |
| Build dan staging | Nginx berjalan sebagai UID 101. Nginx dan MySQL sehat. Lihat `compose-status.txt` dan `compose.log` dalam artefak **verification**. |
| Test | Empat tes SQL dan browser lulus secara lokal (terverifikasi ulang pada stack `axon-verifikasi` port `18080`/`13000`) dan di CI. KPI utama cocok dengan baseline, termasuk 320 order valid dan 98 pelanggan aktif. Lihat `junit.xml` di artefak CI. |
| Security dan SBOM | Gitleaks, Semgrep, dan Trivy lulus pada PR #11. Pembaruan Alpine menaikkan BusyBox, busybox-binsh, dan ssl_client ke `1.37.0-r32`. Artefak CI memuat laporan scan dan `sbom.cdx.json`. |
| Operate | Backup dipulihkan di proyek Compose terpisah. Dua puluh query berjalan kembali dan query fakta menghasilkan 2.917 baris. |
| Monitor | Prometheus menerima metrik container dan respons HTTP. Log 404 ditemukan di Loki. Alert `AxonHttpErrorsHigh` mencapai `firing` pada trafik demo lokal. Tes promtool memeriksa pending, firing, dan kembali normal. |

- [Run hijau PR #11 dan semua artefak verifikasi](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/runs/48920434883).
- [Run main dari merge commit yang menerbitkan image per SHA](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/runs/48920660667).
- [Riwayat workflow untuk run tag dan simulasi gagal](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/workflows/devops.yml).

## Rilis dan simulasi gagal

Tag `v1.0.0` sudah dipush dan menunjuk ke `2799608`. Verifikasi hasil publikasi pada [halaman Releases](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/releases). Saat pencatatan ini dibuat, workflow masih berjalan. Setelah sukses, rilis memuat aset SBOM dan image tersedia di `ghcr.io/ammararsyad123/tugas-axon-kelompok-2/dashboard:v1.0.0`.

Workflow manual di `main` sudah dipicu dengan `simulate_failure=true`. Run itu sengaja mengarahkan browser ke port yang salah. Ambil bukti dari hasil akhirnya. Langkah **Uji SQL dan browser** semestinya merah dan job **publish** dilewati.

## Pekerjaan kelompok yang tersisa

1. Ambil screenshot issue, run hijau, run simulasi merah, release, layanan sehat, dan panel Grafana untuk video 10–15 menit. Pemilik repo mengatur akses anggota yang masih membutuhkan izin. Riwayat review antaranggota masih perlu dilengkapi.
2. Staging CI hidup selama job berjalan. Untuk demo pada host kelompok, ikuti [panduan operasi](operasi.md) dan pakai image bertag yang sudah terbit. Gunakan dashboard **Axon — Operasi** serta Grafana Explore untuk memperlihatkan metrik dan log.
3. [Issue #2](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues/2) mencatat temuan monitoring yang melahirkan aturan alert. Atur rencana lanjutan dan tanggal versi berikutnya bersama kelompok.

`reports/` dan `.env` diabaikan Git. Bukti lokal pengujian disimpan di `reports/junit-release.xml`, `reports/classicmodels.sql`, dan `reports/alert-live.json`.
