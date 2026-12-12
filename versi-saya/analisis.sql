-- =====================================================================
--  ANALISIS PENJUALAN AXON CLASSIC CARS — VERSI SAYA
--  Database : classicmodels (MySQL 8.0)
--  Catatan  : Pendapatan = quantityOrdered * priceEach dari order yang
--             TIDAK berstatus 'Cancelled'. Data order: Jan 2003 – Mei 2005.
-- =====================================================================
USE classicmodels;

-- @@Q1 Laba kotor per lini produk
-- Pertanyaan: Lini produk mana yang paling menguntungkan, bukan hanya paling laku?
SELECT
    p.productLine                                             AS lini_produk,
    SUM(od.quantityOrdered)                                   AS unit_terjual,
    ROUND(SUM(od.quantityOrdered * od.priceEach), 0)          AS pendapatan,
    ROUND(SUM(od.quantityOrdered * p.buyPrice), 0)            AS modal,
    ROUND(SUM(od.quantityOrdered * (od.priceEach - p.buyPrice)), 0) AS laba_kotor,
    ROUND(100 * SUM(od.quantityOrdered * (od.priceEach - p.buyPrice))
              / SUM(od.quantityOrdered * od.priceEach), 1)    AS margin_persen
FROM orderdetails od
JOIN orders   o ON o.orderNumber = od.orderNumber
JOIN products p ON p.productCode = od.productCode
WHERE o.status <> 'Cancelled'
GROUP BY p.productLine
ORDER BY laba_kotor DESC;

-- @@Q2 Pertumbuhan pendapatan per tahun (YoY)
-- Pertanyaan: Apakah penjualan tumbuh dari tahun ke tahun?
-- Karena 2005 hanya berisi Jan–Mei, kita bandingkan juga periode yang sama (Jan–Mei) setiap tahun agar adil.
WITH tahunan AS (
    SELECT
        YEAR(o.orderDate)                                          AS tahun,
        COUNT(DISTINCT MONTH(o.orderDate))                         AS jumlah_bulan,
        SUM(od.quantityOrdered * od.priceEach)                     AS pendapatan_setahun,
        SUM(CASE WHEN MONTH(o.orderDate) <= 5
                 THEN od.quantityOrdered * od.priceEach END)       AS pendapatan_jan_mei
    FROM orders o
    JOIN orderdetails od ON od.orderNumber = o.orderNumber
    WHERE o.status <> 'Cancelled'
    GROUP BY YEAR(o.orderDate)
)
SELECT
    tahun,
    jumlah_bulan,
    ROUND(pendapatan_setahun, 0)                                   AS pendapatan_setahun,
    ROUND(100 * (pendapatan_setahun / LAG(pendapatan_setahun) OVER (ORDER BY tahun) - 1), 1)
                                                                   AS tumbuh_setahun_persen,
    ROUND(pendapatan_jan_mei, 0)                                   AS pendapatan_jan_mei,
    ROUND(100 * (pendapatan_jan_mei / LAG(pendapatan_jan_mei) OVER (ORDER BY tahun) - 1), 1)
                                                                   AS tumbuh_jan_mei_persen
FROM tahunan
ORDER BY tahun;

-- @@Q3 Pola musiman pendapatan bulanan
-- Pertanyaan: Bulan apa penjualan memuncak? Apakah polanya berulang tiap tahun?
SELECT
    DATE_FORMAT(o.orderDate, '%Y-%m')                     AS bulan,
    COUNT(DISTINCT o.orderNumber)                         AS jumlah_order,
    ROUND(SUM(od.quantityOrdered * od.priceEach), 0)      AS pendapatan
FROM orders o
JOIN orderdetails od ON od.orderNumber = o.orderNumber
WHERE o.status <> 'Cancelled'
GROUP BY DATE_FORMAT(o.orderDate, '%Y-%m')
ORDER BY bulan;

-- @@Q4 Piutang pelanggan (tagihan belum dibayar)
-- Pertanyaan: Siapa yang masih berutang paling besar, dan apakah melebihi limit kreditnya?
-- Total order dan total bayar dihitung di subquery TERPISAH supaya baris tidak
-- terduplikasi (kesalahan yang terjadi di query asli no. 25).
WITH belanja AS (
    SELECT o.customerNumber,
           SUM(od.quantityOrdered * od.priceEach) AS total_belanja
    FROM orders o
    JOIN orderdetails od ON od.orderNumber = o.orderNumber
    WHERE o.status <> 'Cancelled'
    GROUP BY o.customerNumber
),
bayar AS (
    SELECT customerNumber, SUM(amount) AS total_bayar
    FROM payments
    GROUP BY customerNumber
)
SELECT
    c.customerName                                         AS pelanggan,
    c.country                                              AS negara,
    ROUND(b.total_belanja, 0)                              AS total_belanja,
    ROUND(COALESCE(y.total_bayar, 0), 0)                   AS total_bayar,
    ROUND(b.total_belanja - COALESCE(y.total_bayar, 0), 0) AS piutang,
    c.creditLimit                                          AS limit_kredit,
    CASE WHEN b.total_belanja - COALESCE(y.total_bayar, 0) > c.creditLimit
         THEN 'Melebihi limit' ELSE 'Aman' END             AS status_kredit
FROM belanja b
JOIN customers c   ON c.customerNumber = b.customerNumber
LEFT JOIN bayar y  ON y.customerNumber = b.customerNumber
WHERE b.total_belanja - COALESCE(y.total_bayar, 0) > 0
ORDER BY piutang DESC;

