import {
  signupUser,
  addExpense,
  getExpenses,
  updateExpense,
  deleteExpense,
} from "./api.js";

// --------------------------------
// DOM ELEMENTS
// --------------------------------
const signupForm = document.getElementById("signupForm");
const signupSection = document.getElementById("signupSection");
const expenseSection = document.getElementById("expenseSection");

const usernameInput = document.getElementById("username");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");

const expenseForm = document.getElementById("expenseForm");
const amountInput = document.getElementById("expenseAmount");
const descriptionInput = document.getElementById("expenseDescription");
const categoryInput = document.getElementById("expenseCategory");

const submitBtn = document.getElementById("submitBtn");
const cancelBtn = document.getElementById("cancelBtn");
const expenseList = document.getElementById("expenseList");

const totalExpense = document.getElementById("totalExpense");
const expenseCount = document.getElementById("expenseCount");

const expenseModalElement = document.getElementById("expenseModal");
const expenseModal = new bootstrap.Modal(expenseModalElement);

const modalTitle = document.getElementById("modalTitle");

const openExpenseFormBtn = document.getElementById("openExpenseForm");
const prevDateBtn = document.getElementById("prevDate");
const nextDateBtn = document.getElementById("nextDate");
const todayBtn = document.getElementById("todayBtn");

const selectedDateNumber = document.getElementById("selectedDateNumber");
const selectedDateMonth = document.getElementById("selectedDateMonth");
const selectedDateDay = document.getElementById("selectedDateDay");

const periodTabs = document.querySelectorAll(".period-tab");

const searchBtn = document.getElementById("searchBtn");
const searchWrapper = document.getElementById("searchWrapper");
const expenseSearch = document.getElementById("expenseSearch");

const menuBtn = document.getElementById("menuBtn");
const sidebar = document.getElementById("sidebar");
const logoutBtn = document.getElementById("logoutBtn");

// --------------------------------
// GLOBAL VARIABLES
// --------------------------------
let USER_ID = Number(localStorage.getItem("userId")) || null;
let editingExpenseId = null;
let expenses = [];
let currentPeriod = "daily";
let selectedDate = new Date();

// --------------------------------
// INITIALIZATION
// --------------------------------
window.addEventListener("DOMContentLoaded", () => {
  if (USER_ID) {
    showExpenseTracker();
    loadExpenses();
  } else {
    signupSection.classList.remove("d-none");
    expenseSection.classList.add("d-none");
  }
  updateDateDisplay();
});

// --------------------------------
// SIGNUP
// --------------------------------
signupForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const userData = {
    username: usernameInput.value.trim(),
    email: emailInput.value.trim(),
    password: passwordInput.value,
  };

  try {
    const data = await signupUser(userData);

    if (data.success && data.user) {
      USER_ID = data.user.id;
      localStorage.setItem("userId", USER_ID);
      signupForm.reset();
      showExpenseTracker();
      await loadExpenses();
      alert("Signup successful!");
    }
  } catch (error) {
    console.error("Signup Error:", error);
    alert(
      error.response?.data?.message ||
      "Signup failed. Please try again."
    );
  }
});

// --------------------------------
// SHOW DASHBOARD
// --------------------------------
function showExpenseTracker() {
  signupSection.classList.add("d-none");
  expenseSection.classList.remove("d-none");
}

// --------------------------------
// LOAD EXPENSES
// --------------------------------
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

