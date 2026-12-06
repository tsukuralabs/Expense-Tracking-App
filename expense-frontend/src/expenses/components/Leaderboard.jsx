import { useEffect, useMemo, useRef, useState } from "react";
import { useApp } from "../../context/AppContext";
import { useLeaderboard } from "../../customHooks/useLeaderboard";
import {
  formatCurrency,
  formatDateInputValue,
  getFilteredExpenses,
  getProfileInitial,
  getWeekBounds,
  matchesPeriod,
  parseDateValue,
} from "../../utils/expenseHelpers";

export function Leaderboard() {
  const { userId, username, isPremium, expenses } = useApp();

  const [period, setPeriod] = useState("all"); // 'all' | 'weekly' | 'monthly' | 'yearly'
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const periodInfo = useMemo(() => {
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
  }, [period, selectedDate]);

  const {
    data: rawEntries,
    responsePeriod,
    loading,
    error,
    refetch,
  } = useLeaderboard(isPremium, periodInfo.params);

  const isFirstExpensesRender = useRef(true);
  useEffect(() => {
    if (isFirstExpensesRender.current) {
      isFirstExpensesRender.current = false;
      return;
    }
    refetch();
  }, [expenses, refetch]);

  const { entries, showPeriodNotice } = useMemo(() => {
    const backendFiltered =
      period === "all" ||
      responsePeriod.toLowerCase() === period ||
      rawEntries.some((entry) => Array.isArray(entry.expenses));

    const currentUserPeriodTotal =
      period === "all"
        ? null
        : getFilteredExpenses(expenses, period, selectedDate).reduce(
            (sum, exp) => sum + (Number(exp.amount) || 0),
            0,
          );

    let hasCurrentUser = false;

    const normalized = rawEntries.map((entry, index) => {
      const isCurrentUser =
        userId !== null && Number(entry.userId) === Number(userId);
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
        } else if (
          !backendFiltered &&
          isCurrentUser &&
          currentUserPeriodTotal !== null
        ) {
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
      userId !== null
    ) {
      normalized.push({
        rank: normalized.length + 1,
        userId,
        username: username || `User #${userId}`,
        totalSpent: currentUserPeriodTotal || 0,
      });
    }

    const sorted = normalized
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

    return {
      entries: sorted,
      showPeriodNotice: !error && period !== "all" && !backendFiltered,
    };
  }, [rawEntries, responsePeriod, period, selectedDate, expenses, userId, username, error]);

  const shiftDate = (direction) => {
    if (!isPremium) return;
    setSelectedDate((prev) => {
      const next = new Date(prev);
      if (period === "weekly") {
        next.setDate(next.getDate() + direction * 7);
      } else if (period === "monthly") {
        next.setMonth(next.getMonth() + direction);
      } else if (period === "yearly") {
        next.setFullYear(next.getFullYear() + direction);
      }
      return next;
    });
  };

  return (
    <section id="leaderboardSection" className="leaderboard-section">
      <div className="leaderboard-heading">
        <div>
          <h5>
            <i className="bi bi-trophy-fill text-warning me-2" />
            Leaderboard
          </h5>
          <p id="leaderboardSubtitle">{periodInfo.headingSubtitle}</p>
        </div>

        <div className="d-flex align-items-center gap-2">
          <span id="leaderboardCount" className="expense-count">
            {entries.length} {entries.length === 1 ? "User" : "Users"}
          </span>
          <button
            type="button"
            id="refreshLeaderboardBtn"
            className="leaderboard-refresh-btn"
            aria-label="Refresh leaderboard"
            title="Refresh leaderboard"
            onClick={refetch}
          >
            <i className="bi bi-arrow-clockwise" />
          </button>
        </div>
      </div>

      <div className="period-tabs leaderboard-period-tabs" id="leaderboardPeriodTabs">
        {[
          { key: "all", label: "All Time" },
          { key: "weekly", label: "Weekly" },
          { key: "monthly", label: "Monthly" },
          { key: "yearly", label: "Yearly" },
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

      {periodInfo.showNav && (
        <div className="date-navigation leaderboard-date-nav" id="leaderboardDateNav">
          <button
            type="button"
            id="leaderboardPrevDate"
            aria-label="Previous period"
            onClick={() => shiftDate(-1)}
          >
            <i className="bi bi-chevron-left" />
          </button>

          <div className="date-info">
            <strong id="leaderboardDateBadge">{periodInfo.badge}</strong>
            <div>
              <span id="leaderboardDateTitle">{periodInfo.title}</span>
              <small id="leaderboardDateSubtitle">{periodInfo.dateSubtitle}</small>
            </div>
          </div>

          <button
            type="button"
            id="leaderboardNextDate"
            aria-label="Next period"
            onClick={() => shiftDate(1)}
          >
            <i className="bi bi-chevron-right" />
          </button>

          <button
            type="button"
            id="leaderboardTodayBtn"
            className="today-btn"
            onClick={() => setSelectedDate(new Date())}
          >
            {periodInfo.todayLabel}
          </button>
        </div>
      )}

      {showPeriodNotice && (
        <div
          id="leaderboardPeriodNotice"
          className="leaderboard-period-notice"
          role="status"
        >
          <i className="bi bi-info-circle" />
          <span id="leaderboardPeriodNoticeText">
            Your total is filtered for this period; other users&apos; totals
            reflect overall backend data until period filtering is added on the
            server.
          </span>
        </div>
      )}

      <div className="leaderboard-table-header">
        <span>Rank &amp; Name</span>
        <span id="leaderboardColumnLabel">{periodInfo.columnLabel}</span>
      </div>

      <ul id="leaderboardList" className="leaderboard-list">
        {loading ? (
          <li className="empty-state">
            <div
              className="spinner-border spinner-border-sm text-success me-2"
              role="status"
            />
            Loading leaderboard...
          </li>
        ) : error ? (
          <li className="empty-state">
            Unable to load leaderboard. Please try again.
          </li>
        ) : entries.length === 0 ? (
          <li className="empty-state">
            <i className="bi bi-trophy fs-2 d-block mb-2" />
            <strong>No leaderboard data available</strong>
            <p className="mb-0 mt-2">Add expenses to see user rankings.</p>
          </li>
        ) : (
          entries.map((entry) => {
            const isCurrentUser =
              userId !== null && Number(entry.userId) === Number(userId);
            const rankClass = entry.rank <= 3 ? ` rank-${entry.rank}` : "";
            const topRankClass = entry.rank <= 3 ? ` top-${entry.rank}` : "";

            return (
              <li
                key={`${entry.userId ?? "u"}-${entry.rank}`}
                className={`leaderboard-item${rankClass}${isCurrentUser ? " is-current-user" : ""}`}
              >
                <div className="leaderboard-user">
                  <span className={`leaderboard-rank${topRankClass}`}>
                    #{entry.rank}
                  </span>
                  <div className="leaderboard-avatar">
                    {getProfileInitial(entry.username)}
                  </div>
                  <div className="leaderboard-name-wrapper">
                    <span className="leaderboard-name">{entry.username}</span>
                    {isCurrentUser && (
                      <span className="leaderboard-you-badge">You</span>
                    )}
                  </div>
                </div>

                <span className="leaderboard-total">
                  {formatCurrency(entry.totalSpent)}
                </span>
              </li>
            );
          })
        )}
      </ul>
    </section>
  );
}
