import { renderExpenses } from "./ExpenseList.js";

export function Header() {
  return `
        <header class="top-header">

            <div class="header-left">

                <button class="menu-btn" id="menuBtn">
                    <i class="bi bi-list"></i>
                </button>

                <h5>Day to Day Expenses</h5>

            </div>

            <div class="header-actions">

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

                <div class="profile-avatar">R</div>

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
