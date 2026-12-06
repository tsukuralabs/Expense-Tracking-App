import { showLeaderboard } from "../../api.js";
import {
  state,
  formatCurrency,
  formatDateInputValue,
  getFilteredExpenses,
  getProfileInitial,
  getWeekBounds,
  matchesPeriod,
  parseDateValue,
} from "../../js/script.js";

const leaderboardState = {
  period: "all", // 'all' | 'weekly' | 'monthly' | 'yearly'
  selectedDate: new Date(),
};

/**
 * Render the Leaderboard section markup.
 */
export function Leaderboard() {
  return `
        <section id="leaderboardSection" class="leaderboard-section d-none">

            <div class="leaderboard-heading">

                <div>
                    <h5>
                        <i class="bi bi-trophy-fill text-warning me-2"></i>Leaderboard
                    </h5>
                    <p id="leaderboardSubtitle">Users ranked from highest to lowest total expense</p>
                </div>

                <div class="d-flex align-items-center gap-2">
                    <span id="leaderboardCount" class="expense-count">
                        0 Users
                    </span>
                    <button
                        type="button"
                        id="refreshLeaderboardBtn"
                        class="leaderboard-refresh-btn"
                        aria-label="Refresh leaderboard"
                        title="Refresh leaderboard"
                    >
                        <i class="bi bi-arrow-clockwise"></i>
                    </button>
                </div>

            </div>

            <!-- LEADERBOARD PERIOD TABS -->
            <div class="period-tabs leaderboard-period-tabs" id="leaderboardPeriodTabs">
                <button type="button" class="period-tab active" data-leaderboard-period="all">
                    All Time
                </button>
                <button type="button" class="period-tab" data-leaderboard-period="weekly">
                    Weekly
                </button>
                <button type="button" class="period-tab" data-leaderboard-period="monthly">
                    Monthly
                </button>
                <button type="button" class="period-tab" data-leaderboard-period="yearly">
                    Yearly
                </button>
            </div>

            <!-- LEADERBOARD PERIOD DATE NAVIGATION -->
            <div class="date-navigation leaderboard-date-nav d-none" id="leaderboardDateNav">
                <button type="button" id="leaderboardPrevDate" aria-label="Previous period">
                    <i class="bi bi-chevron-left"></i>
                </button>

                <div class="date-info">
                    <strong id="leaderboardDateBadge">WK</strong>
                    <div>
                        <span id="leaderboardDateTitle">This Week</span>
                        <small id="leaderboardDateSubtitle">Weekly Overview</small>
                    </div>
                </div>

                <button type="button" id="leaderboardNextDate" aria-label="Next period">
                    <i class="bi bi-chevron-right"></i>
                </button>

                <button type="button" id="leaderboardTodayBtn" class="today-btn">
                    This Week
                </button>
            </div>

            <div id="leaderboardPeriodNotice" class="leaderboard-period-notice d-none" role="status">
                <i class="bi bi-info-circle"></i>
                <span id="leaderboardPeriodNoticeText"></span>
            </div>

            <div class="leaderboard-table-header">
                <span>Rank &amp; Name</span>
                <span id="leaderboardColumnLabel">Total Expense</span>
            </div>

            <ul id="leaderboardList" class="leaderboard-list">
                <!-- Dynamically rendered -->
            </ul>

        </section>
    `;
}

/**
 * Show the Expenses view and hide the Leaderboard view.
 */
export function showExpensesView() {
  const expensesView = document.getElementById("expensesView");
  const leaderboardSection = document.getElementById("leaderboardSection");
  const reportsSection = document.getElementById("reportsSection");
  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expensesNavBtn = document.getElementById("expensesNavBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");
  const reportsNavBtn = document.getElementById("reportsNavBtn");

  if (expensesView) expensesView.classList.remove("d-none");
  if (leaderboardSection) leaderboardSection.classList.add("d-none");
  if (reportsSection) reportsSection.classList.add("d-none");
  if (openExpenseFormBtn) openExpenseFormBtn.classList.remove("d-none");

  if (expensesNavBtn) expensesNavBtn.classList.add("active");
  if (leaderboardBtn) leaderboardBtn.classList.remove("active");
  if (reportsNavBtn) reportsNavBtn.classList.remove("active");
}

/**
 * Show the Leaderboard view (only for premium users) and load ranked data.
 */
