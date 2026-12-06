import { deleteExpense } from "../../api.js";
import {
  state,
  formatCurrency,
  formatDateInputValue,
  formatDisplayDate,
  getAllTransactions,
  getWeekBounds,
  getFilteredTransactions,
  deleteFrontendIncome,
  parseDateValue,
} from "../../js/script.js";
import { Download } from "./Download.js";
import { editExpense } from "./ExpenseModal.js";
import { openAddIncomeModal, openEditIncomeModal } from "./IncomeModal.js";
import { loadExpenses } from "./ExpenseList.js";

const reportState = {
  period: "all", // 'all' | 'daily' | 'weekly' | 'monthly'
  selectedDate: new Date(),
  typeFilter: "all", // 'all' | 'income' | 'expense'
  search: "",
};

function getNotesStorageKey(userId = state.userId) {
  return userId ? `report_notes_${userId}` : null;
}

function loadReportNotes() {
  const key = getNotesStorageKey();
  if (!key) return [];
  try {
    const raw = localStorage.getItem(key);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read report notes:", error);
    return [];
  }
}

function saveReportNotes(notes) {
  const key = getNotesStorageKey();
  if (!key) return;
  try {
    localStorage.setItem(key, JSON.stringify(notes));
  } catch (error) {
    console.error("Failed to save report notes:", error);
  }
}

