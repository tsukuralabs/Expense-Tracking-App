import { useEffect, useMemo, useRef, useState } from "react";
import { useDeleteExpense } from "../../customHooks/useExpensesApi";
import { useApp } from "../../context/AppContext";
import { Pagination } from "./Pagination";
import {
  downloadTransactionsCSV,
  formatCurrency,
  formatDateInputValue,
  formatDisplayDate,
  getFilteredExpenses,
  getFilteredTransactions,
  getWeekBounds,
} from "../../utils/expenseHelpers";

const ITEMS_PER_PAGE = 10;

const CATEGORY_DETAILS = {
  fuel: { icon: "bi-fuel-pump", className: "category-fuel", name: "Fuel" },
  food: { icon: "bi-cup-hot", className: "category-food", name: "Food" },
  movie: { icon: "bi-film", className: "category-movie", name: "Movie" },
  electricity: {
    icon: "bi-lightning-charge",
    className: "category-electricity",
    name: "Electricity",
  },
  other: { icon: "bi-three-dots", className: "category-other", name: "Other" },
};

function getCategoryDetails(category) {
  return (
    CATEGORY_DETAILS[String(category || "").toLowerCase()] ||
    CATEGORY_DETAILS.other
  );
}

export function ExpenseList() {
  const {
    userId,
    username,
    isPremium,
    expenses,
    expensesError,
    incomes,
    currentPeriod,
    selectedDate,
    searchOpen,
    searchQuery,
    setSearchQuery,
    loadExpenses,
    openEditExpenseModal,
  } = useApp();

  const { removeExpense } = useDeleteExpense();
  const searchInputRef = useRef(null);
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  const trimmedSearch = searchQuery.toLowerCase().trim();

  useEffect(() => {
    setCurrentPage(1);
  }, [currentPeriod, selectedDate, trimmedSearch]);

  const filteredExpenses = useMemo(() => {
    const periodFiltered = getFilteredExpenses(
      expenses,
      currentPeriod,
      selectedDate,
    );
    if (!trimmedSearch) return periodFiltered;

    return periodFiltered.filter(
      (expense) =>
        String(expense.description).toLowerCase().includes(trimmedSearch) ||
        String(expense.category).toLowerCase().includes(trimmedSearch),
    );
  }, [expenses, currentPeriod, selectedDate, trimmedSearch]);

  const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
  const safePage =
    totalPages === 0 ? 1 : Math.min(currentPage, totalPages);

  const paginatedExpenses = useMemo(() => {
    const startIndex = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredExpenses.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredExpenses, safePage]);

  const handleDeleteExpense = async (expenseId) => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this expense?",
    );
    if (!confirmed) return;

    try {
      await removeExpense(expenseId, userId);
      await loadExpenses(userId);
    } catch (error) {
      console.error("Delete Error:", error);
      alert("Could not delete expense.");
    }
  };

  const handleDownloadPeriodCSV = () => {
    if (!isPremium) return;

    let periodLabel = formatDisplayDate(selectedDate);
    let periodSlug = `${currentPeriod}-${formatDateInputValue(selectedDate)}`;

    if (currentPeriod === "weekly") {
      const { start, end } = getWeekBounds(selectedDate);
      periodLabel = `${formatDisplayDate(start)} - ${formatDisplayDate(end)}`;
      periodSlug = `weekly-${formatDateInputValue(start)}_to_${formatDateInputValue(end)}`;
    } else if (currentPeriod === "monthly") {
      periodLabel = selectedDate.toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric",
      });
      periodSlug = `monthly-${selectedDate.getFullYear()}-${String(selectedDate.getMonth() + 1).padStart(2, "0")}`;
    } else if (currentPeriod === "yearly") {
      periodLabel = String(selectedDate.getFullYear());
      periodSlug = `yearly-${selectedDate.getFullYear()}`;
    }

    const transactions = getFilteredTransactions(
      expenses,
      incomes,
      currentPeriod,
      selectedDate,
      "all",
    );

    downloadTransactionsCSV({
      isPremium,
      username,
      transactions,
      periodLabel,
      filename: `expense-income-report-${periodSlug}.csv`,
    });
  };

  return (
    <>
      <div className="expense-heading">
        <div>
          <h5>Expenses</h5>
          <p>Manage your daily spending</p>
        </div>

        <div className="d-flex align-items-center gap-2 flex-wrap">
          <span id="expenseCount" className="expense-count">
            {filteredExpenses.length} Transactions
          </span>

          {isPremium && (
            <button
              type="button"
              id="downloadExpensesBtn"
              className="btn btn-success btn-sm premium-download-btn"
              title="Download expenses & income report"
              onClick={handleDownloadPeriodCSV}
            >
              <i className="bi bi-download" />
              <span>Download</span>
            </button>
          )}
        </div>
      </div>

      {searchOpen && (
        <div className="search-wrapper" id="searchWrapper">
          <i className="bi bi-search" />
          <input
            ref={searchInputRef}
            type="text"
            id="expenseSearch"
            placeholder="Search expenses..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      )}

      <ul id="expenseList" className="expense-list">
        {expensesError ? (
          <li className="empty-state">
            Unable to load expenses. Please try again.
          </li>
        ) : filteredExpenses.length === 0 ? (
          <li className="empty-state">
            <i className="bi bi-receipt fs-2 d-block mb-2" />
            <strong>
              {trimmedSearch ? "No matching expenses found" : "No expenses found"}
            </strong>
            <p className="mb-0 mt-2">
              {trimmedSearch
                ? "Try searching with another keyword."
                : "Add your first expense to get started."}
            </p>
          </li>
        ) : (
          paginatedExpenses.map((expense) => {
            const details = getCategoryDetails(expense.category);
            return (
              <li key={expense.id} className="expense-item">
                <div className="expense-info">
                  <div className={`category-icon ${details.className}`}>
                    <i className={`bi ${details.icon}`} />
                  </div>
                  <div>
                    <div className="expense-description">
                      {expense.description}
                    </div>
                    <div className="expense-category">{details.name}</div>
                  </div>
                </div>

                <div className="expense-right">
                  <span className="expense-amount">
                    {formatCurrency(expense.amount)}
                  </span>
                  <div className="expense-actions">
                    <button
                      type="button"
                      title="Edit expense"
                      onClick={() => openEditExpenseModal(expense)}
                    >
                      <i className="bi bi-pencil-square" />
                    </button>
                    <button
                      type="button"
                      className="delete-btn"
                      title="Delete expense"
                      onClick={() => handleDeleteExpense(expense.id)}
                    >
                      <i className="bi bi-trash" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })
        )}
      </ul>

      <Pagination
        currentPage={safePage}
        totalItems={filteredExpenses.length}
        itemsPerPage={ITEMS_PER_PAGE}
        onPageChange={setCurrentPage}
      />
    </>
  );
}
