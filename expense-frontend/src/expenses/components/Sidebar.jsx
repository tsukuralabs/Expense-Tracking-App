import { useEffect, useRef } from "react";
import { useApp } from "../../context/AppContext";

export function Sidebar() {
  const {
    isPremium,
    dashboardView,
    setDashboardView,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    clearUserSession,
    setIsAuthenticated,
    setAuthView,
  } = useApp();

  const sidebarRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (e) => {
      if (
        window.innerWidth <= 992 &&
        mobileSidebarOpen &&
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target) &&
        !e.target.closest("#menuBtn")
      ) {
        setMobileSidebarOpen(false);
      }
    };

    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  const handleNavClick = (e, view) => {
    e.preventDefault();
    if ((view === "leaderboard" || view === "reports") && !isPremium) return;
    setMobileSidebarOpen(false);
    setDashboardView(view);
  };

  const handleLogout = (e) => {
    e.preventDefault();
    const confirmed = window.confirm("Are you sure you want to logout?");
    if (!confirmed) return;

    clearUserSession();
    setIsAuthenticated(false);
    setAuthView("login");
  };

  const handleSettings = (e) => {
    e.preventDefault();
    alert("Settings functionality is not implemented yet.");
  };

  return (
    <aside
      ref={sidebarRef}
      className={`sidebar${mobileSidebarOpen ? " mobile-open" : ""}`}
      id="sidebar"
    >
      <div className="sidebar-brand">
        <i className="bi bi-wallet2" />
        <span>Expense Tracker</span>
      </div>

      <nav className="sidebar-nav">
        <a
          href="#"
          className={`nav-link${dashboardView === "expenses" ? " active" : ""}`}
          id="expensesNavBtn"
          onClick={(e) => handleNavClick(e, "expenses")}
        >
          <i className="bi bi-house-door" />
          <span>Expenses</span>
        </a>

        {isPremium && (
          <a
            href="#"
            className={`nav-link${dashboardView === "leaderboard" ? " active" : ""}`}
            id="leaderboardBtn"
            onClick={(e) => handleNavClick(e, "leaderboard")}
          >
            <i className="bi bi-trophy" />
            <span>Leaderboard</span>
          </a>
        )}

        {isPremium && (
          <a
            href="#"
            className={`nav-link${dashboardView === "reports" ? " active" : ""}`}
            id="reportsNavBtn"
            onClick={(e) => handleNavClick(e, "reports")}
          >
            <i className="bi bi-file-earmark-bar-graph" />
            <span>Reports</span>
          </a>
        )}

        <a
          href="#"
          className="nav-link"
          id="settingsBtn"
          onClick={handleSettings}
        >
          <i className="bi bi-gear" />
          <span>Settings</span>
        </a>

        <a href="#" className="nav-link" id="logoutBtn" onClick={handleLogout}>
          <i className="bi bi-box-arrow-right" />
          <span>Logout</span>
        </a>
      </nav>
    </aside>
  );
}
