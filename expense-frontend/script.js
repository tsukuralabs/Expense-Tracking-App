import {
  signupUser,
  loginUser,
  addExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
} from "./api.js";

// ========================================
// 1. DOM ELEMENTS
// ========================================

// Authentication
const authSection = document.getElementById("authSection");

const signupSection = document.getElementById("signupSection");
const loginSection = document.getElementById("loginSection");

const signupForm = document.getElementById("signupForm");
const loginForm = document.getElementById("loginForm");

const usernameInput = document.getElementById("username");
const signupEmailInput = document.getElementById("signupEmail");
const signupPasswordInput = document.getElementById("signupPassword");

const loginEmailInput = document.getElementById("loginEmail");
const loginPasswordInput = document.getElementById("loginPassword");

const showLoginBtn = document.getElementById("showLoginBtn");
const showSignupBtn = document.getElementById("showSignupBtn");

// Dashboard
const expenseSection = document.getElementById("expenseSection");

const expenseForm = document.getElementById("expenseForm");
const amountInput = document.getElementById("expenseAmount");
const descriptionInput = document.getElementById("expenseDescription");
const categoryInput = document.getElementById("expenseCategory");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const expenseList = document.getElementById("expenseList");

const totalExpense = document.getElementById("totalExpense");
const expenseCount = document.getElementById("expenseCount");

// Modal
const expenseModalElement = document.getElementById("expenseModal");
const expenseModal = new bootstrap.Modal(expenseModalElement);
const modalTitle = document.getElementById("modalTitle");

// Dashboard controls
const openExpenseFormBtn = document.getElementById("openExpenseForm");

const prevDateBtn = document.getElementById("prevDate");
const nextDateBtn = document.getElementById("nextDate");
const todayBtn = document.getElementById("todayBtn");

const selectedDateNumber = document.getElementById("selectedDateNumber");
const selectedDateMonth = document.getElementById("selectedDateMonth");
const selectedDateDay = document.getElementById("selectedDateDay");

const periodTabs = document.querySelectorAll(".period-tab");

// Search
const searchBtn = document.getElementById("searchBtn");
const searchWrapper = document.getElementById("searchWrapper");
const expenseSearch = document.getElementById("expenseSearch");

// Sidebar
const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const logoutBtn = document.getElementById("logoutBtn");
const settingsBtn = document.getElementById("settingsBtn");

// ========================================
// 2. GLOBAL VARIABLES
// ========================================

let USER_ID = Number(localStorage.getItem("userId")) || null;
let editingExpenseId = null;
let expenses = [];
let currentPeriod = "daily";
let selectedDate = new Date();
let isSubmitting = false;

// ========================================
// 3. INITIALIZATION
// ========================================

document.addEventListener("DOMContentLoaded", initializeApp);

async function initializeApp() {
  updateDateDisplay();
  if (USER_ID) {
    showExpenseTracker();
    await loadExpenses();
  } else {
    showAuthSection();
    showSignupForm();
  }
}

// ========================================
// 4. AUTHENTICATION UI
// ========================================

// Show authentication section

function showAuthSection() {
  authSection.classList.remove("d-none");
  expenseSection.classList.add("d-none");
}

// Show signup form

function showSignupForm() {
  signupSection.classList.remove("d-none");

  loginSection.classList.add("d-none");
}

// Show login form

function showLoginForm() {
  loginSection.classList.remove("d-none");

  signupSection.classList.add("d-none");
}

// Show dashboard

function showExpenseTracker() {
  authSection.classList.add("d-none");

  expenseSection.classList.remove("d-none");
}

// Signup/Login toggle

showLoginBtn.addEventListener("click", () => {
  showLoginForm();
});

showSignupBtn.addEventListener("click", () => {
  showSignupForm();
});

// ========================================
// 5. SIGNUP
// ========================================

signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (isSubmitting) return;

  const userData = {
    username: usernameInput.value.trim(),

    email: signupEmailInput.value.trim(),

    password: signupPasswordInput.value,
  };

  try {
    isSubmitting = true;

    const signupButton = signupForm.querySelector('button[type="submit"]');

    signupButton.disabled = true;

    signupButton.textContent = "Creating account...";

    const data = await signupUser(userData);

    if (data.success && data.user) {
      USER_ID = data.user.id;

      localStorage.setItem("userId", USER_ID);

      signupForm.reset();

      showExpenseTracker();

      await loadExpenses();

      alert("Signup successful!");
    } else {
      alert(data.message || "Signup failed.");
    }
  } catch (error) {
    console.error("Signup Error:", error);

    alert(error.response?.data?.message || "Signup failed. Please try again.");
  } finally {
    isSubmitting = false;

    const signupButton = signupForm.querySelector('button[type="submit"]');

    signupButton.disabled = false;

    signupButton.textContent = "Signup";
  }
});

