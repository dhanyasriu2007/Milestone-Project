const STORAGE_KEY = "moneymate-transactions";

const form = document.querySelector("#transactionForm");
const descriptionInput = document.querySelector("#description");
const amountInput = document.querySelector("#amount");
const typeInput = document.querySelector("#type");
const categoryInput = document.querySelector("#category");
const dateInput = document.querySelector("#date");
const formError = document.querySelector("#formError");
const transactionList = document.querySelector("#transactionList");
const emptyState = document.querySelector("#emptyState");
const filterType = document.querySelector("#filterType");
const totalIncomeElement = document.querySelector("#totalIncome");
const totalExpensesElement = document.querySelector("#totalExpenses");
const balanceElement = document.querySelector("#balance");
const transactionCountElement = document.querySelector("#transactionCount");
const clearAllButton = document.querySelector("#clearAll");
const confirmDialog = document.querySelector("#confirmDialog");
const themeToggle = document.querySelector("#themeToggle");

let transactions = loadTransactions();

dateInput.value = new Date().toISOString().slice(0, 10);

function loadTransactions() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    return Array.isArray(saved) ? saved : [];
  } catch (error) {
    console.error("Could not read saved transactions:", error);
    return [];
  }
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(amount);
}

function formatDate(dateString) {
  return new Date(`${dateString}T00:00:00`).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric"
  });
}

function updateSummary() {
  const income = transactions
    .filter((item) => item.type === "income")
    .reduce((total, item) => total + item.amount, 0);
  const expenses = transactions
    .filter((item) => item.type === "expense")
    .reduce((total, item) => total + item.amount, 0);

  totalIncomeElement.textContent = formatCurrency(income);
  totalExpensesElement.textContent = formatCurrency(expenses);
  balanceElement.textContent = formatCurrency(income - expenses);
  balanceElement.style.color = income - expenses < 0 ? "var(--red)" : "";
}

function renderTransactions() {
  const selectedFilter = filterType.value;
  const visibleTransactions = transactions
    .filter((item) => selectedFilter === "all" || item.type === selectedFilter)
    .sort((a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt);

  transactionList.replaceChildren();
  emptyState.hidden = visibleTransactions.length > 0;
  transactionCountElement.textContent = `${transactions.length} ${transactions.length === 1 ? "entry" : "entries"}`;

  visibleTransactions.forEach((item) => {
    const listItem = document.createElement("li");
    listItem.className = "transaction-item";

    const info = document.createElement("div");
    info.className = "transaction-info";

    const title = document.createElement("span");
    title.className = "transaction-title";
    title.textContent = item.description;

    const meta = document.createElement("div");
    meta.className = "transaction-meta";
    meta.textContent = `${item.category} · ${formatDate(item.date)}`;

    info.append(title, meta);

    const right = document.createElement("div");
    right.className = "transaction-right";

    const amount = document.createElement("span");
    amount.className = `amount ${item.type}`;
    amount.textContent = `${item.type === "income" ? "+" : "−"}${formatCurrency(item.amount)}`;

    const deleteButton = document.createElement("button");
    deleteButton.className = "delete-button";
    deleteButton.type = "button";
    deleteButton.textContent = "×";
    deleteButton.setAttribute("aria-label", `Delete ${item.description}`);
    deleteButton.addEventListener("click", () => deleteTransaction(item.id));

    right.append(amount, deleteButton);
    listItem.append(info, right);
    transactionList.append(listItem);
  });

  updateSummary();
}

function addTransaction(event) {
  event.preventDefault();
  const description = descriptionInput.value.trim();
  const amount = Number(amountInput.value);
  const category = categoryInput.value;
  const date = dateInput.value;

  if (!description || !category || !date || !Number.isFinite(amount) || amount <= 0) {
    formError.textContent = "Please complete every field and enter an amount greater than zero.";
    return;
  }

  const transaction = {
    id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`,
    description,
    amount,
    type: typeInput.value,
    category,
    date,
    createdAt: Date.now()
  };

  transactions.push(transaction);
  saveTransactions();
  form.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
  formError.textContent = "";
  renderTransactions();
  descriptionInput.focus();
}

function deleteTransaction(id) {
  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  renderTransactions();
}

form.addEventListener("submit", addTransaction);
filterType.addEventListener("change", renderTransactions);

clearAllButton.addEventListener("click", () => {
  if (transactions.length > 0) confirmDialog.showModal();
});

document.querySelector("#confirmClear").addEventListener("click", (event) => {
  event.preventDefault();
  transactions = [];
  saveTransactions();
  confirmDialog.close();
  renderTransactions();
});

themeToggle.addEventListener("click", () => {
  const isDark = document.body.classList.toggle("dark");
  themeToggle.textContent = isDark ? "☀️ Light mode" : "🌙 Dark mode";
  themeToggle.setAttribute("aria-pressed", String(isDark));
  localStorage.setItem("moneymate-theme", isDark ? "dark" : "light");
});

if (localStorage.getItem("moneymate-theme") === "dark") {
  document.body.classList.add("dark");
  themeToggle.textContent = "☀️ Light mode";
  themeToggle.setAttribute("aria-pressed", "true");
}

renderTransactions();
