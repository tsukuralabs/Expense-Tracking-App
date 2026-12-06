// Shared application state
export const state = {
  userId: Number(localStorage.getItem("userId")) || null,
  username: localStorage.getItem("username") || "",
  isPremium: localStorage.getItem("isPremium") === "true",
  editingExpenseId: null,
  editingIncomeId: null,
  expenses: [],
  incomes: [],
  currentPeriod: "daily",
  selectedDate: new Date(),
  isSubmitting: false,
};

function getIncomesStorageKey(userId = state.userId) {
  return userId ? `incomes_${userId}` : null;
}

export function loadIncomesFromStorage(userId = state.userId) {
  const key = getIncomesStorageKey(userId);
  if (!key) {
    state.incomes = [];
    return [];
  }

  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    state.incomes = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read incomes from storage:", error);
    state.incomes = [];
  }

  return state.incomes;
}

function saveIncomesToStorage() {
  const key = getIncomesStorageKey();
  if (!key) return;

  try {
    localStorage.setItem(key, JSON.stringify(state.incomes));
  } catch (error) {
    console.error("Failed to save incomes to storage:", error);
  }
}

// Load initial incomes for an already-logged-in session
if (state.userId) {
  loadIncomesFromStorage(state.userId);
}

export function addFrontendIncome({ amount, description, category, date }) {
  const numericAmount = Number(amount);
  const newIncome = {
    id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    amount: Number.isFinite(numericAmount) ? numericAmount : 0,
    description: String(description || "").trim(),
    category: String(category || "salary"),
    date: date || formatDateInputValue(new Date()),
    createdAt: new Date().toISOString(),
  };

  state.incomes = [newIncome, ...state.incomes];
  saveIncomesToStorage();
  return newIncome;
}

export function updateFrontendIncome(id, { amount, description, category, date }) {
  const numericAmount = Number(amount);
  let updated = null;

  state.incomes = state.incomes.map((income) => {
    if (String(income.id) !== String(id)) return income;
    updated = {
      ...income,
      amount: Number.isFinite(numericAmount) ? numericAmount : income.amount,
      description: String(description || "").trim(),
      category: String(category || income.category || "salary"),
      date: date || income.date || formatDateInputValue(new Date()),
      updatedAt: new Date().toISOString(),
    };
    return updated;
  });

  saveIncomesToStorage();
  return updated;
}

export function deleteFrontendIncome(id) {
  state.incomes = state.incomes.filter((income) => String(income.id) !== String(id));
  saveIncomesToStorage();
}

export function setUserSession({ id, username, isPremium } = {}) {
  if (id !== undefined) {
    state.userId = id ? Number(id) : null;
    if (state.userId) {
      localStorage.setItem("userId", state.userId);
      loadIncomesFromStorage(state.userId);
    } else {
      localStorage.removeItem("userId");
      state.incomes = [];
    }
  }

  if (username !== undefined) {
    state.username = String(username || "").trim();
    if (state.username) {
      localStorage.setItem("username", state.username);
    } else {
      localStorage.removeItem("username");
    }
  }

  if (isPremium !== undefined) {
    state.isPremium = Boolean(isPremium);
    localStorage.setItem("isPremium", String(state.isPremium));
  }
}

export function clearUserSession() {
  state.userId = null;
  state.username = "";
  state.isPremium = false;
  state.expenses = [];
  state.incomes = [];
  state.editingExpenseId = null;
  state.editingIncomeId = null;
  localStorage.removeItem("userId");
  localStorage.removeItem("username");
  localStorage.removeItem("isPremium");
}

// Authentication / Dashboard view switching
export function showAuthSection() {
  document.getElementById("authSection").classList.remove("d-none");
  document.getElementById("expenseSection").classList.add("d-none");
}

function switchAuthForm(activeSectionId) {
  const sections = [
    "signupSection",
    "loginSection",
    "forgotPasswordSection",
    "resetPasswordSection",
  ];
  for (const id of sections) {
    document.getElementById(id)?.classList.toggle("d-none", id !== activeSectionId);
  }
}

