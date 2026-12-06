import {
  state,
  formatDateInputValue,
  formatDisplayDate,
} from "../../js/script.js";
import {
  getReportsPeriodInfo,
  getVisibleReportTransactions,
} from "./Reports.js";

function escapeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Render the Download button markup.
 */
export function Download({
  id = "downloadReportBtn",
  className = "btn btn-success btn-sm reports-download-btn",
  title = "Download expenses & income report",
  label = "Download",
  hidden = false,
} = {}) {
  const hiddenClass = hidden ? " d-none" : "";
  return `
        <button
            type="button"
            id="${id}"
            class="${className}${hiddenClass}"
            title="${title}"
        >
            <i class="bi bi-download"></i>
            <span>${label}</span>
        </button>
    `;
}

/**
 * Export transactions to a downloadable CSV report on the frontend.
 */
export function downloadTransactionsCSV({
  transactions = [],
  periodLabel = "All Time",
  filename = `expense-income-report-${formatDateInputValue(new Date())}.csv`,
} = {}) {
  if (!state.isPremium) return false;

  if (!transactions.length) {
    alert("No expenses or incomes found for this period to download.");
    return false;
  }

  let totalIncome = 0;
  let totalExpense = 0;

  const rows = [
    ["Day to Day Expenses - Financial Report"],
    ["User", state.username || "Premium User"],
    ["Period", periodLabel],
    ["Generated On", formatDisplayDate(new Date())],
    [],
    ["Date", "Type", "Description", "Category", "Income (INR)", "Expense (INR)"],
  ];

  transactions.forEach((tx) => {
    const isIncome = tx.type === "income";
    const amount = Number(tx.amount) || 0;
    if (isIncome) {
      totalIncome += amount;
    } else {
      totalExpense += amount;
    }

    rows.push([
      formatDisplayDate(tx.dateObj),
      isIncome ? "Income" : "Expense",
      tx.description,
      tx.category,
      isIncome ? amount.toFixed(2) : "",
      !isIncome ? amount.toFixed(2) : "",
    ]);
  });

  rows.push([]);
  rows.push([
    "TOTAL",
    "",
    "",
    "",
    totalIncome.toFixed(2),
    totalExpense.toFixed(2),
  ]);
  rows.push([
    "NET BALANCE",
    "",
    "",
    "",
    (totalIncome - totalExpense).toFixed(2),
    "",
  ]);

  const csvContent =
    "\uFEFF" + rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n");

  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  return true;
}

/**
 * Download the currently visible report transactions as a CSV file.
 */
export function downloadReport() {
  if (!state.isPremium) return false;

  const periodInfo = getReportsPeriodInfo();
  const transactions = getVisibleReportTransactions();

  return downloadTransactionsCSV({
    transactions,
    periodLabel: periodInfo.label,
    filename: `expense-income-report-${periodInfo.slug}.csv`,
  });
}

/**
 * Initialize Download button interactions for the Reports section.
 */
export function initDownload() {
  const downloadBtn = document.getElementById("downloadReportBtn");
  if (!downloadBtn) return;

  downloadBtn.addEventListener("click", () => {
    downloadReport();
  });
}
