-- =====================================================================
--  AUDIT QUERY ASLI (Axon SQL.sql) — query yang hasilnya keliru + perbaikannya
-- =====================================================================
USE classicmodels;

-- @@A1_asli No.25 asli: order "On Hold" (JOIN ke payments menggandakan baris)
select status,o.customernumber,customername,od.ordernumber,count(productcode) Total_products,
sum(quantityordered*priceeach) Total_Price from orders o
inner join payments p  on o.customernumber=p.customernumber
inner join orderdetails od on o.ordernumber=od.ordernumber
inner join customers c on p.customernumber=c.customernumber
where status ="On Hold"
group by status,o.customernumber,customername,od.ordernumber;

-- @@A1_fix No.25 diperbaiki: tanpa tabel payments (tidak dibutuhkan)
SELECT o.status, o.customerNumber, c.customerName, o.orderNumber,
       COUNT(od.productCode)                    AS Total_products,
       SUM(od.quantityOrdered * od.priceEach)   AS Total_Price
FROM orders o
JOIN customers c     ON c.customerNumber = o.customerNumber
JOIN orderdetails od ON od.orderNumber = o.orderNumber
WHERE o.status = 'On Hold'
GROUP BY o.status, o.customerNumber, c.customerName, o.orderNumber;

-- @@A2_asli No.23 asli: produk dengan pelanggan terbanyak (COUNT(*) menghitung baris order)
select p.Productcode,productname,count(*) Total_customers from  customers c
inner join orders o on c.customernumber=o.customernumber
inner join orderdetails od on o.ordernumber=od.ordernumber
inner join products p on p.productcode=od.productcode
group by p.Productcode,productname
order by Total_customers desc
limit 3;

-- @@A2_fix No.23 diperbaiki: hitung pelanggan UNIK dengan COUNT(DISTINCT)
SELECT p.productCode, p.productName,
       COUNT(DISTINCT o.customerNumber) AS Total_customers
FROM orders o
JOIN orderdetails od ON od.orderNumber = o.orderNumber
JOIN products p      ON p.productCode = od.productCode
GROUP BY p.productCode, p.productName
ORDER BY Total_customers DESC
LIMIT 3;

-- @@A3_asli No.22 asli: pelanggan yang membeli produk terbanyak (COUNT(*) = jumlah baris order)
select customername,count(*) as Total_Products
from customers c
inner join orders o on c.customernumber=o.customernumber
inner join orderdetails od on o.ordernumber=od.ordernumber
group by customername
order by Total_Products desc
limit 3;

-- @@A3_fix No.22 diperbaiki: pisahkan jenis produk unik vs total unit
SELECT c.customerName,
       COUNT(DISTINCT od.productCode) AS jenis_produk_unik,
       SUM(od.quantityOrdered)        AS total_unit
FROM customers c
JOIN orders o        ON o.customerNumber = c.customerNumber
JOIN orderdetails od ON od.orderNumber = o.orderNumber
GROUP BY c.customerName
ORDER BY total_unit DESC
LIMIT 3;

-- @@A4_asli No.26 asli: kategori limit kredit (tidak menghitung jumlah, batas 10000/75000 jadi NULL)
select
case
    when creditLimit < 10000 then 'Low Credit Limit'
    when  creditLimit > 10000 and creditLimit < 75000 then 'Medium Credit Limit'
    when  creditLimit > 75000 then 'High Credit Limit'
    end as Customer_Credit_Status, creditLimit
from customers
order by creditLimit
limit 5;

-- @@A4_fix No.26 diperbaiki: batas inklusif, limit 0 dipisah, dan benar-benar dihitung jumlahnya
SELECT
    CASE
        WHEN creditLimit = 0      THEN 'Tanpa limit (0)'
        WHEN creditLimit < 10000  THEN 'Low'
        WHEN creditLimit < 75000  THEN 'Medium'
        ELSE                           'High'
    END                AS kategori_kredit,
    COUNT(*)           AS jumlah_pelanggan
FROM customers
GROUP BY kategori_kredit
ORDER BY MIN(creditLimit);