export async function showLeaderboardView() {
  if (!state.isPremium) return;

  const expensesView = document.getElementById("expensesView");
  const leaderboardSection = document.getElementById("leaderboardSection");
  const reportsSection = document.getElementById("reportsSection");
  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expensesNavBtn = document.getElementById("expensesNavBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");
  const reportsNavBtn = document.getElementById("reportsNavBtn");

  if (expensesView) expensesView.classList.add("d-none");
  if (leaderboardSection) leaderboardSection.classList.remove("d-none");
  if (reportsSection) reportsSection.classList.add("d-none");
  if (openExpenseFormBtn) openExpenseFormBtn.classList.add("d-none");

  if (expensesNavBtn) expensesNavBtn.classList.remove("active");
  if (leaderboardBtn) leaderboardBtn.classList.add("active");
  if (reportsNavBtn) reportsNavBtn.classList.remove("active");

  await loadLeaderboard();
}

function getLeaderboardPeriodInfo() {
  const { period, selectedDate } = leaderboardState;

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
      period,
      showNav: true,
      badge: "WK",
      title: `${startText} – ${endText}`,
      dateSubtitle: "Weekly Leaderboard (Mon – Sun)",
      headingSubtitle: `Users ranked by weekly spending (${startText} – ${endText})`,
      columnLabel: "Weekly Expense",
      todayLabel: "This Week",
      params: {
        period: "weekly",
        startDate: formatDateInputValue(start),
        endDate: formatDateInputValue(end),
      },
    };
  }

  if (period === "monthly") {
    const start = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth(),
      1,
    );
    const end = new Date(
      selectedDate.getFullYear(),
      selectedDate.getMonth() + 1,
      0,
    );
    const monthYear = selectedDate.toLocaleDateString("en-IN", {
      month: "long",
      year: "numeric",
    });

    return {
      period,
      showNav: true,
      badge: selectedDate
        .toLocaleDateString("en-IN", { month: "short" })
        .toUpperCase(),
      title: monthYear,
      dateSubtitle: "Monthly Leaderboard",
      headingSubtitle: `Users ranked by monthly spending (${monthYear})`,
      columnLabel: "Monthly Expense",
      todayLabel: "This Month",
      params: {
        period: "monthly",
        startDate: formatDateInputValue(start),
        endDate: formatDateInputValue(end),
      },
    };
  }

  if (period === "yearly") {
    const year = selectedDate.getFullYear();
    const start = new Date(year, 0, 1);
    const end = new Date(year, 11, 31);

    return {
      period,
      showNav: true,
      badge: String(year),
      title: String(year),
      dateSubtitle: "Yearly Leaderboard",
      headingSubtitle: `Users ranked by yearly spending (${year})`,
      columnLabel: "Yearly Expense",
      todayLabel: "This Year",
      params: {
        period: "yearly",
        startDate: formatDateInputValue(start),
        endDate: formatDateInputValue(end),
      },
    };
  }

  return {
    period: "all",
    showNav: false,
    badge: "ALL",
    title: "All Time",
    dateSubtitle: "Overall Leaderboard",
    headingSubtitle: "Users ranked from highest to lowest total expense",
    columnLabel: "Total Expense",
    todayLabel: "Today",
    params: {},
  };
}

function updateLeaderboardPeriodUI() {
  const info = getLeaderboardPeriodInfo();

  const subtitleEl = document.getElementById("leaderboardSubtitle");
  const columnLabelEl = document.getElementById("leaderboardColumnLabel");
  const dateNavEl = document.getElementById("leaderboardDateNav");
  const badgeEl = document.getElementById("leaderboardDateBadge");
  const titleEl = document.getElementById("leaderboardDateTitle");
  const dateSubtitleEl = document.getElementById("leaderboardDateSubtitle");
  const todayBtn = document.getElementById("leaderboardTodayBtn");

  if (subtitleEl) subtitleEl.textContent = info.headingSubtitle;
  if (columnLabelEl) columnLabelEl.textContent = info.columnLabel;
  if (dateNavEl) dateNavEl.classList.toggle("d-none", !info.showNav);
  if (badgeEl) badgeEl.textContent = info.badge;
  if (titleEl) titleEl.textContent = info.title;
  if (dateSubtitleEl) dateSubtitleEl.textContent = info.dateSubtitle;
  if (todayBtn) todayBtn.textContent = info.todayLabel;

  document
    .querySelectorAll("#leaderboardPeriodTabs .period-tab")
    .forEach((tab) => {
      tab.classList.toggle(
        "active",
        tab.dataset.leaderboardPeriod === info.period,
      );
    });
}

