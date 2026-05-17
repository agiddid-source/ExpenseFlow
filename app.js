console.log("ExpenseFlow Ready 🚀");

// DOM REFS 
const transactionForm = document.getElementById("transactionForm");
const titleInput      = document.getElementById("title");
const amountInput     = document.getElementById("amount");
const categoryInput   = document.getElementById("category");
const typeInput       = document.getElementById("type");
const transactionList = document.getElementById("transactionList");
const balanceEl       = document.getElementById("balance");
const incomeEl        = document.getElementById("income");
const expensesEl      = document.getElementById("expenses");
const savingsEl       = document.getElementById("savings");
const savingsRateEl   = document.getElementById("savingsRate");
const balanceTrendEl  = document.getElementById("balanceTrend");
const breakdownList   = document.getElementById("breakdownList");
const txCountEl       = document.getElementById("txCount");
const searchInput     = document.getElementById("searchInput");

// STATE 
let transactions = JSON.parse(localStorage.getItem("transactions")) || [];
let activeFilter  = "All";
let editingId     = null;

// CATEGORY CONFIG 
const categoryConfig = {
  Food:          { icon: "fa-utensils",      color: "#f97316", bg: "rgba(249,115,22,.15)" },
  Transport:     { icon: "fa-car",           color: "#06b6d4", bg: "rgba(6,182,212,.15)"  },
  Shopping:      { icon: "fa-bag-shopping",  color: "#a855f7", bg: "rgba(168,85,247,.15)" },
  Entertainment: { icon: "fa-film",          color: "#ec4899", bg: "rgba(236,72,153,.15)" },
  Salary:        { icon: "fa-briefcase",     color: "#22c55e", bg: "rgba(34,197,94,.15)"  },
  Investment:    { icon: "fa-chart-line",    color: "#3b82f6", bg: "rgba(59,130,246,.15)" },
  Utilities:     { icon: "fa-bolt",          color: "#eab308", bg: "rgba(234,179,8,.15)"  },
  Health:        { icon: "fa-heart-pulse",   color: "#ef4444", bg: "rgba(239,68,68,.15)"  },
  Other:         { icon: "fa-tag",           color: "#94a3b8", bg: "rgba(148,163,184,.15)"},
};

// UTILS
function formatMoney(amount) {
  return `₦${Math.abs(amount).toLocaleString("en-NG", { minimumFractionDigits: 0 })}`;
}

function formatDate(ts) {
  const d = new Date(ts);
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
}

function formatTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" });
}

function saveTransactions() {
  localStorage.setItem("transactions", JSON.stringify(transactions));
}

// TOAST
function showToast(message, type = "success") {
  const container = document.getElementById("toastContainer");
  const icons = { success: "fa-circle-check", error: "fa-circle-xmark", info: "fa-circle-info" };

  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i><span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add("out");
    setTimeout(() => toast.remove(), 300);
  }, 3000);
}

// CURRENT DATE
function setCurrentDate() {
  const el = document.getElementById("currentDate");
  if (el) {
    el.textContent = new Date().toLocaleDateString("en-NG", {
      weekday: "long", day: "numeric", month: "long", year: "numeric"
    });
  }
}

// UPDATE SUMMARY 
function updateSummary() {
  const income   = transactions.filter(i => i.type === "Income" ).reduce((a, i) => a + i.amount, 0);
  const expenses = transactions.filter(i => i.type === "Expense").reduce((a, i) => a + i.amount, 0);
  const balance  = income - expenses;
  const rate     = income > 0 ? Math.round((balance / income) * 100) : 0;

  // Animate count-up
  animateCount(balanceEl,  balance,  true);
  animateCount(incomeEl,   income,   false);
  animateCount(expensesEl, expenses, false);
  animateCount(savingsEl,  balance,  false);

  savingsRateEl.textContent  = `${rate}% savings rate`;
  balanceTrendEl.textContent = balance >= 0
    ? `↑ ₦${balance.toLocaleString()} net positive`
    : `↓ ₦${Math.abs(balance).toLocaleString()} net negative`;
  balanceTrendEl.style.color = balance >= 0 ? "#4ade80" : "#f87171";

  updateBreakdown(expenses);
}

