import { showLeaderboard } from "../../api.js";
import { state, formatCurrency, getProfileInitial } from "../../js/script.js";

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
                    <p>Users ranked from highest to lowest total expense</p>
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

            <div class="leaderboard-table-header">
                <span>Rank &amp; Name</span>
                <span>Total Expense</span>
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
  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expensesNavBtn = document.getElementById("expensesNavBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");

  if (expensesView) expensesView.classList.remove("d-none");
  if (leaderboardSection) leaderboardSection.classList.add("d-none");
  if (openExpenseFormBtn) openExpenseFormBtn.classList.remove("d-none");

  if (expensesNavBtn) expensesNavBtn.classList.add("active");
  if (leaderboardBtn) leaderboardBtn.classList.remove("active");
}

/**
 * Show the Leaderboard view (only for premium users) and load ranked data.
 */
export async function showLeaderboardView() {
  if (!state.isPremium) return;

  const expensesView = document.getElementById("expensesView");
  const leaderboardSection = document.getElementById("leaderboardSection");
  const openExpenseFormBtn = document.getElementById("openExpenseForm");
  const expensesNavBtn = document.getElementById("expensesNavBtn");
  const leaderboardBtn = document.getElementById("leaderboardBtn");

  if (expensesView) expensesView.classList.add("d-none");
  if (leaderboardSection) leaderboardSection.classList.remove("d-none");
  if (openExpenseFormBtn) openExpenseFormBtn.classList.add("d-none");

  if (expensesNavBtn) expensesNavBtn.classList.remove("active");
  if (leaderboardBtn) leaderboardBtn.classList.add("active");

  await loadLeaderboard();
}

/**
 * Reset leaderboard UI state (e.g., on logout).
 */
export function resetLeaderboard() {
  const leaderboardList = document.getElementById("leaderboardList");
  const leaderboardCount = document.getElementById("leaderboardCount");

  if (leaderboardList) leaderboardList.innerHTML = "";
  if (leaderboardCount) leaderboardCount.textContent = "0 Users";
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

  const leaderboardList = document.getElementById("leaderboardList");
  const leaderboardCount = document.getElementById("leaderboardCount");
  if (!leaderboardList) return;

  leaderboardList.innerHTML = `
    <li class="empty-state">
      <div class="spinner-border spinner-border-sm text-success me-2" role="status"></div>
      Loading leaderboard...
    </li>
  `;

  try {
    const response = await showLeaderboard();
    if (!response?.success) {
      throw new Error(response?.message || "Failed to load leaderboard.");
    }

    const rawEntries = Array.isArray(response.data) ? response.data : [];

    const entries = rawEntries
      .map((entry, index) => ({
        rank: Number(entry.rank) || index + 1,
        userId: entry.userId,
        username:
          String(entry.username || "").trim() ||
          (entry.userId ? `User #${entry.userId}` : "User"),
        totalSpent: Number(entry.totalSpent) || 0,
      }))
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
  if (!refreshBtn) return;

  refreshBtn.addEventListener("click", () => {
    if (!state.isPremium) return;
    loadLeaderboard();
  });
}
