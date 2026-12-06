import {
    state,
    clearUserSession,
    formatCurrency,
    showAuthSection,
    showLoginForm,
} from "../../js/script.js";
import { resetForm } from "./ExpenseModal.js";
import { resetIncomeForm } from "./IncomeModal.js";
import { updateUserHeader } from "./Header.js";
import {
    showExpensesView,
    showLeaderboardView,
    resetLeaderboard,
} from "./leaderboard.js";
import { showReportsView, resetReports } from "./Reports.js";
import { resetChatbot } from "./Chatbot.js";

export function Sidebar() {
    return `
        <aside class="sidebar" id="sidebar">

            <div class="sidebar-brand">
                <i class="bi bi-wallet2"></i>
                <span>Expense Tracker</span>
            </div>

            <nav class="sidebar-nav">

                <a href="#" class="nav-link active" id="expensesNavBtn">
                    <i class="bi bi-house-door"></i>
                    <span>Expenses</span>
                </a>

                <a href="#" class="nav-link${state.isPremium ? "" : " d-none"}" id="leaderboardBtn">
                    <i class="bi bi-trophy"></i>
                    <span>Leaderboard</span>
                </a>

                <a href="#" class="nav-link${state.isPremium ? "" : " d-none"}" id="reportsNavBtn">
                    <i class="bi bi-file-earmark-bar-graph"></i>
                    <span>Reports</span>
                </a>

                <a href="#" class="nav-link" id="settingsBtn">
                    <i class="bi bi-gear"></i>
                    <span>Settings</span>
                </a>

                <a href="#" class="nav-link" id="logoutBtn">
                    <i class="bi bi-box-arrow-right"></i>
                    <span>Logout</span>
                </a>

            </nav>

        </aside>
    `;
}

export function initSidebar() {
    const sidebar = document.getElementById("sidebar");
    const menuBtn = document.getElementById("menuBtn");
    const expensesNavBtn = document.getElementById("expensesNavBtn");
    const leaderboardBtn = document.getElementById("leaderboardBtn");
    const reportsNavBtn = document.getElementById("reportsNavBtn");
    const logoutBtn = document.getElementById("logoutBtn");
    const settingsBtn = document.getElementById("settingsBtn");

    document.addEventListener("click", (e) => {
        if (
            window.innerWidth <= 992 &&
            !sidebar.contains(e.target) &&
            !menuBtn.contains(e.target)
        ) {
            sidebar.classList.remove("mobile-open");
        }
    });

    logoutBtn.addEventListener("click", (e) => {
        e.preventDefault();

        const confirmed = confirm("Are you sure you want to logout?");
        if (!confirmed) return;

        // Clear user session
        clearUserSession();
        updateUserHeader();

        // Reset forms
        document.getElementById("signupForm").reset();
        document.getElementById("loginForm").reset();

        resetForm();
        resetIncomeForm();

        document.getElementById("expenseSearch").value = "";
        document.getElementById("searchWrapper").classList.add("d-none");
        sidebar.classList.remove("mobile-open");

        // Reset dashboard
        document.getElementById("expenseList").innerHTML = "";
        document.getElementById("totalExpense").textContent = formatCurrency(0);
        document.getElementById("expenseCount").textContent = "0 Transactions";
        resetLeaderboard();
        resetReports();
        resetChatbot();

        // Return to login screen
        showAuthSection();
        showLoginForm();
    });

    expensesNavBtn.addEventListener("click", (e) => {
        e.preventDefault();
        sidebar.classList.remove("mobile-open");
        showExpensesView();
    });

    leaderboardBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (!state.isPremium) return;
        sidebar.classList.remove("mobile-open");
        showLeaderboardView();
    });

    reportsNavBtn.addEventListener("click", (e) => {
        e.preventDefault();
        if (!state.isPremium) return;
        sidebar.classList.remove("mobile-open");
        showReportsView();
    });

    settingsBtn.addEventListener("click", (e) => {
        e.preventDefault();
        alert("Settings functionality is not implemented yet.");
    });
}