// --------------------------------
// DATE HELPERS
// --------------------------------
function getExpenseDate(expense) {
  const dateValue =
    expense.date ||
    expense.createdAt ||
    expense.created_at;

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

function getFilteredExpenses() {
  return expenses.filter((expense) => {
    const expenseDate = getExpenseDate(expense);
    // If the backend does not provide a date,
    // keep the expense visible in every period.
    if (!expenseDate) return true;
    if (currentPeriod === "daily") {
      return isSameDay(expenseDate, selectedDate);
    }
    if (currentPeriod === "monthly") {
      return (
        expenseDate.getMonth() === selectedDate.getMonth() &&
        expenseDate.getFullYear() === selectedDate.getFullYear()
      );
    }
    if (currentPeriod === "yearly") {
      return (
        expenseDate.getFullYear() === selectedDate.getFullYear()
      );
    }
    return true;
  });
}

// --------------------------------
// DATE DISPLAY
// --------------------------------
function updateDateDisplay() {
  selectedDateNumber.textContent =
    String(selectedDate.getDate()).padStart(2, "0");
  if (currentPeriod === "daily") {
    selectedDateMonth.textContent =
      selectedDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });
    selectedDateDay.textContent =
      selectedDate.toLocaleDateString("en-IN", {
        weekday: "long",
      });
  }

  if (currentPeriod === "monthly") {
    selectedDateMonth.textContent =
      selectedDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });
    selectedDateDay.textContent = "Monthly Overview";
  }

  if (currentPeriod === "yearly") {
    selectedDateMonth.textContent =
      selectedDate.getFullYear();
    selectedDateDay.textContent = "Yearly Overview";
  }
}


// --------------------------------
// DATE NAVIGATION
// --------------------------------
prevDateBtn.addEventListener("click", () => {
  changeDate(-1);
});

nextDateBtn.addEventListener("click", () => {
  changeDate(1);
});

function changeDate(direction) {
  if (currentPeriod === "daily") {
    selectedDate.setDate(
      selectedDate.getDate() + direction
    );
  } else if (currentPeriod === "monthly") {
    selectedDate.setMonth(
      selectedDate.getMonth() + direction
    );
  } else {
    selectedDate.setFullYear(
      selectedDate.getFullYear() + direction
    );
  }
  updateDateDisplay();
  renderExpenses();
}

todayBtn.addEventListener("click", () => {
  selectedDate = new Date();
  updateDateDisplay();
  renderExpenses();
});

// --------------------------------
// PERIOD FILTER
// --------------------------------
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

// --------------------------------
// CATEGORY ICONS
// --------------------------------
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
  return categories[String(category).toLowerCase()] ||
    categories.other;
}

// --------------------------------
// RENDER EXPENSES
// --------------------------------
function renderExpenses() {
  const filteredExpenses = getFilteredExpenses();
  expenseList.innerHTML = "";

  let total = 0;

  filteredExpenses.forEach((expense) => {
    total += Number(expense.amount) || 0;
    renderExpenseItem(expense);
  });
  totalExpense.textContent = formatCurrency(total);
  expenseCount.textContent =
    `${filteredExpenses.length} Transactions`;
  if (filteredExpenses.length === 0) {
    expenseList.innerHTML = `
      <li class="empty-state">
        <i class="bi bi-receipt fs-2 d-block mb-2"></i>
        <strong>No expenses found</strong>
        <p class="mb-0 mt-2">
          Add your first expense to get started.
        </p>
      </li>
    `;
  }
}

// --------------------------------
// RENDER SINGLE EXPENSE
// --------------------------------
function renderExpenseItem(expense) {
  const details = getCategoryDetails(expense.category);
  const li = document.createElement("li");
  li.className = "expense-item";

  // LEFT SIDE
  const info = document.createElement("div");
  info.className = "expense-info";

  const icon = document.createElement("div");
  icon.className =
    `category-icon ${details.className}`;

  icon.innerHTML =
    `<i class="bi ${details.icon}"></i>`;

  const descriptionContainer = document.createElement("div");

  const description = document.createElement("div");
  description.className = "expense-description";
  description.textContent = expense.description;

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
  const amount = document.createElement("span");
  amount.className = "expense-amount";
  amount.textContent = formatCurrency(expense.amount);


  // ACTION BUTTONS
  const actions = document.createElement("div");
  actions.className = "expense-actions";

  // EDIT
  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.innerHTML = `<i class="bi bi-pencil-square"></i>`;
  editBtn.title = "Edit expense";
  editBtn.addEventListener("click", () => {
    editExpense(expense);
  });


  // DELETE
  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.innerHTML = `<i class="bi bi-trash"></i>`;
  deleteBtn.title = "Delete expense";

  deleteBtn.addEventListener("click", async () => {
    const confirmed = confirm(
      "Are you sure you want to delete this expense?"
    );
    if (!confirmed) return;
    try {
      await deleteExpense(expense.id, USER_ID);
      await loadExpenses();
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Could not delete expense.");
    }

  });
  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);

  right.appendChild(amount);
  right.appendChild(actions);

  li.appendChild(info);
  li.appendChild(right);
  expenseList.appendChild(li);
}

