import { getExpenses, deleteExpense } from "../../api.js";
import {
  state,
  setUserSession,
  formatCurrency,
  formatDateInputValue,
  formatDisplayDate,
  getWeekBounds,
  getFilteredExpenses,
  getFilteredIncomes,
  getFilteredTransactions,
} from "../../js/script.js";
import { downloadTransactionsCSV } from "./Download.js";
import { editExpense } from "./ExpenseModal.js";
import { updateUserHeader } from "./Header.js";

export function ExpenseList() {
  return `
        <!-- EXPENSE SECTION HEADER -->
        <div class="expense-heading">

            <div>
                <h5>Expenses</h5>
                <p>Manage your daily spending</p>
            </div>

            <div class="d-flex align-items-center gap-2 flex-wrap">
                <span id="expenseCount" class="expense-count">
                    0 Transactions
                </span>

                <button
                    type="button"
                    id="downloadExpensesBtn"
                    class="btn btn-success btn-sm premium-download-btn${state.isPremium ? "" : " d-none"}"
                    title="Download expenses & income report"
                >
                    <i class="bi bi-download"></i>
                    <span>Download</span>
                </button>
            </div>

        </div>


        <!-- SEARCH -->
        <div class="search-wrapper d-none" id="searchWrapper">

            <i class="bi bi-search"></i>

            <input
                type="text"
                id="expenseSearch"
                placeholder="Search expenses..."
            />

        </div>


        <!-- EXPENSE LIST -->
        <ul id="expenseList" class="expense-list">
            <!-- Dynamically rendered -->
        </ul>
    `;
}

export async function loadExpenses() {
  const expenseList = document.getElementById("expenseList");

  try {
    const data = await getExpenses(state.userId);
    console.log('data with state.userId', data);
    console.log('state logged in', state);
    state.expenses = data.expenses || [];
    const embeddedUser = state.expenses[0]?.User;
    if (embeddedUser) {
      setUserSession({
        username: embeddedUser.username ?? state.username,
        isPremium:
          embeddedUser.isPremium !== undefined
            ? embeddedUser.isPremium
            : state.isPremium,
      });
      updateUserHeader();
    }
    renderExpenses();
    window.dispatchEvent(new CustomEvent("expensesUpdated"));
  } catch (error) {
    console.error("Failed to fetch expenses:", error);

    expenseList.innerHTML = `
      <li class="empty-state">
        Unable to load expenses. Please try again.
      </li>
    `;
  }
}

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

function renderExpenseItem(expense, expenseList) {
  const details = getCategoryDetails(expense.category);

  const li = document.createElement("li");
  li.className = "expense-item";

  // LEFT SIDE
  const info = document.createElement("div");
  info.className = "expense-info";

  const icon = document.createElement("div");
  icon.className = `category-icon ${details.className}`;
  icon.innerHTML = `<i class="bi ${details.icon}"></i>`;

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
      await deleteExpense(expense.id, state.userId);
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

export function renderExpenses() {
  const expenseSearch = document.getElementById("expenseSearch");
  const expenseList = document.getElementById("expenseList");
  const totalExpense = document.getElementById("totalExpense");
  const expenseCount = document.getElementById("expenseCount");

  const searchValue = expenseSearch.value.toLowerCase().trim();
  let filteredExpenses = getFilteredExpenses();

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
    renderExpenseItem(expense, expenseList);
  });

  // Update summary
  totalExpense.textContent = formatCurrency(total);
  expenseCount.textContent = `${filteredExpenses.length} Transactions`;

  const totalIncomeEl = document.getElementById("totalIncome");
  const incomeCardSubtitleEl = document.getElementById("incomeCardSubtitle");
  if (totalIncomeEl && incomeCardSubtitleEl) {
    if (state.isPremium) {
      const filteredIncomes = getFilteredIncomes();
      const incomeTotal = filteredIncomes.reduce(
        (sum, inc) => sum + (Number(inc.amount) || 0),
        0,
      );
      totalIncomeEl.textContent = formatCurrency(incomeTotal);
      incomeCardSubtitleEl.textContent = "Selected period";
    } else {
      totalIncomeEl.textContent = "Not configured";
      incomeCardSubtitleEl.textContent = "Income tracking not connected";
    }
  }

  // Empty state
  if (filteredExpenses.length === 0) {
    expenseList.innerHTML = `

      <li class="empty-state">

        <i class="bi bi-receipt fs-2 d-block mb-2"></i>

        <strong>
          ${searchValue ? "No matching expenses found" : "No expenses found"}
        </strong>

        <p class="mb-0 mt-2">
          ${searchValue
        ? "Try searching with another keyword."
        : "Add your first expense to get started."
      }
        </p>

      </li>

    `;
  }
}

export function initExpenseList() {
  const expenseSearch = document.getElementById("expenseSearch");
  const downloadExpensesBtn = document.getElementById("downloadExpensesBtn");

  expenseSearch.addEventListener("input", () => {
    renderExpenses();
  });

  if (downloadExpensesBtn) {
    downloadExpensesBtn.addEventListener("click", () => {
      if (!state.isPremium) return;

      const period = state.currentPeriod;
      const date = state.selectedDate;
      let periodLabel = formatDisplayDate(date);
      let periodSlug = `${period}-${formatDateInputValue(date)}`;

      if (period === "weekly") {
        const { start, end } = getWeekBounds(date);
        periodLabel = `${formatDisplayDate(start)} - ${formatDisplayDate(end)}`;
        periodSlug = `weekly-${formatDateInputValue(start)}_to_${formatDateInputValue(end)}`;
      } else if (period === "monthly") {
        periodLabel = date.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        });
        periodSlug = `monthly-${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
      } else if (period === "yearly") {
        periodLabel = String(date.getFullYear());
        periodSlug = `yearly-${date.getFullYear()}`;
      }

      const transactions = getFilteredTransactions(period, date, "all");
      downloadTransactionsCSV({
        transactions,
        periodLabel,
        filename: `expense-income-report-${periodSlug}.csv`,
      });
    });
  }

  window.addEventListener("incomeUpdated", () => {
    renderExpenses();
  });
}
