import { Sidebar } from "./components/Sidebar.js";
import { Header } from "./components/Header.js";
import { ExpenseOverview } from "./components/ExpenseOverview.js";
import { ExpenseList } from "./components/ExpenseList.js";
import { ExpenseModal } from "./components/ExpenseModal.js";
import { IncomeModal } from "./components/IncomeModal.js";
import { Checkout } from "./components/Checkout.js";
import { PaymentStatus } from "./components/PaymentStatus.js";
import { Leaderboard } from "./components/leaderboard.js";
import { Reports } from "./components/Reports.js";
import { Chatbot, ChatbotToggleButton } from "./components/Chatbot.js";

export function Dashboard() {
    return `
        <div id="expenseSection" class="dashboard d-none">
            <!-- SIDEBAR -->
            ${Sidebar()}

            <!-- MAIN CONTENT -->
            <main class="main-content">

                <!-- HEADER -->
                ${Header()}

                <!-- DASHBOARD CONTENT -->
                <div class="dashboard-content">

                    <!-- EXPENSES VIEW -->
                    <div id="expensesView">
                        <!-- EXPENSE OVERVIEW -->
                        ${ExpenseOverview()}

                        <!-- EXPENSE LIST -->
                        ${ExpenseList()}
                    </div>

                    <!-- LEADERBOARD VIEW -->
                    ${Leaderboard()}

                    <!-- REPORTS VIEW (PREMIUM ONLY) -->
                    ${Reports()}
                </div>
            </main>

            <!-- FLOATING ACTION BUTTONS (BOTTOM RIGHT) -->
            <div class="floating-actions">
                <button
                    type="button"
                    class="floating-add-btn"
                    id="openExpenseForm"
                    aria-label="Add expense"
                >
                    <i class="bi bi-plus-lg"></i>
                </button>

                ${ChatbotToggleButton()}
            </div>

            <!-- AI CHATBOT WINDOW -->
            ${Chatbot()}

            <!-- EXPENSE MODAL -->
            ${ExpenseModal()}

            <!-- INCOME MODAL (PREMIUM ONLY) -->
            ${IncomeModal()}

            <!-- PREMIUM CHECKOUT MODAL -->
            ${Checkout()}
        </div>

        <!-- PAYMENT STATUS MODAL -->
        ${PaymentStatus()}
    `;
}
