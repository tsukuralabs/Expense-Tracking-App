import { Auth } from "../auth/Auth.js";
import { initSignup } from "../auth/Signup.js";
import { initLogin } from "../auth/Login.js";
import { Dashboard } from "../Expenses/dashboard.js";
import { initSidebar } from "../Expenses/components/Sidebar.js";
import { initHeader } from "../Expenses/components/Header.js";
import {
  initExpenseOverview,
  updateDateDisplay,
} from "../Expenses/components/ExpenseOverview.js";
import {
  initExpenseList,
  loadExpenses,
} from "../Expenses/components/ExpenseList.js";
import { initExpenseModal } from "../Expenses/components/ExpenseModal.js";
import {
  state,
  showAuthSection,
  showSignupForm,
  showExpenseTracker,
} from "./script.js";

async function initializeApp() {
  // Render Authentication
  document.getElementById("authContainer").innerHTML = Auth();

  // Render Expense Dashboard
  document.getElementById("expenseDashboardContainer").innerHTML = Dashboard();

  // Initialize component event listeners
  initSignup();
  initLogin();
  initSidebar();
  initHeader();
  initExpenseOverview();
  initExpenseList();
  initExpenseModal();

  // Set initial view and load data
  updateDateDisplay();

  if (state.userId) {
    showExpenseTracker();
    await loadExpenses();
  } else {
    showAuthSection();
    showSignupForm();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
}
