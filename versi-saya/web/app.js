/* =====================================================================
   app.js — logika web Laporan Penjualan AXON
   Isi: format angka, olah data, grafik SVG, tab, filter tahun, tombol salin.
   Semua angka berasal dari window.AXON_DATA (data.js), yaitu hasil query
   SQL yang sudah dijalankan di MySQL. Tidak ada angka yang diketik manual,
   kecuali teks insight yang ditulis dari hasil query tersebut.
   ===================================================================== */
(function () {
'use strict';
const DATA = window.AXON_DATA;

/* =========================================================
   1. FORMAT ANGKA (gaya Indonesia: $9,37 jt · $820.690 · 39,8%)
   ========================================================= */
const fmtUsd = v => v == null ? '—' : '$' + Math.round(v).toLocaleString('id-ID');
const fmtK   = v => Math.abs(v) >= 1e6 ? '$' + (v / 1e6).toFixed(2).replace('.', ',') + ' jt' : '$' + Math.round(v / 1e3) + ' rb';
const fmtNum = v => v == null ? '—' : (Number.isInteger(v) ? v.toLocaleString('id-ID') : v.toLocaleString('id-ID', {maximumFractionDigits: 1}));
const fmtPct = v => v.toFixed(1).replace('.', ',') + '%';
const fmtInt = v => Math.round(v).toLocaleString('id-ID');
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const pct = (a, b) => b ? 100 * a / b : 0;
const sum = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0);
const BLN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const C = {blue: '#1f4fd1', ink: '#15171a', muted: '#4f5560', gray: '#aab0b9', grid: '#e3e6ea', light: '#c9cdd3'};

/* =========================================================
   2. OLAH DATA DETAIL (hasil dashboard_data.sql)
   ========================================================= */
const rowsOf = q => { const d = DATA[q]; return d.rows.map(r => Object.fromEntries(d.columns.map((c, i) => [c, r[i]]))); };
const col = (q, name) => { const i = DATA[q].columns.indexOf(name); return DATA[q].rows.map(r => r[i]); };

const PROD = {}; rowsOf('D_produk').forEach(p => PROD[p.produk_id] = p);
const CUST = {}; rowsOf('D_pelanggan').forEach(c => CUST[c.pelanggan_id] = c);
// satu baris = satu produk di dalam satu pesanan (order batal sudah dibuang di SQL)
const FACT = rowsOf('D_fakta').map(f => ({
  o: f.order_no, b: f.bulan, y: +f.bulan.slice(0, 4), mo: +f.bulan.slice(5),
  c: f.pelanggan_id, p: f.produk_id, q: f.qty, r: f.pendapatan, m: f.modal,
  lini: PROD[f.produk_id].lini_produk, neg: CUST[f.pelanggan_id].negara
}));
const MONTHS = [...new Set(FACT.map(f => f.b))].sort();   // 29 bulan
const YEARS = [...new Set(FACT.map(f => f.y))].sort();
const N_CUST = Object.keys(CUST).length;
const mLabel = b => BLN[+b.slice(5) - 1] + ' ' + b.slice(0, 4);

// Mengelompokkan baris fakta (setara GROUP BY di SQL)
function group(rows, key) {
  const m = new Map();
  rows.forEach(f => {
    const k = key(f); let g = m.get(k);
    if (!g) { g = {k, r: 0, m: 0, q: 0, o: new Set(), c: new Set()}; m.set(k, g); }
    g.r += f.r; g.m += f.m; g.q += f.q; g.o.add(f.o); g.c.add(f.c);
  });
  return [...m.values()];
}

/* =========================================================
   3. GRAFIK SVG (digambar sesuai lebar panel agar huruf tetap tajam)
   ========================================================= */
const tipAttr = html => `data-tip="${esc(html)}"`;
// skala sumbu y: langkah "bulat" terkecil, maksimal 5 garis, sedikit ruang di atas
function niceAxis(max, fixed) {
  if (fixed) { const step = fixed / 5; return {step, n: 5, max: fixed}; }
  const top = max * 1.04;
  for (let p = Math.pow(10, Math.floor(Math.log10(top)) - 1); ; p *= 10)
    for (const x of [1, 2, 2.5, 5]) { const step = x * p, n = Math.ceil(top / step); if (n <= 5) return {step, n, max: step * n}; }
}
const axisUsd = v => v === 0 ? '$0' : v >= 1e6 ? '$' + (v / 1e6).toLocaleString('id-ID', {maximumFractionDigits: 2}) + ' jt' : '$' + Math.round(v / 1e3) + ' rb';

/** Batang horizontal. item: {l: label, v: nilai, hi: disorot biru?, tip: html tooltip} */
function hbars(el, items, {fmt = fmtK, rowH = 34} = {}) {
  const W = el.clientWidth || 500;
  const labelW = Math.min(W * 0.42, 14 + 7.4 * Math.max(...items.map(i => i.l.length)));
  const valW = 14 + 7.8 * Math.max(...items.map(i => String(fmt(i.v)).length));
  const max = Math.max(...items.map(i => i.v), 1), nChar = Math.floor((labelW - 12) / 7.4);
  const H = items.length * rowH;
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img">`;
  items.forEach((it, i) => {
    const y = i * rowH, bw = Math.max(2, (W - labelW - valW) * it.v / max);
    const label = it.l.length > nChar ? it.l.slice(0, nChar - 1) + '…' : it.l;
    s += `<g ${it.tip ? tipAttr(it.tip) : ''}><rect x="0" y="${y}" width="${W}" height="${rowH}" fill="transparent"/>`;
    s += `<text x="${labelW - 12}" y="${y + rowH / 2 + 5}" font-size="14.5" text-anchor="end" fill="${C.ink}">${esc(label)}</text>`;
    s += `<rect x="${labelW}" y="${y + 9}" width="${bw}" height="${rowH - 18}" fill="${it.hi ? C.blue : C.gray}"/>`;
    s += `<text x="${labelW + bw + 8}" y="${y + rowH / 2 + 5}" font-size="14" font-weight="${it.hi ? 600 : 500}" fill="${it.hi ? C.blue : C.ink}">${esc(fmt(it.v))}</text></g>`;
  });
  el.innerHTML = s + '</svg>';
}

/** Grafik garis. series[0] = seri utama (biru). marks = indeks titik yang diberi label nilai. */
function lineChart(el, labels, series, {H = 330, every = 1, tipLabels = labels, marks = [], yFmt = axisUsd, yMax} = {}) {
  const W = el.clientWidth || 900, pad = {l: 64, r: 24, t: 30, b: 34};
  const raw = Math.max(...series.flatMap(s => s.vals.filter(v => v != null)), 1);
  const {step, n: nt, max} = niceAxis(raw, yMax), n = labels.length;
  const X = i => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : (W - pad.l - pad.r) * i / (n - 1));
  const Y = v => H - pad.b - (H - pad.t - pad.b) * v / max;
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img">`;
  for (let k = 0; k <= nt; k++) {
    const v = step * k;
    s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${k ? C.grid : C.ink}" stroke-width="${k ? 1 : 1.5}"/>`;
    s += `<text x="${pad.l - 10}" y="${Y(v) + 4}" font-size="13" text-anchor="end" fill="${C.muted}">${yFmt(v)}</text>`;
  }
  labels.forEach((l, i) => {
    if (i % every === 0 || (i === n - 1 && i % every >= 2))
      s += `<text x="${X(i)}" y="${H - 10}" font-size="13" text-anchor="middle" fill="${C.ink}">${esc(l)}</text>`;
  });
  // gambar seri pembanding dulu, seri utama terakhir supaya di atas
  [...series].reverse().forEach(se => {
    const pts = se.vals.map((v, i) => v == null ? null : [X(i), Y(v)]).filter(Boolean);
    if (pts.length) s += `<polyline points="${pts.map(p => p.join(',')).join(' ')}" fill="none" stroke="${se.color}" stroke-width="${se.width || 2.5}" ${se.dash ? 'stroke-dasharray="6 5"' : ''} stroke-linejoin="round"/>`;
  });
  // area sentuh per titik untuk tooltip
  labels.forEach((l, i) => {
    const tip = `<b>${esc(tipLabels[i])}</b>` + series.map(se => se.vals[i] == null ? '' : `<br>${esc(se.name)}: ${fmtUsd(se.vals[i])}`).join('');
    s += `<g ${tipAttr(tip)}><rect x="${X(i) - (W / n) / 2}" y="${pad.t}" width="${W / n}" height="${H - pad.t - pad.b}" fill="transparent"/>`;
    series.forEach((se, j) => { const v = se.vals[i]; if (v != null) s += `<circle cx="${X(i)}" cy="${Y(v)}" r="${j === 0 ? 3.5 : 3}" fill="${se.color}"/>`; });
    s += '</g>';
  });
  // label nilai pada titik puncak
  marks.forEach(i => {
    const v = series[0].vals[i]; if (v == null) return;
    s += `<circle cx="${X(i)}" cy="${Y(v)}" r="6.5" fill="#fff" stroke="${C.blue}" stroke-width="3"/>`;
    const tx = Math.max(pad.l + 40, Math.min(X(i), W - pad.r - 40));
    s += `<text x="${tx}" y="${Y(v) - 13}" font-size="14" font-weight="700" text-anchor="middle" fill="${C.blue}">${fmtK(v)}</text>`;
  });
  el.innerHTML = s + '</svg>';
}