/**
 * Reset leaderboard UI state (e.g., on logout).
 */
export function resetLeaderboard() {
  leaderboardState.period = "all";
  leaderboardState.selectedDate = new Date();
  updateLeaderboardPeriodUI();

  const leaderboardList = document.getElementById("leaderboardList");
  const leaderboardCount = document.getElementById("leaderboardCount");
  const noticeEl = document.getElementById("leaderboardPeriodNotice");

  if (leaderboardList) leaderboardList.innerHTML = "";
  if (leaderboardCount) leaderboardCount.textContent = "0 Users";
  if (noticeEl) noticeEl.classList.add("d-none");
  showExpensesView();
}

function renderLeaderboardItem(entry, leaderboardList) {
  const rank = entry.rank;
  const isCurrentUser =
    state.userId !== null && Number(entry.userId) === Number(state.userId);

  const li = document.createElement("li");
  li.className = `leaderboard-item${rank <= 3 ? ` rank-${rank}` : ""}${isCurrentUser ? " is-current-user" : ""}`;

  // LEFT SIDE: Rank + Avatar + Name
  const userInfo = document.createElement("div");
  userInfo.className = "leaderboard-user";

  const rankBadge = document.createElement("span");
  rankBadge.className = `leaderboard-rank${rank <= 3 ? ` top-${rank}` : ""}`;
  rankBadge.textContent = `#${rank}`;

  const avatar = document.createElement("div");
  avatar.className = "leaderboard-avatar";
  avatar.textContent = getProfileInitial(entry.username);

  const nameWrapper = document.createElement("div");
  nameWrapper.className = "leaderboard-name-wrapper";

  const nameEl = document.createElement("span");
  nameEl.className = "leaderboard-name";
  nameEl.textContent = entry.username;
  nameWrapper.appendChild(nameEl);

  if (isCurrentUser) {
    const youBadge = document.createElement("span");
    youBadge.className = "leaderboard-you-badge";
    youBadge.textContent = "You";
    nameWrapper.appendChild(youBadge);
  }

  userInfo.appendChild(rankBadge);
  userInfo.appendChild(avatar);
  userInfo.appendChild(nameWrapper);

  // RIGHT SIDE: Total Expense
  const totalEl = document.createElement("span");
  totalEl.className = "leaderboard-total";
  totalEl.textContent = formatCurrency(entry.totalSpent);

  li.appendChild(userInfo);
  li.appendChild(totalEl);

  leaderboardList.appendChild(li);
}

/**
 * Fetch leaderboard data from GET /premium/showLeaderboard and render ranked users.
 */
