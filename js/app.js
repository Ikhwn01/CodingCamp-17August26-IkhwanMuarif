/* ============================================================
   Pencatat Pengeluaran & Anggaran — app.js
   Vanilla JS · LocalStorage · Tanpa framework
   ============================================================ */

/* ── Palet warna untuk diagram lingkaran ── */
const PALETTE = [
  '#22c55e', '#3b82f6', '#f97316', '#a855f7',
  '#ec4899', '#14b8a6', '#eab308', '#ef4444',
  '#06b6d4', '#84cc16', '#f43f5e', '#8b5cf6',
];

/* ── Kategori bawaan ── */
const DEFAULT_CATEGORIES = ['Makanan', 'Transportasi', 'Hiburan', 'Kesehatan', 'Belanja', 'Tagihan', 'Lainnya'];

/* ============================================================
   STATUS / STATE
   ============================================================ */
let transactions = [];      // Array objek transaksi
let customCategories = [];  // Kategori buatan pengguna
let spendingLimit = 0;      // 0 = tidak ada batas
let isDark = false;

/* ============================================================
   HELPER LOCALSTORAGE
   ============================================================ */
function saveData() {
  localStorage.setItem('ebv_transactions', JSON.stringify(transactions));
  localStorage.setItem('ebv_customCategories', JSON.stringify(customCategories));
  localStorage.setItem('ebv_spendingLimit', spendingLimit);
  localStorage.setItem('ebv_theme', isDark ? 'dark' : 'light');
}

function loadData() {
  const t = localStorage.getItem('ebv_transactions');
  const c = localStorage.getItem('ebv_customCategories');
  const l = localStorage.getItem('ebv_spendingLimit');
  const theme = localStorage.getItem('ebv_theme');

  transactions = t ? JSON.parse(t) : [];
  customCategories = c ? JSON.parse(c) : [];
  spendingLimit = l ? parseFloat(l) : 0;
  isDark = theme === 'dark';
}

/* ============================================================
   REFERENSI DOM
   ============================================================ */
const balanceEl        = document.getElementById('balance');
const limitAlertEl     = document.getElementById('limit-alert');
const itemNameEl       = document.getElementById('item-name');
const amountEl         = document.getElementById('amount');
const categoryEl       = document.getElementById('category');
const customCatGroupEl = document.getElementById('custom-cat-group');
const customCatEl      = document.getElementById('custom-category');
const dateEl           = document.getElementById('date');
const spendLimitEl     = document.getElementById('spend-limit');
const addBtn           = document.getElementById('add-btn');
const transactionList  = document.getElementById('transaction-list');
const emptyMsg         = document.getElementById('empty-msg');
const monthFilterEl    = document.getElementById('month-filter');
const sortByEl         = document.getElementById('sort-by');
const filterCatEl      = document.getElementById('filter-category');
const summaryGrid      = document.getElementById('summary-grid');
const pieCanvas        = document.getElementById('pie-chart');
const chartLegend      = document.getElementById('chart-legend');
const chartEmpty       = document.getElementById('chart-empty');
const themeToggle      = document.getElementById('theme-toggle');
const bodyEl           = document.body;

/* ============================================================
   GANTI TEMA (Mode Gelap / Terang)
   ============================================================ */
function applyTheme() {
  if (isDark) {
    bodyEl.classList.remove('light');
    bodyEl.classList.add('dark');
    themeToggle.textContent = '☀️ Mode Terang';
  } else {
    bodyEl.classList.remove('dark');
    bodyEl.classList.add('light');
    themeToggle.textContent = '🌙 Mode Gelap';
  }
}

themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  applyTheme();
  saveData();
  render();
});

/* ============================================================
   MANAJEMEN KATEGORI
   ============================================================ */
function allCategories() {
  return [...DEFAULT_CATEGORIES, ...customCategories];
}

function populateCategorySelects() {
  const cats = allCategories();

  // Form Tambah Transaksi — bangun ulang opsi
  categoryEl.innerHTML = '';
  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryEl.appendChild(opt);
  });
  // Opsi tambah kategori baru
  const newOpt = document.createElement('option');
  newOpt.value = '__new__';
  newOpt.textContent = '➕ Tambah kategori baru…';
  categoryEl.appendChild(newOpt);

  // Dropdown filter
  filterCatEl.innerHTML = '<option value="all">Semua</option>';
  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    filterCatEl.appendChild(opt);
  });
}

categoryEl.addEventListener('change', () => {
  if (categoryEl.value === '__new__') {
    customCatGroupEl.classList.remove('hidden');
    customCatEl.focus();
  } else {
    customCatGroupEl.classList.add('hidden');
  }
});

/* ============================================================
   SET TANGGAL HARI INI SEBAGAI DEFAULT
   ============================================================ */
function setDefaultDate() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  dateEl.value = `${yyyy}-${mm}-${dd}`;
}

