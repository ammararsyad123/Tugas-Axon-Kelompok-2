-- =====================================================================
--  DATA UNTUK DASHBOARD INTERAKTIF
--  Data detail (per baris order) yang diambil dari MySQL. Dashboard menjumlahkannya
--  ulang di browser sesuai filter Tahun / Negara / Lini Produk.
--  Aturan sama dengan analisis.sql: order 'Cancelled' tidak dihitung.
-- =====================================================================
USE classicmodels;

-- @@D_fakta Fakta penjualan per baris order
SELECT
    o.orderNumber                                   AS order_no,
    DATE_FORMAT(o.orderDate, '%Y-%m')               AS bulan,
    o.customerNumber                                AS pelanggan_id,
    od.productCode                                  AS produk_id,
    od.quantityOrdered                              AS qty,
    ROUND(od.quantityOrdered * od.priceEach, 2)     AS pendapatan,
    ROUND(od.quantityOrdered * p.buyPrice, 2)       AS modal
FROM orders o
JOIN orderdetails od ON od.orderNumber = o.orderNumber
JOIN products p      ON p.productCode = od.productCode
WHERE o.status <> 'Cancelled'
ORDER BY o.orderDate, o.orderNumber;

-- @@D_produk Daftar produk dan stok
SELECT productCode AS produk_id, productName AS produk, productLine AS lini_produk,
       quantityInStock AS stok, buyPrice AS harga_modal
FROM products;

-- @@D_pelanggan Daftar pelanggan, sales rep, dan total pembayaran
SELECT
    c.customerNumber                          AS pelanggan_id,
    c.customerName                            AS pelanggan,
    c.country                                 AS negara,
    c.creditLimit                             AS limit_kredit,
    CONCAT(e.firstName, ' ', e.lastName)      AS sales_rep,
    ofc.city                                  AS kantor,
    COALESCE(py.total_bayar, 0)               AS total_bayar
FROM customers c
LEFT JOIN employees e ON e.employeeNumber = c.salesRepEmployeeNumber
LEFT JOIN offices ofc ON ofc.officeCode = e.officeCode
LEFT JOIN (SELECT customerNumber, SUM(amount) AS total_bayar
           FROM payments GROUP BY customerNumber) py
       ON py.customerNumber = c.customerNumber;
