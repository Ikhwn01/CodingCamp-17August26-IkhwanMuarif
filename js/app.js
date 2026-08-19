/* ============================================================
   Expense & Budget Visualizer — app.js
   Vanilla JS · LocalStorage · No frameworks
   ============================================================ */

/* ── Palette for pie chart (extended for custom categories) ── */
const PALETTE = [
  '#22c55e', '#3b82f6', '#f97316', '#a855f7',
  '#ec4899', '#14b8a6', '#eab308', '#ef4444',
  '#06b6d4', '#84cc16', '#f43f5e', '#8b5cf6',
];

/* ── Default built-in categories ── */
const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Fun', 'Health', 'Shopping', 'Bills', 'Other'];

/* ============================================================
   STATE
   ============================================================ */
let transactions = [];   // Array of transaction objects
let customCategories = []; // User-defined categories
let spendingLimit = 0;   // 0 = no limit
let isDark = false;

/* ============================================================
   LOCALSTORAGE HELPERS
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
   DOM REFERENCES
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
   THEME TOGGLE  (Optional Challenge: Dark/Light Mode)
   ============================================================ */
function applyTheme() {
  if (isDark) {
    bodyEl.classList.remove('light');
    bodyEl.classList.add('dark');
    themeToggle.textContent = '☀️ Light Mode';
  } else {
    bodyEl.classList.remove('dark');
    bodyEl.classList.add('light');
    themeToggle.textContent = '🌙 Dark Mode';
  }
}

themeToggle.addEventListener('click', () => {
  isDark = !isDark;
  applyTheme();
  saveData();
  render(); // redraw everything with updated theme colours
});

/* ============================================================
   CATEGORY MANAGEMENT  (Optional Challenge: Custom Categories)
   ============================================================ */
function allCategories() {
  return [...DEFAULT_CATEGORIES, ...customCategories];
}

