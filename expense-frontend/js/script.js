// Shared application state
export const state = {
  userId: Number(localStorage.getItem("userId")) || null,
  username: localStorage.getItem("username") || "",
  isPremium: localStorage.getItem("isPremium") === "true",
  editingExpenseId: null,
  expenses: [],
  currentPeriod: "daily",
  selectedDate: new Date(),
  isSubmitting: false,
};

export function setUserSession({ id, username, isPremium } = {}) {
  if (id !== undefined) {
    state.userId = id ? Number(id) : null;
    if (state.userId) {
      localStorage.setItem("userId", state.userId);
    } else {
      localStorage.removeItem("userId");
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
  state.editingExpenseId = null;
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
export function getExpenseDate(expense) {
  const dateValue = expense.date || expense.createdAt || expense.created_at;
  if (!dateValue) return null;

  const date = new Date(dateValue);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function isSameDay(date1, date2) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

// Filter expenses by selected period and date
export function getFilteredExpenses() {
  return state.expenses.filter((expense) => {
    const expenseDate = getExpenseDate(expense);

    // If the backend does not provide a date,
    // keep the expense visible in every period.
    if (!expenseDate) return true;

    if (state.currentPeriod === "daily") {
      return isSameDay(expenseDate, state.selectedDate);
    }

    if (state.currentPeriod === "monthly") {
      return (
        expenseDate.getMonth() === state.selectedDate.getMonth() &&
        expenseDate.getFullYear() === state.selectedDate.getFullYear()
      );
    }

    if (state.currentPeriod === "yearly") {
      return expenseDate.getFullYear() === state.selectedDate.getFullYear();
    }

    return true;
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