/* ============================================================
   FORMAT RUPIAH
   ============================================================ */
function formatRupiah(amount) {
  return 'Rp' + Math.round(amount).toLocaleString('id-ID');
}

/* ============================================================
   TAMBAH TRANSAKSI
   ============================================================ */
addBtn.addEventListener('click', () => {
  const name = itemNameEl.value.trim();
  const amount = parseFloat(amountEl.value);
  let category = categoryEl.value;
  const date = dateEl.value;
  const limitInput = parseFloat(spendLimitEl.value);

  // Tangani kategori kustom
  if (category === '__new__') {
    const newCat = customCatEl.value.trim();
    if (!newCat) {
      shake(customCatEl);
      customCatEl.focus();
      return;
    }
    if (!customCategories.includes(newCat)) {
      customCategories.push(newCat);
    }
    category = newCat;
    populateCategorySelects();
    categoryEl.value = newCat;
    customCatGroupEl.classList.add('hidden');
    customCatEl.value = '';
  }

  // Validasi
  if (!name) { shake(itemNameEl); itemNameEl.focus(); return; }
  if (isNaN(amount) || amount <= 0) { shake(amountEl); amountEl.focus(); return; }
  if (!date) { shake(dateEl); dateEl.focus(); return; }

  // Perbarui batas pengeluaran jika diisi
  if (!isNaN(limitInput) && limitInput > 0) {
    spendingLimit = limitInput;
  }

  const tx = {
    id: Date.now(),
    name,
    amount,
    category,
    date,
  };

  transactions.push(tx);
  saveData();

  // Reset form
  itemNameEl.value = '';
  amountEl.value = '';
  spendLimitEl.value = spendingLimit > 0 ? spendingLimit : '';
  setDefaultDate();

  render();
});

/* Animasi goyangan untuk input tidak valid */
function shake(el) {
  el.style.transition = 'transform 0.08s ease';
  el.style.transform = 'translateX(-6px)';
  setTimeout(() => { el.style.transform = 'translateX(6px)'; }, 80);
  setTimeout(() => { el.style.transform = 'translateX(0)'; }, 160);
}

/* ============================================================
   HAPUS TRANSAKSI
   ============================================================ */
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  render();
}

/* ============================================================
   FILTER & URUTKAN
   ============================================================ */
function getFilteredSorted() {
  const monthVal = monthFilterEl.value; // "YYYY-MM" atau ""
  const sortVal  = sortByEl.value;
  const catVal   = filterCatEl.value;

  let list = [...transactions];

  // Filter berdasarkan bulan
  if (monthVal) {
    list = list.filter(t => t.date && t.date.startsWith(monthVal));
  }

  // Filter berdasarkan kategori
  if (catVal !== 'all') {
    list = list.filter(t => t.category === catVal);
  }

  // Urutkan
  switch (sortVal) {
    case 'date-desc':
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      break;
    case 'date-asc':
      list.sort((a, b) => new Date(a.date) - new Date(b.date));
      break;
    case 'amount-desc':
      list.sort((a, b) => b.amount - a.amount);
      break;
    case 'amount-asc':
      list.sort((a, b) => a.amount - b.amount);
      break;
    case 'category':
      list.sort((a, b) => a.category.localeCompare(b.category));
      break;
  }

  return list;
}

/* ============================================================
   RENDER DAFTAR TRANSAKSI
   ============================================================ */
function renderTransactions(list) {
  transactionList.innerHTML = '';

  if (list.length === 0) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  // Total berjalan untuk menandai transaksi yang melewati batas
  let runningTotal = 0;

  list.forEach(tx => {
    runningTotal += tx.amount;
    const isOver = spendingLimit > 0 && runningTotal > spendingLimit;

    const li = document.createElement('li');
    li.className = 'transaction-item' + (isOver ? ' over-limit' : '');

    const formattedDate = tx.date
      ? new Date(tx.date + 'T00:00:00').toLocaleDateString('id-ID', { month: 'long', day: 'numeric', year: 'numeric' })
      : '';

    li.innerHTML = `
      <div class="transaction-info">
        <div class="transaction-name">${escHtml(tx.name)}</div>
        <div class="transaction-amount">${formatRupiah(tx.amount)}</div>
        <div class="transaction-meta">
          <span class="badge">${escHtml(tx.category)}</span>
          <span class="transaction-date">${formattedDate}</span>
          ${isOver ? '<span class="badge" style="background:#f59e0b;color:#fff;">Melebihi Batas</span>' : ''}
        </div>
      </div>
      <button class="btn-delete" data-id="${tx.id}" aria-label="Hapus ${escHtml(tx.name)}">Hapus</button>
    `;
    transactionList.appendChild(li);
  });

  // Delegasi klik hapus
  transactionList.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => deleteTransaction(Number(btn.dataset.id)));
  });
}

