import { state } from "../../js/script.js";
import { renderExpenses } from "./ExpenseList.js";

export function ExpenseOverview() {
  return `
        <!-- PERIOD TABS -->
        <div class="period-tabs">

            <button class="period-tab active" data-period="daily">
                Daily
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
                    <span class="summary-label">Total Income</span>
                    <h3>Not configured</h3>
                    <small>Income tracking not connected</small>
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
  const periodTabs = document.querySelectorAll(".period-tab");

  function changeDate(direction) {
    if (state.currentPeriod === "daily") {
      state.selectedDate.setDate(state.selectedDate.getDate() + direction);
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

  periodTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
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