function animateCount(el, target, signed) {
  const duration = 600;
  const start    = Date.now();
  const from     = 0;

  function tick() {
    const elapsed  = Date.now() - start;
    const progress = Math.min(elapsed / duration, 1);
    const ease     = 1 - Math.pow(1 - progress, 3);
    const current  = Math.round(from + (target - from) * ease);
    el.textContent = (signed && current < 0 ? "-" : "") + formatMoney(current);
    if (progress < 1) requestAnimationFrame(tick);
  }

  requestAnimationFrame(tick);
}

// SPENDING BREAKDOWN 
function updateBreakdown(totalExpenses) {
  const expTx = transactions.filter(i => i.type === "Expense");
  const catMap = {};

  expTx.forEach(i => {
    catMap[i.category] = (catMap[i.category] || 0) + i.amount;
  });

  const sorted = Object.entries(catMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (sorted.length === 0) {
    breakdownList.innerHTML = `<p class="text-slate-500 text-sm text-center py-4">No expense data yet.</p>`;
    return;
  }

  breakdownList.innerHTML = sorted.map(([cat, amt]) => {
    const pct    = totalExpenses > 0 ? Math.round((amt / totalExpenses) * 100) : 0;
    const cfg    = categoryConfig[cat] || categoryConfig.Other;
    return `
      <div class="space-y-2">
        <div class="flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-7 h-7 rounded-lg flex items-center justify-center text-xs" style="background:${cfg.bg}; color:${cfg.color}">
              <i class="fa-solid ${cfg.icon}"></i>
            </div>
            <span class="text-sm font-medium">${cat}</span>
          </div>
          <div class="flex items-center gap-2">
            <span class="amount text-sm font-medium">${formatMoney(amt)}</span>
            <span class="text-xs text-slate-500">${pct}%</span>
          </div>
        </div>
        <div class="breakdown-bar-bg">
          <div class="breakdown-bar-fill" style="width:0%; background:${cfg.color};" data-width="${pct}%"></div>
        </div>
      </div>
    `;
  }).join("");

  // Animate bars after render
  requestAnimationFrame(() => {
    document.querySelectorAll(".breakdown-bar-fill").forEach(bar => {
      bar.style.width = bar.dataset.width;
    });
  });
}

// RENDER TRANSACTIONS
function getFilteredTransactions() {
  const query = (searchInput?.value || "").toLowerCase().trim();

  return transactions
    .filter(t => {
      const matchFilter = activeFilter === "All" || t.type === activeFilter;
      const matchSearch = !query ||
        t.title.toLowerCase().includes(query) ||
        t.category.toLowerCase().includes(query) ||
        String(t.amount).includes(query);
      return matchFilter && matchSearch;
    })
    .sort((a, b) => b.id - a.id); // newest first
}

function renderTransactions() {
  const filtered = getFilteredTransactions();

  // Update count
  if (txCountEl) {
    txCountEl.textContent = filtered.length === 0
      ? ""
      : `Showing ${filtered.length} of ${transactions.length} transaction${transactions.length !== 1 ? "s" : ""}`;
  }

  if (filtered.length === 0) {
    const isSearch = searchInput?.value?.trim();
    transactionList.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon"><i class="fa-solid ${isSearch ? "fa-search" : "fa-receipt"}"></i></div>
        <p class="font-semibold text-slate-400">${isSearch ? "No results found" : "No transactions yet"}</p>
        <p class="text-sm text-center max-w-xs">${isSearch ? `No transactions match "${searchInput.value}"` : "Add your first income or expense using the form."}</p>
      </div>
    `;
    return;
  }

  transactionList.innerHTML = filtered.map((tx, i) => {
    const isIncome = tx.type === "Income";
    const cfg      = categoryConfig[tx.category] || categoryConfig.Other;

    return `
      <div class="tx-item" style="animation-delay:${i * 0.04}s">
        <div class="flex items-center gap-3 min-w-0">
          <div class="tx-icon" style="background:${cfg.bg}; color:${cfg.color}">
            <i class="fa-solid ${isIncome ? "fa-arrow-down-long" : cfg.icon}"></i>
          </div>
          <div class="min-w-0">
            <h4 class="font-semibold text-sm truncate">${tx.title}</h4>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="text-xs px-2 py-0.5 rounded-lg" style="background:${cfg.bg}; color:${cfg.color}">${tx.category}</span>
              <span class="text-xs text-slate-500 date">${formatDate(tx.id)} · ${formatTime(tx.id)}</span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-3 flex-shrink-0">
          <span class="amount font-bold text-sm ${isIncome ? "text-green-400" : "text-red-400"}">
            ${isIncome ? "+" : "-"}${formatMoney(tx.amount)}
          </span>
          <div class="tx-actions">
            <button class="tx-btn edit" onclick="openEditModal(${tx.id})" title="Edit">
              <i class="fa-solid fa-pen"></i>
            </button>
            <button class="tx-btn del" onclick="deleteTransaction(${tx.id})" title="Delete">
              <i class="fa-solid fa-trash"></i>
            </button>
          </div>
        </div>
      </div>
    `;
  }).join("");
}

// ADD TRANSACTION
transactionForm.addEventListener("submit", function (e) {
  e.preventDefault();

  const title  = titleInput.value.trim();
  const amount = Number(amountInput.value);

  if (!title || amount <= 0) {
    showToast("Please fill in all fields correctly.", "error");
    return;
  }

  const tx = {
    id:       Date.now(),
    title,
    amount,
    category: categoryInput.value,
    type:     typeInput.value,
  };

  transactions.unshift(tx); // newest first
  saveTransactions();
  renderTransactions();
  updateSummary();
  transactionForm.reset();

  showToast(`${tx.type === "Income" ? "Income" : "Expense"} added — ${formatMoney(tx.amount)}`, "success");
});

// DELETE TRANSACTION
function deleteTransaction(id) {
  const tx = transactions.find(t => t.id === id);
  transactions = transactions.filter(t => t.id !== id);
  saveTransactions();
  renderTransactions();
  updateSummary();
  if (tx) showToast(`"${tx.title}" removed.`, "info");
}

// EDIT MODAL
function openEditModal(id) {
  const tx = transactions.find(t => t.id === id);
  if (!tx) return;

  editingId = id;
  document.getElementById("editTitle").value    = tx.title;
  document.getElementById("editAmount").value   = tx.amount;
  document.getElementById("editCategory").value = tx.category;
  document.getElementById("editType").value     = tx.type;

  document.getElementById("editModal").classList.add("open");
}

function closeEditModal() {
  document.getElementById("editModal").classList.remove("open");
  editingId = null;
}

function saveEdit() {
  const title  = document.getElementById("editTitle").value.trim();
  const amount = Number(document.getElementById("editAmount").value);

  if (!title || amount <= 0) {
    showToast("Please fill in all fields correctly.", "error");
    return;
  }

  transactions = transactions.map(t => {
    if (t.id !== editingId) return t;
    return {
      ...t,
      title,
      amount,
      category: document.getElementById("editCategory").value,
      type:     document.getElementById("editType").value,
    };
  });

  saveTransactions();
  renderTransactions();
  updateSummary();
  closeEditModal();
  showToast("Transaction updated.", "success");
}

// FILTER BUTTONS
document.querySelectorAll(".filter-btn").forEach(btn => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".filter-btn").forEach(b => b.classList.remove("active"));
    btn.classList.add("active");
    activeFilter = btn.dataset.filter;
    renderTransactions();
  });
});

// SEARCH
if (searchInput) {
  let debounceTimer;
  searchInput.addEventListener("input", () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(renderTransactions, 200);
  });
}

// KEYBOARD SHORTCUT (Escape to close modal) 
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeEditModal();
});

// INIT 
setCurrentDate();
renderTransactions();
updateSummary();