-- @@Q5 Stok yang menumpuk
-- Pertanyaan: Produk mana yang stoknya jauh melebihi kecepatan jualnya?
-- Data penjualan mencakup 29 bulan (Jan 2003 – Mei 2005), jadi
-- rata-rata terjual per bulan = total unit / 29.
WITH terjual AS (
    SELECT od.productCode, SUM(od.quantityOrdered) AS unit
    FROM orderdetails od
    JOIN orders o ON o.orderNumber = od.orderNumber
    WHERE o.status <> 'Cancelled'
    GROUP BY od.productCode
)
SELECT
    p.productCode                                          AS kode,
    p.productName                                          AS produk,
    p.productLine                                          AS lini_produk,
    p.quantityInStock                                      AS stok,
    COALESCE(t.unit, 0)                                    AS unit_terjual,
    ROUND(COALESCE(t.unit, 0) / 29, 1)                     AS terjual_per_bulan,
    ROUND(p.quantityInStock / NULLIF(t.unit / 29, 0), 0)   AS stok_cukup_bulan,
    ROUND(p.quantityInStock * p.buyPrice, 0)               AS nilai_stok
FROM products p
LEFT JOIN terjual t ON t.productCode = p.productCode     -- LEFT JOIN: produk yang tak pernah laku tetap muncul
ORDER BY stok_cukup_bulan IS NULL DESC, stok_cukup_bulan DESC
LIMIT 15;

-- @@Q6 Kinerja sales representative
-- Pertanyaan: Siapa sales rep dengan pendapatan tertinggi, dan bagaimana peringkatnya?
SELECT
    RANK() OVER (
        ORDER BY SUM(od.quantityOrdered * od.priceEach) DESC
    )                                                      AS peringkat,
    CONCAT(e.firstName, ' ', e.lastName)                   AS sales_rep,
    ofc.city                                               AS kantor,
    COUNT(DISTINCT c.customerNumber)                       AS jumlah_pelanggan,
    COUNT(DISTINCT o.orderNumber)                          AS jumlah_order,
    ROUND(SUM(od.quantityOrdered * od.priceEach), 0)       AS pendapatan,
    ROUND(SUM(od.quantityOrdered * od.priceEach)
          / COUNT(DISTINCT o.orderNumber), 0)              AS rata2_per_order
FROM employees e
JOIN offices ofc     ON ofc.officeCode = e.officeCode
JOIN customers c     ON c.salesRepEmployeeNumber = e.employeeNumber
JOIN orders o        ON o.customerNumber = c.customerNumber
JOIN orderdetails od ON od.orderNumber = o.orderNumber
WHERE o.status <> 'Cancelled'
GROUP BY e.employeeNumber, e.firstName, e.lastName, ofc.city
ORDER BY peringkat;

-- @@Q7 Diskon dari harga MSRP per lini produk
-- Pertanyaan: Seberapa besar Axon memberi potongan dari harga katalog (MSRP)?
SELECT
    p.productLine                                                    AS lini_produk,
    ROUND(SUM(od.quantityOrdered * p.MSRP), 0)                       AS nilai_harga_katalog,
    ROUND(SUM(od.quantityOrdered * od.priceEach), 0)                 AS nilai_terjual,
    ROUND(SUM(od.quantityOrdered * (p.MSRP - od.priceEach)), 0)      AS total_diskon,
    ROUND(100 * SUM(od.quantityOrdered * (p.MSRP - od.priceEach))
              / SUM(od.quantityOrdered * p.MSRP), 1)                 AS diskon_persen
FROM orderdetails od
JOIN orders   o ON o.orderNumber = od.orderNumber
JOIN products p ON p.productCode = od.productCode
WHERE o.status <> 'Cancelled'
GROUP BY p.productLine
ORDER BY diskon_persen DESC;

-- @@Q8 Konsentrasi pelanggan (analisis Pareto)
-- Pertanyaan: Berapa persen pendapatan yang bergantung pada pelanggan teratas?
WITH per_pelanggan AS (
    SELECT c.customerName,
           SUM(od.quantityOrdered * od.priceEach) AS pendapatan
    FROM customers c
    JOIN orders o        ON o.customerNumber = c.customerNumber
    JOIN orderdetails od ON od.orderNumber = o.orderNumber
    WHERE o.status <> 'Cancelled'
    GROUP BY c.customerName
)
SELECT
    ROW_NUMBER() OVER (ORDER BY pendapatan DESC)                     AS urutan,
    customerName                                                     AS pelanggan,
    ROUND(pendapatan, 0)                                             AS pendapatan,
    ROUND(100 * pendapatan / SUM(pendapatan) OVER (), 1)             AS porsi_persen,
    ROUND(100 * SUM(pendapatan) OVER (ORDER BY pendapatan DESC)
              / SUM(pendapatan) OVER (), 1)                          AS kumulatif_persen
FROM per_pelanggan
ORDER BY pendapatan DESC;

-- @@Q9 Ketepatan waktu pengiriman
-- Pertanyaan: Berapa lama order dikirim, dan berapa yang terlambat dari tanggal yang diminta?
SELECT
    YEAR(orderDate)                                                  AS tahun,
    COUNT(*)                                                         AS order_terkirim,
    ROUND(AVG(DATEDIFF(shippedDate, orderDate)), 1)                  AS rata2_hari_kirim,
    MAX(DATEDIFF(shippedDate, orderDate))                            AS paling_lama_hari,
    SUM(shippedDate > requiredDate)                                  AS order_terlambat,
    ROUND(100 * SUM(shippedDate > requiredDate) / COUNT(*), 1)       AS terlambat_persen
FROM orders
WHERE shippedDate IS NOT NULL
GROUP BY YEAR(orderDate)
ORDER BY tahun;
