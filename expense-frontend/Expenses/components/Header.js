import { renderExpenses } from "./ExpenseList.js";
import { updateDateDisplay } from "./ExpenseOverview.js";
import { BuyPremium, updateBuyPremiumUI } from "./BuyPremium.js";
import { showExpensesView } from "./leaderboard.js";
import { renderReports } from "./Reports.js";
import { state, getProfileInitial } from "../../js/script.js";

export { getProfileInitial };

/**
 * Sync header profile initial, golden pro ring/badge, and Buy Premium button.
 */
export function updateUserHeader() {
  const profileWrapper = document.getElementById("profileWrapper");
  const profileAvatar = document.getElementById("profileAvatar");
  const proBadge = document.getElementById("proBadge");
  const leaderboardBtn = document.getElementById("leaderboardBtn");
  const reportsNavBtn = document.getElementById("reportsNavBtn");
  const weeklyTabBtn = document.getElementById("weeklyTabBtn");
  const downloadExpensesBtn = document.getElementById("downloadExpensesBtn");
  const addIncomeOverviewBtn = document.getElementById("addIncomeOverviewBtn");

  const initial = getProfileInitial(state.username);
  const isPremium = Boolean(state.isPremium);

  if (profileAvatar) {
    profileAvatar.textContent = initial;
    profileAvatar.title = state.username ? state.username : "User";
  }

  if (profileWrapper) {
    profileWrapper.classList.toggle("is-premium", isPremium);
  }

  if (proBadge) {
    proBadge.classList.toggle("d-none", !isPremium);
  }

  if (leaderboardBtn) {
    leaderboardBtn.classList.toggle("d-none", !isPremium);
  }

  if (reportsNavBtn) {
    reportsNavBtn.classList.toggle("d-none", !isPremium);
  }

  if (weeklyTabBtn) {
    weeklyTabBtn.classList.toggle("d-none", !isPremium);
  }

  if (downloadExpensesBtn) {
    downloadExpensesBtn.classList.toggle("d-none", !isPremium);
  }

  if (addIncomeOverviewBtn) {
    addIncomeOverviewBtn.classList.toggle("d-none", !isPremium);
  }

  if (!isPremium) {
    if (state.currentPeriod === "weekly") {
      state.currentPeriod = "daily";
      document
        .querySelectorAll("#overviewPeriodTabs .period-tab")
        .forEach((tab) => {
          tab.classList.toggle("active", tab.dataset.period === "daily");
        });
      updateDateDisplay();
    }
    showExpensesView();
  }

  updateBuyPremiumUI(isPremium);

  if (document.getElementById("expenseList")) {
    renderExpenses();
  }
  if (isPremium && document.getElementById("reportsTableBody")) {
    renderReports();
  }
}

export function Header() {
  const initial = getProfileInitial(state.username);
  const isPremium = Boolean(state.isPremium);

  return `
        <div
            class="premium-headline-banner${isPremium ? "" : " d-none"}"
            id="premiumHeadline"
            role="status"
        >
            <i class="bi bi-gem"></i>
            <h6 class="premium-headline-text mb-0">You are a premium user now</h6>
        </div>

        <header class="top-header">

            <div class="header-left">

                <button class="menu-btn" id="menuBtn">
                    <i class="bi bi-list"></i>
                </button>

                <h5>Day to Day Expenses</h5>

            </div>

            <div class="header-actions">

                ${BuyPremium()}

                <button class="header-icon" aria-label="Notifications">
                    <i class="bi bi-bell"></i>
                </button>

                <button
                    class="header-icon"
                    aria-label="Search"
                    id="searchBtn"
                >
                    <i class="bi bi-search"></i>
                </button>

                <div class="profile-wrapper${isPremium ? " is-premium" : ""}" id="profileWrapper">
                    <div class="profile-avatar" id="profileAvatar">${initial}</div>
                    <span class="pro-badge${isPremium ? "" : " d-none"}" id="proBadge">pro</span>
                </div>

            </div>

        </header>
    `;
}

export function initHeader() {
  const menuBtn = document.getElementById("menuBtn");
  const sidebar = document.getElementById("sidebar");
  const searchBtn = document.getElementById("searchBtn");
  const searchWrapper = document.getElementById("searchWrapper");
  const expenseSearch = document.getElementById("expenseSearch");

  updateUserHeader();

  menuBtn.addEventListener("click", () => {
    sidebar.classList.toggle("mobile-open");
  });

  searchBtn.addEventListener("click", () => {
    searchWrapper.classList.toggle("d-none");

    if (!searchWrapper.classList.contains("d-none")) {
      expenseSearch.focus();
    } else {
      expenseSearch.value = "";
      renderExpenses();
    }
  });
}
