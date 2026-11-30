/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   MoneyTrack â€” Web Demo (GitHub Pages friendly)
   Original app was Java Spring Boot + H2.
   This demo keeps the UI and runs fully in the browser
   using localStorage (no backend needed).
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */

const DEMO_MODE = true;
let isBackendOnline = true;
let currentUser = { id: 1, username: 'demo', role: 'ADMIN' };
let usersCache = [];

async function checkBackend() {
  isBackendOnline = true;
  updateConnStatus();
  return true;
}

function setBackendUrl() {
  showToast('â„¹ï¸ This is a web demo â€” no backend needed.');
}

function updateConnStatus() {
  const conn = document.getElementById('connStatus');
  const sb   = document.getElementById('sidebarConn');
  const bst  = document.getElementById('backendStatusText');
  if (conn) conn.textContent = 'ðŸŸ¢ Demo Mode';
  if (sb)   sb.textContent   = 'ðŸŸ¢ Web Demo (Local Data)';
  if (bst)  bst.textContent  = 'ðŸŸ¢ Running as browser demo (localStorage)';
}

function updateConnectionStatus() { updateConnStatus(); }

async function apiGet() { throw new Error('Demo mode: no backend'); }
async function apiPost() { throw new Error('Demo mode: no backend'); }
async function apiPut() { throw new Error('Demo mode: no backend'); }
async function apiDelete() { throw new Error('Demo mode: no backend'); }

async function syncFromBackend() { return false; }