// ========================================
// 6. LOGIN
// ========================================

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (isSubmitting) return;

  const loginData = {
    email: loginEmailInput.value.trim(),

    password: loginPasswordInput.value,
  };

  try {
    isSubmitting = true;

    const loginButton = loginForm.querySelector('button[type="submit"]');

    loginButton.disabled = true;

    loginButton.textContent = "Logging in...";

    const data = await loginUser(loginData);

    if (data.success && data.user) {
      USER_ID = data.user.id;

      localStorage.setItem("userId", USER_ID);

      loginForm.reset();

      showExpenseTracker();

      await loadExpenses();

      alert("Login successful!");
    } else {
      alert(data.message || "Login failed.");
    }
  } catch (error) {
    console.error("Login Error:", error);

    alert(error.response?.data?.message || "Invalid email or password.");
  } finally {
    isSubmitting = false;

    const loginButton = loginForm.querySelector('button[type="submit"]');

    loginButton.disabled = false;

    loginButton.textContent = "Login";
  }
});

// ========================================
// 7. LOAD EXPENSES
// ========================================

async function loadExpenses() {
  try {
    const data = await getExpenses(USER_ID);

    expenses = data.expenses || [];

    renderExpenses();
  } catch (error) {
    console.error("Failed to fetch expenses:", error);

    expenseList.innerHTML = `
      <li class="empty-state">
        Unable to load expenses. Please try again.
      </li>
    `;
  }
}

// ========================================
// 8. DATE HELPERS
// ========================================

function getExpenseDate(expense) {
  const dateValue = expense.date || expense.createdAt || expense.created_at;

  if (!dateValue) return null;

  const date = new Date(dateValue);

  return Number.isNaN(date.getTime()) ? null : date;
}

function isSameDay(date1, date2) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

// ========================================
// 9. FILTER EXPENSES
// ========================================

function getFilteredExpenses() {
  return expenses.filter((expense) => {
    const expenseDate = getExpenseDate(expense);

    // If the backend does not provide a date,
    // keep the expense visible in every period.

    if (!expenseDate) return true;

    // Daily

    if (currentPeriod === "daily") {
      return isSameDay(expenseDate, selectedDate);
    }

    // Monthly

    if (currentPeriod === "monthly") {
      return (
        expenseDate.getMonth() === selectedDate.getMonth() &&
        expenseDate.getFullYear() === selectedDate.getFullYear()
      );
    }

    // Yearly

    if (currentPeriod === "yearly") {
      return expenseDate.getFullYear() === selectedDate.getFullYear();
    }

    return true;
  });
}

// ========================================
// 10. DATE DISPLAY
// ========================================

function updateDateDisplay() {
  selectedDateNumber.textContent = String(selectedDate.getDate()).padStart(
    2,
    "0",
  );

  if (currentPeriod === "daily") {
    selectedDateMonth.textContent = selectedDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    selectedDateDay.textContent = selectedDate.toLocaleDateString("en-IN", {
      weekday: "long",
    });
  }

  if (currentPeriod === "monthly") {
    selectedDateMonth.textContent = selectedDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    selectedDateDay.textContent = "Monthly Overview";
  }

  if (currentPeriod === "yearly") {
    selectedDateMonth.textContent = selectedDate.getFullYear();

    selectedDateDay.textContent = "Yearly Overview";
  }
}

// ========================================
// 11. DATE NAVIGATION
// ========================================

prevDateBtn.addEventListener("click", () => {
  changeDate(-1);
});

nextDateBtn.addEventListener("click", () => {
  changeDate(1);
});

function changeDate(direction) {
  if (currentPeriod === "daily") {
    selectedDate.setDate(selectedDate.getDate() + direction);
  } else if (currentPeriod === "monthly") {
    selectedDate.setMonth(selectedDate.getMonth() + direction);
  } else {
    selectedDate.setFullYear(selectedDate.getFullYear() + direction);
  }

  updateDateDisplay();

  renderExpenses();
}

// Today button

todayBtn.addEventListener("click", () => {
  selectedDate = new Date();

  updateDateDisplay();

  renderExpenses();
});

// ========================================
// 12. DAILY / MONTHLY / YEARLY TABS
// ========================================