/** Batang vertikal berkelompok. series: [{name, vals, color}] */
function colBars(el, labels, series, {H = 300, fmt = fmtK, yFmt = axisUsd} = {}) {
  const W = el.clientWidth || 500, pad = {l: 60, r: 10, t: 26, b: 34};
  const raw = Math.max(...series.flatMap(s => s.vals), 1), {step, n: nt, max} = niceAxis(raw);
  const gw = (W - pad.l - pad.r) / labels.length, bw = Math.min(64, gw * 0.7 / series.length);
  const Y = v => H - pad.b - (H - pad.t - pad.b) * v / max;
  let s = `<svg viewBox="0 0 ${W} ${H}" height="${H}" role="img">`;
  for (let k = 0; k <= nt; k++) {
    const v = step * k;
    s += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(v)}" y2="${Y(v)}" stroke="${k ? C.grid : C.ink}" stroke-width="${k ? 1 : 1.5}"/><text x="${pad.l - 10}" y="${Y(v) + 4}" font-size="13" text-anchor="end" fill="${C.muted}">${yFmt(v)}</text>`;
  }
  labels.forEach((l, i) => {
    const gx = pad.l + gw * i + (gw - bw * series.length) / 2;
    series.forEach((se, j) => {
      const v = se.vals[i]; if (v == null) return;
      const x = gx + j * bw, y = Y(v);
      s += `<g ${tipAttr(`<b>${esc(l)}</b><br>${esc(se.name)}: ${fmt(v)}`)}><rect x="${x + 3}" y="${y}" width="${bw - 6}" height="${Y(0) - y}" fill="${se.color}"/>`;
      s += `<text x="${x + bw / 2}" y="${y - 7}" font-size="13" font-weight="600" text-anchor="middle" fill="${se.color === C.blue ? C.blue : C.ink}">${fmt(v)}</text></g>`;
    });
    s += `<text x="${pad.l + gw * i + gw / 2}" y="${H - 10}" font-size="14" text-anchor="middle" fill="${C.ink}">${esc(l)}</text>`;
  });
  el.innerHTML = s + '</svg>';
}
const legend = items => items.map(([name, color, dash]) => `<span><i class="${dash ? 'dash' : ''}" style="background:${color};color:${color}"></i>${esc(name)}</span>`).join('');

/* Tooltip: semua elemen ber-atribut data-tip */
const tip = document.getElementById('tip');
document.addEventListener('mousemove', e => {
  const t = e.target.closest && e.target.closest('[data-tip]');
  if (!t) { tip.style.display = 'none'; return; }
  tip.innerHTML = t.getAttribute('data-tip');
  tip.style.display = 'block';
  const w = tip.offsetWidth, h = tip.offsetHeight;
  tip.style.left = Math.min(e.clientX + 16, innerWidth - w - 12) + 'px';
  tip.style.top = (e.clientY + 18 + h > innerHeight ? e.clientY - h - 12 : e.clientY + 18) + 'px';
});

/* =========================================================
   4. TABEL HASIL QUERY & KODE SQL (dengan tombol Salin)
   ========================================================= */
const KW = ['SELECT','FROM','WHERE','JOIN','LEFT','INNER','ON','GROUP','BY','ORDER','AS','AND','OR','NOT','IN','IS','NULL','CASE','WHEN','THEN','ELSE','END','WITH','DESC','ASC','LIMIT','OVER','PARTITION','HAVING','USING','DISTINCT','USE'];
const FN = ['SUM','COUNT','ROUND','AVG','MAX','MIN','YEAR','MONTH','DATE_FORMAT','DATEDIFF','LAG','RANK','ROW_NUMBER','COALESCE','NULLIF','CONCAT'];
// pewarnaan sintaks sederhana
function hl(sql) {
  const re = /(--[^\n]*)|('[^']*'|"[^"]*")|\b([A-Za-z_][A-Za-z0-9_]*)\b|(\b\d+(?:\.\d+)?\b)/g;
  let out = '', last = 0, m;
  while ((m = re.exec(sql))) {
    out += esc(sql.slice(last, m.index)); last = re.lastIndex;
    if (m[1]) out += `<span class="c">${esc(m[1])}</span>`;
    else if (m[2]) out += `<span class="s">${esc(m[2])}</span>`;
    else if (m[3]) { const u = m[3].toUpperCase(); out += KW.includes(u) ? `<span class="k">${esc(m[3])}</span>` : FN.includes(u) ? `<span class="f">${esc(m[3])}</span>` : esc(m[3]); }
    else out += `<span class="n">${esc(m[4])}</span>`;
  }
  return out + esc(sql.slice(last));
}
const tidy = s => s.replace(/(\S) {2,}(AS |--)/g, '$1 $2');   // rapikan spasi perataan
const COPY = [];                                               // teks yang bisa disalin
function codeBlock(sql, label = 'Kode SQL') {
  const id = COPY.push(sql) - 1;
  return `<div class="code"><div class="code-head"><span>${esc(label)}</span><button class="copy" data-copy="${id}">Salin</button></div><pre class="sql">${hl(tidy(sql))}</pre></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-copy]'); if (!b) return;
  const text = COPY[+b.dataset.copy];
  try { await navigator.clipboard.writeText(text); }
  catch (err) {  // cadangan bila clipboard API ditolak (mis. dibuka lewat file://)
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
  }
  b.textContent = 'Tersalin'; b.classList.add('done');
  setTimeout(() => { b.textContent = 'Salin'; b.classList.remove('done'); }, 1500);
});

const MONEY = /pendapatan|modal|laba|belanja|bayar|piutang|limit|nilai|diskon$|rata2_per|total_price/i;
function resultTable(q, {max = 1e9, hl: hlRow = () => false} = {}) {
  const d = DATA[q];
  let h = '<div class="tscroll"><table class="t"><thead><tr>' + d.columns.map((c, j) => `<th class="${typeof d.rows[0][j] === 'number' ? 'n' : ''}">${esc(c)}</th>`).join('') + '</tr></thead><tbody>';
  d.rows.slice(0, max).forEach((r, i) => {
    h += `<tr class="${hlRow(r, i) ? 'hi' : ''}">` + r.map((v, j) => {
      const c = d.columns[j];
      if (typeof v === 'number') {
        if (/^(tahun|urutan|peringkat)$|number$/i.test(c)) return `<td class="n">${v}</td>`;
        return `<td class="n">${MONEY.test(c) && !/persen/.test(c) ? fmtUsd(v) : fmtNum(v)}</td>`;
      }
      // teks pendek (mis. "On Hold") jangan dipatah ke dua baris
      return `<td${v != null && String(v).length <= 12 ? ' class="nw"' : ''}>${v == null ? '<span class="muted">NULL</span>' : esc(v)}</td>`;
    }).join('') + '</tr>';
  });
  return h + '</tbody></table></div>' + `<div class="rowcount">${d.rows.length} baris hasil${d.rows.length > max ? ` · ditampilkan ${max} teratas` : ''}</div>`;
}

/* =========================================================
   5. KOMPONEN KECIL
   ========================================================= */
const spec = (k, v, s) => `<div class="spec"><div class="k">${k}</div><div class="v">${v}</div><div class="s">${s}</div></div>`;
const panel = (cls, title, body, note = '') => `<div class="panel ${cls}"><div class="panel-head"><h3>${title}</h3></div>${note ? `<div class="panel-note">${note}</div>` : ''}${body}</div>`;
function delta(cur, prev, label) {
  if (!prev) return '';
  const d = pct(cur - prev, prev);
  return `<span class="${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${fmtPct(Math.abs(d))}</span> vs ${label}`;
}

/* =========================================================
   6. TAB RINGKASAN (filter tahun)
   ========================================================= */
let year = '';   // '' = semua tahun
const chipsEl = document.getElementById('yearChips');
chipsEl.innerHTML = ['', ...YEARS].map(y => `<button data-year="${y}">${y || 'Semua tahun'}</button>`).join('');
chipsEl.addEventListener('click', e => { const b = e.target.closest('[data-year]'); if (b) { year = b.dataset.year; renderRingkasan(); } });