function formatNumericAmount(amount) {
  return new Intl.NumberFormat("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

function formatCurrencyWithSpace(amount) {
  const numeric = Number(amount) || 0;
  const prefix = numeric < 0 ? "- ₹ " : "₹ ";
  return `${prefix}${formatNumericAmount(Math.abs(numeric))}`;
}

function formatStatementDate(dateObj) {
  if (!dateObj) return "N/A";
  const dd = String(dateObj.getDate()).padStart(2, "0");
  const mm = String(dateObj.getMonth() + 1).padStart(2, "0");
  const yyyy = dateObj.getFullYear();
  return `${dd}-${mm}-${yyyy}`;
}

function formatGeneratedTimestamp(date = new Date()) {
  const day = String(date.getDate()).padStart(2, "0");
  const month = date.toLocaleDateString("en-IN", { month: "long" });
  const year = date.getFullYear();
  const time = date.toLocaleTimeString("en-IN", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
  return `${day} ${month} ${year} , ${time.toUpperCase()}`;
}

/**
 * Render the Premium Reports section markup (Only for Premium Users).
 */
export function Reports() {
  return `
        <section id="reportsSection" class="reports-section d-none">

            <!-- REPORTS HEADER -->
            <div class="reports-heading">
                <div>
                    <h5>
                        <i class="bi bi-file-earmark-bar-graph-fill text-success me-2"></i>Expenses &amp; Income Report
                        <span class="reports-pro-pill">PRO</span>
                    </h5>
                    <p>View all expenses and incomes on a daily, weekly, and monthly basis</p>
                </div>

                <div class="reports-header-actions">
                    <button
                        type="button"
                        id="reportsAddIncomeBtn"
                        class="btn btn-outline-success btn-sm reports-action-btn"
                    >
                        <i class="bi bi-plus-circle"></i>
                        <span>Add Income</span>
                    </button>

                    <button
                        type="button"
                        id="reportsAddExpenseBtn"
                        class="btn btn-outline-secondary btn-sm reports-action-btn"
                    >
                        <i class="bi bi-plus-lg"></i>
                        <span>Add Expense</span>
                    </button>

                    ${Download()}
                </div>
            </div>

            <!-- PERIOD TABS (ALL / DAILY / WEEKLY / MONTHLY) -->
            <div class="period-tabs reports-period-tabs" id="reportsPeriodTabs">
                <button type="button" class="period-tab active" data-report-period="all">
                    All
                </button>
                <button type="button" class="period-tab" data-report-period="daily">
                    Daily
                </button>
                <button type="button" class="period-tab" data-report-period="weekly">
                    Weekly
                </button>
                <button type="button" class="period-tab" data-report-period="monthly">
                    Monthly
                </button>
            </div>

            <!-- PERIOD DATE NAVIGATION -->
            <div class="date-navigation reports-date-nav" id="reportsDateNav">
                <button type="button" id="reportsPrevDate" aria-label="Previous period" class="d-none">
                    <i class="bi bi-chevron-left"></i>
                </button>

                <div class="date-info">
                    <strong id="reportsDateBadge">ALL</strong>
                    <div>
                        <span id="reportsDateTitle">All Time</span>
                        <small id="reportsDateSubtitle">All recorded expenses and incomes</small>
                    </div>
                </div>

                <button type="button" id="reportsNextDate" aria-label="Next period" class="d-none">
                    <i class="bi bi-chevron-right"></i>
                </button>

                <button type="button" id="reportsTodayBtn" class="today-btn d-none">
                    Today
                </button>
            </div>

            <!-- SUMMARY CARDS (Bootstrap 5 Responsive Grid) -->
            <div class="row g-2 g-sm-3 mb-4 reports-summary-row">
                <div class="col-12 col-md-6 col-lg-4">
                    <div class="summary-card income-card h-100">
                        <div>
                            <span class="summary-label">Total Income</span>
                            <h3 id="reportsTotalIncome">₹0.00</h3>
                            <small id="reportsIncomeMeta">0 income entries</small>
                        </div>
                        <div class="summary-icon">
                            <i class="bi bi-arrow-down-left-circle"></i>
                        </div>
                    </div>
                </div>

                <div class="col-12 col-md-6 col-lg-4">
                    <div class="summary-card expense-card h-100">
                        <div>
                            <span class="summary-label">Total Expense</span>
                            <h3 id="reportsTotalExpense">₹0.00</h3>
                            <small id="reportsExpenseMeta">0 expense entries</small>
                        </div>
                        <div class="summary-icon">
                            <i class="bi bi-arrow-up-right-circle"></i>
                        </div>
                    </div>
                </div>

                <div class="col-12 col-md-12 col-lg-4">
                    <div class="summary-card balance-card h-100">
                        <div>
                            <span class="summary-label">Net Balance</span>
                            <h3 id="reportsNetBalance">₹0.00</h3>
                            <small id="reportsPeriodMeta">All Time</small>
                        </div>
                        <div class="summary-icon">
                            <i class="bi bi-wallet2"></i>
                        </div>
                    </div>
                </div>
            </div>

            <!-- TYPE FILTER & SEARCH BAR -->
            <div class="reports-toolbar">
                <div class="reports-type-pills" id="reportsTypePills">
                    <button type="button" class="type-pill active" data-type="all">
                        All
                    </button>
                    <button type="button" class="type-pill" data-type="income">
                        Incomes
                    </button>
                    <button type="button" class="type-pill" data-type="expense">
                        Expenses
                    </button>
                </div>

                <div class="reports-toolbar-right">
                    <div class="search-wrapper reports-search-wrapper">
                        <i class="bi bi-search"></i>
                        <input
                            type="text"
                            id="reportsSearchInput"
                            placeholder="Search expenses or incomes..."
                        />
                    </div>

                    <span id="reportsCount" class="expense-count">
                        0 Transactions
                    </span>
                </div>
            </div>

            <!-- STATEMENT REPORT SHEET -->
            <div class="reports-sheet">
                <div class="reports-sheet-header">
                    <div class="reports-sheet-meta">
                        <span id="reportsGeneratedAt" class="reports-generated-at"></span>
                    </div>
                    <h4 class="reports-sheet-brand">Day to Day Expenses</h4>
                    <div id="reportsSheetYear" class="reports-sheet-year">2026</div>
                    <div id="reportsSheetPeriod" class="reports-sheet-period">All Time</div>
                </div>

                <!-- TRANSACTIONS LEDGER TABLE -->
                <div class="reports-statement-block">
                    <div class="table-responsive">
                        <table class="reports-table reports-ledger-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Description</th>
                                    <th>Category</th>
                                    <th class="text-end">Income</th>
                                    <th class="text-end">Expense</th>
                                    <th class="text-end reports-actions-col">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="reportsTableBody">
                                <!-- Dynamically rendered -->
                            </tbody>
                            <tfoot id="reportsTableFoot" class="d-none">
                                <tr class="reports-total-row">
                                    <td colspan="3"></td>
                                    <td class="text-end fw-bold text-success" id="reportsFootIncome">₹ 0.00</td>
                                    <td class="text-end fw-bold text-danger" id="reportsFootExpense">₹ 0.00</td>
                                    <td></td>
                                </tr>
                                <tr class="reports-savings-row">
                                    <td colspan="5" class="text-end fw-bold" id="reportsFootNet">Savings = ₹ 0.00</td>
                                    <td></td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>

                    <div id="reportsEmptyState" class="empty-state reports-empty-state d-none">
                        <i class="bi bi-journal-text fs-2 d-block mb-2"></i>
                        <strong id="reportsEmptyTitle">No transactions found</strong>
                        <p class="mb-0 mt-2" id="reportsEmptySubtitle">
                            Add an expense or income to see it in your report.
                        </p>
                    </div>
                </div>

                <!-- YEARLY REPORT TABLE -->
                <div class="reports-subtable-block">
                    <h6 id="reportsYearlyHeading" class="reports-subtable-title">Yearly Report</h6>
                    <div class="table-responsive">
                        <table class="reports-table reports-yearly-table">
                            <thead>
                                <tr>
                                    <th>Month</th>
                                    <th class="text-end">Income</th>
                                    <th class="text-end">Expense</th>
                                    <th class="text-end">Savings</th>
                                </tr>
                            </thead>
                            <tbody id="reportsYearlyBody">
                                <!-- Dynamically rendered -->
                            </tbody>
                            <tfoot id="reportsYearlyFoot" class="d-none">
                                <tr class="reports-total-row">
                                    <td></td>
                                    <td class="text-end fw-bold text-success" id="reportsYearlyIncome">₹ 0.00</td>
                                    <td class="text-end fw-bold text-danger" id="reportsYearlyExpense">₹ 0.00</td>
                                    <td class="text-end fw-bold reports-savings-value" id="reportsYearlySavings">₹ 0.00</td>
                                </tr>
                            </tfoot>
                        </table>
                    </div>
                </div>

                <!-- NOTES REPORT TABLE -->
                <div class="reports-subtable-block">
                    <h6 id="reportsNotesHeading" class="reports-subtable-title">Notes Report 2026</h6>

                    <form id="reportsNoteForm" class="reports-note-form row g-2 mb-3">
                        <div class="col-12 col-sm-4 col-md-3">
                            <input
                                type="date"
                                id="reportsNoteDate"
                                class="form-control form-control-sm"
                                required
                            />
                        </div>
                        <div class="col-12 col-sm-8 col-md-7">
                            <input
                                type="text"
                                id="reportsNoteInput"
                                class="form-control form-control-sm"
                                placeholder="Add a financial note for this date..."
                                maxlength="200"
                                required
                            />
                        </div>
                        <div class="col-12 col-md-2">
                            <button type="submit" class="btn btn-success btn-sm w-100">
                                <i class="bi bi-plus-lg"></i> Add Note
                            </button>
                        </div>
                    </form>

                    <div class="table-responsive">
                        <table class="reports-table reports-notes-table">
                            <thead>
                                <tr>
                                    <th class="reports-notes-date-col">Date</th>
                                    <th>Notes</th>
                                    <th class="text-end reports-actions-col">Actions</th>
                                </tr>
                            </thead>
                            <tbody id="reportsNotesBody">
                                <!-- Dynamically rendered -->
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

        </section>
    `;
}

export function getReportsPeriodInfo() {
  const { period, selectedDate } = reportState;

  if (period === "all") {
    return {
      badge: "ALL",
      title: "All Time",
      subtitle: "All recorded expenses and incomes",
      label: "All Time",
      slug: "all",
      todayLabel: "Today",
      showNav: false,
    };
  }

  if (period === "daily") {
    return {
      badge: String(selectedDate.getDate()).padStart(2, "0"),
      title: selectedDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      }),
      subtitle: selectedDate.toLocaleDateString("en-IN", { weekday: "long" }),
      label: formatDisplayDate(selectedDate),
      slug: `daily-${formatDateInputValue(selectedDate)}`,
      todayLabel: "Today",
      showNav: true,
    };
  }

  if (period === "weekly") {
    const { start, end } = getWeekBounds(selectedDate);
    const startText = start.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    const endText = end.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    return {
      badge: "WK",
      title: `${startText} – ${endText}`,
      subtitle: "Weekly Overview (Mon – Sun)",
      label: `${startText} - ${endText}`,
      slug: `weekly-${formatDateInputValue(start)}_to_${formatDateInputValue(end)}`,
      todayLabel: "This Week",
      showNav: true,
    };
  }

  // monthly
  const monthYear = selectedDate.toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
  });
  const monthSlug = `${selectedDate.getFullYear()}-${String(
    selectedDate.getMonth() + 1,
  ).padStart(2, "0")}`;
  return {
    badge: selectedDate
      .toLocaleDateString("en-IN", { month: "short" })
      .toUpperCase(),
    title: monthYear,
    subtitle: "Monthly Overview",
    label: monthYear,
    slug: `monthly-${monthSlug}`,
    todayLabel: "This Month",
    showNav: true,
  };
}

