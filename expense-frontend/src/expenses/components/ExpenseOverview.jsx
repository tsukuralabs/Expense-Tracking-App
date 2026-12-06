import { useMemo } from "react";
import { useApp } from "../../context/AppContext";
import {
  formatCurrency,
  getFilteredExpenses,
  getFilteredIncomes,
  getWeekBounds,
} from "../../utils/expenseHelpers";

export function ExpenseOverview() {
  const {
    isPremium,
    expenses,
    incomes,
    currentPeriod,
    setCurrentPeriod,
    selectedDate,
    setSelectedDate,
    searchQuery,
    openAddIncomeModal,
  } = useApp();

  const dateDisplay = useMemo(() => {
    const dayNumber = String(selectedDate.getDate()).padStart(2, "0");

    if (currentPeriod === "daily") {
      return {
        number: dayNumber,
        month: selectedDate.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
        day: selectedDate.toLocaleDateString("en-IN", { weekday: "long" }),
      };
    }

    if (currentPeriod === "weekly") {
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
        number: "WK",
        month: `${startText} – ${endText}`,
        day: "Weekly Overview",
      };
    }

    if (currentPeriod === "monthly") {
      return {
        number: dayNumber,
        month: selectedDate.toLocaleDateString("en-IN", {
          month: "long",
          year: "numeric",
        }),
        day: "Monthly Overview",
      };
    }

    return {
      number: dayNumber,
      month: String(selectedDate.getFullYear()),
      day: "Yearly Overview",
    };
  }, [currentPeriod, selectedDate]);

  const totalExpense = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    let filtered = getFilteredExpenses(expenses, currentPeriod, selectedDate);
    if (query) {
      filtered = filtered.filter(
        (expense) =>
          String(expense.description).toLowerCase().includes(query) ||
          String(expense.category).toLowerCase().includes(query),
      );
    }
    return filtered.reduce((sum, exp) => sum + (Number(exp.amount) || 0), 0);
  }, [expenses, currentPeriod, selectedDate, searchQuery]);

  const totalIncome = useMemo(() => {
    if (!isPremium) return 0;
    const filtered = getFilteredIncomes(incomes, currentPeriod, selectedDate);
    return filtered.reduce((sum, inc) => sum + (Number(inc.amount) || 0), 0);
  }, [isPremium, incomes, currentPeriod, selectedDate]);

  const changeDate = (direction) => {
    setSelectedDate((prev) => {
      const next = new Date(prev);
      if (currentPeriod === "daily") {
        next.setDate(next.getDate() + direction);
      } else if (currentPeriod === "weekly") {
        next.setDate(next.getDate() + direction * 7);
      } else if (currentPeriod === "monthly") {
        next.setMonth(next.getMonth() + direction);
      } else {
        next.setFullYear(next.getFullYear() + direction);
      }
      return next;
    });
  };

  const handleSelectPeriod = (period) => {
    if (period === "weekly" && !isPremium) return;
    setCurrentPeriod(period);
  };

  return (
    <>
      <div className="period-tabs" id="overviewPeriodTabs">
        <button
          type="button"
          className={`period-tab${currentPeriod === "daily" ? " active" : ""}`}
          onClick={() => handleSelectPeriod("daily")}
        >
          Daily
        </button>

        {isPremium && (
          <button
            type="button"
            className={`period-tab${currentPeriod === "weekly" ? " active" : ""}`}
            id="weeklyTabBtn"
            onClick={() => handleSelectPeriod("weekly")}
          >
            Weekly
          </button>
        )}

        <button
          type="button"
          className={`period-tab${currentPeriod === "monthly" ? " active" : ""}`}
          onClick={() => handleSelectPeriod("monthly")}
        >
          Monthly
        </button>

        <button
          type="button"
          className={`period-tab${currentPeriod === "yearly" ? " active" : ""}`}
          onClick={() => handleSelectPeriod("yearly")}
        >
          Yearly
        </button>
      </div>

      <div className="date-navigation">
        <button
          type="button"
          id="prevDate"
          aria-label="Previous date"
          onClick={() => changeDate(-1)}
        >
          <i className="bi bi-chevron-left" />
        </button>

        <div className="date-info">
          <strong id="selectedDateNumber">{dateDisplay.number}</strong>
          <div>
            <span id="selectedDateMonth">{dateDisplay.month}</span>
            <small id="selectedDateDay">{dateDisplay.day}</small>
          </div>
        </div>

        <button
          type="button"
          id="nextDate"
          aria-label="Next date"
          onClick={() => changeDate(1)}
        >
          <i className="bi bi-chevron-right" />
        </button>

        <button
          type="button"
          id="todayBtn"
          className="today-btn"
          onClick={() => setSelectedDate(new Date())}
        >
          Today
        </button>
      </div>

      <div className="summary-grid">
        <div className="summary-card income-card">
          <div>
            <div className="d-flex align-items-center gap-2">
              <span className="summary-label">Total Income</span>
              {isPremium && (
                <button
                  type="button"
                  id="addIncomeOverviewBtn"
                  className="income-quick-add-btn"
                  title="Add Income"
                  onClick={openAddIncomeModal}
                >
                  <i className="bi bi-plus-lg" /> Add
                </button>
              )}
            </div>
            <h3 id="totalIncome">
              {isPremium ? formatCurrency(totalIncome) : "Not configured"}
            </h3>
            <small id="incomeCardSubtitle">
              {isPremium ? "Selected period" : "Income tracking not connected"}
            </small>
          </div>

          <div className="summary-icon">
            <i className="bi bi-wallet" />
          </div>
        </div>

        <div className="summary-card expense-card">
          <div>
            <span className="summary-label">Total Expense</span>
            <h3 id="totalExpense">{formatCurrency(totalExpense)}</h3>
            <small>Selected period</small>
          </div>

          <div className="summary-icon">
            <i className="bi bi-credit-card" />
          </div>
        </div>
      </div>
    </>
  );
}
