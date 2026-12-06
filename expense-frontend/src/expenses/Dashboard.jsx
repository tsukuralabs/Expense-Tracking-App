import { useApp } from "../context/AppContext";
import { Chatbot, ChatbotToggleButton } from "./components/Chatbot";
import { Checkout } from "./components/Checkout";
import { ExpenseList } from "./components/ExpenseList";
import { ExpenseModal } from "./components/ExpenseModal";
import { ExpenseOverview } from "./components/ExpenseOverview";
import { Header } from "./components/Header";
import { IncomeModal } from "./components/IncomeModal";
import { Leaderboard } from "./components/Leaderboard";
import { Reports } from "./components/Reports";
import { Sidebar } from "./components/Sidebar";

export function Dashboard() {
  const { dashboardView, isPremium, openAddExpenseModal } = useApp();

  return (
    <div id="expenseSection" className="dashboard">
      <Sidebar />

      <main className="main-content">
        <Header />

        <div className="dashboard-content">
          {dashboardView === "expenses" && (
            <div id="expensesView">
              <ExpenseOverview />
              <ExpenseList />
            </div>
          )}

          {dashboardView === "leaderboard" && isPremium && <Leaderboard />}

          {dashboardView === "reports" && isPremium && <Reports />}
        </div>
      </main>

      <div className="floating-actions">
        {dashboardView === "expenses" && (
          <button
            type="button"
            className="floating-add-btn"
            id="openExpenseForm"
            aria-label="Add expense"
            onClick={openAddExpenseModal}
          >
            <i className="bi bi-plus-lg" />
          </button>
        )}

        <ChatbotToggleButton />
      </div>

      <Chatbot />
      <ExpenseModal />
      <IncomeModal />
      <Checkout />
    </div>
  );
}