periodTabs.forEach((tab) => {
  tab.addEventListener("click", () => {
    periodTabs.forEach((item) => {
      item.classList.remove("active");
    });

    tab.classList.add("active");

    currentPeriod = tab.dataset.period;

    updateDateDisplay();

    renderExpenses();
  });
});

// ========================================
// 13. CATEGORY ICONS
// ========================================

function getCategoryDetails(category) {
  const categories = {
    fuel: {
      icon: "bi-fuel-pump",
      className: "category-fuel",
      name: "Fuel",
    },

    food: {
      icon: "bi-cup-hot",
      className: "category-food",
      name: "Food",
    },

    movie: {
      icon: "bi-film",
      className: "category-movie",
      name: "Movie",
    },

    electricity: {
      icon: "bi-lightning-charge",
      className: "category-electricity",
      name: "Electricity",
    },

    other: {
      icon: "bi-three-dots",
      className: "category-other",
      name: "Other",
    },
  };

  return categories[String(category).toLowerCase()] || categories.other;
}

// ========================================
// 14. FORMAT CURRENCY
// ========================================

function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",

    currency: "INR",

    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

// ========================================
// 15. RENDER EXPENSES
// ========================================

function renderExpenses() {
  const searchValue = expenseSearch.value.toLowerCase().trim();

  let filteredExpenses = getFilteredExpenses();

  // Apply search filter

  if (searchValue) {
    filteredExpenses = filteredExpenses.filter((expense) => {
      return (
        String(expense.description).toLowerCase().includes(searchValue) ||
        String(expense.category).toLowerCase().includes(searchValue)
      );
    });
  }

  expenseList.innerHTML = "";

  let total = 0;

  filteredExpenses.forEach((expense) => {
    total += Number(expense.amount) || 0;

    renderExpenseItem(expense);
  });

  // Update summary

  totalExpense.textContent = formatCurrency(total);

  expenseCount.textContent = `${filteredExpenses.length} Transactions`;

  // Empty state

  if (filteredExpenses.length === 0) {
    expenseList.innerHTML = `

      <li class="empty-state">

        <i class="bi bi-receipt fs-2 d-block mb-2"></i>

        <strong>
          ${searchValue ? "No matching expenses found" : "No expenses found"}
        </strong>

        <p class="mb-0 mt-2">
          ${
            searchValue
              ? "Try searching with another keyword."
              : "Add your first expense to get started."
          }
        </p>

      </li>

    `;
  }
}

// ========================================
// 16. RENDER SINGLE EXPENSE
// ========================================

function renderExpenseItem(expense) {
  const details = getCategoryDetails(expense.category);

  const li = document.createElement("li");

  li.className = "expense-item";

  // LEFT SIDE

  const info = document.createElement("div");

  info.className = "expense-info";

  // Category icon

  const icon = document.createElement("div");

  icon.className = `category-icon ${details.className}`;

  icon.innerHTML = `<i class="bi ${details.icon}"></i>`;

  // Description

  const descriptionContainer = document.createElement("div");

  const description = document.createElement("div");

  description.className = "expense-description";

  description.textContent = expense.description;

  // Category

  const category = document.createElement("div");

  category.className = "expense-category";

  category.textContent = details.name;

  descriptionContainer.appendChild(description);

  descriptionContainer.appendChild(category);

  info.appendChild(icon);

  info.appendChild(descriptionContainer);

  // RIGHT SIDE

  const right = document.createElement("div");

  right.className = "expense-right";

  // Amount

  const amount = document.createElement("span");

  amount.className = "expense-amount";

  amount.textContent = formatCurrency(expense.amount);

  // ACTION BUTTONS

  const actions = document.createElement("div");

  actions.className = "expense-actions";

  // EDIT BUTTON

  const editBtn = document.createElement("button");

  editBtn.type = "button";

  editBtn.innerHTML = `<i class="bi bi-pencil-square"></i>`;

  editBtn.title = "Edit expense";

  editBtn.addEventListener("click", () => {
    editExpense(expense);
  });

  // DELETE BUTTON

  const deleteBtn = document.createElement("button");

  deleteBtn.type = "button";

  deleteBtn.className = "delete-btn";

  deleteBtn.innerHTML = `<i class="bi bi-trash"></i>`;

  deleteBtn.title = "Delete expense";

  deleteBtn.addEventListener("click", async () => {
    const confirmed = confirm("Are you sure you want to delete this expense?");

    if (!confirmed) return;

    try {
      await deleteExpense(expense.id, USER_ID);

      await loadExpenses();
    } catch (error) {
      console.error("Delete Error:", error);

      alert("Could not delete expense.");
    }
  });

  // Append buttons

  actions.appendChild(editBtn);

  actions.appendChild(deleteBtn);

  // Append right side

  right.appendChild(amount);

  right.appendChild(actions);

  // Append everything

  li.appendChild(info);

  li.appendChild(right);

  expenseList.appendChild(li);
}

