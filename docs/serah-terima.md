# Serah terima Axon Kelompok 2

Diperbarui 12 Desember 2026. Pekerjaan ada di branch `codex/feature/axon-devops` dan [draft PR #1](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/pull/1). Cakupan tiap tahap tercatat pada [GitHub Issues #3–#10](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues). Label status dipakai untuk melacak progres.

## Hasil yang sudah diverifikasi

- Image dashboard Nginx berjalan sebagai UID 101. Dashboard dan MySQL dilaporkan sehat oleh Compose.
- Empat tes lokal lulus dengan Edge. Tes mencakup regresi query terhadap MySQL, angka KPI, seluruh tab, filter tahun, dan respons HTTP. Laporan JUnit lokal ada di `reports/junit-edge.xml`.
- Backup dipulihkan ke proyek Compose terpisah. Dua puluh query dapat dijalankan ulang dan query fakta menghasilkan 2.917 baris. Backup lokal ada di `reports/classicmodels.sql`.
- cAdvisor mengirim metrik memori layanan ke Prometheus. Fluent Bit mencatat respons 200 dan 404. Log `/bukti-monitor-404` ditemukan di Loki. Grafana menyediakan dashboard **Axon — Operasi**.
- Gitleaks lulus di CI. [Run awal](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/runs/48919007044) menemukan ketidakcocokan runner Playwright, lalu runner dipatok ke Ubuntu 24.04. [Run selanjutnya](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/actions/runs/48919261671) berhenti di Semgrep karena enam pemakaian tag action yang dapat berubah. Action sudah dipatok ke SHA penuh dalam commit serah terima. Periksa [Checks PR](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/pull/1/checks) untuk hasil setelah perbaikan.

## Pekerjaan berikutnya

1. Tunggu CI branch lulus dan simpan artefak **verification**. Jika scan menemukan masalah, perbaiki sebelum review. Jalankan simulasi gagal dari workflow manual saat workflow tersedia di main untuk bukti kontrol deploy.
2. Minta anggota kelompok lain meninjau PR. Pemilik repo mengatur akses collaborator apabila diperlukan. Setelah review dan merge, pastikan image SHA muncul di GHCR. Tag `v1.0.0` dari main yang sudah lulus dan periksa GitHub Release serta aset SBOM.
3. Staging CI hidup selama job berjalan. Jika kelompok menyediakan host demo, gunakan image bertag dari GHCR. Ikuti [panduan operasi](operasi.md) untuk start/stop, backup/restore, dan monitoring. Ambil screenshot GitHub Issues, CI merah/hijau, layanan sehat, serta dashboard Grafana untuk video.
4. [Issue #2](https://github.com/ammararsyad123/Tugas-Axon-Kelompok-2/issues/2) mencatat usulan alert lonjakan error 4xx/5xx untuk siklus dan rilis `v1.1.0`. Pemantauan menemukan bahwa respons 404 terlihat pada log dan metrik, sehingga data untuk aturan alert sudah tersedia.

`reports/` dan `.env` diabaikan Git. Jalankan kembali langkah pada panduan untuk membuat bukti lokal di komputer anggota lain.