function updateReportsDateDisplay() {
  const info = getReportsPeriodInfo();

  const badgeEl = document.getElementById("reportsDateBadge");
  const titleEl = document.getElementById("reportsDateTitle");
  const subtitleEl = document.getElementById("reportsDateSubtitle");
  const prevBtn = document.getElementById("reportsPrevDate");
  const nextBtn = document.getElementById("reportsNextDate");
  const todayBtn = document.getElementById("reportsTodayBtn");

  if (badgeEl) badgeEl.textContent = info.badge;
  if (titleEl) titleEl.textContent = info.title;
  if (subtitleEl) subtitleEl.textContent = info.subtitle;
  if (todayBtn) todayBtn.textContent = info.todayLabel;

  [prevBtn, nextBtn, todayBtn].forEach((btn) => {
    if (btn) btn.classList.toggle("d-none", !info.showNav);
  });
}

export function getVisibleReportTransactions() {
  const periodTransactions = getFilteredTransactions(
    reportState.period,
    reportState.selectedDate,
    reportState.typeFilter,
  );

  const query = reportState.search.trim().toLowerCase();
  if (!query) return periodTransactions;

  return periodTransactions.filter(
    (tx) =>
      String(tx.description).toLowerCase().includes(query) ||
      String(tx.category).toLowerCase().includes(query) ||
      String(tx.type).toLowerCase().includes(query),
  );
}