/* â”€â”€â”€ Merge backend data into state, then push local-only changes â”€â”€â”€ */
async function syncFromBackend() {
  try {
    const [txs, budgets, settings, debts] = await Promise.all([
      apiGet('/transactions'),
      apiGet('/budgets'),
      apiGet('/settings'),
      apiGet('/debts')
    ]);

    // 1. Drop anything the user deleted while offline.
    const deletedTxIds = new Set(state.deletedTxIds.map(String));
    const deletedBudgetIds = new Set(state.deletedBudgetIds.map(String));
    const deletedDebtIds = new Set(state.deletedDebtIds.map(String));
    const serverTxs = txs.filter(t => !deletedTxIds.has(String(t.id)));
    const serverBudgets = budgets.filter(b => !deletedBudgetIds.has(String(b.id)));
    const serverDebts = debts.filter(d => !deletedDebtIds.has(String(d.id)));

    // 2. Keep local records the server doesn't have yet.
    const serverTxIds = new Set(serverTxs.map(t => String(t.id)));
    const localOnlyTxs = state.transactions.filter(t => !serverTxIds.has(String(t.id)));
    state.transactions = [...localOnlyTxs, ...serverTxs];

    const oldBudgets = state.budgets || {};
    const oldBudgetIds = state.budgetIds || {};
    const localOnlyBudgets = [];
    state.budgets = {};
    state.budgetIds = {};
    serverBudgets.forEach(b => {
      if (!state.budgets[b.month])   state.budgets[b.month] = {};
      if (!state.budgetIds[b.month]) state.budgetIds[b.month] = {};
      state.budgets[b.month][b.category] = b.limitAmount;
      state.budgetIds[b.month][b.category] = b.id;
    });
    Object.entries(oldBudgets).forEach(([month, cats]) => {
      Object.entries(cats).forEach(([cat, limit]) => {
        if (state.budgets[month] && Object.prototype.hasOwnProperty.call(state.budgets[month], cat)) return;
        if (!state.budgets[month])   state.budgets[month] = {};
        if (!state.budgetIds[month]) state.budgetIds[month] = {};
        state.budgets[month][cat] = limit;
        if (oldBudgetIds[month]) state.budgetIds[month][cat] = oldBudgetIds[month][cat];
        localOnlyBudgets.push({ month, category: cat, limitAmount: limit });
      });
    });

    const serverDebtIds = new Set(serverDebts.map(d => String(d.id)));
    const localOnlyDebts = state.debts.filter(d => !serverDebtIds.has(String(d.id)));
    state.debts = [...localOnlyDebts, ...serverDebts];

    // 3. Keep local settings when the backend still has defaults.
    const mergedSettings = {
      currency: settings.currency || state.settings.currency || 'RM',
      name:     settings.name     || state.settings.name     || ''
    };
    state.settings = mergedSettings;

    saveToLocalStorage();
    populateMonthSelects();
    renderAll();

    // 4. Push pending local changes back to the server.
    state.deletedTxIds = [];
    for (const id of deletedTxIds) {
      try { await apiDelete(`/transactions/${id}`); }
      catch { state.deletedTxIds.push(id); }
    }
    state.deletedBudgetIds = [];
    for (const id of deletedBudgetIds) {
      try { await apiDelete(`/budgets/${id}`); }
      catch { state.deletedBudgetIds.push(id); }
    }
    state.deletedDebtIds = [];
    for (const id of deletedDebtIds) {
      try { await apiDelete(`/debts/${id}`); }
      catch { state.deletedDebtIds.push(id); }
    }
    for (const tx of localOnlyTxs) {
      try {
        const saved = await apiPost('/transactions', tx);
        if (saved.id && String(saved.id) !== String(tx.id)) {
          const i = state.transactions.findIndex(t => String(t.id) === String(tx.id));
          if (i !== -1) state.transactions[i].id = saved.id;
        }
      } catch (e) { console.warn('[MoneyTrack] Could not push offline transaction:', e.message); }
    }
    for (const b of localOnlyBudgets) {
      try {
        const saved = await apiPost('/budgets', b);
        if (saved.id) state.budgetIds[b.month][b.category] = saved.id;
      } catch (e) { console.warn('[MoneyTrack] Could not push offline budget:', e.message); }
    }
    for (const d of localOnlyDebts) {
      try {
        const saved = await apiPost('/debts', d);
        if (saved && saved.id && saved.id !== d.id) {
          const i = state.debts.findIndex(x => String(x.id) === String(d.id));
          if (i !== -1) state.debts[i].id = saved.id;
        }
      } catch (e) { console.warn('[MoneyTrack] Could not push offline debt:', e.message); }
    }
    if (mergedSettings.currency !== settings.currency || mergedSettings.name !== settings.name) {
      try { await apiPut('/settings', mergedSettings); } catch {}
    }
    saveToLocalStorage();
    console.log('[MoneyTrack] Synced with backend âœ“');
  } catch (e) {
    console.warn('[MoneyTrack] Sync from backend failed:', e.message);
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   STATE & CONSTANTS
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
const INCOME_CATS = [
  { emoji: 'ðŸ’¼', label: 'Salary' },
  { emoji: 'ðŸ’°', label: 'Bonus' },
  { emoji: 'ðŸŽ', label: 'Gift' },
  { emoji: 'ðŸ“ˆ', label: 'Investment' },
  { emoji: 'ðŸ ', label: 'Rent In' },
  { emoji: 'ðŸ’»', label: 'Freelance' },
  { emoji: 'ðŸ›’', label: 'Selling' },
  { emoji: 'âœ¨', label: 'Other' }
];

const EXPENSE_CATS = [
  { emoji: 'ðŸ”', label: 'Food' },
  { emoji: 'ðŸšŒ', label: 'Transport' },
  { emoji: 'ðŸ›ï¸', label: 'Shopping' },
  { emoji: 'ðŸ’Š', label: 'Health' },
  { emoji: 'ðŸŽ®', label: 'Entertainment' },
  { emoji: 'ðŸ’¡', label: 'Bills' },
  { emoji: 'ðŸ“š', label: 'Education' },
  { emoji: 'ðŸ ', label: 'Housing' }
];

let state = {
  transactions: [],
  budgets: {},      // { "YYYY-MM": { "ðŸ” Food": 500 } }
  budgetIds: {},    // { "YYYY-MM": { "ðŸ” Food": backendId } }
  deletedTxIds: [],      // IDs deleted offline, to remove from backend on reconnect
  deletedBudgetIds: [],  // backend budget IDs deleted offline
  debts: [],             // loans / money owed
  deletedDebtIds: [],    // debt IDs deleted offline
  settings: { currency: 'RM', name: '' },
  currentMonth: getCurrentMonthKey()
};

let modalType   = 'income';
let selectedCat = '';

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   HELPERS
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function getCurrentMonthKey() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function formatMonthKey(key) {
  const [y, m] = key.split('-');
  return new Date(y, m - 1).toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
}

function fmt(amount) {
  return `${state.settings.currency} ${parseFloat(amount).toFixed(2)}`;
}

function getMonthKeys() {
  const keys = new Set([getCurrentMonthKey()]);
  state.transactions.forEach(t => { if (t.date) keys.add(t.date.substring(0, 7)); });
  Object.keys(state.budgets || {}).forEach(k => keys.add(k));
  return [...keys].sort((a, b) => b.localeCompare(a));
}

function txInMonth(tx, monthKey) {
  return tx.date.startsWith(monthKey);
}

function monthSummary(monthKey) {
  const txs     = state.transactions.filter(t => txInMonth(t, monthKey));
  const income  = txs.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const expense = txs.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { txs, income, expense, balance: income - expense };
}

function uuid() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   LOCAL STORAGE (offline cache)
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function saveToLocalStorage() {
  localStorage.setItem('moneytrack_data', JSON.stringify({
    transactions:     state.transactions,
    budgets:          state.budgets,
    budgetIds:        state.budgetIds,
    deletedTxIds:     state.deletedTxIds,
    deletedBudgetIds: state.deletedBudgetIds,
    debts:            state.debts,
    deletedDebtIds:   state.deletedDebtIds,
    settings:         state.settings
  }));
}

function loadFromLocalStorage() {
  const raw = localStorage.getItem('moneytrack_data');
  if (!raw) return;
  try {
    const saved = JSON.parse(raw);
    state.transactions     = saved.transactions     || [];
    state.budgets          = saved.budgets          || {};
    state.budgetIds        = saved.budgetIds        || {};
    state.deletedTxIds     = saved.deletedTxIds     || [];
    state.deletedBudgetIds = saved.deletedBudgetIds || [];
    state.debts            = saved.debts || [];
    state.deletedDebtIds   = saved.deletedDebtIds || [];
    state.settings         = { ...state.settings, ...(saved.settings || {}) };
  } catch (e) {
    console.warn('[MoneyTrack] localStorage parse error:', e);
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   MONTH FILTER
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function populateMonthSelects() {
  const keys = getMonthKeys();
  ['sidebarMonth','mobileMonth','mobileMonth2','mobileMonth3','mobileMonth4'].forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.innerHTML = keys.map(k =>
      `<option value="${k}" ${k === state.currentMonth ? 'selected' : ''}>${formatMonthKey(k)}</option>`
    ).join('');
  });
  const tb = document.getElementById('topbarMonth');
  if (tb) tb.textContent = formatMonthKey(state.currentMonth);
}

function onMonthChange(val) {
  state.currentMonth = val;
  populateMonthSelects();
  renderAll();
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   PAGE NAVIGATION
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
/* â”€â”€â”€ Sidebar collapse toggle â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function setSidebar(collapsed) {
  document.querySelector('.app-shell')?.classList.toggle('sidebar-collapsed', collapsed);
  document.querySelector('.sidebar')?.classList.toggle('collapsed', collapsed);
  const b = document.getElementById('sidebarToggle');
  if (b) {
    b.textContent = collapsed ? 'Â»' : 'Â«';
    b.title = collapsed ? 'Expand menu' : 'Collapse menu';
  }
}

function toggleSidebar() {
  const shell = document.querySelector('.app-shell');
  const collapsed = !(shell && shell.classList.contains('sidebar-collapsed'));
  setSidebar(collapsed);
  localStorage.setItem('mt_sidebarCollapsed', collapsed ? '1' : '0');
}

/* â”€â”€â”€ Phone bottom-menu collapse â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function setMobileNav(collapsed) {
  document.body.classList.toggle('mobile-nav-collapsed', collapsed);
  const b = document.getElementById('bnavToggle');
  if (b) {
    b.textContent = collapsed ? 'â˜°' : 'âŒ„';
    b.title = collapsed ? 'Show menu' : 'Hide menu';
  }
}

function toggleMobileNav() {
  const collapsed = !document.body.classList.contains('mobile-nav-collapsed');
  setMobileNav(collapsed);
  localStorage.setItem('mt_mobileNavCollapsed', collapsed ? '1' : '0');
}

function switchPage(name, btn) {
  // Admin page is for the admin account only â€” even via #admin link.
  if (name === 'admin' && !isAdmin()) {
    name = 'dashboard';
    showToast('ðŸ”’ Admin only');
  }
  if (location.hash !== '#' + name) {
    try { history.replaceState(null, '', '#' + name); } catch (e) { /* file:// may block this */ }
  }
  document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));
  document.getElementById('page-' + name).classList.add('active');

  document.querySelectorAll('.sidebar .nav-item').forEach(b => b.classList.remove('active'));
  document.querySelectorAll('.bnav-item').forEach(b => b.classList.remove('active'));

  const sideBtn = document.querySelector(`.sidebar [onclick*="'${name}'"]`);
  if (sideBtn) sideBtn.classList.add('active');
  const bnav = document.getElementById('bnav-' + name);
  if (bnav) bnav.classList.add('active');

  renderAll();
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   MODAL â€” Add Transaction
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function openModal(type) {
  modalType = type;
  document.getElementById('modalBackdrop').classList.add('open');
  document.getElementById('txAmount').value = '';
  document.getElementById('txDesc').value   = '';
  const now = new Date();
  document.getElementById('txDate').value   =
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  selectedCat = '';
  setType(type);
  setTimeout(() => document.getElementById('txAmount').focus(), 100);
}

