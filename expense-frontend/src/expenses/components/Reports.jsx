import { Fragment, useMemo, useState } from "react";
import { useDeleteExpense } from "../../customHooks/useExpensesApi";
import { useApp } from "../../context/AppContext";
import {
  downloadTransactionsCSV,
  formatCurrency,
  formatDateInputValue,
  formatDisplayDate,
  getAllTransactions,
  getFilteredTransactions,
  getWeekBounds,
  parseDateValue,
  readReportNotesFromStorage,
  writeReportNotesToStorage,
} from "../../utils/expenseHelpers";
import { Download } from "./Download";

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

export function Reports() {
  const {
    userId,
    username,
    isPremium,
    expenses,
    incomes,
    loadExpenses,
    deleteFrontendIncome,
    openAddExpenseModal,
    openEditExpenseModal,
    openAddIncomeModal,
    openEditIncomeModal,
  } = useApp();

  const { removeExpense } = useDeleteExpense();
  const [period, setPeriod] = useState("all"); // 'all' | 'daily' | 'weekly' | 'monthly'
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [typeFilter, setTypeFilter] = useState("all"); // 'all' | 'income' | 'expense'
  const [search, setSearch] = useState("");

  const [notes, setNotes] = useState(() => readReportNotesFromStorage(userId));
  const [noteDate, setNoteDate] = useState(() =>
    formatDateInputValue(new Date()),
  );
  const [noteText, setNoteText] = useState("");

  const selectedYear = selectedDate.getFullYear();

  const periodInfo = useMemo(() => {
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
  }, [period, selectedDate]);

  const { periodIncome, periodExpense, incomeCount, expenseCount } =
    useMemo(() => {
      const allPeriodTransactions = getFilteredTransactions(
        expenses,
        incomes,
        period,
        selectedDate,
        "all",
      );

      let incSum = 0;
      let expSum = 0;
      let incCnt = 0;
      let expCnt = 0;

      allPeriodTransactions.forEach((tx) => {
        if (tx.type === "income") {
          incSum += tx.amount;
          incCnt += 1;
        } else {
          expSum += tx.amount;
          expCnt += 1;
        }
      });

      return {
        periodIncome: incSum,
        periodExpense: expSum,
        incomeCount: incCnt,
        expenseCount: expCnt,
      };
    }, [expenses, incomes, period, selectedDate]);

  const netBalance = periodIncome - periodExpense;

  const visibleTransactions = useMemo(() => {
    const periodTransactions = getFilteredTransactions(
      expenses,
      incomes,
      period,
      selectedDate,
      typeFilter,
    );

    const query = search.trim().toLowerCase();
    const filtered = !query
      ? periodTransactions
      : periodTransactions.filter(
          (tx) =>
            String(tx.description).toLowerCase().includes(query) ||
            String(tx.category).toLowerCase().includes(query) ||
            String(tx.type).toLowerCase().includes(query),
        );

    return [...filtered].sort((a, b) => {
      const timeA = a.dateObj ? a.dateObj.getTime() : 0;
      const timeB = b.dateObj ? b.dateObj.getTime() : 0;
      return timeA - timeB;
    });
  }, [expenses, incomes, period, selectedDate, typeFilter, search]);

  const { groupedTransactions, visibleIncome, visibleExpense } = useMemo(() => {
    let totalInc = 0;
    let totalExp = 0;
    const dateGroups = new Map();

    visibleTransactions.forEach((tx) => {
      const dateKey = formatStatementDate(tx.dateObj);
      if (!dateGroups.has(dateKey)) {
        dateGroups.set(dateKey, {
          dateKey,
          items: [],
          dayIncome: 0,
          dayExpense: 0,
        });
      }
      const group = dateGroups.get(dateKey);
      group.items.push(tx);
      if (tx.type === "income") {
        group.dayIncome += tx.amount;
        totalInc += tx.amount;
      } else {
        group.dayExpense += tx.amount;
        totalExp += tx.amount;
      }
    });

    return {
      groupedTransactions: Array.from(dateGroups.values()),
      visibleIncome: totalInc,
      visibleExpense: totalExp,
    };
  }, [visibleTransactions]);

  const yearlyReport = useMemo(() => {
    const monthBuckets = new Map();
    getAllTransactions(expenses, incomes).forEach((tx) => {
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

    const rows = Array.from(monthBuckets.entries())
      .sort(([a], [b]) => a - b)
      .map(([monthIndex, totals]) => ({
        monthIndex,
        monthName: new Date(selectedYear, monthIndex, 1).toLocaleDateString(
          "en-IN",
          { month: "long" },
        ),
        income: totals.income,
        expense: totals.expense,
        savings: totals.income - totals.expense,
      }));

    const totalIncome = rows.reduce((sum, r) => sum + r.income, 0);
    const totalExpense = rows.reduce((sum, r) => sum + r.expense, 0);

    return {
      rows,
      totalIncome,
      totalExpense,
      totalSavings: totalIncome - totalExpense,
    };
  }, [expenses, incomes, selectedYear]);

  const yearNotes = useMemo(() => {
    return notes
      .map((note) => ({
        ...note,
        dateObj: parseDateValue(note.date),
      }))
      .filter(
        (note) => !note.dateObj || note.dateObj.getFullYear() === selectedYear,
      )
      .sort((a, b) => {
        const timeA = a.dateObj ? a.dateObj.getTime() : 0;
        const timeB = b.dateObj ? b.dateObj.getTime() : 0;
        return timeA - timeB;
      });
  }, [notes, selectedYear]);

  const shiftDate = (direction) => {
    if (!isPremium) return;
    setSelectedDate((prev) => {
      const next = new Date(prev);
      if (period === "daily") {
        next.setDate(next.getDate() + direction);
      } else if (period === "weekly") {
        next.setDate(next.getDate() + direction * 7);
      } else if (period === "monthly") {
        next.setMonth(next.getMonth() + direction);
      }
      return next;
    });
  };

  const handleEditTransaction = (tx) => {
    if (tx.type === "income" && tx.source === "frontend") {
      openEditIncomeModal(tx.raw);
    } else {
      openEditExpenseModal(tx.raw);
    }
  };

  const handleDeleteTransaction = async (tx) => {
    const isIncome = tx.type === "income";
    const label = isIncome ? "income" : "expense";
    const confirmed = window.confirm(
      `Are you sure you want to delete this ${label}?`,
    );
    if (!confirmed) return;

    if (isIncome && tx.source === "frontend") {
      deleteFrontendIncome(tx.id);
      return;
    }

    try {
      await removeExpense(tx.id, userId);
      await loadExpenses(userId);
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Could not delete transaction.");
    }
  };

  const handleAddNote = (e) => {
    e.preventDefault();
    if (!isPremium) return;

    const trimmed = noteText.trim();
    if (!trimmed) return;

    const nextNotes = [
      ...notes,
      {
        id: `note_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        date: noteDate || formatDateInputValue(new Date()),
        text: trimmed,
        createdAt: new Date().toISOString(),
      },
    ];
    setNotes(nextNotes);
    writeReportNotesToStorage(userId, nextNotes);
    setNoteText("");
  };

  const handleDeleteNote = (noteId) => {
    const nextNotes = notes.filter(
      (item) => String(item.id) !== String(noteId),
    );
    setNotes(nextNotes);
    writeReportNotesToStorage(userId, nextNotes);
  };

  const handleDownloadReport = () => {
    downloadTransactionsCSV({
      isPremium,
      username,
      transactions: visibleTransactions,
      periodLabel: periodInfo.label,
      filename: `expense-income-report-${periodInfo.slug}.csv`,
    });
  };

  const generatedTimestamp = formatGeneratedTimestamp(new Date());
  const visibleNet = visibleIncome - visibleExpense;

  return (
    <section id="reportsSection" className="reports-section">
      <div className="reports-heading">
        <div>
          <h5>
            <i className="bi bi-file-earmark-bar-graph-fill text-success me-2" />
            Expenses &amp; Income Report
            <span className="reports-pro-pill">PRO</span>
          </h5>
          <p>
            View all expenses and incomes on a daily, weekly, and monthly basis
          </p>
        </div>

        <div className="reports-header-actions">
          <button
            type="button"
            id="reportsAddIncomeBtn"
            className="btn btn-outline-success btn-sm reports-action-btn"
            onClick={openAddIncomeModal}
          >
            <i className="bi bi-plus-circle" />
            <span>Add Income</span>
          </button>

          <button
            type="button"
            id="reportsAddExpenseBtn"
            className="btn btn-outline-secondary btn-sm reports-action-btn"
            onClick={openAddExpenseModal}
          >
            <i className="bi bi-plus-lg" />
            <span>Add Expense</span>
          </button>

          <Download onClick={handleDownloadReport} />
        </div>
      </div>

      <div className="period-tabs reports-period-tabs" id="reportsPeriodTabs">
        {[
          { key: "all", label: "All" },
          { key: "daily", label: "Daily" },
          { key: "weekly", label: "Weekly" },
          { key: "monthly", label: "Monthly" },
        ].map((tab) => (
          <button
            key={tab.key}
            type="button"
            className={`period-tab${period === tab.key ? " active" : ""}`}
            onClick={() => setPeriod(tab.key)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="date-navigation reports-date-nav" id="reportsDateNav">
        {periodInfo.showNav && (
          <button
            type="button"
            id="reportsPrevDate"
            aria-label="Previous period"
            onClick={() => shiftDate(-1)}
          >
            <i className="bi bi-chevron-left" />
          </button>
        )}

        <div className="date-info">
          <strong id="reportsDateBadge">{periodInfo.badge}</strong>
          <div>
            <span id="reportsDateTitle">{periodInfo.title}</span>
            <small id="reportsDateSubtitle">{periodInfo.subtitle}</small>
          </div>
        </div>

        {periodInfo.showNav && (
          <button
            type="button"
            id="reportsNextDate"
            aria-label="Next period"
            onClick={() => shiftDate(1)}
          >
            <i className="bi bi-chevron-right" />
          </button>
        )}

        {periodInfo.showNav && (
          <button
            type="button"
            id="reportsTodayBtn"
            className="today-btn"
            onClick={() => setSelectedDate(new Date())}
          >
            {periodInfo.todayLabel}
          </button>
        )}
      </div>

      <div className="row g-2 g-sm-3 mb-4 reports-summary-row">
        <div className="col-12 col-md-6 col-lg-4">
          <div className="summary-card income-card h-100">
            <div>
              <span className="summary-label">Total Income</span>
              <h3 id="reportsTotalIncome">{formatCurrency(periodIncome)}</h3>
              <small id="reportsIncomeMeta">
                {incomeCount} {incomeCount === 1 ? "income entry" : "income entries"}
              </small>
            </div>
            <div className="summary-icon">
              <i className="bi bi-arrow-down-left-circle" />
            </div>
          </div>
        </div>

        <div className="col-12 col-md-6 col-lg-4">
          <div className="summary-card expense-card h-100">
            <div>
              <span className="summary-label">Total Expense</span>
              <h3 id="reportsTotalExpense">{formatCurrency(periodExpense)}</h3>
              <small id="reportsExpenseMeta">
                {expenseCount}{" "}
                {expenseCount === 1 ? "expense entry" : "expense entries"}
              </small>
            </div>
            <div className="summary-icon">
              <i className="bi bi-arrow-up-right-circle" />
            </div>
          </div>
        </div>

        <div className="col-12 col-md-12 col-lg-4">
          <div className="summary-card balance-card h-100">
            <div>
              <span className="summary-label">Net Balance</span>
              <h3
                id="reportsNetBalance"
                className={netBalance < 0 ? "text-danger" : ""}
              >
                {formatCurrency(netBalance)}
              </h3>
              <small id="reportsPeriodMeta">{periodInfo.label}</small>
            </div>
            <div className="summary-icon">
              <i className="bi bi-wallet2" />
            </div>
          </div>
        </div>
      </div>

      <div className="reports-toolbar">
        <div className="reports-type-pills" id="reportsTypePills">
          {[
            { key: "all", label: "All" },
            { key: "income", label: "Incomes" },
            { key: "expense", label: "Expenses" },
          ].map((pill) => (
            <button
              key={pill.key}
              type="button"
              className={`type-pill${typeFilter === pill.key ? " active" : ""}`}
              onClick={() => setTypeFilter(pill.key)}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="reports-toolbar-right">
          <div className="search-wrapper reports-search-wrapper">
            <i className="bi bi-search" />
            <input
              type="text"
              id="reportsSearchInput"
              placeholder="Search expenses or incomes..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <span id="reportsCount" className="expense-count">
            {visibleTransactions.length}{" "}
            {visibleTransactions.length === 1 ? "Transaction" : "Transactions"}
          </span>
        </div>
      </div>

      <div className="reports-sheet">
        <div className="reports-sheet-header">
          <div className="reports-sheet-meta">
            <span id="reportsGeneratedAt" className="reports-generated-at">
              {generatedTimestamp}
            </span>
          </div>
          <h4 className="reports-sheet-brand">Day to Day Expenses</h4>
          <div id="reportsSheetYear" className="reports-sheet-year">
            {selectedYear}
          </div>
          <div id="reportsSheetPeriod" className="reports-sheet-period">
            {periodInfo.label}
          </div>
        </div>

        <div className="reports-statement-block">
          <div className="table-responsive">
            <table className="reports-table reports-ledger-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Description</th>
                  <th>Category</th>
                  <th className="text-end">Income</th>
                  <th className="text-end">Expense</th>
                  <th className="text-end reports-actions-col">Actions</th>
                </tr>
              </thead>

              <tbody id="reportsTableBody">
                {groupedTransactions.map((group) => (
                  <Fragment key={group.dateKey}>
                    {group.items.map((tx) => {
                      const isIncome = tx.type === "income";
                      return (
                        <tr key={`${tx.source}-${tx.id}`}>
                          <td className="reports-date-cell">
                            {formatStatementDate(tx.dateObj)}
                          </td>
                          <td className="reports-desc-cell">
                            {tx.description || "Untitled"}
                          </td>
                          <td className="reports-category-cell">
                            {tx.category || "Other"}
                          </td>
                          <td className="text-end reports-amount-cell">
                            {isIncome ? formatNumericAmount(tx.amount) : ""}
                          </td>
                          <td className="text-end reports-amount-cell">
                            {!isIncome ? formatNumericAmount(tx.amount) : ""}
                          </td>
                          <td className="text-end">
                            <div className="expense-actions justify-content-end">
                              <button
                                type="button"
                                title={isIncome ? "Edit income" : "Edit expense"}
                                onClick={() => handleEditTransaction(tx)}
                              >
                                <i className="bi bi-pencil-square" />
                              </button>
                              <button
                                type="button"
                                className="delete-btn"
                                title={
                                  isIncome ? "Delete income" : "Delete expense"
                                }
                                onClick={() => handleDeleteTransaction(tx)}
                              >
                                <i className="bi bi-trash" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                    <tr className="reports-subtotal-row">
                      <td colSpan={3} />
                      <td className="text-end fw-bold">
                        {formatNumericAmount(group.dayIncome)}
                      </td>
                      <td className="text-end fw-bold">
                        {formatNumericAmount(group.dayExpense)}
                      </td>
                      <td />
                    </tr>
                  </Fragment>
                ))}
              </tbody>

              {visibleTransactions.length > 0 && (
                <tfoot id="reportsTableFoot">
                  <tr className="reports-total-row">
                    <td colSpan={3} />
                    <td
                      className="text-end fw-bold text-success"
                      id="reportsFootIncome"
                    >
                      {formatCurrencyWithSpace(visibleIncome)}
                    </td>
                    <td
                      className="text-end fw-bold text-danger"
                      id="reportsFootExpense"
                    >
                      {formatCurrencyWithSpace(visibleExpense)}
                    </td>
                    <td />
                  </tr>
                  <tr className="reports-savings-row">
                    <td
                      colSpan={5}
                      className={`text-end fw-bold ${
                        visibleNet < 0 ? "text-danger" : "reports-savings-value"
                      }`}
                      id="reportsFootNet"
                    >
                      Savings = {formatCurrencyWithSpace(visibleNet)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              )}
            </table>
          </div>

          {visibleTransactions.length === 0 && (
            <div
              id="reportsEmptyState"
              className="empty-state reports-empty-state"
            >
              <i className="bi bi-journal-text fs-2 d-block mb-2" />
              <strong id="reportsEmptyTitle">
                {search.trim()
                  ? "No matching transactions found"
                  : `No ${typeFilter === "all" ? "transactions" : `${typeFilter}s`} found`}
              </strong>
              <p className="mb-0 mt-2" id="reportsEmptySubtitle">
                {search.trim()
                  ? "Try clearing your search or switching periods."
                  : "Add an expense or income, or switch between All, Daily, Weekly, and Monthly views."}
              </p>
            </div>
          )}
        </div>

        <div className="reports-subtable-block">
          <h6 id="reportsYearlyHeading" className="reports-subtable-title">
            Yearly Report
          </h6>
          <div className="table-responsive">
            <table className="reports-table reports-yearly-table">
              <thead>
                <tr>
                  <th>Month</th>
                  <th className="text-end">Income</th>
                  <th className="text-end">Expense</th>
                  <th className="text-end">Savings</th>
                </tr>
              </thead>
              <tbody id="reportsYearlyBody">
                {yearlyReport.rows.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center text-muted py-3">
                      No transactions recorded for {selectedYear}.
                    </td>
                  </tr>
                ) : (
                  yearlyReport.rows.map((row) => (
                    <tr key={row.monthIndex}>
                      <td className="fw-medium">{row.monthName}</td>
                      <td className="text-end">
                        {formatNumericAmount(row.income)}
                      </td>
                      <td className="text-end">
                        {formatNumericAmount(row.expense)}
                      </td>
                      <td className="text-end">
                        {formatNumericAmount(row.savings)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
              {yearlyReport.rows.length > 0 && (
                <tfoot id="reportsYearlyFoot">
                  <tr className="reports-total-row">
                    <td />
                    <td
                      className="text-end fw-bold text-success"
                      id="reportsYearlyIncome"
                    >
                      {formatCurrencyWithSpace(yearlyReport.totalIncome)}
                    </td>
                    <td
                      className="text-end fw-bold text-danger"
                      id="reportsYearlyExpense"
                    >
                      {formatCurrencyWithSpace(yearlyReport.totalExpense)}
                    </td>
                    <td
                      className={`text-end fw-bold ${
                        yearlyReport.totalSavings < 0
                          ? "text-danger"
                          : "reports-savings-value"
                      }`}
                      id="reportsYearlySavings"
                    >
                      {formatCurrencyWithSpace(yearlyReport.totalSavings)}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>

        <div className="reports-subtable-block">
          <h6 id="reportsNotesHeading" className="reports-subtable-title">
            Notes Report {selectedYear}
          </h6>

          <form
            id="reportsNoteForm"
            className="reports-note-form row g-2 mb-3"
            onSubmit={handleAddNote}
          >
            <div className="col-12 col-sm-4 col-md-3">
              <input
                type="date"
                id="reportsNoteDate"
                className="form-control form-control-sm"
                value={noteDate}
                onChange={(e) => setNoteDate(e.target.value)}
                required
              />
            </div>
            <div className="col-12 col-sm-8 col-md-7">
              <input
                type="text"
                id="reportsNoteInput"
                className="form-control form-control-sm"
                placeholder="Add a financial note for this date..."
                maxLength={200}
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                required
              />
            </div>
            <div className="col-12 col-md-2">
              <button type="submit" className="btn btn-success btn-sm w-100">
                <i className="bi bi-plus-lg" /> Add Note
              </button>
            </div>
          </form>

          <div className="table-responsive">
            <table className="reports-table reports-notes-table">
              <thead>
                <tr>
                  <th className="reports-notes-date-col">Date</th>
                  <th>Notes</th>
                  <th className="text-end reports-actions-col">Actions</th>
                </tr>
              </thead>
              <tbody id="reportsNotesBody">
                {yearNotes.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="text-center text-muted py-3">
                      No notes added for {selectedYear}.
                    </td>
                  </tr>
                ) : (
                  yearNotes.map((note) => (
                    <tr key={note.id}>
                      <td className="reports-date-cell">
                        {formatStatementDate(note.dateObj)}
                      </td>
                      <td className="reports-note-text">{note.text}</td>
                      <td className="text-end">
                        <div className="expense-actions justify-content-end">
                          <button
                            type="button"
                            className="reports-note-delete-btn"
                            title="Delete note"
                            onClick={() => handleDeleteNote(note.id)}
                          >
                            <i className="bi bi-trash" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
