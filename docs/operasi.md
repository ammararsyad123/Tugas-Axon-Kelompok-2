# Operasi Axon

## Mulai dan berhenti

Pasang Docker dengan Compose dan Python 3.13. Salin `.env.example` menjadi `.env` dan isi dua password acak yang berbeda.

```sh
docker compose up --build --wait
docker compose ps
docker compose stop
```

Dashboard ada di http://127.0.0.1:8080. MySQL mengimpor dump saat volume baru dibuat. Untuk membuat ulang data dashboard dari MySQL, jalankan `python versi-saya/jalankan_query.py --compose` dan bangun ulang image. Untuk menjalankan image GHCR gunakan `AXON_IMAGE` dengan tag commit atau versi dan jalankan `docker compose pull dashboard` sebelum `docker compose up --no-build --wait`.

## Backup dan restore

```sh
python scripts/database.py backup backups/classicmodels.sql
```

Uji restore di proyek Compose terpisah. Restore mengganti tabel pada database tujuan. Pada shell POSIX, jalankan:

```sh
COMPOSE_PROJECT_NAME=axon-restore docker compose up -d --wait db
COMPOSE_PROJECT_NAME=axon-restore python scripts/database.py restore backups/classicmodels.sql
COMPOSE_PROJECT_NAME=axon-restore python -m pytest tests/test_queries.py
COMPOSE_PROJECT_NAME=axon-restore docker compose down
```

Di PowerShell, atur `$env:COMPOSE_PROJECT_NAME = 'axon-restore'` sebelum menjalankan empat perintah tersebut tanpa awalan POSIX. Lepas variabel setelah selesai. Simpan backup di lokasi dengan akses terbatas.

## Monitor

```sh
docker compose -f docker-compose.yml -f docker-compose.monitor.yml up -d --wait
curl -i http://127.0.0.1:8080/
curl -i http://127.0.0.1:8080/bukti-404
```

Masuk ke Grafana di http://127.0.0.1:3000 sebagai `admin` dengan password dari `.env`. Buka dashboard **Axon — Operasi**. Beri Prometheus waktu untuk mengambil beberapa sampel. Setelah menimbulkan trafik berulang, tangkap CPU/RAM, status HTTP, serta log 404. cAdvisor membutuhkan Docker Linux dengan akses ke cgroup dan metadata engine. Jalankan overlay hanya pada host demo tepercaya karena cAdvisor memakai hak istimewa. Log akses di volume dapat dirotasi dengan mengganti nama file lalu meminta Nginx membuka ulang log melalui `nginx -s reopen` di kontainer dashboard.

Alert `AxonHttpErrorsHigh` menyala ketika jumlah respons 4xx/5xx dalam lima menit melebihi 10 selama dua menit. Di Grafana Explore pilih Prometheus dan jalankan `ALERTS{alertname="AxonHttpErrorsHigh"}` untuk melihat status pending atau firing. Gunakan Loki dengan `{job="axon"} | json | status =~ "[45].."` untuk menelusuri request. Uji aturan di CI meliputi kondisi pending, firing, dan kembali normal.

## Bukti CI dan rilis

`python -m pip install -r tests/requirements.txt`, `python -m playwright install chromium`, lalu `python -m pytest --junitxml=reports/junit.xml` menjalankan tes lokal setelah Compose sehat. Unduh artefak **verification** dari GitHub Actions untuk JUnit, Gitleaks, Semgrep, Trivy, SBOM, dan log Compose. Jalankan workflow manual dengan `simulate_failure` untuk membuktikan smoke test gagal.

Setelah PR ditinjau dan main lulus, tag main dengan `v1.0.0` lalu push tag. Workflow menerbitkan image dan GitHub Release. Compose pada runner adalah staging sementara. Untuk demo permanen, jalankan image bertag yang sama pada host kelompok.