/* Open the expense popup with "ðŸ  Bills" already selected */
function openBillModal() {
  openModal('expense');
  const btn = Array.from(document.querySelectorAll('#catGrid .cat-btn'))
    .find(b => b.textContent.includes('Bills'));
  if (btn) btn.click();
}

function closeModal() {
  document.getElementById('modalBackdrop').classList.remove('open');
}

function closeModalOutside(e) {
  if (e.target.id === 'modalBackdrop') closeModal();
}

function setType(type) {
  modalType = type;
  const cats = type === 'income' ? INCOME_CATS : EXPENSE_CATS;

  document.getElementById('modalTitle').textContent = type === 'income' ? 'ðŸ’š Add Income' : 'â¤ï¸ Add Expense';
  document.getElementById('typeIncome').className   = 'type-btn' + (type === 'income'  ? ' active-income'  : '');
  document.getElementById('typeExpense').className  = 'type-btn' + (type === 'expense' ? ' active-expense' : '');

  const addBtn = document.getElementById('addBtn');
  addBtn.textContent = type === 'income' ? 'Add Income' : 'Add Expense';
  addBtn.className   = 'btn-add' + (type === 'expense' ? ' expense-mode' : '');

  document.getElementById('modalCurrency').textContent = state.settings.currency;

  selectedCat = '';
  document.getElementById('catGrid').innerHTML = cats.map(c =>
    `<button class="cat-btn" onclick="selectCat(this, '${attrJs(c.emoji + ' ' + c.label)}')">
       <span class="cat-emoji">${c.emoji}</span>${c.label}
     </button>`
  ).join('');
}

function selectCat(btn, val) {
  document.querySelectorAll('#catGrid .cat-btn').forEach(b => b.classList.remove('selected'));
  btn.classList.add('selected');
  selectedCat = val;
}