// --------------------------------
// FORMAT CURRENCY
// --------------------------------
function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

// --------------------------------
// OPEN ADD EXPENSE MODAL
// --------------------------------
openExpenseFormBtn.addEventListener("click", () => {
  resetForm();
  modalTitle.textContent = "Add Expense";
  expenseModal.show();
});

// --------------------------------
// EDIT EXPENSE
// --------------------------------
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

// --------------------------------
// ADD / UPDATE EXPENSE
// --------------------------------
expenseForm.addEventListener("submit", async (e) => {

  e.preventDefault();

  const expenseData = {
    amount: amountInput.value,
    description: descriptionInput.value.trim(),
    category: categoryInput.value,
    userId: USER_ID,
  };

  try {
    submitBtn.disabled = true;
    submitBtn.textContent = editingExpenseId
      ? "Updating..."
      : "Adding...";
    if (editingExpenseId) {
      await updateExpense(
        editingExpenseId,
        expenseData,
        USER_ID
      );
    } else {
      await addExpense(expenseData);
    }

    resetForm();
    expenseModal.hide();
    await loadExpenses();

  } catch (error) {
    console.error("Error saving expense:", error);
    alert(
      error.response?.data?.message ||
      "Could not save expense."
    );
  } finally {
    submitBtn.disabled = false;
    submitBtn.textContent = editingExpenseId
      ? "Update Expense"
      : "Add Expense";
  }
});

// --------------------------------
// CANCEL / RESET FORM
// --------------------------------
cancelBtn.addEventListener("click", resetForm);

function resetForm() {
  editingExpenseId = null;
  expenseForm.reset();
  submitBtn.textContent = "Add Expense";
  submitBtn.disabled = false;
  cancelBtn.classList.add("d-none");
  modalTitle.textContent = "Add Expense";
}

// --------------------------------
// SEARCH EXPENSES
// --------------------------------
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

  const searchValue = expenseSearch.value.toLowerCase().trim();
  const filteredExpenses = getFilteredExpenses().filter((expense) => {
    return (
      String(expense.description).toLowerCase().includes(searchValue) ||
      String(expense.category).toLowerCase().includes(searchValue)
    );
  });

  expenseList.innerHTML = "";

  filteredExpenses.forEach(renderExpenseItem);

  const total = filteredExpenses.reduce((sum, expense) => {
    return sum + (Number(expense.amount) || 0);
  }, 0);

  totalExpense.textContent = formatCurrency(total);

  expenseCount.textContent =
    `${filteredExpenses.length} Transactions`;

  if (filteredExpenses.length === 0) {
    expenseList.innerHTML = `
      <li class="empty-state">
        No matching expenses found.
      </li>
    `;
  }

});

// --------------------------------
// MOBILE SIDEBAR
// --------------------------------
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

// --------------------------------
// LOGOUT
// --------------------------------
logoutBtn.addEventListener("click", (e) => {
  e.preventDefault();

  const confirmed = confirm("Are you sure you want to logout?");
  if (!confirmed) return;
  localStorage.removeItem("userId");
  
  USER_ID = null;
  expenses = [];

  expenseSection.classList.add("d-none");
  signupSection.classList.remove("d-none");
  signupForm.reset();
});

// --------------------------------
// SETTINGS PLACEHOLDER
// --------------------------------
document.getElementById("settingsBtn").addEventListener("click", (e) => {
  e.preventDefault();
  alert("Settings functionality is not implemented yet.");
});