function renderRingkasan() {
  chipsEl.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.year === year));
  const rows = year ? FACT.filter(f => f.y === +year) : FACT;
  const R = sum(rows, f => f.r), M = sum(rows, f => f.m);
  const O = new Set(rows.map(f => f.o)).size, Cn = new Set(rows.map(f => f.c)).size;

  // pembanding: tahun sebelumnya pada bulan yang sama (adil untuk 2005 yang hanya Jan–Mei)
  let prev = null, plabel = '';
  if (year && +year > YEARS[0]) {
    const ms = new Set(rows.map(f => f.mo));
    const pr = FACT.filter(f => f.y === +year - 1 && ms.has(f.mo));
    prev = {R: sum(pr, f => f.r), M: sum(pr, f => f.m), O: new Set(pr.map(f => f.o)).size, C: new Set(pr.map(f => f.c)).size};
    plabel = (ms.size < 12 ? `${BLN[Math.min(...ms) - 1]}–${BLN[Math.max(...ms) - 1]} ` : '') + (+year - 1);
  }
  document.getElementById('kpiRingkasan').innerHTML =
    spec('Pendapatan', fmtK(R), prev ? delta(R, prev.R, plabel) : `${MONTHS.length} bulan, order batal tidak dihitung`) +
    spec('Laba kotor', fmtK(R - M), `margin ${fmtPct(pct(R - M, R))}` + (prev ? ' · ' + delta(R - M, prev.R - prev.M, plabel) : '')) +
    spec('Order valid', fmtInt(O), prev ? delta(O, prev.O, plabel) : 'dari 326 order; 6 dibatalkan') +
    spec('Pelanggan aktif', `${Cn} <small>/ ${N_CUST}</small>`, year ? `${N_CUST - Cn} akun tidak order di ${year}` : `${N_CUST - Cn} akun belum pernah order`);

  // grafik garis pendapatan bulanan
  const months = year ? MONTHS.filter(b => b.startsWith(year)) : MONTHS;
  const byM = new Map(group(rows, f => f.b).map(g => [g.k, g.r]));
  const series = [{name: year || 'Pendapatan', color: C.blue, width: 3, vals: months.map(b => byM.get(b) || 0)}];
  if (prev) {
    const pm = new Map(group(FACT.filter(f => f.y === +year - 1), f => f.b).map(g => [g.k, g.r]));
    series.push({name: String(+year - 1), color: C.gray, dash: true, vals: months.map(b => pm.get((+year - 1) + b.slice(4)) || 0)});
  }
  let marks = months.map((b, i) => b.endsWith('-11') ? i : -1).filter(i => i >= 0);
  if (!marks.length) { const v = series[0].vals; marks = [v.indexOf(Math.max(...v))]; }
  document.getElementById('lgTrend').innerHTML = legend(series.map(s => [s.name === 'Pendapatan' ? 'Pendapatan per bulan' : s.name, s.color, s.dash]));
  lineChart(document.getElementById('chTrend'),
    months.map(b => year ? BLN[+b.slice(5) - 1] : (b.endsWith('-01') ? 'Jan ' + b.slice(2, 4) : BLN[+b.slice(5) - 1])),
    series, {every: year ? 1 : 3, tipLabels: months.map(mLabel), marks});

  // batang per lini produk
  const lines = group(rows, f => f.lini).sort((a, b) => b.r - a.r);
  hbars(document.getElementById('chLini'), lines.map((g, i) => ({l: g.k, v: g.r, hi: i === 0,
    tip: `<b>${esc(g.k)}</b><br>Pendapatan: ${fmtUsd(g.r)} (${fmtPct(pct(g.r, R))})<br>Laba kotor: ${fmtUsd(g.r - g.m)} · margin ${fmtPct(pct(g.r - g.m, g.r))}`})), {rowH: 40});

  // tabel pelanggan terbesar
  const top = group(rows, f => f.c).sort((a, b) => b.r - a.r).slice(0, 7), topMax = top[0].r;
  document.getElementById('subTop').textContent = year ? `Tahun ${year}` : 'Seluruh periode';
  document.getElementById('tbTop').innerHTML = `<table class="t"><thead><tr><th>#</th><th>Pelanggan</th><th>Negara</th><th class="n">Pesanan</th><th class="n">Porsi</th><th class="n">Pendapatan</th></tr></thead><tbody>` +
    top.map((g, i) => `<tr class="${i === 0 ? 'top' : ''}"><td class="rk">${i + 1}</td><td>${esc(CUST[g.k].pelanggan)}<div class="bar-in" style="width:${100 * g.r / topMax}%"></div></td><td>${esc(CUST[g.k].negara)}</td><td class="n">${g.o.size}</td><td class="n">${fmtPct(pct(g.r, R))}</td><td class="n"><b>${fmtUsd(g.r)}</b></td></tr>`).join('') + '</tbody></table>';
}

// Kartu gelap "Temuan audit": 3 temuan terpenting (angka dari tabel audit)
(function () {
  const a1 = DATA.A1_asli.rows.find(r => r[3] === 10414), f1 = DATA.A1_fix.rows.find(r => r[3] === 10414);
  const a2 = DATA.A2_asli.rows[0], f2 = DATA.A2_fix.rows[0];
  document.getElementById('auditCard').innerHTML = `
    <div class="eyebrow">Temuan audit</div>
    <h3 style="margin-bottom:8px">Query asli yang menyesatkan</h3>
    <div class="finding"><div class="no">01</div><div><b>Nilai order On Hold jadi 2×.</b> JOIN ke tabel payments menggandakan baris: order 10414 tercatat ${fmtUsd(a1[5])}, seharusnya ${fmtUsd(f1[5])}.</div></div>
    <div class="finding"><div class="no">02</div><div><b>COUNT(*) menghitung hal yang salah.</b> Ferrari 360 tercatat ${a2[2]} "pelanggan", padahal pelanggan uniknya ${f2[2]}.</div></div>
    <div class="finding"><div class="no">03</div><div><b>Klaim PPT tidak sesuai data.</b> Jerman disebut "following closely" di belakang USA, padahal pelanggannya 13 berbanding 36.</div></div>
    <a class="more" href="#audit">Lihat semua temuan →</a>`;
})();

/* =========================================================
   7. TAB PRODUK (seluruh periode)
   ========================================================= */
function renderProduk() {
  const nM = MONTHS.length, byP = new Map(group(FACT, f => f.p).map(g => [g.k, g]));
  const prods = Object.values(PROD).map(p => {
    const g = byP.get(p.produk_id), q = g ? g.q : 0;
    return {...p, q, r: g ? g.r : 0, laba: g ? g.r - g.m : 0, cover: q ? p.stok / (q / nM) : null, nilai: p.stok * p.harga_modal};
  });
  const stok = sum(prods, p => p.stok), terjual = sum(prods, p => p.q), never = prods.filter(p => !p.q);
  const tahun = Math.round(stok / (terjual / nM) / 12);
  const lines = group(FACT, f => f.lini).map(g => ({...g, mg: pct(g.r - g.m, g.r)})).sort((a, b) => b.mg - a.mg);
  const untung = [...prods].sort((a, b) => b.laba - a.laba).slice(0, 10);
  const over = prods.filter(p => p.cover != null).sort((a, b) => b.cover - a.cover).slice(0, 10);

  document.getElementById('pgProduk').innerHTML = `
    <div class="eyebrow">Produk · seluruh periode</div>
    <div class="headrow"><h1>Stok gudang cukup untuk ±${tahun} tahun, padahal margin terbaik ada di ${esc(lines[0].k)}</h1></div>
    <div class="specsheet">
      ${spec('Jumlah produk', prods.length, `${lines.length} lini produk`)}
      ${spec('Nilai stok gudang', fmtK(sum(prods, p => p.nilai)), `${fmtInt(stok)} unit, dihitung dengan harga modal`)}
      ${spec('Stok cukup untuk', `±${tahun} tahun`, `penjualan ±${fmtInt(terjual / nM)} unit per bulan`)}
      ${spec('Tidak pernah terjual', `${never.length} produk`, never.map(p => esc(p.produk)).join(', '))}
    </div>
    <div class="grid">
      ${panel('c5', 'Margin laba kotor per lini', '<div id="chMargin"></div>', 'Laba kotor ÷ pendapatan')}
      ${panel('c7', 'Produk paling untung', '<div id="chUntung"></div>', '10 produk dengan laba kotor terbesar')}
      ${panel('c7', 'Stok menumpuk', '<div id="chStok"></div>', 'Stok saat ini cukup untuk berapa bulan penjualan (10 terparah)')}
      ${panel('c5', 'Produk yang tidak pernah terjual', `<table class="t"><thead><tr><th>Kode</th><th>Produk</th><th>Lini</th><th class="n">Stok</th><th class="n">Nilai modal</th></tr></thead><tbody>` +
        never.map(p => `<tr class="hi"><td>${p.produk_id}</td><td>${esc(p.produk)}</td><td>${esc(p.lini_produk)}</td><td class="n">${fmtInt(p.stok)}</td><td class="n">${fmtUsd(p.nilai)}</td></tr>`).join('') +
        `</tbody></table><p class="muted" style="margin:14px 0 0">Selama ${nM} bulan tidak ada satu pun pesanan untuk produk ini, padahal stoknya masih penuh.</p>`, 'Tidak ada di pesanan mana pun')}
    </div>`;
  hbars(document.getElementById('chMargin'), lines.map((g, i) => ({l: g.k, v: g.mg, hi: i === 0,
    tip: `<b>${esc(g.k)}</b><br>Margin: ${fmtPct(g.mg)}<br>Pendapatan: ${fmtUsd(g.r)}<br>Laba kotor: ${fmtUsd(g.r - g.m)}`})), {fmt: fmtPct, rowH: 40});
  hbars(document.getElementById('chUntung'), untung.map((p, i) => ({l: p.produk, v: p.laba, hi: i === 0,
    tip: `<b>${esc(p.produk)}</b> (${esc(p.lini_produk)})<br>Laba kotor: ${fmtUsd(p.laba)}<br>Pendapatan: ${fmtUsd(p.r)} · ${fmtInt(p.q)} unit`})));
  hbars(document.getElementById('chStok'), over.map((p, i) => ({l: p.produk, v: p.cover, hi: i === 0,
    tip: `<b>${esc(p.produk)}</b><br>Stok: ${fmtInt(p.stok)} unit (${fmtUsd(p.nilai)})<br>Terjual: ${fmtNum(+(p.q / nM).toFixed(1))} unit per bulan`})),
    {fmt: v => Math.round(v) + ' bln (±' + Math.round(v / 12) + ' th)'});
}