// ========================================
// 17. OPEN ADD EXPENSE MODAL
// ========================================

openExpenseFormBtn.addEventListener("click", () => {
  resetForm();

  modalTitle.textContent = "Add Expense";

  expenseModal.show();
});

// ========================================
// 18. EDIT EXPENSE
// ========================================

function editExpense(expense) {
  amountInput.value = expense.amount;

  descriptionInput.value = expense.description;

  categoryInput.value = expense.category;

  editingExpenseId = expense.id;

  submitBtn.textContent = "Update Expense";

  modalTitle.textContent = "Edit Expense";

  cancelBtn.classList.remove("d-none");

  expenseModal.show();
}

// ========================================
// 19. ADD / UPDATE EXPENSE
// ========================================

expenseForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  if (isSubmitting) return;

  const expenseData = {
    amount: amountInput.value,

    description: descriptionInput.value.trim(),

    category: categoryInput.value,

    userId: USER_ID,
  };

  const isEditing = editingExpenseId !== null;

  try {
    isSubmitting = true;

    submitBtn.disabled = true;

    submitBtn.textContent = isEditing ? "Updating..." : "Adding...";

    if (isEditing) {
      await updateExpense(editingExpenseId, expenseData, USER_ID);
    } else {
      await addExpense(expenseData);
    }

    resetForm();

    expenseModal.hide();

    await loadExpenses();
  } catch (error) {
    console.error("Error saving expense:", error);

    alert(error.response?.data?.message || "Could not save expense.");
  } finally {
    isSubmitting = false;

    submitBtn.disabled = false;

    submitBtn.textContent = editingExpenseId ? "Update Expense" : "Add Expense";
  }
});

// ========================================
// 20. RESET EXPENSE FORM
// ========================================

cancelBtn.addEventListener("click", resetForm);

function resetForm() {
  editingExpenseId = null;

  expenseForm.reset();

  submitBtn.textContent = "Add Expense";

  submitBtn.disabled = false;

  cancelBtn.classList.add("d-none");

  modalTitle.textContent = "Add Expense";
}

// Reset form when modal is closed

expenseModalElement.addEventListener("hidden.bs.modal", () => {
  resetForm();
});

// ========================================
// 21. SEARCH EXPENSES
// ========================================

searchBtn.addEventListener("click", () => {
  searchWrapper.classList.toggle("d-none");

  if (!searchWrapper.classList.contains("d-none")) {
    expenseSearch.focus();
  } else {
    expenseSearch.value = "";

    renderExpenses();
  }
});

expenseSearch.addEventListener("input", () => {
  renderExpenses();
});

// ========================================
// 22. MOBILE SIDEBAR
// ========================================

menuBtn.addEventListener("click", () => {
  sidebar.classList.toggle("mobile-open");
});

document.addEventListener("click", (e) => {
  if (
    window.innerWidth <= 992 &&
    !sidebar.contains(e.target) &&
    !menuBtn.contains(e.target)
  ) {
    sidebar.classList.remove("mobile-open");
  }
});

// ========================================
// 23. LOGOUT
// ========================================
logoutBtn.addEventListener("click", (e) => {
  e.preventDefault();

  const confirmed = confirm("Are you sure you want to logout?");
  if (!confirmed) return;

  // Clear user session
  localStorage.removeItem("userId");
  USER_ID = null;
  expenses = [];
  editingExpenseId = null;

  // Reset forms
  signupForm.reset();
  loginForm.reset();

  resetForm();

  expenseSearch.value = "";
  searchWrapper.classList.add("d-none");
  sidebar.classList.remove("mobile-open");

  // Reset dashboard
  expenseList.innerHTML = "";
  totalExpense.textContent = formatCurrency(0);
  expenseCount.textContent = "0 Transactions";

  // Return to login screen
  showAuthSection();
  showLoginForm();
});

// ========================================
// 24. SETTINGS
// ========================================

settingsBtn.addEventListener("click", (e) => {
  e.preventDefault();

  alert("Settings functionality is not implemented yet.");
});
