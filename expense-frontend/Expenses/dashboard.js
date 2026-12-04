import { Sidebar } from "./components/Sidebar.js";
import { Header } from "./components/Header.js";
import { ExpenseOverview } from "./components/ExpenseOverview.js";
import { ExpenseList } from "./components/ExpenseList.js";
import { ExpenseModal } from "./components/ExpenseModal.js";
import { Checkout } from "./components/Checkout.js";
import { PaymentStatus } from "./components/PaymentStatus.js";
import { Leaderboard } from "./components/leaderboard.js";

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
                </div>
            </main>

            <!-- FLOATING ADD BUTTON -->
            <button
                type="button"
                class="floating-add-btn"
                id="openExpenseForm"
                aria-label="Add expense"
            >
                <i class="bi bi-plus-lg"></i>
            </button>

            <!-- EXPENSE MODAL -->
            ${ExpenseModal()}

            <!-- PREMIUM CHECKOUT MODAL -->
            ${Checkout()}
        </div>

        <!-- PAYMENT STATUS MODAL -->
        ${PaymentStatus()}
    `;
}
