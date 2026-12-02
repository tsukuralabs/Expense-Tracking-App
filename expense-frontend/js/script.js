// Shared application state
export const state = {
  userId: Number(localStorage.getItem("userId")) || null,
  editingExpenseId: null,
  expenses: [],
  currentPeriod: "daily",
  selectedDate: new Date(),
  isSubmitting: false,
};

// Authentication / Dashboard view switching
export function showAuthSection() {
  document.getElementById("authSection").classList.remove("d-none");
  document.getElementById("expenseSection").classList.add("d-none");
}

export function showSignupForm() {
  document.getElementById("signupSection").classList.remove("d-none");
  document.getElementById("loginSection").classList.add("d-none");
}

export function showLoginForm() {
  document.getElementById("loginSection").classList.remove("d-none");
  document.getElementById("signupSection").classList.add("d-none");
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