function populateCategorySelects() {
  const cats = allCategories();

  // Add Transaction form — rebuild options
  categoryEl.innerHTML = '';
  cats.forEach(cat => {
    const opt = document.createElement('option');
    opt.value = cat;
    opt.textContent = cat;
    categoryEl.appendChild(opt);
  });
  // Add special "Add new category…" option
  const newOpt = document.createElement('option');
  newOpt.value = '__new__';
  newOpt.textContent = '➕ Add new category…';
  categoryEl.appendChild(newOpt);

  // Filter dropdown
  filterCatEl.innerHTML = '<option value="all">All</option>';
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
   SET TODAY'S DATE AS DEFAULT
   ============================================================ */
function setDefaultDate() {
  const today = new Date();
  const yyyy = today.getFullYear();
  const mm = String(today.getMonth() + 1).padStart(2, '0');
  const dd = String(today.getDate()).padStart(2, '0');
  dateEl.value = `${yyyy}-${mm}-${dd}`;
}

/* ============================================================
   ADD TRANSACTION
   ============================================================ */
addBtn.addEventListener('click', () => {
  const name = itemNameEl.value.trim();
  const amount = parseFloat(amountEl.value);
  let category = categoryEl.value;
  const date = dateEl.value;
  const limitInput = parseFloat(spendLimitEl.value);

  // Handle custom category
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

  // Validation
  if (!name) { shake(itemNameEl); itemNameEl.focus(); return; }
  if (isNaN(amount) || amount <= 0) { shake(amountEl); amountEl.focus(); return; }
  if (!date) { shake(dateEl); dateEl.focus(); return; }

  // Update spending limit if provided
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

/* Shake animation for invalid inputs */
function shake(el) {
  el.style.transition = 'transform 0.08s ease';
  el.style.transform = 'translateX(-6px)';
  setTimeout(() => { el.style.transform = 'translateX(6px)'; }, 80);
  setTimeout(() => { el.style.transform = 'translateX(0)'; }, 160);
}

/* ============================================================
   DELETE TRANSACTION
   ============================================================ */
function deleteTransaction(id) {
  transactions = transactions.filter(t => t.id !== id);
  saveData();
  render();
}

/* ============================================================
   FILTER & SORT  (Optional Challenge: Sort by amount / category)
   ============================================================ */
function getFilteredSorted() {
  const monthVal = monthFilterEl.value; // "YYYY-MM" or ""
  const sortVal  = sortByEl.value;
  const catVal   = filterCatEl.value;

  let list = [...transactions];

  // Filter by month
  if (monthVal) {
    list = list.filter(t => t.date && t.date.startsWith(monthVal));
  }

  // Filter by category
  if (catVal !== 'all') {
    list = list.filter(t => t.category === catVal);
  }

  // Sort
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
   RENDER TRANSACTION LIST  (highlight over-limit items)
   ============================================================ */
function renderTransactions(list) {
  transactionList.innerHTML = '';

  if (list.length === 0) {
    emptyMsg.classList.remove('hidden');
    return;
  }
  emptyMsg.classList.add('hidden');

  // Running total to flag individual transactions that push over limit
  let runningTotal = 0;

  list.forEach(tx => {
    runningTotal += tx.amount;
    const isOver = spendingLimit > 0 && runningTotal > spendingLimit;

    const li = document.createElement('li');
    li.className = 'transaction-item' + (isOver ? ' over-limit' : '');

    const formattedDate = tx.date
      ? new Date(tx.date + 'T00:00:00').toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
      : '';

    li.innerHTML = `
      <div class="transaction-info">
        <div class="transaction-name">${escHtml(tx.name)}</div>
        <div class="transaction-amount">$${tx.amount.toFixed(2)}</div>
        <div class="transaction-meta">
          <span class="badge">${escHtml(tx.category)}</span>
          <span class="transaction-date">${formattedDate}</span>
          ${isOver ? '<span class="badge" style="background:#f59e0b;color:#fff;">Over Limit</span>' : ''}
        </div>
      </div>
      <button class="btn-delete" data-id="${tx.id}" aria-label="Delete ${escHtml(tx.name)}">Delete</button>
    `;
    transactionList.appendChild(li);
  });

  // Delegate delete clicks
  transactionList.querySelectorAll('.btn-delete').forEach(btn => {
    btn.addEventListener('click', () => deleteTransaction(Number(btn.dataset.id)));
  });
}

/* HTML escape helper */
function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ============================================================
   RENDER MONTHLY SUMMARY  (Optional Challenge: Monthly Summary)
   ============================================================ */
function renderMonthlySummary(list) {
  // Group totals by month
  const monthMap = {};
  list.forEach(tx => {
    const key = tx.date ? tx.date.slice(0, 7) : 'Unknown'; // "YYYY-MM"
    monthMap[key] = (monthMap[key] || 0) + tx.amount;
  });

  const keys = Object.keys(monthMap).sort().reverse();
  summaryGrid.innerHTML = '';

  if (keys.length === 0) {
    summaryGrid.innerHTML = '<p class="empty-msg">No data for selected period.</p>';
    return;
  }

  keys.forEach(key => {
    const total = monthMap[key];
    const isOver = spendingLimit > 0 && total > spendingLimit;
    const [yr, mo] = key.split('-');
    const label = yr === 'Unknown' ? 'Unknown' : new Date(parseInt(yr), parseInt(mo) - 1).toLocaleString(undefined, { month: 'short', year: 'numeric' });

    const div = document.createElement('div');
    div.className = 'summary-item' + (isOver ? ' over-limit' : '');
    div.innerHTML = `
      <div class="s-label">${label}</div>
      <div class="s-value">$${total.toFixed(2)}</div>
    `;
    summaryGrid.appendChild(div);
  });
}

/* ============================================================
   PIE CHART — drawn with Canvas API (no external library)
   ============================================================ */
function drawPieChart(list) {
  const ctx = pieCanvas.getContext('2d');
  const size = pieCanvas.width;
  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.42;

  ctx.clearRect(0, 0, size, size);
  chartLegend.innerHTML = '';

  // Aggregate by category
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

  // Draw slices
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

    // Thin separator
    ctx.strokeStyle = isDark ? '#1a1d27' : '#ffffff';
    ctx.lineWidth = 2;
    ctx.stroke();

    startAngle += slice;

    // Legend entry
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = `
      <span class="legend-dot" style="background:${color}"></span>
      <span>${escHtml(cat)} (${((val / grandTotal) * 100).toFixed(1)}%)</span>
    `;
    chartLegend.appendChild(item);
  });

  // Centre hole (donut effect)
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.46, 0, 2 * Math.PI);
  ctx.fillStyle = isDark ? '#1a1d27' : '#ffffff';
  ctx.fill();

  // Centre label
  ctx.fillStyle = isDark ? '#f0f2f8' : '#1a1a2e';
  ctx.font = `bold ${Math.round(size * 0.07)}px Segoe UI, system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(`$${grandTotal.toFixed(0)}`, cx, cy);
}

/* ============================================================
   MASTER RENDER
   ============================================================ */
function render() {
  const list = getFilteredSorted();

  // Balance uses ALL transactions (not filtered), so spending limit is global
  const allTotal = transactions.reduce((s, t) => s + t.amount, 0);
  balanceEl.textContent = `$${allTotal.toFixed(2)}`;

  // Limit alert — against all transactions
  if (spendingLimit > 0 && allTotal > spendingLimit) {
    limitAlertEl.classList.remove('hidden');
    limitAlertEl.textContent = `⚠️ Warning: Total spending ($${allTotal.toFixed(2)}) exceeds your limit of $${spendingLimit.toFixed(2)}!`;
  } else {
    limitAlertEl.classList.add('hidden');
  }

  renderTransactions(list);
  renderMonthlySummary(list);
  drawPieChart(list);
}

/* ============================================================
   EVENT LISTENERS — controls
   ============================================================ */
monthFilterEl.addEventListener('change', render);
sortByEl.addEventListener('change', render);
filterCatEl.addEventListener('change', render);

/* ============================================================
   INIT
   ============================================================ */
function init() {
  loadData();
  applyTheme();
  populateCategorySelects();
  setDefaultDate();

  // Pre-fill spending limit input if saved
  if (spendingLimit > 0) {
    spendLimitEl.value = spendingLimit;
  }

  // Default month filter to current month
  const now = new Date();
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  monthFilterEl.value = `${yyyy}-${mm}`;

  render();
}

init();
