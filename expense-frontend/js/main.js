import { getUserById } from "../api.js";
import { Auth } from "../auth/Auth.js";
import { initSignup } from "../auth/Signup.js";
import { initLogin } from "../auth/Login.js";
import { initForgotPassword } from "../auth/ForgotPassword.js";
import { initResetPassword, getResetIdFromUrl } from "../auth/ResetPassword.js";
import { Dashboard } from "../Expenses/dashboard.js";
import { initSidebar } from "../Expenses/components/Sidebar.js";
import { initHeader, updateUserHeader } from "../Expenses/components/Header.js";
import { initBuyPremium } from "../Expenses/components/BuyPremium.js";
import { initCheckout } from "../Expenses/components/Checkout.js";
import { initPaymentStatus } from "../Expenses/components/PaymentStatus.js";
import {
  initExpenseOverview,
  updateDateDisplay,
} from "../Expenses/components/ExpenseOverview.js";
import {
  initExpenseList,
  loadExpenses,
} from "../Expenses/components/ExpenseList.js";
import { initExpenseModal } from "../Expenses/components/ExpenseModal.js";
import { initIncomeModal } from "../Expenses/components/IncomeModal.js";
import { initLeaderboard } from "../Expenses/components/leaderboard.js";
import { initReports } from "../Expenses/components/Reports.js";
import { initDownload } from "../Expenses/components/Download.js";
import { initChatbot } from "../Expenses/components/Chatbot.js";
import {
  state,
  setUserSession,
  showAuthSection,
  showSignupForm,
  showLoginForm,
  showResetPasswordForm,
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
  initForgotPassword();
  initResetPassword();
  initSidebar();
  initHeader();
  initBuyPremium();
  initCheckout();
  initExpenseOverview();
  initExpenseList();
  initExpenseModal();
  initIncomeModal();
  initLeaderboard();
  initReports();
  initDownload();
  initChatbot();

  // Set initial view and load data
  updateDateDisplay();

  const resetId = getResetIdFromUrl();
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get("view");

  if (resetId) {
    showAuthSection();
    showResetPasswordForm();
    await initPaymentStatus();
  } else if (requestedView === "login") {
    params.delete("view");
    const query = params.toString();
    window.history.replaceState(
      {},
      document.title,
      `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
    );
    showAuthSection();
    showLoginForm();
    await initPaymentStatus();
  } else if (state.userId) {
    showExpenseTracker();
    await initPaymentStatus();
    try {
      const userData = await getUserById(state.userId);
      if (userData?.success && userData.user) {
        setUserSession({
          username: userData.user.username,
          isPremium: Boolean(userData.user.isPremium),
        });
        updateUserHeader();
      }
    } catch (error) {
      console.error("Failed to fetch user profile:", error);
    }
    await loadExpenses();
  } else {
    showAuthSection();
    showSignupForm();
    await initPaymentStatus();
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeApp);
} else {
  initializeApp();
}
