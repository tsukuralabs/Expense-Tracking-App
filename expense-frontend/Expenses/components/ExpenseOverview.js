import { state, getWeekBounds } from "../../js/script.js";
import { renderExpenses } from "./ExpenseList.js";
import { openAddIncomeModal } from "./IncomeModal.js";

export function ExpenseOverview() {
  return `
        <!-- PERIOD TABS -->
        <div class="period-tabs" id="overviewPeriodTabs">

            <button class="period-tab active" data-period="daily">
                Daily
            </button>

            <button class="period-tab${state.isPremium ? "" : " d-none"}" id="weeklyTabBtn" data-period="weekly">
                Weekly
            </button>

            <button class="period-tab" data-period="monthly">
                Monthly
            </button>

            <button class="period-tab" data-period="yearly">
                Yearly
            </button>

        </div>


        <!-- DATE NAVIGATION -->
        <div class="date-navigation">

            <button id="prevDate" aria-label="Previous date">
                <i class="bi bi-chevron-left"></i>
            </button>

            <div class="date-info">

                <strong id="selectedDateNumber">01</strong>

                <div>
                    <span id="selectedDateMonth">December, 2026</span>
                    <small id="selectedDateDay">Tuesday</small>
                </div>

            </div>

            <button id="nextDate" aria-label="Next date">
                <i class="bi bi-chevron-right"></i>
            </button>

            <button id="todayBtn" class="today-btn">
                Today
            </button>

        </div>


        <!-- SUMMARY CARDS -->
        <div class="summary-grid">

            <!-- INCOME CARD -->
            <div class="summary-card income-card">

                <div>
                    <div class="d-flex align-items-center gap-2">
                        <span class="summary-label">Total Income</span>
                        <button
                            type="button"
                            id="addIncomeOverviewBtn"
                            class="income-quick-add-btn${state.isPremium ? "" : " d-none"}"
                            title="Add Income"
                        >
                            <i class="bi bi-plus-lg"></i> Add
                        </button>
                    </div>
                    <h3 id="totalIncome">${state.isPremium ? "₹0.00" : "Not configured"}</h3>
                    <small id="incomeCardSubtitle">${state.isPremium ? "Selected period" : "Income tracking not connected"}</small>
                </div>

                <div class="summary-icon">
                    <i class="bi bi-wallet"></i>
                </div>

            </div>


            <!-- EXPENSE CARD -->
            <div class="summary-card expense-card">

                <div>
                    <span class="summary-label">Total Expense</span>
                    <h3 id="totalExpense">₹0.00</h3>
                    <small>Selected period</small>
                </div>

                <div class="summary-icon">
                    <i class="bi bi-credit-card"></i>
                </div>

            </div>

        </div>
    `;
}

export function updateDateDisplay() {
  const selectedDateNumber = document.getElementById("selectedDateNumber");
  const selectedDateMonth = document.getElementById("selectedDateMonth");
  const selectedDateDay = document.getElementById("selectedDateDay");
  if (!selectedDateNumber || !selectedDateMonth || !selectedDateDay) return;

  selectedDateNumber.textContent = String(
    state.selectedDate.getDate(),
  ).padStart(2, "0");

  if (state.currentPeriod === "daily") {
    selectedDateMonth.textContent = state.selectedDate.toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      },
    );

    selectedDateDay.textContent = state.selectedDate.toLocaleDateString(
      "en-IN",
      {
        weekday: "long",
      },
    );
  }

  if (state.currentPeriod === "weekly") {
    const { start, end } = getWeekBounds(state.selectedDate);
    const startText = start.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
    });
    const endText = end.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });

    selectedDateNumber.textContent = "WK";
    selectedDateMonth.textContent = `${startText} – ${endText}`;
    selectedDateDay.textContent = "Weekly Overview";
  }

  if (state.currentPeriod === "monthly") {
    selectedDateMonth.textContent = state.selectedDate.toLocaleDateString(
      "en-IN",
      {
        month: "long",
        year: "numeric",
      },
    );

    selectedDateDay.textContent = "Monthly Overview";
  }

  if (state.currentPeriod === "yearly") {
    selectedDateMonth.textContent = state.selectedDate.getFullYear();

    selectedDateDay.textContent = "Yearly Overview";
  }
}

export function initExpenseOverview() {
  const prevDateBtn = document.getElementById("prevDate");
  const nextDateBtn = document.getElementById("nextDate");
  const todayBtn = document.getElementById("todayBtn");
  const addIncomeOverviewBtn = document.getElementById("addIncomeOverviewBtn");
  const periodTabs = document.querySelectorAll("#overviewPeriodTabs .period-tab");

  function changeDate(direction) {
    if (state.currentPeriod === "daily") {
      state.selectedDate.setDate(state.selectedDate.getDate() + direction);
    } else if (state.currentPeriod === "weekly") {
      state.selectedDate.setDate(state.selectedDate.getDate() + direction * 7);
    } else if (state.currentPeriod === "monthly") {
      state.selectedDate.setMonth(state.selectedDate.getMonth() + direction);
    } else {
      state.selectedDate.setFullYear(
        state.selectedDate.getFullYear() + direction,
      );
    }

    updateDateDisplay();
    renderExpenses();
  }

  prevDateBtn.addEventListener("click", () => {
    changeDate(-1);
  });

  nextDateBtn.addEventListener("click", () => {
    changeDate(1);
  });

  todayBtn.addEventListener("click", () => {
    state.selectedDate = new Date();
    updateDateDisplay();
    renderExpenses();
  });

  if (addIncomeOverviewBtn) {
    addIncomeOverviewBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      openAddIncomeModal();
    });
  }

  periodTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (tab.dataset.period === "weekly" && !state.isPremium) return;

      periodTabs.forEach((item) => {
        item.classList.remove("active");
      });

      tab.classList.add("active");
      state.currentPeriod = tab.dataset.period;

      updateDateDisplay();
      renderExpenses();
    });
  });
}