function createReportRow(tx) {
  const tr = document.createElement("tr");
  const isIncome = tx.type === "income";

  const dateCell = document.createElement("td");
  dateCell.className = "reports-date-cell";
  dateCell.textContent = formatStatementDate(tx.dateObj);

  const descCell = document.createElement("td");
  descCell.className = "reports-desc-cell";
  descCell.textContent = tx.description || "Untitled";

  const catCell = document.createElement("td");
  catCell.className = "reports-category-cell";
  catCell.textContent = tx.category || "Other";

  const incomeCell = document.createElement("td");
  incomeCell.className = "text-end reports-amount-cell";
  incomeCell.textContent = isIncome ? formatNumericAmount(tx.amount) : "";

  const expenseCell = document.createElement("td");
  expenseCell.className = "text-end reports-amount-cell";
  expenseCell.textContent = !isIncome ? formatNumericAmount(tx.amount) : "";

  const actionsCell = document.createElement("td");
  actionsCell.className = "text-end";

  const actionsWrap = document.createElement("div");
  actionsWrap.className = "expense-actions justify-content-end";

  const editBtn = document.createElement("button");
  editBtn.type = "button";
  editBtn.innerHTML = `<i class="bi bi-pencil-square"></i>`;
  editBtn.title = isIncome ? "Edit income" : "Edit expense";
  editBtn.addEventListener("click", () => {
    if (isIncome && tx.source === "frontend") {
      openEditIncomeModal(tx.raw);
    } else {
      editExpense(tx.raw);
    }
  });

  const deleteBtn = document.createElement("button");
  deleteBtn.type = "button";
  deleteBtn.className = "delete-btn";
  deleteBtn.innerHTML = `<i class="bi bi-trash"></i>`;
  deleteBtn.title = isIncome ? "Delete income" : "Delete expense";
  deleteBtn.addEventListener("click", async () => {
    const label = isIncome ? "income" : "expense";
    const confirmed = confirm(`Are you sure you want to delete this ${label}?`);
    if (!confirmed) return;

    if (isIncome && tx.source === "frontend") {
      deleteFrontendIncome(tx.id);
      window.dispatchEvent(new CustomEvent("incomeUpdated"));
      return;
    }

    try {
      await deleteExpense(tx.id, state.userId);
      await loadExpenses();
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Could not delete transaction.");
    }
  });

  actionsWrap.appendChild(editBtn);
  actionsWrap.appendChild(deleteBtn);
  actionsCell.appendChild(actionsWrap);

  tr.appendChild(dateCell);
  tr.appendChild(descCell);
  tr.appendChild(catCell);
  tr.appendChild(incomeCell);
  tr.appendChild(expenseCell);
  tr.appendChild(actionsCell);

  return tr;
}