/* â”€â”€â”€ Submit (Add) Transaction â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
async function submitTransaction() {
  const amount = parseFloat(document.getElementById('txAmount').value);
  const desc   = document.getElementById('txDesc').value.trim();
  const date   = document.getElementById('txDate').value;

  if (!amount || amount <= 0) { showToast('âš ï¸ Enter a valid amount'); return; }
  if (!desc)                  { showToast('âš ï¸ Add a description');    return; }
  if (!date)                  { showToast('âš ï¸ Pick a date');          return; }
  if (!selectedCat)           { showToast('âš ï¸ Select a category');    return; }

  const tx = { id: uuid(), type: modalType, amount, desc, date, category: selectedCat };

  // 1. Save locally immediately
  state.transactions.unshift(tx);
  saveToLocalStorage();
  populateMonthSelects();
  renderAll();
  closeModal();
  showToast(`âœ… ${modalType === 'income' ? 'Income' : 'Expense'} added!`);

  // 2. Sync to backend if online
  if (isBackendOnline) {
    try {
      const saved = await apiPost('/transactions', tx);
      // Update id to backend-generated one if different
      if (saved.id && saved.id !== tx.id) {
        const idx = state.transactions.findIndex(t => t.id === tx.id);
        if (idx !== -1) state.transactions[idx].id = saved.id;
        saveToLocalStorage();
      }
    } catch (e) {
      console.warn('[MoneyTrack] Failed to sync transaction to backend:', e.message);
    }
  }
}

/* â”€â”€â”€ Delete Transaction â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
async function deleteTx(id) {
  if (!confirm('Delete this transaction?')) return;

  const sid = String(id);
  state.transactions = state.transactions.filter(t => String(t.id) !== sid);
  if (isBackendOnline) {
    state.deletedTxIds = state.deletedTxIds.filter(x => String(x) !== sid);
  } else if (!state.deletedTxIds.some(x => String(x) === sid)) {
    state.deletedTxIds.push(sid);
  }
  saveToLocalStorage();
  populateMonthSelects();
  renderAll();
  showToast('ðŸ—‘ï¸ Deleted');

  if (isBackendOnline) {
    try { await apiDelete(`/transactions/${sid}`); }
    catch (e) { console.warn('[MoneyTrack] Failed to delete from backend:', e.message); }
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   BUDGET
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
async function addBudget() {
  const cat    = document.getElementById('budgetCat').value;
  const amount = parseFloat(document.getElementById('budgetAmount').value);
  if (!amount || amount <= 0) { showToast('âš ï¸ Enter a valid budget limit'); return; }

  if (!state.budgets[state.currentMonth])   state.budgets[state.currentMonth]   = {};
  if (!state.budgetIds[state.currentMonth]) state.budgetIds[state.currentMonth] = {};
  state.budgets[state.currentMonth][cat] = amount;
  saveToLocalStorage();
  renderBudget();
  document.getElementById('budgetAmount').value = '';
  showToast('ðŸŽ¯ Budget set!');

  if (isBackendOnline) {
    try {
      const saved = await apiPost('/budgets', {
        month: state.currentMonth,
        category: cat,
        limitAmount: amount
      });
      if (saved.id) state.budgetIds[state.currentMonth][cat] = saved.id;
      saveToLocalStorage();
    } catch (e) {
      console.warn('[MoneyTrack] Failed to sync budget to backend:', e.message);
    }
  }
}

async function deleteBudget(cat) {
  const bid = (state.budgetIds[state.currentMonth] || {})[cat];
  if (state.budgets[state.currentMonth]) {
    delete state.budgets[state.currentMonth][cat];
    if (state.budgetIds[state.currentMonth]) delete state.budgetIds[state.currentMonth][cat];
    if (bid) {
      if (isBackendOnline) {
        state.deletedBudgetIds = state.deletedBudgetIds.filter(x => String(x) !== String(bid));
      } else if (!state.deletedBudgetIds.some(x => String(x) === String(bid))) {
        state.deletedBudgetIds.push(bid);
      }
    }
    saveToLocalStorage();
    renderBudget();
  }

  if (isBackendOnline && bid) {
    try { await apiDelete(`/budgets/${bid}`); }
    catch (e) { console.warn('[MoneyTrack] Failed to delete budget from backend:', e.message); }
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   SETTINGS
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   DEBTS
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
async function addDebt() {
  const name   = (document.getElementById('debtName').value || '').trim();
  const total  = parseFloat(document.getElementById('debtTotalInput').value);
  const monthly = parseFloat(document.getElementById('debtMonthly').value) || 0;
  const note   = (document.getElementById('debtNote').value || '').trim();

  if (!name) { showToast('âš ï¸ Enter the debt name'); return; }
  if (!total || total <= 0) { showToast('âš ï¸ Enter a valid total amount'); return; }

  const debt = {
    id: uuid(), name, totalAmount: total, paidAmount: 0,
    monthlyPayment: monthly, note
  };
  state.debts.unshift(debt);
  saveToLocalStorage();
  renderDebts();
  document.getElementById('debtName').value = '';
  document.getElementById('debtTotalInput').value = '';
  document.getElementById('debtMonthly').value = '';
  document.getElementById('debtNote').value = '';
  showToast('âœ… Debt added!');

  if (isBackendOnline) {
    try {
      const saved = await apiPost('/debts', debt);
      if (saved && saved.id && saved.id !== debt.id) {
        const i = state.debts.findIndex(d => d.id === debt.id);
        if (i !== -1) { state.debts[i].id = saved.id; saveToLocalStorage(); renderDebts(); }
      }
    } catch (e) { console.warn('[MoneyTrack] Failed to sync debt:', e.message); }
  }
}

async function payDebt(id) {
  const debt = state.debts.find(d => String(d.id) === String(id));
  if (!debt) return;
  const input = document.getElementById('pay-' + String(id).replace(/[^a-zA-Z0-9_-]/g, ''));
  const amt = parseFloat(input ? input.value : 0);
  if (!amt || amt <= 0) { showToast('âš ï¸ Enter an amount to pay'); return; }

  debt.paidAmount = (debt.paidAmount || 0) + amt;
  saveToLocalStorage();
  renderDebts();
  showToast(`âœ… Payment ${fmt(amt)} added!`);

  if (isBackendOnline) {
    try { await apiPost('/debts', debt); }
    catch (e) { console.warn('[MoneyTrack] Failed to sync debt payment:', e.message); }
  }
}

async function deleteDebt(id) {
  if (!confirm('Delete this debt?')) return;
  const sid = String(id);
  state.debts = state.debts.filter(d => String(d.id) !== sid);
  if (isBackendOnline) {
    state.deletedDebtIds = state.deletedDebtIds.filter(x => String(x) !== sid);
  } else if (!state.deletedDebtIds.some(x => String(x) === sid)) {
    state.deletedDebtIds.push(sid);
  }
  saveToLocalStorage();
  renderDebts();
  showToast('ðŸ—‘ï¸ Debt deleted');

  if (isBackendOnline) {
    try { await apiDelete(`/debts/${sid}`); }
    catch (e) { console.warn('[MoneyTrack] Failed to delete debt from backend:', e.message); }
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   LOGIN + ADMIN
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
async function doLogout() {
  showToast('ℹ️ Demo mode: no sign out needed.');
}

function updateAdminVisibility() {
  const show = isAdmin();
  const nav = document.getElementById('nav-admin');
  const bnav = document.getElementById('bnav-admin');
  if (nav) nav.style.display = show ? '' : 'none';
  if (bnav) bnav.style.display = show ? '' : 'none';
}

async function loadAdminUsers() {
  if (!isAdmin()) return;
  try {
    usersCache = await apiGet('/users');
    renderAdminUsers();
  } catch (e) {
    console.warn('[MoneyTrack] Could not load users:', e.message);
  }
}

async function createUser() {
  const username = (document.getElementById('adminNewUser').value || '').trim();
  const password = (document.getElementById('adminNewPass').value || '').trim();
  const role = document.getElementById('adminNewRole').value;
  const displayName = (document.getElementById('adminNewDisplay').value || '').trim();
  if (!username || !password) { showToast('âš ï¸ Enter username and password'); return; }
  try {
    await apiPost('/auth/register', { username, password, role, displayName });
    document.getElementById('adminNewUser').value = '';
    document.getElementById('adminNewPass').value = '';
    document.getElementById('adminNewDisplay').value = '';
    showToast('âœ… User created!');
    await loadAdminUsers();
  } catch (e) {
    showToast('âš ï¸ ' + (e.message || 'Could not create user'));
  }
}

async function saveSetting(key, val) {
  state.settings[key] = val;
  saveToLocalStorage();
  renderAll();

  if (isBackendOnline) {
    try { await apiPut('/settings', state.settings); }
    catch (e) { console.warn('[MoneyTrack] Failed to sync settings:', e.message); }
  }
}

function exportData() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href = url; a.download = `moneytrack-${Date.now()}.json`; a.click();
  URL.revokeObjectURL(url);
  showToast('ðŸ“¤ Exported!');
}

function importData(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async ev => {
    try {
      const imp = JSON.parse(ev.target.result);
      if (imp.transactions) {
        state.transactions = imp.transactions;
        state.budgets      = imp.budgets   || {};
        state.budgetIds    = imp.budgetIds || {};
        state.settings     = { ...state.settings, ...(imp.settings || {}) };
        saveToLocalStorage();
        populateMonthSelects();
        renderAll();
        showToast('ðŸ“¥ Imported successfully!');
        // Sync everything to the backend
        if (isBackendOnline) {
          for (const tx of state.transactions) {
            try {
              const saved = await apiPost('/transactions', tx);
              if (saved.id && String(saved.id) !== String(tx.id)) tx.id = saved.id;
            } catch {}
          }
          for (const [month, cats] of Object.entries(state.budgets)) {
            for (const [cat, limit] of Object.entries(cats)) {
              try {
                const saved = await apiPost('/budgets', { month, category: cat, limitAmount: limit });
                if (saved.id && state.budgetIds[month]) state.budgetIds[month][cat] = saved.id;
              } catch {}
            }
          }
          try { await apiPut('/settings', state.settings); } catch {}
          saveToLocalStorage();
        }
      } else {
        showToast('âŒ Invalid file format');
      }
    } catch { showToast('âŒ Failed to import'); }
  };
  reader.readAsText(file);
}

async function clearAllData() {
  if (!confirm('âš ï¸ This will delete ALL your transactions and budgets. Are you sure?')) return;

  // Remember what was removed if we are offline, so reconnecting won't restore it.
  if (!isBackendOnline) {
    const txIds = state.transactions.map(t => String(t.id));
    const bIds = [];
    Object.values(state.budgetIds || {}).forEach(m => Object.values(m).forEach(id => bIds.push(id)));
    state.deletedTxIds = [...new Set([...state.deletedTxIds, ...txIds])];
    state.deletedBudgetIds = [...new Set([...state.deletedBudgetIds, ...bIds])];
  } else {
    state.deletedTxIds = [];
    state.deletedBudgetIds = [];
  }

  state.transactions = [];
  state.budgets      = {};
  state.budgetIds    = {};
  saveToLocalStorage();
  populateMonthSelects();
  renderAll();
  showToast('ðŸ—‘ï¸ All data cleared');

  if (isBackendOnline) {
    try { await apiDelete('/transactions/all'); } catch {}
    try { await apiDelete('/budgets/all'); } catch {}
  }
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   RENDER FUNCTIONS
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
function renderAll() {
  renderDashboard();
  renderTransactions();
  renderBudget();
  renderDebts();
  renderAdminUsers();
  renderStats();
  renderSettings();
}

/* â”€â”€â”€ Dashboard â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderDashboard() {
  const { income, expense, txs } = monthSummary(state.currentMonth);
  // Carry balance forward: all money in minus all money out, up to selected month
  const carryBalance = state.transactions
    .filter(t => (t.date || '').slice(0, 7) <= state.currentMonth)
    .reduce((s, t) => s + (t.type === 'income' ? Number(t.amount) : -Number(t.amount)), 0);
  document.getElementById('heroBalance').textContent = fmt(carryBalance);
  document.getElementById('heroBalance').className   = 'balance-amount' + (carryBalance < 0 ? ' negative' : '');
  document.getElementById('heroIncome').textContent  = fmt(income);
  document.getElementById('heroExpense').textContent = fmt(expense);
  renderTxList('recentList', txs.slice(0, 5));
}

/* â”€â”€â”€ Transaction list helper â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderTxList(containerId, txs) {
  const el = document.getElementById(containerId);
  if (!txs.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">ðŸ“­</div><p>No transactions for this month yet.</p></div>`;
    return;
  }
  el.innerHTML = txs.map(t => {
    const isIncome = t.type === 'income';
    const emoji    = (t.category || 'ðŸ’³').split(' ')[0];
    const bg       = isIncome ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)';
    return `
      <div class="tx-item">
        <div class="tx-icon" style="background:${bg}">${emoji}</div>
        <div class="tx-info">
          <div class="tx-name">${escHtml(t.desc)}</div>
          <div class="tx-meta">
            <span>${new Date(t.date + 'T00:00:00').toLocaleDateString('en-MY', {day:'numeric',month:'short'})}</span>
            <span class="tx-tag">${escHtml(t.category)}</span>
          </div>
        </div>
        <div class="tx-amount ${t.type}">${isIncome ? '+' : '-'}${fmt(t.amount)}</div>
        <button class="tx-delete" onclick="deleteTx('${attrJs(t.id)}')" title="Delete">âœ•</button>
      </div>`;
  }).join('');
}

function escHtml(str) {
  return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g, '&#39;');
}

/* Escape a value placed inside a single-quoted JS string in an HTML attribute */
function attrJs(str) {
  return String(str)
    .replace(/\\/g, '\\\\')
    .replace(/'/g, "\\'")
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/* â”€â”€â”€ All Transactions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderTransactions() {
  const { txs } = monthSummary(state.currentMonth);
  renderTxList('allTxList', txs);
}

/* â”€â”€â”€ Budget â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderBudget() {
  const { txs } = monthSummary(state.currentMonth);
  const monthBudgets = state.budgets[state.currentMonth] || {};
  const el = document.getElementById('budgetList');

  if (!Object.keys(monthBudgets).length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">ðŸŽ¯</div><p>No budgets set for this month. Add one below.</p></div>`;
    return;
  }

  el.innerHTML = Object.entries(monthBudgets).map(([cat, limit]) => {
    const spent = txs.filter(t => t.type === 'expense' && t.category === cat).reduce((s, t) => s + t.amount, 0);
    const pct   = Math.min((spent / limit) * 100, 100).toFixed(1);
    const cls   = spent >= limit ? 'over' : spent >= limit * 0.8 ? 'warn' : 'ok';
    return `
      <div class="budget-card">
        <div class="budget-top">
          <div class="budget-name">${escHtml(cat)}</div>
          <div class="budget-amounts">
            <span>${fmt(spent)}</span> / ${fmt(limit)}
            <button onclick="deleteBudget('${attrJs(cat)}')"
              style="background:none;border:none;color:var(--muted);cursor:pointer;margin-left:8px;font-size:0.75rem">âœ•</button>
          </div>
        </div>
        <div class="budget-bar-bg">
          <div class="budget-bar-fill ${cls}" style="width:${pct}%"></div>
        </div>
        <div style="margin-top:6px;font-size:0.72rem;color:var(--muted)">
          ${pct}% used${spent > limit ? ` â€” over by ${fmt(spent - limit)}` : ` â€” ${fmt(limit - spent)} left`}
        </div>
      </div>`;
  }).join('');
}

/* â”€â”€â”€ Statistics â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderDebts() {
  const el = document.getElementById('debtList');
  if (!el) return;

  const total = state.debts.reduce((s, d) => s + (Number(d.totalAmount) || 0), 0);
  const paid  = state.debts.reduce((s, d) => s + (Number(d.paidAmount) || 0), 0);
  const remaining = Math.max(total - paid, 0);
  const monthly = state.debts.reduce((s, d) => s + (Number(d.monthlyPayment) || 0), 0);

  const set = (id, val) => { const x = document.getElementById(id); if (x) x.textContent = val; };
  set('debtTotal', fmt(total));
  set('debtPaid', fmt(paid));
  set('debtRemaining', fmt(remaining));
  set('debtMonths', monthly > 0 ? Math.ceil(remaining / monthly) + ' months' : 'â€”');
  const overallPct = total > 0 ? Math.min((paid / total) * 100, 100) : 0;
  set('debtPercent', (total > 0 ? overallPct.toFixed(1) : '0') + '%' + (total > 0 && remaining <= 0 ? ' âœ… DONE' : ''));
  const bar = document.getElementById('debtOverallBar');
  if (bar) bar.style.width = overallPct.toFixed(1) + '%';

  if (!state.debts.length) {
    el.innerHTML = `<div class="empty-state"><div class="empty-icon">ðŸ’¸</div><p>No debts yet. Add a debt below to track your payoff.</p></div>`;
    return;
  }

  el.innerHTML = state.debts.map(d => {
    const totalAmt = Number(d.totalAmount) || 0;
    const paidAmt  = Number(d.paidAmount) || 0;
    const left     = Math.max(totalAmt - paidAmt, 0);
    const pct      = totalAmt > 0 ? Math.min((paidAmt / totalAmt) * 100, 100) : 0;
    const perMonth = Number(d.monthlyPayment) || 0;
    const months   = perMonth > 0 ? Math.ceil(left / perMonth) : null;
    const safeId   = String(d.id).replace(/[^a-zA-Z0-9_-]/g, '');
    return `
      <div class="budget-card">
        <div class="budget-top">
          <div class="budget-name">ðŸ’¸ ${escHtml(d.name)}</div>
          <div class="budget-amounts">
            ${fmt(left)} left / ${fmt(totalAmt)}
            <button onclick="deleteDebt('${attrJs(d.id)}')"
              style="background:none;border:none;color:var(--muted);cursor:pointer;margin-left:8px;font-size:0.75rem">âœ•</button>
          </div>
        </div>
        <div class="budget-bar-bg">
          <div class="budget-bar-fill ok" style="width:${pct.toFixed(1)}%"></div>
        </div>
        <div style="margin-top:6px;font-size:0.72rem;color:var(--muted)">
          ${pct.toFixed(1)}% paid${d.note ? ' â€” ' + escHtml(d.note) : ''}
          ${months !== null ? ` â€” about ${months} month${months === 1 ? '' : 's'} left at ${fmt(perMonth)}/month` : ''}
        </div>
        <div class="inline-form" style="margin-top:10px">
          <input type="number" class="form-input" id="pay-${safeId}" placeholder="Payment amount (RM)" min="1" />
          <button class="btn-sm" onclick="payDebt('${attrJs(d.id)}')">Pay</button>
        </div>
      </div>`;
  }).join('');
}

function renderAdminUsers() {
  const list = document.getElementById('adminUsers');
  if (!list) return;
  const cnt = document.getElementById('adminUserCount');
  if (cnt) cnt.textContent = usersCache.length;
  const cur = document.getElementById('adminCurrentUser');
  if (cur) cur.textContent = currentUser ? (currentUser.displayName || currentUser.username) : 'â€”';

  if (!usersCache.length) {
    list.innerHTML = `<div class="empty-state"><div class="empty-icon">ðŸ”</div><p>No accounts yet.</p></div>`;
    return;
  }
  list.innerHTML = usersCache.map(u => {
    const locked = String(u.id) === String(currentUser && currentUser.id) || u.username === 'admin';
    return `
    <div class="admin-user-card">
      <div class="admin-user-head">
        <div class="admin-user-name">ðŸ‘¤ ${escHtml(u.displayName || u.username)}
          <span class="role-pill ${escHtml(u.role)}">${escHtml(u.role)}</span>
        </div>
        <button class="danger-btn admin-delete" ${locked ? 'disabled title="Your own account"' : ''}
          onclick="deleteUser(${Number(u.id)})">ðŸ—‘ï¸ Delete</button>
      </div>
      <div class="admin-user-meta">
        Username: ${escHtml(u.username)} &nbsp;â€¢&nbsp;
        Password: ${escHtml(u.password)} &nbsp;â€¢&nbsp;
        Last login: ${escHtml(u.lastLogin || 'never')}
      </div>
    </div>`;
  }).join('');
}

async function deleteUser(id) {
  const u = usersCache.find(x => String(x.id) === String(id));
  const name = u ? (u.displayName || u.username) : 'this user';
  if (!confirm('Delete user ' + name + '?')) return;
  try {
    await apiDelete('/users/' + id);
    showToast('ðŸ—‘ï¸ User deleted');
    await loadAdminUsers();
  } catch (e) {
    showToast('âš ï¸ Could not delete user');
  }
}

function renderStats() {
  const { txs, income, expense } = monthSummary(state.currentMonth);

  const [y, m] = state.currentMonth.split('-');
  const daysInMonth = new Date(parseInt(y), parseInt(m), 0).getDate();
  const isCurrentMonth = state.currentMonth === getCurrentMonthKey();
  const daysElapsed = isCurrentMonth ? new Date().getDate() : daysInMonth;
  document.getElementById('statAvgSpend').textContent = fmt(expense / Math.max(daysElapsed, 1));

  const savings = income > 0 ? Math.max(0, ((income - expense) / income * 100)).toFixed(1) : 0;
  document.getElementById('statSavings').textContent = savings + '%';

  const catMap = {};
  txs.filter(t => t.type === 'expense').forEach(t => { catMap[t.category] = (catMap[t.category] || 0) + t.amount; });
  const topCat = Object.entries(catMap).sort((a, b) => b[1] - a[1])[0];
  document.getElementById('statTopCat').textContent = topCat ? topCat[0] : 'â€”';
  document.getElementById('statCount').textContent  = txs.length;

  // Bar chart: last 6 months
  const allKeys = getMonthKeys().slice(0, 6).reverse();
  const maxVal  = Math.max(...allKeys.map(k => { const s = monthSummary(k); return Math.max(s.income, s.expense); }), 1);
  document.getElementById('barChart').innerHTML = allKeys.map(k => {
    const s   = monthSummary(k);
    const ih  = Math.max((s.income  / maxVal) * 90, 2);
    const eh  = Math.max((s.expense / maxVal) * 90, 2);
    const lbl = new Date(k + '-01').toLocaleDateString('en-MY', { month: 'short' });
    return `
      <div class="bar-col">
        <div style="display:flex;align-items:flex-end;gap:2px;height:90px">
          <div class="bar income-bar"  style="height:${ih}px;flex:1;min-height:2px"></div>
          <div class="bar expense-bar" style="height:${eh}px;flex:1;min-height:2px"></div>
        </div>
        <div class="bar-label">${lbl}</div>
      </div>`;
  }).join('');

  // Category breakdown
  const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 6);
  const maxAmt = sorted[0] ? sorted[0][1] : 1;
  const cbEl   = document.getElementById('catBreakdown');
  if (!sorted.length) {
    cbEl.innerHTML = `<div style="color:var(--muted);font-size:0.85rem;text-align:center;padding:20px">No expense data yet.</div>`;
    return;
  }
  cbEl.innerHTML = sorted.map(([cat, amt]) => {
    const pct   = (amt / maxAmt * 100).toFixed(0);
    const emoji = cat.split(' ')[0];
    const name  = cat.split(' ').slice(1).join(' ');
    return `
      <div class="cat-row">
        <span class="cat-emoji-sm">${emoji}</span>
        <span class="cat-name">${escHtml(name)}</span>
        <div class="cat-bar-wrap"><div class="cat-bar-fill" style="width:${pct}%"></div></div>
        <span class="cat-amount">${fmt(amt)}</span>
      </div>`;
  }).join('');
}

/* â”€â”€â”€ Settings â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */
function renderSettings() {
  const curEl = document.getElementById('currencySelect');
  const nmEl  = document.getElementById('nameInput');
  if (curEl) curEl.value = state.settings.currency;
  if (nmEl)  nmEl.value  = state.settings.name || '';

  const url = document.getElementById('backendUrlInput');
  if (url) url.value = localStorage.getItem('mt_backendUrl') || 'http://localhost:8080';

  const bytes = new Blob([localStorage.getItem('moneytrack_data') || '']).size;
  const ss = document.getElementById('storageSize');
  if (ss) ss.textContent = bytes < 1024 ? bytes + ' B' : (bytes / 1024).toFixed(1) + ' KB';
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   TOAST
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
let toastTimer;
function showToast(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   KEYBOARD SHORTCUTS
   I = add income   E = add expense
   Esc = close modal
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
document.addEventListener('keydown', e => {
  const inInput = e.target.closest('input, select, textarea');
  if (e.key === 'Escape') closeModal();
  if (!inInput && e.key === 'i') openModal('income');
  if (!inInput && e.key === 'e') openModal('expense');
  if (e.key === 'Enter' && document.getElementById('modalBackdrop').classList.contains('open')) {
    submitTransaction();
  }
});

/* â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•
   INIT
â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â•â• */
document.addEventListener('DOMContentLoaded', async () => {
  // 1. Load from localStorage (instant)
  loadFromLocalStorage();
  populateMonthSelects();
  renderAll();
  setSidebar(localStorage.getItem('mt_sidebarCollapsed') === '1');
  setMobileNav(localStorage.getItem('mt_mobileNavCollapsed') === '1');

  // Set initial nav state (supports direct links like index.html#debt)
  document.querySelector('.sidebar .nav-item')?.classList.add('active');
  document.getElementById('bnav-dashboard')?.classList.add('active');
    currentUser = { id: 1, username: 'demo', role: 'ADMIN' };
  updateAdminVisibility();
  if (isAdmin()) loadAdminUsers();
  const initialPage = location.hash.replace('#', '');
  if (initialPage && document.getElementById('page-' + initialPage)) {
    switchPage(initialPage, null);
  }

  // 2. Try to connect to Java backend
  const online = await checkBackend();
  if (online) {
    showToast('🟢 Web demo ready!');
    await syncFromBackend();
  } else {
    console.info('[MoneyTrack] Running as web demo (localStorage).');
  }
});



