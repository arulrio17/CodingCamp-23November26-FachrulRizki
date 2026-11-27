/* =============================================
   EXPENSE & BUDGET VISUALIZER — script.js
   Pure Vanilla JS + Chart.js
   ============================================= */

'use strict';

// ─── CONSTANTS ─────────────────────────────────────────────────────────────
const STORAGE_KEY_TRANSACTIONS = 'ebv_transactions';
const STORAGE_KEY_THEME        = 'ebv_theme';
const STORAGE_KEY_BUDGET       = 'ebv_budget';
const STORAGE_KEY_SORT         = 'ebv_sort';

const CATEGORY_ICONS = {
  Food:      '🍔',
  Transport: '🚌',
  Fun:       '🎉',
  Income:    '💵',
  Other:     '📦',
};

const CATEGORY_COLORS = {
  Food:      '#f97316',
  Transport: '#6366f1',
  Fun:       '#ec4899',
  Other:     '#14b8a6',
};

// ─── STATE ─────────────────────────────────────────────────────────────────
let transactions = [];
let budgetLimit  = 0;
let chartInstance = null;

// ─── DOM REFS ───────────────────────────────────────────────────────────────
const $  = id => document.getElementById(id);
const themeToggle       = $('themeToggle');
const toggleIcon        = themeToggle.querySelector('.toggle-icon');
const toggleLabel       = themeToggle.querySelector('.toggle-label');
const totalBalanceEl    = $('totalBalance');
const totalIncomeEl     = $('totalIncome');
const totalExpenseEl    = $('totalExpense');
const budgetLimitInput  = $('budgetLimit');
const setBudgetBtn      = $('setBudgetBtn');
const budgetProgressWrap = $('budgetProgressWrap');
const budgetProgressBar  = $('budgetProgressBar');
const budgetStatusText   = $('budgetStatusText');
const transactionForm   = $('transactionForm');
const itemNameInput     = $('itemName');
const amountInput       = $('amount');
const categoryInput     = $('category');
const formError         = $('formError');
const transactionList   = $('transactionList');
const emptyState        = $('emptyState');
const clearAllBtn       = $('clearAllBtn');
const sortSelect        = $('sortSelect');
const spendingChartCanvas = $('spendingChart');
const chartEmpty        = $('chartEmpty');

// ─── INIT ───────────────────────────────────────────────────────────────────
function init() {
  loadFromStorage();
  applyTheme();
  restoreBudgetInput();
  restoreSortSelection();
  renderAll();
}

// ─── STORAGE ────────────────────────────────────────────────────────────────
function loadFromStorage() {
  const stored = localStorage.getItem(STORAGE_KEY_TRANSACTIONS);
  transactions = stored ? JSON.parse(stored) : [];

  const storedBudget = localStorage.getItem(STORAGE_KEY_BUDGET);
  budgetLimit = storedBudget ? parseFloat(storedBudget) : 0;
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY_TRANSACTIONS, JSON.stringify(transactions));
}

function saveBudget() {
  localStorage.setItem(STORAGE_KEY_BUDGET, String(budgetLimit));
}

function saveSort() {
  localStorage.setItem(STORAGE_KEY_SORT, sortSelect.value);
}

function restoreBudgetInput() {
  if (budgetLimit > 0) {
    budgetLimitInput.value = budgetLimit;
  }
}

function restoreSortSelection() {
  const saved = localStorage.getItem(STORAGE_KEY_SORT);
  if (saved) sortSelect.value = saved;
}

// ─── THEME ───────────────────────────────────────────────────────────────────
function applyTheme() {
  const saved = localStorage.getItem(STORAGE_KEY_THEME) || 'light';
  document.documentElement.setAttribute('data-theme', saved);
  updateThemeButton(saved);
}

function updateThemeButton(theme) {
  if (theme === 'dark') {
    toggleIcon.textContent  = '☀️';
    toggleLabel.textContent = 'Light Mode';
  } else {
    toggleIcon.textContent  = '🌙';
    toggleLabel.textContent = 'Dark Mode';
  }
}

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next    = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem(STORAGE_KEY_THEME, next);
  updateThemeButton(next);
  // Rebuild chart to pick up new theme colors
  buildChart();
});

// ─── FORMAT CURRENCY ─────────────────────────────────────────────────────────
function formatRp(amount) {
  return 'Rp ' + Number(amount).toLocaleString('id-ID');
}

// ─── TOTALS ──────────────────────────────────────────────────────────────────
function calcTotals() {
  let income  = 0;
  let expense = 0;
  transactions.forEach(tx => {
    if (tx.type === 'income') {
      income += tx.amount;
    } else {
      expense += tx.amount;
    }
  });
  return { income, expense, balance: income - expense };
}