/* =========================================================
   8. TAB PELANGGAN (seluruh periode)
   ========================================================= */
function renderPelanggan() {
  const byC = new Map(group(FACT, f => f.c).map(g => [g.k, g]));
  const custs = Object.values(CUST).map(c => {
    const g = byC.get(c.pelanggan_id);
    return {...c, r: g ? g.r : 0, o: g ? g.o.size : 0, piutang: g ? g.r - c.total_bayar : 0};
  });
  const R = sum(custs, c => c.r), inactive = custs.filter(c => !c.o);
  const debt = custs.filter(c => c.piutang > 0.5).sort((a, b) => b.piutang - a.piutang);
  const overLimit = debt.filter(c => c.piutang > c.limit_kredit);
  const byN = group(FACT, f => f.neg).sort((a, b) => b.r - a.r);
  const allCountries = new Set(custs.map(c => c.negara)).size;
  const ranked = [...custs].filter(c => c.o).sort((a, b) => b.r - a.r);
  const share2 = pct(ranked[0].r + ranked[1].r, R);
  // analisis Pareto memakai hasil Q8 (kolom kumulatif_persen)
  const cum = col('Q8', 'kumulatif_persen'), n80 = cum.findIndex(v => v >= 80) + 1;

  document.getElementById('pgPelanggan').innerHTML = `
    <div class="eyebrow">Pelanggan · seluruh periode</div>
    <div class="headrow"><h1>Dua pelanggan menyumbang ${fmtPct(share2)} pendapatan, ${overLimit.length} akun melewati limit kredit</h1></div>
    <div class="specsheet">
      ${spec('Pelanggan terdaftar', N_CUST, `${N_CUST - inactive.length} pernah memesan`)}
      ${spec('Negara pembeli', byN.length, `dari ${allCountries} negara pelanggan terdaftar`)}
      ${spec('Total piutang', fmtK(sum(debt, c => c.piutang)), `${debt.length} pelanggan belum lunas`)}
      ${spec('Melebihi limit kredit', `${overLimit.length} akun`, 'pesanannya berstatus On Hold')}
    </div>
    <div class="grid">
      ${panel('c6', 'Pendapatan per negara', '<div id="chNegara"></div>', `12 negara teratas dari ${byN.length}`)}
      ${panel('c6', 'Konsentrasi pelanggan', '<div id="chPareto"></div>', `Pendapatan kumulatif dari pelanggan terbesar ke terkecil: 80% pendapatan butuh ${n80} dari ${cum.length} pelanggan`)}
      ${panel('c7', 'Piutang terbesar', '<div id="chPiutang"></div>', 'Total belanja − total pembayaran · biru = melebihi limit kredit')}
      ${panel('c5', 'Pelanggan tidak aktif', `<div class="tscroll" style="max-height:380px"><table class="t"><thead><tr><th>Pelanggan</th><th>Negara</th><th class="n">Limit</th></tr></thead><tbody>` +
        inactive.sort((a, b) => a.negara.localeCompare(b.negara) || a.pelanggan.localeCompare(b.pelanggan)).map(c => `<tr><td>${esc(c.pelanggan)}</td><td>${esc(c.negara)}</td><td class="n">${fmtUsd(c.limit_kredit)}</td></tr>`).join('') +
        '</tbody></table></div>', `${inactive.length} akun terdaftar tetapi belum pernah memesan`)}
    </div>`;
  hbars(document.getElementById('chNegara'), byN.slice(0, 12).map((g, i) => ({l: g.k, v: g.r, hi: i === 0,
    tip: `<b>${esc(g.k)}</b><br>Pendapatan: ${fmtUsd(g.r)} (${fmtPct(pct(g.r, R))})<br>${g.c.size} pelanggan · ${g.o.size} pesanan`})), {rowH: 31});
  hbars(document.getElementById('chPiutang'), debt.slice(0, 10).map(c => ({l: c.pelanggan, v: c.piutang, hi: c.piutang > c.limit_kredit,
    tip: `<b>${esc(c.pelanggan)}</b><br>Total belanja: ${fmtUsd(c.r)}<br>Sudah dibayar: ${fmtUsd(c.total_bayar)}<br>Piutang: ${fmtUsd(c.piutang)} · limit ${fmtUsd(c.limit_kredit)}`})));
  // kurva Pareto: sumbu x = urutan pelanggan, sumbu y = % kumulatif
  const el = document.getElementById('chPareto');
  lineChart(el, cum.map((_, i) => String(i + 1)), [{name: 'Kumulatif', color: C.blue, width: 3, vals: cum}],
    {H: 372, every: 10, yMax: 100, yFmt: v => Math.round(v) + '%', tipLabels: col('Q8', 'pelanggan').map((p, i) => `${i + 1}. ${p}`)});
  // tambahkan garis 80% dan penanda pelanggan ke-n80 di atas grafik
  const svg = el.querySelector('svg'), W = el.clientWidth, H = 372, pad = {l: 64, r: 24, t: 30, b: 34};
  const max = 100, X = i => pad.l + (W - pad.l - pad.r) * i / (cum.length - 1), Y = v => H - pad.b - (H - pad.t - pad.b) * v / max;
  svg.insertAdjacentHTML('beforeend', `<line x1="${pad.l}" x2="${W - pad.r}" y1="${Y(80)}" y2="${Y(80)}" stroke="${C.ink}" stroke-dasharray="4 4"/>
    <line x1="${X(n80 - 1)}" x2="${X(n80 - 1)}" y1="${Y(80)}" y2="${Y(0)}" stroke="${C.ink}" stroke-dasharray="4 4"/>
    <circle cx="${X(n80 - 1)}" cy="${Y(cum[n80 - 1])}" r="6.5" fill="#fff" stroke="${C.blue}" stroke-width="3"/>
    <text x="${X(n80 - 1) + 12}" y="${Y(80) + 22}" font-size="14" font-weight="700" fill="${C.blue}">80% = ${n80} pelanggan</text>
    <circle cx="${X(1)}" cy="${Y(cum[1])}" r="6.5" fill="#fff" stroke="${C.blue}" stroke-width="3"/>
    <text x="${X(1) + 12}" y="${Y(cum[1]) + 5}" font-size="14" font-weight="700" fill="${C.blue}">2 teratas = ${fmtPct(cum[1])}</text>`);
}

/* =========================================================
   9. TAB TIM SALES
   ========================================================= */