function createDailySubtotalRow(dayIncome, dayExpense) {
  const tr = document.createElement("tr");
  tr.className = "reports-subtotal-row";

  const spacerCell = document.createElement("td");
  spacerCell.colSpan = 3;

  const incomeCell = document.createElement("td");
  incomeCell.className = "text-end fw-bold";
  incomeCell.textContent = formatNumericAmount(dayIncome);

  const expenseCell = document.createElement("td");
  expenseCell.className = "text-end fw-bold";
  expenseCell.textContent = formatNumericAmount(dayExpense);

  const actionsSpacer = document.createElement("td");

  tr.appendChild(spacerCell);
  tr.appendChild(incomeCell);
  tr.appendChild(expenseCell);
  tr.appendChild(actionsSpacer);

  return tr;
}

function renderYearlyReport(selectedYear) {
  const yearlyHeading = document.getElementById("reportsYearlyHeading");
  const yearlyBody = document.getElementById("reportsYearlyBody");
  const yearlyFoot = document.getElementById("reportsYearlyFoot");
  const yearlyIncomeEl = document.getElementById("reportsYearlyIncome");
  const yearlyExpenseEl = document.getElementById("reportsYearlyExpense");
  const yearlySavingsEl = document.getElementById("reportsYearlySavings");

  if (!yearlyBody) return;
  if (yearlyHeading) yearlyHeading.textContent = "Yearly Report";

  const monthBuckets = new Map();
  getAllTransactions().forEach((tx) => {
    if (!tx.dateObj || tx.dateObj.getFullYear() !== selectedYear) return;
    const monthIndex = tx.dateObj.getMonth();
    if (!monthBuckets.has(monthIndex)) {
      monthBuckets.set(monthIndex, { income: 0, expense: 0 });
    }
    const bucket = monthBuckets.get(monthIndex);
    if (tx.type === "income") {
      bucket.income += tx.amount;
    } else {
      bucket.expense += tx.amount;
    }
  });

  yearlyBody.innerHTML = "";

  const sortedMonths = Array.from(monthBuckets.entries()).sort(
    ([a], [b]) => a - b,
  );

  if (sortedMonths.length === 0) {
    if (yearlyFoot) yearlyFoot.classList.add("d-none");
    yearlyBody.innerHTML = `
      <tr>
        <td colspan="4" class="text-center text-muted py-3">
          No transactions recorded for ${selectedYear}.
        </td>
      </tr>
    `;
    return;
  }

  let totalIncome = 0;
  let totalExpense = 0;

  sortedMonths.forEach(([monthIndex, totals]) => {
    const savings = totals.income - totals.expense;
    totalIncome += totals.income;
    totalExpense += totals.expense;

    const monthName = new Date(selectedYear, monthIndex, 1).toLocaleDateString(
      "en-IN",
      { month: "long" },
    );

    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td class="fw-medium">${monthName}</td>
      <td class="text-end">${formatNumericAmount(totals.income)}</td>
      <td class="text-end">${formatNumericAmount(totals.expense)}</td>
      <td class="text-end">${formatNumericAmount(savings)}</td>
    `;
    yearlyBody.appendChild(tr);
  });

  const totalSavings = totalIncome - totalExpense;
  if (yearlyFoot) yearlyFoot.classList.remove("d-none");
  if (yearlyIncomeEl) {
    yearlyIncomeEl.textContent = formatCurrencyWithSpace(totalIncome);
  }
  if (yearlyExpenseEl) {
    yearlyExpenseEl.textContent = formatCurrencyWithSpace(totalExpense);
  }
  if (yearlySavingsEl) {
    yearlySavingsEl.textContent = formatCurrencyWithSpace(totalSavings);
    yearlySavingsEl.classList.toggle("text-danger", totalSavings < 0);
    yearlySavingsEl.classList.toggle("reports-savings-value", totalSavings >= 0);
  }
}

function renderNotesReport(selectedYear) {
  const notesHeading = document.getElementById("reportsNotesHeading");
  const notesBody = document.getElementById("reportsNotesBody");
  if (!notesBody) return;

  if (notesHeading) {
    notesHeading.textContent = `Notes Report ${selectedYear}`;
  }

  const notes = loadReportNotes()
    .map((note) => ({
      ...note,
      dateObj: parseDateValue(note.date),
    }))
    .filter((note) => !note.dateObj || note.dateObj.getFullYear() === selectedYear)
    .sort((a, b) => {
      const timeA = a.dateObj ? a.dateObj.getTime() : 0;
      const timeB = b.dateObj ? b.dateObj.getTime() : 0;
      return timeA - timeB;
    });

  notesBody.innerHTML = "";

  if (notes.length === 0) {
    notesBody.innerHTML = `
      <tr>
        <td colspan="3" class="text-center text-muted py-3">
          No notes added for ${selectedYear}.
        </td>
      </tr>
    `;
    return;
  }

  notes.forEach((note) => {
    const tr = document.createElement("tr");

    const dateTd = document.createElement("td");
    dateTd.className = "reports-date-cell";
    dateTd.textContent = formatStatementDate(note.dateObj);

    const textTd = document.createElement("td");
    textTd.className = "reports-note-text";
    textTd.textContent = note.text;

    const actionTd = document.createElement("td");
    actionTd.className = "text-end";

    const delBtn = document.createElement("button");
    delBtn.type = "button";
    delBtn.className = "reports-note-delete-btn";
    delBtn.title = "Delete note";
    delBtn.innerHTML = `<i class="bi bi-trash"></i>`;
    delBtn.addEventListener("click", () => {
      const updated = loadReportNotes().filter(
        (item) => String(item.id) !== String(note.id),
      );
      saveReportNotes(updated);
      renderNotesReport(selectedYear);
    });

    const wrap = document.createElement("div");
    wrap.className = "expense-actions justify-content-end";
    wrap.appendChild(delBtn);
    actionTd.appendChild(wrap);

    tr.appendChild(dateTd);
    tr.appendChild(textTd);
    tr.appendChild(actionTd);
    notesBody.appendChild(tr);
  });
}

export function renderReports() {
  const tableBody = document.getElementById("reportsTableBody");
  if (!tableBody) return;

  if (!state.isPremium) {
    tableBody.innerHTML = "";
    return;
  }

  updateReportsDateDisplay();

  const periodInfo = getReportsPeriodInfo();
  const selectedYear = reportState.selectedDate.getFullYear();

  const generatedAtEl = document.getElementById("reportsGeneratedAt");
  const sheetYearEl = document.getElementById("reportsSheetYear");
  const sheetPeriodEl = document.getElementById("reportsSheetPeriod");

  if (generatedAtEl) {
    generatedAtEl.textContent = formatGeneratedTimestamp(new Date());
  }
  if (sheetYearEl) {
    sheetYearEl.textContent = String(selectedYear);
  }
  if (sheetPeriodEl) {
    sheetPeriodEl.textContent = periodInfo.label;
  }

  // Compute period totals across both incomes and expenses
  const allPeriodTransactions = getFilteredTransactions(
    reportState.period,
    reportState.selectedDate,
    "all",
  );

  let periodIncome = 0;
  let periodExpense = 0;
  let incomeCount = 0;
  let expenseCount = 0;

  allPeriodTransactions.forEach((tx) => {
    if (tx.type === "income") {
      periodIncome += tx.amount;
      incomeCount += 1;
    } else {
      periodExpense += tx.amount;
      expenseCount += 1;
    }
  });

  const netBalance = periodIncome - periodExpense;

  const totalIncomeEl = document.getElementById("reportsTotalIncome");
  const totalExpenseEl = document.getElementById("reportsTotalExpense");
  const netBalanceEl = document.getElementById("reportsNetBalance");
  const incomeMetaEl = document.getElementById("reportsIncomeMeta");
  const expenseMetaEl = document.getElementById("reportsExpenseMeta");
  const periodMetaEl = document.getElementById("reportsPeriodMeta");

  if (totalIncomeEl) totalIncomeEl.textContent = formatCurrency(periodIncome);
  if (totalExpenseEl) totalExpenseEl.textContent = formatCurrency(periodExpense);
  if (netBalanceEl) {
    netBalanceEl.textContent = formatCurrency(netBalance);
    netBalanceEl.classList.toggle("text-danger", netBalance < 0);
  }
  if (incomeMetaEl) {
    incomeMetaEl.textContent = `${incomeCount} ${incomeCount === 1 ? "income entry" : "income entries"}`;
  }
  if (expenseMetaEl) {
    expenseMetaEl.textContent = `${expenseCount} ${expenseCount === 1 ? "expense entry" : "expense entries"}`;
  }
  if (periodMetaEl) periodMetaEl.textContent = periodInfo.label;

  // Render filtered rows grouped chronologically by date with daily subtotals
  const visibleTransactions = [...getVisibleReportTransactions()].sort((a, b) => {
    const timeA = a.dateObj ? a.dateObj.getTime() : 0;
    const timeB = b.dateObj ? b.dateObj.getTime() : 0;
    return timeA - timeB;
  });

  const countEl = document.getElementById("reportsCount");
  const tableFoot = document.getElementById("reportsTableFoot");
  const emptyState = document.getElementById("reportsEmptyState");
  const emptyTitle = document.getElementById("reportsEmptyTitle");
  const emptySubtitle = document.getElementById("reportsEmptySubtitle");
  const footIncome = document.getElementById("reportsFootIncome");
  const footExpense = document.getElementById("reportsFootExpense");
  const footNet = document.getElementById("reportsFootNet");

  if (countEl) {
    countEl.textContent = `${visibleTransactions.length} ${
      visibleTransactions.length === 1 ? "Transaction" : "Transactions"
    }`;
  }

  tableBody.innerHTML = "";

  if (visibleTransactions.length === 0) {
    if (tableFoot) tableFoot.classList.add("d-none");
    if (emptyState) emptyState.classList.remove("d-none");
    if (emptyTitle) {
      emptyTitle.textContent = reportState.search.trim()
        ? "No matching transactions found"
        : `No ${reportState.typeFilter === "all" ? "transactions" : `${reportState.typeFilter}s`} found`;
    }
    if (emptySubtitle) {
      emptySubtitle.textContent = reportState.search.trim()
        ? "Try clearing your search or switching periods."
        : "Add an expense or income, or switch between All, Daily, Weekly, and Monthly views.";
    }
  } else {
    if (emptyState) emptyState.classList.add("d-none");
    if (tableFoot) tableFoot.classList.remove("d-none");

    let visibleIncome = 0;
    let visibleExpense = 0;

    // Group transactions by formatted date for daily subtotal rows
    const dateGroups = new Map();
    visibleTransactions.forEach((tx) => {
      const dateKey = formatStatementDate(tx.dateObj);
      if (!dateGroups.has(dateKey)) {
        dateGroups.set(dateKey, []);
      }
      dateGroups.get(dateKey).push(tx);
    });

    dateGroups.forEach((groupTxs) => {
      let dayIncome = 0;
      let dayExpense = 0;

      groupTxs.forEach((tx) => {
        if (tx.type === "income") {
          dayIncome += tx.amount;
          visibleIncome += tx.amount;
        } else {
          dayExpense += tx.amount;
          visibleExpense += tx.amount;
        }
        tableBody.appendChild(createReportRow(tx));
      });

      tableBody.appendChild(createDailySubtotalRow(dayIncome, dayExpense));
    });

    if (footIncome) {
      footIncome.textContent = formatCurrencyWithSpace(visibleIncome);
    }
    if (footExpense) {
      footExpense.textContent = formatCurrencyWithSpace(visibleExpense);
    }
    if (footNet) {
      const visibleNet = visibleIncome - visibleExpense;
      footNet.textContent = `Savings = ${formatCurrencyWithSpace(visibleNet)}`;
      footNet.classList.toggle("text-danger", visibleNet < 0);
      footNet.classList.toggle("reports-savings-value", visibleNet >= 0);
    }
  }

  renderYearlyReport(selectedYear);
  renderNotesReport(selectedYear);
}

/**
 * Show the Premium Reports view (Only for Premium Users).
 */
export function showReportsView() {
  if (!state.isPremium) return;

  const expensesView = document.getElementById("expensesView");
  const leaderboardSection = document.getElementById("leaderboardSection");
  const reportsSection = document.getElementById("reportsSection");
  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expensesNavBtn = document.getElementById("expensesNavBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");
  const reportsNavBtn = document.getElementById("reportsNavBtn");

  if (expensesView) expensesView.classList.add("d-none");
  if (leaderboardSection) leaderboardSection.classList.add("d-none");
  if (reportsSection) reportsSection.classList.remove("d-none");
  if (openExpenseFormBtn) openExpenseFormBtn.classList.add("d-none");

  if (expensesNavBtn) expensesNavBtn.classList.remove("active");
  if (leaderboardBtn) leaderboardBtn.classList.remove("active");
  if (reportsNavBtn) reportsNavBtn.classList.add("active");

  renderReports();
}

export function resetReports() {
  reportState.period = "all";
  reportState.selectedDate = new Date();
  reportState.typeFilter = "all";
  reportState.search = "";

  const searchInput = document.getElementById("reportsSearchInput");
  if (searchInput) searchInput.value = "";

  const noteInput = document.getElementById("reportsNoteInput");
  if (noteInput) noteInput.value = "";

  const noteDate = document.getElementById("reportsNoteDate");
  if (noteDate) noteDate.value = formatDateInputValue(new Date());

  document.querySelectorAll("#reportsPeriodTabs .period-tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.reportPeriod === "all");
  });

  document.querySelectorAll("#reportsTypePills .type-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.type === "all");
  });

  const tableBody = document.getElementById("reportsTableBody");
  if (tableBody) tableBody.innerHTML = "";

  const yearlyBody = document.getElementById("reportsYearlyBody");
  if (yearlyBody) yearlyBody.innerHTML = "";

  const notesBody = document.getElementById("reportsNotesBody");
  if (notesBody) notesBody.innerHTML = "";
}

export function initReports() {
  const periodTabs = document.querySelectorAll("#reportsPeriodTabs .period-tab");
  const typePills = document.querySelectorAll("#reportsTypePills .type-pill");
  const prevBtn = document.getElementById("reportsPrevDate");
  const nextBtn = document.getElementById("reportsNextDate");
  const todayBtn = document.getElementById("reportsTodayBtn");
  const searchInput = document.getElementById("reportsSearchInput");
  const addIncomeBtn = document.getElementById("reportsAddIncomeBtn");
  const addExpenseBtn = document.getElementById("reportsAddExpenseBtn");
  const noteForm = document.getElementById("reportsNoteForm");
  const noteDateInput = document.getElementById("reportsNoteDate");
  const noteTextInput = document.getElementById("reportsNoteInput");

  if (noteDateInput && !noteDateInput.value) {
    noteDateInput.value = formatDateInputValue(new Date());
  }

  periodTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!state.isPremium) return;
      periodTabs.forEach((item) => item.classList.remove("active"));
      tab.classList.add("active");
      reportState.period = tab.dataset.reportPeriod || "all";
      renderReports();
    });
  });

  typePills.forEach((pill) => {
    pill.addEventListener("click", () => {
      if (!state.isPremium) return;
      typePills.forEach((item) => item.classList.remove("active"));
      pill.classList.add("active");
      reportState.typeFilter = pill.dataset.type || "all";
      renderReports();
    });
  });

  function shiftDate(direction) {
    if (!state.isPremium) return;
    if (reportState.period === "daily") {
      reportState.selectedDate.setDate(
        reportState.selectedDate.getDate() + direction,
      );
    } else if (reportState.period === "weekly") {
      reportState.selectedDate.setDate(
        reportState.selectedDate.getDate() + direction * 7,
      );
    } else if (reportState.period === "monthly") {
      reportState.selectedDate.setMonth(
        reportState.selectedDate.getMonth() + direction,
      );
    }
    renderReports();
  }

  if (prevBtn) prevBtn.addEventListener("click", () => shiftDate(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => shiftDate(1));
  if (todayBtn) {
    todayBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      reportState.selectedDate = new Date();
      renderReports();
    });
  }

  if (searchInput) {
    searchInput.addEventListener("input", () => {
      if (!state.isPremium) return;
      reportState.search = searchInput.value;
      renderReports();
    });
  }

  if (addIncomeBtn) {
    addIncomeBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      openAddIncomeModal();
    });
  }

  if (addExpenseBtn) {
    addExpenseBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      document.getElementById("openExpenseForm")?.click();
    });
  }

  if (noteForm) {
    noteForm.addEventListener("submit", (e) => {
      e.preventDefault();
      if (!state.isPremium) return;

      const text = String(noteTextInput?.value || "").trim();
      const date = noteDateInput?.value || formatDateInputValue(new Date());
      if (!text) return;

      const notes = loadReportNotes();
      notes.push({
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date,
        text,
        createdAt: new Date().toISOString(),
      });
      saveReportNotes(notes);

      if (noteTextInput) noteTextInput.value = "";
      renderNotesReport(reportState.selectedDate.getFullYear());
    });
  }

  window.addEventListener("incomeUpdated", () => {
    if (state.isPremium) {
      renderReports();
    }
  });

  window.addEventListener("expensesUpdated", () => {
    if (state.isPremium) {
      renderReports();
    }
  });
}