export function showSignupForm() {
  switchAuthForm("signupSection");
}

export function showLoginForm() {
  switchAuthForm("loginSection");
}

export function showForgotPasswordForm() {
  switchAuthForm("forgotPasswordSection");
}

export function showResetPasswordForm() {
  switchAuthForm("resetPasswordSection");
}

export function showExpenseTracker() {
  document.getElementById("authSection").classList.add("d-none");
  document.getElementById("expenseSection").classList.remove("d-none");
}

// Date helpers
export function formatDateInputValue(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateValue(dateValue) {
  if (!dateValue) return null;
  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime()) ? null : dateValue;
  }

  const trimmed = String(dateValue).trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getExpenseDate(item) {
  const dateValue = item?.date || item?.createdAt || item?.created_at;
  return parseDateValue(dateValue);
}

export function isSameDay(date1, date2) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

export function getWeekBounds(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay(); // 0 = Sunday, 1 = Monday, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export function matchesPeriod(itemDate, period, selectedDate) {
  if (period === "all") return true;

  // If an entry does not provide a date, keep it visible across periods.
  if (!itemDate) return true;

  if (period === "daily") {
    return isSameDay(itemDate, selectedDate);
  }

  if (period === "weekly") {
    const { start, end } = getWeekBounds(selectedDate);
    return itemDate >= start && itemDate <= end;
  }

  if (period === "monthly") {
    return (
      itemDate.getMonth() === selectedDate.getMonth() &&
      itemDate.getFullYear() === selectedDate.getFullYear()
    );
  }

  if (period === "yearly") {
    return itemDate.getFullYear() === selectedDate.getFullYear();
  }

  return true;
}

// Filter expenses by selected period and date
export function getFilteredExpenses(
  period = state.currentPeriod,
  selectedDate = state.selectedDate,
) {
  return state.expenses.filter((expense) =>
    matchesPeriod(getExpenseDate(expense), period, selectedDate),
  );
}

// Filter frontend incomes by selected period and date
export function getFilteredIncomes(
  period = state.currentPeriod,
  selectedDate = state.selectedDate,
) {
  return state.incomes.filter((income) =>
    matchesPeriod(getExpenseDate(income), period, selectedDate),
  );
}

// Combine expenses and incomes into a unified chronological ledger
export function getAllTransactions() {
  const expenseEntries = state.expenses.map((expense) => ({
    id: expense.id,
    type:
      String(expense.type || "").toLowerCase() === "income"
        ? "income"
        : "expense",
    amount: Number(expense.amount) || 0,
    description: expense.description || "",
    category: expense.category || "other",
    dateObj: getExpenseDate(expense),
    raw: expense,
    source: "backend",
  }));

  const incomeEntries = state.incomes.map((income) => ({
    id: income.id,
    type: "income",
    amount: Number(income.amount) || 0,
    description: income.description || "",
    category: income.category || "salary",
    dateObj: getExpenseDate(income),
    raw: income,
    source: "frontend",
  }));

  return [...incomeEntries, ...expenseEntries].sort((a, b) => {
    const timeA = a.dateObj ? a.dateObj.getTime() : 0;
    const timeB = b.dateObj ? b.dateObj.getTime() : 0;
    return timeB - timeA;
  });
}

export function getFilteredTransactions(
  period = "all",
  selectedDate = new Date(),
  typeFilter = "all",
) {
  return getAllTransactions().filter((tx) => {
    if (typeFilter !== "all" && tx.type !== typeFilter) {
      return false;
    }
    return matchesPeriod(tx.dateObj, period, selectedDate);
  });
}

export function formatDisplayDate(dateObj) {
  if (!dateObj) return "N/A";
  return dateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

// Format currency in INR
export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

// Extract the first alphabet character from a username for profile avatars
export function getProfileInitial(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) return "U";

  const firstAlphabet = trimmed.match(/[a-zA-Z]/);
  return (firstAlphabet ? firstAlphabet[0] : trimmed[0]).toUpperCase();
}