export async function loadLeaderboard() {
  if (!state.isPremium) return;

  updateLeaderboardPeriodUI();

  const leaderboardList = document.getElementById("leaderboardList");
  const leaderboardCount = document.getElementById("leaderboardCount");
  const noticeEl = document.getElementById("leaderboardPeriodNotice");
  const noticeTextEl = document.getElementById("leaderboardPeriodNoticeText");
  if (!leaderboardList) return;

  const periodInfo = getLeaderboardPeriodInfo();
  const { period, selectedDate } = leaderboardState;

  leaderboardList.innerHTML = `
    <li class="empty-state">
      <div class="spinner-border spinner-border-sm text-success me-2" role="status"></div>
      Loading leaderboard...
    </li>
  `;

  try {
    const response = await showLeaderboard(periodInfo.params);
    if (!response?.success) {
      throw new Error(response?.message || "Failed to load leaderboard.");
    }

    const rawEntries = Array.isArray(response.data) ? response.data : [];
    const backendFiltered =
      period === "all" ||
      String(response.period || "").toLowerCase() === period ||
      rawEntries.some((entry) => Array.isArray(entry.expenses));

    const currentUserPeriodTotal =
      period === "all"
        ? null
        : getFilteredExpenses(period, selectedDate).reduce(
            (sum, exp) => sum + (Number(exp.amount) || 0),
            0,
          );

    let hasCurrentUser = false;

    const normalized = rawEntries.map((entry, index) => {
      const isCurrentUser =
        state.userId !== null && Number(entry.userId) === Number(state.userId);
      if (isCurrentUser) hasCurrentUser = true;

      let totalSpent = Number(entry.totalSpent) || 0;

      if (period !== "all") {
        if (Array.isArray(entry.expenses)) {
          totalSpent = entry.expenses.reduce((sum, exp) => {
            const expDate = parseDateValue(
              exp.date || exp.createdAt || exp.created_at,
            );
            if (!matchesPeriod(expDate, period, selectedDate)) return sum;
            return sum + (Number(exp.amount) || 0);
          }, 0);
        } else if (!backendFiltered && isCurrentUser && currentUserPeriodTotal !== null) {
          totalSpent = currentUserPeriodTotal;
        }
      }

      return {
        rank: Number(entry.rank) || index + 1,
        userId: entry.userId,
        username:
          String(entry.username || "").trim() ||
          (entry.userId ? `User #${entry.userId}` : "User"),
        totalSpent,
      };
    });

    if (
      period !== "all" &&
      !backendFiltered &&
      !hasCurrentUser &&
      state.userId !== null
    ) {
      normalized.push({
        rank: normalized.length + 1,
        userId: state.userId,
        username: state.username || `User #${state.userId}`,
        totalSpent: currentUserPeriodTotal || 0,
      });
    }

    const entries = normalized
      .sort(
        (a, b) =>
          b.totalSpent - a.totalSpent ||
          a.rank - b.rank ||
          a.username.localeCompare(b.username),
      )
      .map((entry, index) => ({
        ...entry,
        rank: index + 1,
      }));

    if (noticeEl && noticeTextEl) {
      if (period !== "all" && !backendFiltered) {
        noticeTextEl.textContent =
          "Your total is filtered for this period; other users' totals reflect overall backend data until period filtering is added on the server.";
        noticeEl.classList.remove("d-none");
      } else {
        noticeEl.classList.add("d-none");
      }
    }

    if (leaderboardCount) {
      leaderboardCount.textContent = `${entries.length} ${entries.length === 1 ? "User" : "Users"}`;
    }

    leaderboardList.innerHTML = "";

    if (entries.length === 0) {
      leaderboardList.innerHTML = `
        <li class="empty-state">
          <i class="bi bi-trophy fs-2 d-block mb-2"></i>
          <strong>No leaderboard data available</strong>
          <p class="mb-0 mt-2">Add expenses to see user rankings.</p>
        </li>
      `;
      return;
    }

    entries.forEach((entry) => {
      renderLeaderboardItem(entry, leaderboardList);
    });
  } catch (error) {
    console.error("Failed to load leaderboard:", error);
    if (noticeEl) noticeEl.classList.add("d-none");
    leaderboardList.innerHTML = `
      <li class="empty-state">
        Unable to load leaderboard. Please try again.
      </li>
    `;
  }
}

/**
 * Initialize Leaderboard interactions.
 */
export function initLeaderboard() {
  const refreshBtn = document.getElementById("refreshLeaderboardBtn");
  const periodTabs = document.querySelectorAll(
    "#leaderboardPeriodTabs .period-tab",
  );
  const prevBtn = document.getElementById("leaderboardPrevDate");
  const nextBtn = document.getElementById("leaderboardNextDate");
  const todayBtn = document.getElementById("leaderboardTodayBtn");

  updateLeaderboardPeriodUI();

  if (refreshBtn) {
    refreshBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      loadLeaderboard();
    });
  }

  periodTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      if (!state.isPremium) return;
      leaderboardState.period = tab.dataset.leaderboardPeriod || "all";
      loadLeaderboard();
    });
  });

  function shiftDate(direction) {
    if (!state.isPremium) return;
    if (leaderboardState.period === "weekly") {
      leaderboardState.selectedDate.setDate(
        leaderboardState.selectedDate.getDate() + direction * 7,
      );
    } else if (leaderboardState.period === "monthly") {
      leaderboardState.selectedDate.setMonth(
        leaderboardState.selectedDate.getMonth() + direction,
      );
    } else if (leaderboardState.period === "yearly") {
      leaderboardState.selectedDate.setFullYear(
        leaderboardState.selectedDate.getFullYear() + direction,
      );
    }
    loadLeaderboard();
  }

  if (prevBtn) prevBtn.addEventListener("click", () => shiftDate(-1));
  if (nextBtn) nextBtn.addEventListener("click", () => shiftDate(1));
  if (todayBtn) {
    todayBtn.addEventListener("click", () => {
      if (!state.isPremium) return;
      leaderboardState.selectedDate = new Date();
      loadLeaderboard();
    });
  }

  window.addEventListener("expensesUpdated", () => {
    const leaderboardSection = document.getElementById("leaderboardSection");
    if (
      state.isPremium &&
      leaderboardSection &&
      !leaderboardSection.classList.contains("d-none")
    ) {
      loadLeaderboard();
    }
  });
}
