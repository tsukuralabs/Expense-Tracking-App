import { useApp } from "../../context/AppContext";
import { getProfileInitial } from "../../utils/expenseHelpers";
import { BuyPremium } from "./BuyPremium";

export { getProfileInitial };

export function Header() {
  const {
    username,
    isPremium,
    setMobileSidebarOpen,
    searchOpen,
    setSearchOpen,
    setSearchQuery,
  } = useApp();

  const initial = getProfileInitial(username);

  const handleToggleSearch = () => {
    if (searchOpen) {
      setSearchOpen(false);
      setSearchQuery("");
    } else {
      setSearchOpen(true);
    }
  };

  return (
    <>
      {isPremium && (
        <div
          className="premium-headline-banner"
          id="premiumHeadline"
          role="status"
        >
          <i className="bi bi-gem" />
          <h6 className="premium-headline-text mb-0">
            You are a premium user now
          </h6>
        </div>
      )}

      <header className="top-header">
        <div className="header-left">
          <button
            type="button"
            className="menu-btn"
            id="menuBtn"
            onClick={() => setMobileSidebarOpen((prev) => !prev)}
          >
            <i className="bi bi-list" />
          </button>

          <h5>Day to Day Expenses</h5>
        </div>

        <div className="header-actions">
          <BuyPremium />

          <button
            type="button"
            className="header-icon"
            aria-label="Notifications"
          >
            <i className="bi bi-bell" />
          </button>

          <button
            type="button"
            className="header-icon"
            aria-label="Search"
            id="searchBtn"
            onClick={handleToggleSearch}
          >
            <i className="bi bi-search" />
          </button>

          <div
            className={`profile-wrapper${isPremium ? " is-premium" : ""}`}
            id="profileWrapper"
          >
            <div
              className="profile-avatar"
              id="profileAvatar"
              title={username || "User"}
            >
              {initial}
            </div>
            {isPremium && (
              <span className="pro-badge" id="proBadge">
                pro
              </span>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