// ─── RENDER ALL ──────────────────────────────────────────────────────────────
function renderAll() {
  const { income, expense, balance } = calcTotals();

  // Balance display
  totalBalanceEl.textContent  = formatRp(balance);
  totalIncomeEl.textContent   = formatRp(income);
  totalExpenseEl.textContent  = formatRp(expense);

  // Over-budget check on balance card
  const isOver = budgetLimit > 0 && expense > budgetLimit;
  totalBalanceEl.classList.toggle('over-budget', isOver);

  // Budget progress bar
  updateBudgetProgress(expense);

  // Transaction list
  renderTransactionList();

  // Chart
  buildChart();
}

// ─── BUDGET PROGRESS ─────────────────────────────────────────────────────────
function updateBudgetProgress(expense) {
  if (budgetLimit <= 0) {
    budgetProgressWrap.style.display = 'none';
    return;
  }

  budgetProgressWrap.style.display = 'block';
  const pct = Math.min((expense / budgetLimit) * 100, 100);
  budgetProgressBar.style.width = pct + '%';

  // Color tiers
  budgetProgressBar.classList.remove('warning', 'danger');
  if (pct >= 100) {
    budgetProgressBar.classList.add('danger');
  } else if (pct >= 75) {
    budgetProgressBar.classList.add('warning');
  }

  const remaining = budgetLimit - expense;
  if (expense > budgetLimit) {
    budgetStatusText.textContent = `⚠️ Over budget by ${formatRp(expense - budgetLimit)}`;
    budgetStatusText.classList.add('over');
  } else {
    budgetStatusText.textContent = `${formatRp(remaining)} remaining (${pct.toFixed(1)}% used)`;
    budgetStatusText.classList.remove('over');
  }
}

// ─── SET BUDGET ──────────────────────────────────────────────────────────────
setBudgetBtn.addEventListener('click', () => {
  const val = parseFloat(budgetLimitInput.value);
  if (isNaN(val) || val < 0) {
    budgetLimitInput.style.borderColor = 'var(--accent-red)';
    setTimeout(() => { budgetLimitInput.style.borderColor = ''; }, 1500);
    return;
  }
  budgetLimit = val;
  saveBudget();
  renderAll();
});

budgetLimitInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') setBudgetBtn.click();
});

// ─── SORTED TRANSACTIONS ─────────────────────────────────────────────────────
function getSortedTransactions() {
  const sorted = [...transactions];
  const mode   = sortSelect.value;
  switch (mode) {
    case 'newest':
      sorted.sort((a, b) => b.timestamp - a.timestamp);
      break;
    case 'oldest':
      sorted.sort((a, b) => a.timestamp - b.timestamp);
      break;
    case 'highest':
      sorted.sort((a, b) => b.amount - a.amount);
      break;
    case 'lowest':
      sorted.sort((a, b) => a.amount - b.amount);
      break;
    case 'category':
      sorted.sort((a, b) => a.category.localeCompare(b.category));
      break;
    default:
      sorted.sort((a, b) => b.timestamp - a.timestamp);
  }
  return sorted;
}