function renderSales() {
  const reps = new Map();
  group(FACT, f => f.c).forEach(g => {
    const c = CUST[g.k]; if (!c.sales_rep) return;
    const r = reps.get(c.sales_rep) || {n: c.sales_rep, k: c.kantor, r: 0, c: 0, o: 0};
    r.r += g.r; r.c += 1; r.o += g.o.size; reps.set(c.sales_rep, r);
  });
  const rl = [...reps.values()].sort((a, b) => b.r - a.r), R = sum(rl, r => r.r);
  const offices = new Map();
  rl.forEach(r => { const o = offices.get(r.k) || {k: r.k, r: 0, n: 0, o: 0}; o.r += r.r; o.n += 1; o.o += r.o; offices.set(r.k, o); });
  const ol = [...offices.values()].sort((a, b) => b.r - a.r);
  const mostCust = [...rl].sort((a, b) => b.c - a.c)[0], mostRank = rl.indexOf(mostCust) + 1;
  const orders = sum(rl, r => r.o), maxR = rl[0].r;

  document.getElementById('pgSales').innerHTML = `
    <div class="eyebrow">Tim sales · seluruh periode</div>
    <div class="headrow"><h1>${esc(rl[0].n)} memimpin penjualan, kantor ${esc(ol[0].k)} menyumbang ${Math.round(pct(ol[0].r, R))}% pendapatan</h1></div>
    <div class="specsheet">
      ${spec('Sales rep aktif', rl.length, `tersebar di ${ol.length} kantor`)}
      ${spec('Pendapatan rata-rata', fmtK(R / rl.length), 'per sales rep')}
      ${spec('Sales rep teratas', fmtK(rl[0].r), `${esc(rl[0].n)} · ${rl[0].c} pelanggan`)}
      ${spec('Rata-rata nilai pesanan', fmtK(R / orders), `${fmtInt(orders)} pesanan`)}
    </div>
    <div class="grid">
      ${panel('c8', 'Peringkat sales representative', `<table class="t"><thead><tr><th>#</th><th>Sales rep</th><th>Kantor</th><th class="n">Pelanggan</th><th class="n">Pesanan</th><th class="n">Rata-rata / pesanan</th><th class="n">Pendapatan</th></tr></thead><tbody>` +
        rl.map((r, i) => `<tr class="${i === 0 ? 'top' : ''}${r === mostCust ? ' hi' : ''}"><td class="rk">${i + 1}</td><td>${esc(r.n)}<div class="bar-in" style="width:${100 * r.r / maxR}%"></div></td><td>${esc(r.k)}</td><td class="n">${r.c}</td><td class="n">${r.o}</td><td class="n">${fmtUsd(r.r / r.o)}</td><td class="n"><b>${fmtUsd(r.r)}</b></td></tr>`).join('') +
        '</tbody></table>', 'Pendapatan dari pelanggan yang dipegang, order batal tidak dihitung')}
      <div class="c4" style="display:flex;flex-direction:column;gap:20px">
        ${panel('', 'Pendapatan per kantor', '<div id="chKantor"></div>', `${ol.length} kantor`)}
        <div class="panel"><div class="panel-head"><h3>Catatan</h3></div>
          <p style="margin:0">Baris yang disorot: <b>${esc(mostCust.n)}</b> memegang pelanggan terbanyak (${mostCust.c}) tetapi berada di peringkat <b>${mostRank}</b>. Jumlah pelanggan belum tentu sama dengan kinerja.</p></div>
      </div>
    </div>`;
  hbars(document.getElementById('chKantor'), ol.map((o, i) => ({l: o.k, v: o.r, hi: i === 0,
    tip: `<b>${esc(o.k)}</b><br>Pendapatan: ${fmtUsd(o.r)} (${fmtPct(pct(o.r, R))})<br>${o.n} sales rep · ${o.o} pesanan`})), {rowH: 40});
}

/* =========================================================
   10. TAB AUDIT QUERY (isi teks sama dengan versi sebelumnya)
   ========================================================= */
const AUDIT = [
 {a:'A1', title:'No. 25: Order "On Hold", nilainya jadi dua kali lipat', why:`Query asli melakukan JOIN ke tabel <code>payments</code>. Satu pelanggan punya beberapa pembayaran, sehingga setiap baris order ikut <b>digandakan</b> sebanyak jumlah pembayarannya. Akibatnya <code>Total_products</code> dan <code>Total_Price</code> membengkak 2×, misalnya order 10414 tercatat $101.614 padahal nilai sebenarnya $50.807. Tabel payments sama sekali tidak dibutuhkan untuk pertanyaan ini.`, effect:'3 dari 4 order nilainya 2× lipat.'},
 {a:'A2', title:'No. 23: Produk dengan pelanggan terbanyak', why:`<code>COUNT(*)</code> menghitung <b>baris order</b>, bukan pelanggan. Pelanggan yang membeli produk yang sama 5 kali dihitung 5. Solusinya <code>COUNT(DISTINCT o.customerNumber)</code>.`, effect:'Ferrari 360: 53 → 40 pelanggan. Peringkat 2 & 3 berubah total (Cadillac & HMS Bounty → Alpine Renault & Ford V8).'},
 {a:'A3', title:'No. 22: Pelanggan yang membeli produk terbanyak', why:`<code>COUNT(*)</code> lagi-lagi menghitung baris order (259). Angka itu bukan jumlah produk dan bukan jumlah unit. Lebih jelas jika dipisah: <b>jenis produk unik</b> (106) dan <b>total unit</b> (9.327).`, effect:'Peringkat sama, tetapi angka 259 tidak punya arti bisnis yang jelas.'},
 {a:'A4', title:'No. 26: Kategori limit kredit', why:`Soal meminta <b>jumlah pelanggan per kategori</b>, tetapi query tidak pernah menghitungnya. Kondisi <code>&gt; 10000 and &lt; 75000</code> juga membuat nilai tepat 10.000 atau 75.000 jatuh ke NULL. Selain itu 24 pelanggan dengan limit <b>0</b> ikut masuk "Low", padahal mereka adalah pelanggan yang tidak pernah order sama sekali.`, effect:'Hasil yang benar: 24 tanpa limit, 36 Medium, 62 High, dan tidak ada yang "Low".'}
];
function renderAudit() {
  document.getElementById('pgAudit').innerHTML = `
    <div class="eyebrow">Audit query asli · Axon SQL.sql</div>
    <div class="headrow"><h1>Empat query asli menghasilkan angka yang keliru</h1></div>
    <p class="lead" style="margin-top:-12px">Sebelum membuat analisis baru, saya jalankan ulang query di file <code>Axon SQL.sql</code>. Empat di antaranya menghasilkan angka yang menyesatkan. Penyebab paling umum: <b>JOIN yang menggandakan baris</b> dan <b>COUNT(*) yang menghitung hal yang salah</b>.</p>` +
    AUDIT.map((x, i) => {
      const asli = DATA[x.a + '_asli'], fix = DATA[x.a + '_fix'];
      return `<div class="block" id="audit-${x.a}">
        <div class="block-top"><span class="idx">Temuan ${i + 1} / ${AUDIT.length}</span><h2>${esc(x.title)}</h2></div>
        <p class="question"><b>Kenapa salah?</b> ${x.why}</p>
        <div class="twocol">
          <div><div class="collabel"><span class="tag">Salah</span>Query asli</div>${codeBlock(asli.sql, 'Query asli')}
            <div style="margin-top:14px">${resultTable(x.a + '_asli', {hl: (r, k) => x.a !== 'A4' && JSON.stringify(r) !== JSON.stringify(fix.rows[k])})}</div></div>
          <div><div class="collabel"><span class="tag blue">Benar</span>Perbaikan</div>${codeBlock(fix.sql, 'Perbaikan')}
            <div style="margin-top:14px">${resultTable(x.a + '_fix')}</div></div>
        </div>
        <div class="note"><div class="lbl">Dampak</div><p>${x.effect}</p></div>
      </div>`;
    }).join('') + `
    <div class="block"><div class="block-top"><span class="idx">Lainnya</span><h2>Temuan lain (tanpa perlu dijalankan)</h2></div>
      <ul style="margin:8px 0 0;padding-left:20px">
      <li><b>PPT slide "Insights":</b> menulis Jerman "following closely" di belakang USA. Datanya: USA <b>36</b> pelanggan, Jerman <b>13</b>, Prancis <b>12</b>. Selisihnya hampir 3 kali lipat.</li>
      <li><b>No. 14 di PPT:</b> merekomendasikan reward untuk Pamela Castillo & Barry Jones karena <i>jumlah pelanggan</i> terbanyak. Jika diukur dengan <i>pendapatan</i>, juaranya Gerard Hernandez (lihat Q6).</li>
      <li><b>No. 21:</b> mencari "Thomas Smith" dengan <code>LIKE 'Thomas%'</code>. Hasilnya benar hanya karena kebetulan ada satu Thomas. Seharusnya memfilter nama depan <i>dan</i> belakang.</li>
      <li><b>No. 24:</b> membandingkan <i>satu kali pembayaran</i> dengan rata-rata pembayaran, bukan total per pelanggan. Ditambah 3 JOIN yang tidak dipakai.</li>
      <li><b>No. 27:</b> JOIN ke <code>payments</code> dan <code>GROUP BY productLine</code> memecah satu pelanggan menjadi beberapa baris.</li>
      <li><b>No. 28:</b> membagi total dengan 1000 tanpa keterangan, sehingga "Total_Amount" terlihat 1000× lebih kecil.</li></ul></div>`;
}

/* =========================================================
   11. TAB QUERY SQL (9 query baru; teks sama dengan versi sebelumnya)
   ========================================================= */
const top10 = (q, li, vi, opt = {}) => el => hbars(el, DATA[q].rows.slice(0, 10).map((r, i) => ({l: String(r[li]), v: r[vi], hi: opt.hi ? opt.hi(r, i) : i === 0})), opt);
const QS = [
 {q:'Q1',
  explain:[
   'Gabungkan 3 tabel: <code>orderdetails</code> (apa yang dibeli), <code>orders</code> (status order) dan <code>products</code> (harga modal <code>buyPrice</code>).',
   'Buang order yang batal dengan <code>WHERE o.status &lt;&gt; \'Cancelled\'</code>.',
   'Kelompokkan per lini produk (<code>GROUP BY productLine</code>), lalu jumlahkan pendapatan dan modal.',
   'Laba kotor = harga jual − harga modal, dikali jumlah unit. Margin % = laba ÷ pendapatan × 100.'],
  chartTitle:'Laba kotor per lini produk', chart: top10('Q1', 0, 4),
  insight:[
   '<b>Classic Cars</b> menyumbang laba terbesar: <b>$1,49 jt</b>, yaitu 40% dari seluruh laba kotor ($3,73 jt).',
   'Namun margin tertinggi justru milik <b>Motorcycles (41,9%)</b> dan <b>Vintage Cars (41,0%)</b>. Setiap dolar yang terjual di sini lebih menguntungkan.',
   '<b>Trains</b> paling lemah di dua sisi: margin terendah (34,8%) dan pendapatan hanya $179 rb (1,9% dari total).'],
  reco:'Pertahankan Classic Cars sebagai mesin volume, dorong promosi Motorcycles & Vintage Cars yang marginnya lebih tebal, dan evaluasi harga atau keberlanjutan lini Trains.'},
 {q:'Q2',
  explain:[
   '<code>WITH tahunan AS (...)</code> membuat tabel sementara (CTE) berisi pendapatan per tahun.',
   'Di dalamnya, <code>SUM(CASE WHEN MONTH(...) &lt;= 5 ...)</code> menghitung pendapatan <b>hanya Januari–Mei</b>, supaya tahun 2005 (yang datanya cuma 5 bulan) bisa dibandingkan secara adil.',
   '<code>LAG(...) OVER (ORDER BY tahun)</code> mengambil nilai <b>tahun sebelumnya</b> di baris yang sama, sehingga pertumbuhan bisa dihitung: (tahun ini ÷ tahun lalu − 1) × 100.'],
  chartTitle:'Setahun penuh vs hanya Jan–Mei',
  chart: el => { const r = DATA.Q2.rows; colBars(el, r.map(x => String(x[0])), [{name: 'Setahun penuh', color: C.gray, vals: r.map(x => x[2])}, {name: 'Hanya Jan–Mei', color: C.blue, vals: r.map(x => x[4])}]); },
  legend:[['Setahun penuh', C.gray], ['Hanya Jan–Mei', C.blue]],
  insight:[
   'Pendapatan 2004 naik <b>33,7%</b> dibanding 2003 ($3,25 jt → $4,34 jt).',
   'Sekilas 2005 terlihat anjlok <b>−59%</b>. Itu <b>jebakan</b>, karena data 2005 hanya sampai Mei.',
   'Jika dibandingkan periode yang sama (Jan–Mei), 2005 justru naik <b>48,3%</b> dari 2004, setelah 2004 juga naik 54,9% dari 2003. Bisnis tumbuh konsisten dan kuat.'],
  reco:'Selalu bandingkan periode yang setara (year-to-date) saat data tahun berjalan belum lengkap. Dengan tren ini, 2005 berpotensi menjadi tahun terbaik.'},
 {q:'Q3', max:12,
  explain:[
   '<code>DATE_FORMAT(orderDate, \'%Y-%m\')</code> mengubah tanggal menjadi label bulan, misalnya <code>2004-11</code>.',
   'Data dikelompokkan per label bulan, lalu dihitung jumlah order unik (<code>COUNT(DISTINCT ...)</code>) dan total pendapatan.',
   'Hasilnya 29 baris (satu per bulan) yang kita gambar menjadi grafik garis, satu garis per tahun.'],
  chartTitle:'Pendapatan per bulan, satu garis per tahun',
  chart: el => {
    const ser = {2003: Array(12).fill(null), 2004: Array(12).fill(null), 2005: Array(12).fill(null)};
    DATA.Q3.rows.forEach(x => { const [y, m] = x[0].split('-'); ser[y][+m - 1] = x[2]; });
    lineChart(el, BLN, [{name: '2004', color: C.blue, width: 3, vals: ser[2004]}, {name: '2003', color: C.gray, vals: ser[2003]}, {name: '2005', color: C.ink, dash: true, vals: ser[2005]}], {H: 300, marks: [10]});
  },
  legend:[['2004', C.blue], ['2003', C.gray], ['2005 (Jan–Mei)', C.ink, true]],
  insight:[
   '<b>November selalu menjadi puncak</b>: $965 rb (2003) dan $979 rb (2004), 3–4,6 kali rata-rata bulan lain di tahun yang sama.',
   'Oktober + November menyumbang <b>44%</b> pendapatan 2003 dan <b>34%</b> pendapatan 2004. Ini musim belanja hadiah akhir tahun.',
   'Pendapatan "bulan biasa" juga naik terus: Januari 2003 $117 rb → Januari 2005 $308 rb.'],
  reco:'Siapkan stok produk terlaris, tim sales dan kampanye pemasaran sejak September. Untuk bulan sepi (Mar–Jun), coba promo khusus agar pendapatan lebih merata.'},
 {q:'Q4', hl: r => r[6] === 'Melebihi limit',
  explain:[
   'CTE <code>belanja</code> menghitung total belanja tiap pelanggan. CTE <code>bayar</code> menghitung total pembayaran tiap pelanggan. Keduanya dihitung <b>terpisah</b>.',
   'Kenapa terpisah? Jika orders dan payments di-JOIN langsung, baris akan berlipat ganda. Itu kesalahan yang sama dengan query asli No. 25.',
   'Piutang = belanja − bayar. <code>LEFT JOIN</code> + <code>COALESCE(..., 0)</code> memastikan pelanggan yang belum pernah bayar tetap muncul dengan nilai bayar 0.',
   '<code>CASE WHEN</code> memberi label "Melebihi limit" jika piutang lebih besar dari limit kreditnya.'],
  chartTitle:'10 piutang terbesar · biru = melebihi limit kredit', chart: top10('Q4', 0, 4, {hi: r => r[6] === 'Melebihi limit'}),
  insight:[
   'Total piutang <b>$511 rb</b> tersebar di 16 pelanggan. Piutang terbesar: The Sharp Gifts Warehouse ($84 rb).',
   '<b>3 pelanggan melebihi limit kredit</b>: The Sharp Gifts Warehouse, Gifts4AllAges.com dan Tekni Collectables.',
   'Temuan ini <b>cocok dengan data asli</b>: ketiganya adalah pemilik order "On Hold", dan kolom <code>comments</code> pada order itu berbunyi <i>"Customer credit limit exceeded"</i>. Analisis SQL kita berhasil menjelaskan kenapa order tertahan.',
   'Catatan: tabel payments tidak terhubung ke nomor order, jadi piutang ini adalah estimasi per pelanggan.'],
  reco:'Tim keuangan perlu menagih 3 pelanggan yang melebihi limit terlebih dahulu, agar order mereka yang tertahan (~$146 rb) bisa dikirim.'},
 {q:'Q5', hl: r => r[6] == null,
  explain:[
   'CTE <code>terjual</code> menghitung total unit yang laku per produk (tanpa order batal).',
   'Kecepatan jual = total unit ÷ 29 bulan. <b>Stok cukup untuk berapa bulan</b> = stok gudang ÷ kecepatan jual.',
   '<code>NULLIF(x, 0)</code> mencegah error pembagian dengan nol untuk produk yang tidak pernah laku.',
   '<code>LEFT JOIN</code> dipakai supaya produk yang tidak pernah terjual tetap muncul (dengan JOIN biasa, produk itu hilang).'],
  chartTitle:'Stok cukup untuk … bulan (10 teratas)',
  chart: el => hbars(el, DATA.Q5.rows.filter(x => x[6] != null).slice(0, 10).map((x, i) => ({l: x[1], v: x[6], hi: i === 0})), {fmt: v => v + ' bln (±' + Math.round(v / 12) + ' th)'}),
  insight:[
   'Total stok gudang <b>555.131 unit</b> (nilai modal <b>$30,5 jt</b>), padahal selama 29 bulan hanya terjual 102.882 unit. Rata-rata stok cukup untuk <b>±13 tahun</b>.',
   'Produk terparah seperti 1995 Honda Civic punya stok untuk <b>321 bulan (±27 tahun)</b>.',
   '<b>1985 Toyota Supra</b>: 7.733 unit (modal $441 rb) dan <b>tidak pernah terjual sama sekali</b>.',
   'Nilai stok ($30,5 jt) lebih dari 3× total pendapatan 2,5 tahun ($9,4 jt), sehingga banyak modal tertahan di gudang.'],
  reco:'Hentikan pembelian ulang untuk produk dengan stok di atas 5 tahun, adakan clearance/bundling untuk Toyota Supra, dan terapkan reorder point berdasarkan kecepatan jual.'},
 {q:'Q6', hl: r => r[0] === 1 || r[1] === 'Pamela Castillo',
  explain:[
   'Rantai JOIN: <code>employees → offices</code> (kantor), <code>→ customers</code> (pelanggan yang dipegang), <code>→ orders → orderdetails</code> (nilai penjualan).',
   '<code>RANK() OVER (ORDER BY SUM(...) DESC)</code> adalah <i>window function</i> yang memberi nomor peringkat berdasarkan pendapatan.',
   '<code>COUNT(DISTINCT ...)</code> penting: tanpa DISTINCT, jumlah pelanggan dan order akan terhitung berulang per baris produk.'],
  chartTitle:'Pendapatan per sales rep',
  chart: el => hbars(el, DATA.Q6.rows.map((x, i) => ({l: x[1], v: x[5], hi: i === 0})), {rowH: 28}),
  insight:[
   '<b>Gerard Hernandez</b> (Paris) adalah juara dengan <b>$1,21 jt</b> dari hanya 7 pelanggan.',
   '<b>Pamela Castillo</b> punya pelanggan terbanyak (10) tetapi berada di peringkat 3. Jumlah pelanggan ≠ kinerja, jadi rekomendasi di PPT asli perlu dikoreksi.',
   'Kantor <b>Paris</b> (4 sales rep) menghasilkan <b>$3,04 jt</b> atau 32% dari total pendapatan, jauh di atas kantor lain.',
   'Pendapatan terendah: Leslie Thompson ($348 rb) dengan rata-rata order terkecil ($24,8 rb).'],
  reco:'Ukur kinerja sales dengan pendapatan dan nilai rata-rata order, bukan jumlah pelanggan. Pelajari praktik terbaik tim Paris untuk diterapkan di kantor lain, terutama Tokyo dan Boston.'},
 {q:'Q7',
  explain:[
   '<code>MSRP</code> adalah harga katalog yang disarankan. <code>priceEach</code> adalah harga yang benar-benar dibayar pelanggan.',
   'Selisih (MSRP − priceEach) × jumlah unit = total diskon yang diberikan.',
   'Diskon % = total diskon ÷ nilai harga katalog × 100, dihitung per lini produk.'],
  chartTitle:'Rata-rata diskon dari harga katalog', chart: top10('Q7', 0, 4, {fmt: fmtPct}),
  insight:[
   'Diskon hampir <b>seragam ±10%</b> di semua lini (9,1%–10,4%). Ini tanda kebijakan potongan harga "pukul rata", bukan strategi per produk.',
   'Total diskon <b>$1,05 jt</b>, setara <b>28% dari seluruh laba kotor</b>.',
   'Setiap 1 poin persen diskon yang bisa dikurangi ≈ tambahan laba <b>±$104 rb</b>.'],
  reco:'Terapkan diskon selektif: kurangi diskon pada lini yang laris (Classic Cars) dan pakai diskon lebih besar hanya untuk produk yang stoknya menumpuk (lihat Q5).'},
 {q:'Q8', max:15, hl: r => r[0] <= 2,
  explain:[
   'CTE <code>per_pelanggan</code> menghitung total pendapatan setiap pelanggan.',
   '<code>SUM(pendapatan) OVER ()</code>, dengan OVER kosong, menghitung total <b>seluruh</b> pelanggan tanpa menghilangkan baris. Dari situ porsi % tiap pelanggan didapat.',
   '<code>SUM(...) OVER (ORDER BY pendapatan DESC)</code> menghasilkan <b>total berjalan (kumulatif)</b> untuk analisis Pareto 80/20.'],
  chartTitle:'Porsi pendapatan, 10 pelanggan teratas', chart: top10('Q8', 1, 3, {fmt: fmtPct, hi: (r, i) => i < 2}),
  insight:[
   'Dua pelanggan raksasa, <b>Euro+ Shopping Channel (8,3%)</b> dan <b>Mini Gifts Distributors (6,3%)</b>, menyumbang <b>14,6%</b> pendapatan. Pelanggan ke-3 hanya 1,9%.',
   'Aturan 80/20 <b>tidak berlaku</b> di sini: 80% pendapatan datang dari 61 dari 98 pelanggan aktif (62%). Pendapatan cukup tersebar, sehingga risiko kehilangan satu pelanggan relatif kecil, kecuali dua pelanggan teratas.',
   '24 dari 122 pelanggan <b>tidak pernah order</b>, dan semuanya memiliki limit kredit 0.'],
  reco:'Jaga dua pelanggan kunci dengan account manager khusus. Aktifkan 24 pelanggan "tidur" dengan penawaran pertama dan pemberian limit kredit awal.'},
 {q:'Q9',
  explain:[
   '<code>DATEDIFF(shippedDate, orderDate)</code> menghitung selisih hari antara order dan pengiriman.',
   '<code>shippedDate &gt; requiredDate</code> bernilai 1 (benar) atau 0 (salah). Jika di-<code>SUM</code>, hasilnya adalah jumlah order yang terlambat.',
   '<code>WHERE shippedDate IS NOT NULL</code> hanya mengambil order yang sudah dikirim.'],
  chartTitle:'Rata-rata hari dari order sampai dikirim',
  chart: el => { const r = DATA.Q9.rows, f = v => v.toFixed(1).replace('.', ',') + ' hr'; colBars(el, r.map(x => String(x[0])), [{name: 'Rata-rata hari', color: C.blue, vals: r.map(x => x[2])}], {fmt: f, yFmt: v => fmtNum(v) + ' hr', H: 260}); },
  insight:[
   'Rata-rata order dikirim dalam <b>3,5–4,3 hari</b>, dan makin cepat sejak 2004.',
   'Dari 312 order terkirim, hanya <b>1 yang terlambat</b> (order 10165 tahun 2003, dikirim 56 hari setelah tanggal diminta). Sejak 2004: <b>0 keterlambatan</b>.',
   'Logistik bukan masalah bagi Axon. Ini berbeda dengan rekomendasi PPT asli yang meminta perbaikan proses pengiriman.'],
  reco:'Jadikan "pengiriman rata-rata < 4 hari, 99,7% tepat waktu" sebagai nilai jual dalam pemasaran. Fokus perbaikan sebaiknya ke stok dan piutang, bukan logistik.'}
];

function renderSql() {
  const rev = sum(col('Q1', 'pendapatan'), v => v), prof = sum(col('Q1', 'laba_kotor'), v => v);
  const toc = [['Pembuka', [['definisi', 'Data & definisi']]],
               ['Analisis', QS.map(x => ['q-' + x.q, x.q + ' · ' + DATA[x.q].title])],
               ['Lainnya', [['sumber', 'Sumber data web'], ['kesimpulan', 'Kesimpulan']]]];
  document.getElementById('sqlToc').innerHTML = toc.map(([g, items]) => `<div class="grp">${g}</div>` + items.map(([id, t]) => `<a href="javascript:void(0)" data-goto="${id}">${esc(t)}</a>`).join('')).join('');

  let h = `<div class="eyebrow">Query SQL · ${QS.length} pertanyaan bisnis baru</div>
    <h1>Sembilan pertanyaan bisnis, dijawab langsung dari database</h1>
    <p class="lead">Setiap query dijalankan di MySQL <code>classicmodels</code>. Hasil di bawah ini adalah keluaran asli query tersebut.</p>
    <div class="block" id="definisi"><div class="block-top"><span class="idx">Pembuka</span><h2>Data & definisi</h2></div>
      <div class="twocol">
        <div><div class="collabel">Isi database</div>
          <table class="t"><tbody>${[['customers', 122], ['orders', 326], ['orderdetails', 2996], ['products', 110], ['productlines', 7], ['payments', 273], ['employees', 23], ['offices', 7]].map(([t, n]) => `<tr><td><code>${t}</code></td><td class="n">${fmtInt(n)} baris</td></tr>`).join('')}</tbody></table>
          <p class="muted" style="margin:12px 0 0">Periode order: <b>6 Jan 2003 – 31 Mei 2005</b> (29 bulan). Tahun 2005 hanya berisi 5 bulan, ini penting untuk analisis pertumbuhan.</p></div>
        <div><div class="collabel">Definisi yang dipakai</div>
          <ul style="margin:0;padding-left:20px"><li><b>Pendapatan</b> = <code>quantityOrdered × priceEach</code></li><li><b>Modal</b> = <code>quantityOrdered × buyPrice</code></li><li><b>Laba kotor</b> = pendapatan − modal</li><li>Order berstatus <code>Cancelled</code> tidak dihitung</li></ul>
          <div class="specsheet" style="margin:22px 0 0;grid-template-columns:1fr 1fr">${spec('Pendapatan', fmtK(rev), 'tanpa order batal')}${spec('Laba kotor', fmtK(prof), 'margin ' + fmtPct(pct(prof, rev)))}</div></div>
      </div></div>`;

  QS.forEach((x, i) => {
    const d = DATA[x.q];
    h += `<div class="block" id="q-${x.q}">
      <div class="block-top"><span class="idx">Query ${i + 1} / ${QS.length}</span><h2>${esc(d.title)}</h2></div>
      <p class="question"><b>Pertanyaan bisnis:</b> ${esc((d.sql.match(/-- Pertanyaan: (.*)/) || ['', ''])[1])}</p>
      <div class="twocol">
        <div class="explain"><div class="collabel">Cara kerja query (bahasa sederhana)</div><ol>${x.explain.map(e => `<li>${e}</li>`).join('')}</ol></div>
        <div>${codeBlock(d.sql.replace(/^-- Pertanyaan:.*\n/m, ''))}</div>
      </div>
      <div class="twocol">
        <div><div class="collabel">Tabel hasil</div>${resultTable(x.q, {max: x.max, hl: x.hl})}</div>
        <div><div class="collabel">${esc(x.chartTitle)}</div>${x.legend ? `<div class="legend" style="margin-bottom:6px">${legend(x.legend)}</div>` : ''}<div class="qchart" data-q="${x.q}"></div></div>
      </div>
      <div class="note"><div class="lbl">Insight</div><ul>${x.insight.map(e => `<li>${e}</li>`).join('')}</ul></div>
      <div class="note"><div class="lbl">Rekomendasi</div><p>${x.reco}</p></div>
    </div>`;
  });

  h += `<div class="block" id="sumber"><div class="block-top"><span class="idx">Lainnya</span><h2>Dari mana angka di tab Ringkasan, Produk, Pelanggan dan Tim sales berasal?</h2></div>
      <p class="question">Supaya filter tahun bisa bekerja, web mengambil data <b>per baris pesanan</b> (${fmtInt(DATA.D_fakta.rows.length)} baris) dengan query di bawah, lalu menjumlahkannya ulang di browser. Hasilnya sudah dicocokkan dengan Q1–Q8 dan sama persis.</p>
      <div class="twocol">
        <div>${codeBlock(DATA.D_fakta.sql, 'Query data fakta')}</div>
        <div class="explain"><div class="collabel">Cara kerja (bahasa sederhana)</div><ol>
          <li>Setiap baris = satu produk di dalam satu pesanan: bulan, pelanggan, produk, jumlah unit, pendapatan dan modal.</li>
          <li>Order <code>Cancelled</code> dibuang, sama seperti di semua query analisis.</li>
          <li>Tabel produk (lini, stok) dan pelanggan (negara, sales rep, total bayar) diambil terpisah, lalu disambungkan di browser lewat <code>produk_id</code> dan <code>pelanggan_id</code>.</li>
          <li>Saat filter dipilih, web hanya menjumlahkan baris yang cocok. Konsepnya sama dengan <code>WHERE</code> + <code>GROUP BY</code> di SQL.</li></ol></div>
      </div>
      <div class="twocol">
        <div>${codeBlock(DATA.D_produk.sql, 'Query daftar produk')}</div>
        <div>${codeBlock(DATA.D_pelanggan.sql, 'Query daftar pelanggan')}</div>
      </div></div>

    <div class="block" id="kesimpulan"><div class="block-top"><span class="idx">Penutup</span><h2>Kesimpulan & rekomendasi utama</h2></div>
      <div class="list2">
        <div><div class="collabel">Yang berjalan baik</div><ul>
          <li>Pendapatan tumbuh konsisten: +34% (2004) dan +48% (Jan–Mei 2005).</li>
          <li>Margin kotor sehat di 39,8%, dan Motorcycles & Vintage Cars di atas 41%.</li>
          <li>Pengiriman cepat (±3,5 hari) dan hampir selalu tepat waktu.</li>
          <li>Pendapatan tidak terlalu bergantung pada segelintir pelanggan.</li></ul></div>
        <div><div class="collabel">Yang perlu diperbaiki</div><ul>
          <li><b>Stok berlebih:</b> $30,5 jt tertahan, cukup untuk ±13 tahun penjualan.</li>
          <li><b>Piutang:</b> $511 rb, dengan 3 pelanggan melebihi limit sehingga order tertahan.</li>
          <li><b>Diskon pukul rata 10%</b> memakan 28% laba kotor.</li>
          <li>Ketergantungan pada puncak musiman Oktober–November.</li></ul></div>
      </div>
      <div class="note"><div class="lbl">Pelajaran SQL</div><ul>
        <li>Jangan JOIN dua tabel "banyak" (orders & payments) sekaligus. Hitung masing-masing di CTE, baru gabungkan.</li>
        <li>Pastikan <code>COUNT(*)</code> benar-benar menghitung hal yang dimaksud. Sering kali yang dibutuhkan adalah <code>COUNT(DISTINCT ...)</code>.</li>
        <li>Saat data tahun berjalan belum lengkap, bandingkan periode yang setara.</li>
        <li>Window function (<code>LAG</code>, <code>RANK</code>, <code>SUM OVER</code>) memungkinkan analisis pertumbuhan, peringkat dan kumulatif tanpa query bertingkat.</li></ul></div>
    </div>`;
  document.getElementById('pgSql').innerHTML = h;
  drawSqlCharts();
  watchToc();
}
function drawSqlCharts() {
  document.querySelectorAll('.qchart').forEach(el => QS.find(x => x.q === el.dataset.q).chart(el));
}
// daftar isi: klik untuk menggulir, sorot bagian yang sedang dibaca
document.addEventListener('click', e => {
  const a = e.target.closest('[data-goto]'); if (!a) return;
  document.getElementById(a.dataset.goto).scrollIntoView({block: 'start'});
});
let tocObserver;
function watchToc() {
  if (tocObserver) tocObserver.disconnect();
  const links = [...document.querySelectorAll('#sqlToc a')];
  tocObserver = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.dataset.goto === e.target.id));
  }), {rootMargin: '-30% 0px -65% 0px'});
  document.querySelectorAll('#pgSql .block').forEach(b => tocObserver.observe(b));
}

/* =========================================================
   12. NAVIGASI TAB (tanpa reload) + keyboard ← →
   ========================================================= */
const TABS = ['ringkasan', 'produk', 'pelanggan', 'sales', 'audit', 'sql'];
const RENDER = {ringkasan: renderRingkasan, produk: renderProduk, pelanggan: renderPelanggan, sales: renderSales, audit: renderAudit, sql: renderSql};
const done = {};
let current = '';
function show(tab, {redraw = false} = {}) {
  if (!TABS.includes(tab)) tab = 'ringkasan';
  const changed = tab !== current; current = tab;
  document.querySelectorAll('#tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === tab));
  document.querySelectorAll('.tab').forEach(s => s.classList.toggle('on', s.id === 'tab-' + tab));
  if (!done[tab]) { RENDER[tab](); done[tab] = true; }          // gambar saat pertama dibuka
  else if (redraw) { tab === 'sql' ? drawSqlCharts() : tab !== 'audit' && RENDER[tab](); }
  if (changed) window.scrollTo(0, 0);
}
addEventListener('hashchange', () => show(location.hash.slice(1)));
document.addEventListener('keydown', e => {
  if (e.altKey || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
  const i = TABS.indexOf(current);
  if (e.key === 'ArrowRight' && i < TABS.length - 1) { e.preventDefault(); location.hash = TABS[i + 1]; }
  if (e.key === 'ArrowLeft' && i > 0) { e.preventDefault(); location.hash = TABS[i - 1]; }
});
// lebar layar berubah: gambar ulang grafik supaya ukuran huruf tetap pas
let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => show(current, {redraw: true}), 150); });

// untuk pemeriksaan angka lewat console browser
window.AXON = {FACT, PROD, CUST, group};
show(location.hash.slice(1) || 'ringkasan');
// setelah font selesai dimuat, ukur ulang grafik
if (document.fonts) document.fonts.ready.then(() => show(current, {redraw: true}));
})();