/* Helper escape HTML */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   RENDER RINGKASAN BULANAN
   ============================================================ */
function renderMonthlySummary(list) {
  // Kelompokkan total per bulan
  const monthMap = {};
  list.forEach(tx => {
    const key = tx.date ? tx.date.slice(0, 7) : 'Tidak Diketahui'; // "YYYY-MM"
    monthMap[key] = (monthMap[key] || 0) + tx.amount;
  });

  const keys = Object.keys(monthMap).sort().reverse();
  summaryGrid.innerHTML = '';

  if (keys.length === 0) {
    summaryGrid.innerHTML = '<p class="empty-msg">Tidak ada data untuk periode ini.</p>';
    return;
  }

  keys.forEach(key => {
    const total = monthMap[key];
    const isOver = spendingLimit > 0 && total > spendingLimit;
    const [yr, mo] = key.split('-');
    const label = yr === 'Tidak Diketahui' ? 'Tidak Diketahui'
      : new Date(parseInt(yr), parseInt(mo) - 1).toLocaleString('id-ID', { month: 'long', year: 'numeric' });

    const div = document.createElement('div');
    div.className = 'summary-item' + (isOver ? ' over-limit' : '');
    div.innerHTML = `
      <div class="s-label">${label}</div>
      <div class="s-value">${formatRupiah(total)}</div>
    `;
    summaryGrid.appendChild(div);
  });
}

/* ============================================================
   DIAGRAM LINGKARAN — digambar dengan Canvas API
   ============================================================ */
function drawPieChart(list) {
  const ctx = pieCanvas.getContext('2d');
  const size = pieCanvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  ctx.clearRect(0, 0, size, size);
  chartLegend.innerHTML = '';

  // Agregat per kategori
  const catTotals = {};
  list.forEach(tx => {
    catTotals[tx.category] = (catTotals[tx.category] || 0) + tx.amount;
  });

  const entries = Object.entries(catTotals);
  const grandTotal = entries.reduce((s, [, v]) => s + v, 0);

  if (entries.length === 0 || grandTotal === 0) {
    chartEmpty.classList.remove('hidden');
    pieCanvas.classList.add('hidden');
    return;
  }

  chartEmpty.classList.add('hidden');
  pieCanvas.classList.remove('hidden');

  // Gambar irisan
  let startAngle = -Math.PI / 2;
  entries.forEach(([cat, val], i) => {
    const slice = (val / grandTotal) * 2 * Math.PI;
    const color = PALETTE[i % PALETTE.length];

    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, radius, startAngle, startAngle + slice);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    // Garis pemisah tipis
    ctx.strokeStyle = isDark ? '#1a1d27' : '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    startAngle += slice;

    // Item legenda
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <span class="legend-dot" style="background:${color}"></span>
      <span>${escHtml(cat)} (${((val / grandTotal) * 100).toFixed(1)}%)</span>
    `;
    chartLegend.appendChild(item);
  });

  // Lubang tengah (efek donut)
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.46, 0, 2 * Math.PI);
  ctx.fillStyle = isDark ? '#1a1d27' : '#ffffff';
  ctx.fill();

  // Label tengah
  ctx.fillStyle = isDark ? '#f0f2f8' : '#1a1a2e';
  ctx.font = `bold ${Math.round(size * 0.065)}px Segoe UI, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatRupiah(grandTotal), cx, cy);
}

/* ============================================================
   RENDER UTAMA
   ============================================================ */
function render() {
  const list = getFilteredSorted();

  // Saldo menggunakan SEMUA transaksi (tidak difilter)
  const allTotal = transactions.reduce((s, t) => s + t.amount, 0);
  balanceEl.textContent = formatRupiah(allTotal);

  // Peringatan batas — berdasarkan semua transaksi
  if (spendingLimit > 0 && allTotal > spendingLimit) {
    limitAlertEl.classList.remove('hidden');
    limitAlertEl.textContent = `⚠️ Peringatan: Total pengeluaran (${formatRupiah(allTotal)}) melebihi batas ${formatRupiah(spendingLimit)}!`;
  } else {
    limitAlertEl.classList.add('hidden');
  }

  renderTransactions(list);
  renderMonthlySummary(list);
  drawPieChart(list);
}

/* ============================================================
   EVENT LISTENER — kontrol filter & urutan
   ============================================================ */
monthFilterEl.addEventListener('change', render);
sortByEl.addEventListener('change', render);
filterCatEl.addEventListener('change', render);

/* ============================================================
   INISIALISASI
   ============================================================ */
function init() {
  loadData();
  applyTheme();
  populateCategorySelects();
  setDefaultDate();

  // Isi input batas pengeluaran jika tersimpan
  if (spendingLimit > 0) {
    spendLimitEl.value = spendingLimit;
  }

  // Default filter bulan ke bulan ini
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  monthFilterEl.value = `${yyyy}-${mm}`;

  render();
}

init();