// ─── RENDER TRANSACTION LIST ──────────────────────────────────────────────────
function renderTransactionList() {
  const { expense } = calcTotals();
  const isOverBudget = budgetLimit > 0 && expense > budgetLimit;
  const sorted = getSortedTransactions();

  // Clear previous items (keep the empty state li)
  while (transactionList.firstChild) {
    transactionList.removeChild(transactionList.firstChild);
  }

  if (sorted.length === 0) {
    emptyState.style.display = '';
    transactionList.appendChild(emptyState);
    clearAllBtn.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';
  clearAllBtn.style.display = '';

  sorted.forEach(tx => {
    const li = document.createElement('li');
    li.className = 'tx-item';
    li.dataset.id = tx.id;

    // Highlight individual expense items when over budget
    if (tx.type === 'expense' && isOverBudget) {
      li.classList.add('over-budget-item');
    }

    const icon = CATEGORY_ICONS[tx.category] || '📦';
    const date = new Date(tx.timestamp);
    const dateStr = date.toLocaleDateString('id-ID', {
      day: 'numeric', month: 'short', year: 'numeric',
    });

    li.innerHTML = `
      <span class="tx-icon" aria-hidden="true">${icon}</span>
      <div class="tx-info">
        <p class="tx-name" title="${escapeHtml(tx.name)}">${escapeHtml(tx.name)}</p>
        <p class="tx-meta">
          ${dateStr}
          <span class="tx-category-badge">${escapeHtml(tx.category)}</span>
        </p>
      </div>
      <span class="tx-amount ${tx.type}">
        ${tx.type === 'income' ? '+' : '-'}${formatRp(tx.amount)}
      </span>
      <button class="btn-delete" aria-label="Delete transaction" data-id="${tx.id}">🗑️</button>
    `;

    transactionList.appendChild(li);
  });
}

// ─── ADD TRANSACTION ──────────────────────────────────────────────────────────
transactionForm.addEventListener('submit', e => {
  e.preventDefault();
  formError.textContent = '';

  const name     = itemNameInput.value.trim();
  const amount   = parseFloat(amountInput.value);
  const category = categoryInput.value;
  const type     = document.querySelector('input[name="txType"]:checked').value;

  // Validation
  if (!name) {
    formError.textContent = 'Please enter an item name.';
    itemNameInput.focus();
    return;
  }
  if (isNaN(amount) || amount <= 0) {
    formError.textContent = 'Please enter a valid amount greater than 0.';
    amountInput.focus();
    return;
  }
  if (!category) {
    formError.textContent = 'Please select a category.';
    categoryInput.focus();
    return;
  }

  const tx = {
    id:        crypto.randomUUID ? crypto.randomUUID() : Date.now().toString(36),
    name,
    amount,
    category,
    type,
    timestamp: Date.now(),
  };

  transactions.unshift(tx);
  saveTransactions();
  renderAll();

  // Reset form
  transactionForm.reset();
  itemNameInput.focus();
});

// ─── DELETE TRANSACTION ───────────────────────────────────────────────────────
transactionList.addEventListener('click', e => {
  const btn = e.target.closest('.btn-delete');
  if (!btn) return;
  const id = btn.dataset.id;
  transactions = transactions.filter(tx => tx.id !== id);
  saveTransactions();
  renderAll();
});

// ─── CLEAR ALL ────────────────────────────────────────────────────────────────
clearAllBtn.addEventListener('click', () => {
  if (!confirm('Are you sure you want to delete all transactions?')) return;
  transactions = [];
  saveTransactions();
  renderAll();
});

// ─── SORT ────────────────────────────────────────────────────────────────────
sortSelect.addEventListener('change', () => {
  saveSort();
  renderTransactionList();
});

// ─── PIE CHART ───────────────────────────────────────────────────────────────
function buildChart() {
  // Aggregate expense amounts per category
  const expenseTxs = transactions.filter(tx => tx.type === 'expense');

  if (expenseTxs.length === 0) {
    chartEmpty.style.display = 'block';
    spendingChartCanvas.style.display = 'none';
    if (chartInstance) {
      chartInstance.destroy();
      chartInstance = null;
    }
    return;
  }

  chartEmpty.style.display = 'none';
  spendingChartCanvas.style.display = '';

  const categoryTotals = {};
  expenseTxs.forEach(tx => {
    categoryTotals[tx.category] = (categoryTotals[tx.category] || 0) + tx.amount;
  });

  const labels = Object.keys(categoryTotals);
  const data   = Object.values(categoryTotals);
  const colors = labels.map(l => CATEGORY_COLORS[l] || '#8b8fa8');

  const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
  const textColor = isDark ? '#e8eaf6' : '#1a1d2e';

  if (chartInstance) {
    // Update existing chart
    chartInstance.data.labels  = labels;
    chartInstance.data.datasets[0].data   = data;
    chartInstance.data.datasets[0].backgroundColor = colors;
    chartInstance.options.plugins.legend.labels.color = textColor;
    chartInstance.update();
    return;
  }

  chartInstance = new Chart(spendingChartCanvas, {
    type: 'pie',
    data: {
      labels,
      datasets: [{
        data,
        backgroundColor: colors,
        borderColor: isDark ? '#1a1d2e' : '#ffffff',
        borderWidth: 2,
        hoverOffset: 10,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      plugins: {
        legend: {
          position: 'bottom',
          labels: {
            color: textColor,
            padding: 14,
            font: { size: 13, family: "'Segoe UI', system-ui, sans-serif" },
            usePointStyle: true,
            pointStyleWidth: 10,
          },
        },
        tooltip: {
          callbacks: {
            label(ctx) {
              const val   = ctx.parsed;
              const total = ctx.dataset.data.reduce((a, b) => a + b, 0);
              const pct   = ((val / total) * 100).toFixed(1);
              return ` ${formatRp(val)} (${pct}%)`;
            },
          },
        },
      },
    },
  });
}

// ─── UTILITY ─────────────────────────────────────────────────────────────────
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// ─── BOOTSTRAP ───────────────────────────────────────────────────────────────
init();
