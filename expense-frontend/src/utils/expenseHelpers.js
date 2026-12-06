export function formatDateInputValue(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return "";
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateValue(dateValue) {
  if (!dateValue) return null;
  if (dateValue instanceof Date) {
    return Number.isNaN(dateValue.getTime()) ? null : dateValue;
  }

  const trimmed = String(dateValue).trim();
  const dateOnlyMatch = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (dateOnlyMatch) {
    const [, y, m, d] = dateOnlyMatch;
    return new Date(Number(y), Number(m) - 1, Number(d));
  }

  const date = new Date(trimmed);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function getExpenseDate(item) {
  const dateValue = item?.date || item?.createdAt || item?.created_at;
  return parseDateValue(dateValue);
}

export function isSameDay(date1, date2) {
  return (
    date1.getDate() === date2.getDate() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getFullYear() === date2.getFullYear()
  );
}

export function getWeekBounds(date = new Date()) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay(); // 0 = Sunday, 1 = Monday, ...
  const diffToMonday = day === 0 ? -6 : 1 - day;
  start.setDate(start.getDate() + diffToMonday);
  start.setHours(0, 0, 0, 0);

  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  end.setHours(23, 59, 59, 999);

  return { start, end };
}

export function matchesPeriod(itemDate, period, selectedDate) {
  if (period === "all") return true;

  // Keep entries without a date visible across periods.
  if (!itemDate) return true;

  if (period === "daily") {
    return isSameDay(itemDate, selectedDate);
  }

  if (period === "weekly") {
    const { start, end } = getWeekBounds(selectedDate);
    return itemDate >= start && itemDate <= end;
  }

  if (period === "monthly") {
    return (
      itemDate.getMonth() === selectedDate.getMonth() &&
      itemDate.getFullYear() === selectedDate.getFullYear()
    );
  }

  if (period === "yearly") {
    return itemDate.getFullYear() === selectedDate.getFullYear();
  }

  return true;
}

export function getFilteredExpenses(expenses, period, selectedDate) {
  return expenses.filter((expense) =>
    matchesPeriod(getExpenseDate(expense), period, selectedDate),
  );
}

export function getFilteredIncomes(incomes, period, selectedDate) {
  return incomes.filter((income) =>
    matchesPeriod(getExpenseDate(income), period, selectedDate),
  );
}

export function getAllTransactions(expenses, incomes) {
  const expenseEntries = expenses.map((expense) => ({
    id: expense.id,
    type:
      String(expense.type || "").toLowerCase() === "income"
        ? "income"
        : "expense",
    amount: Number(expense.amount) || 0,
    description: expense.description || "",
    category: expense.category || "other",
    dateObj: getExpenseDate(expense),
    raw: expense,
    source: "backend",
  }));

  const incomeEntries = incomes.map((income) => ({
    id: income.id,
    type: "income",
    amount: Number(income.amount) || 0,
    description: income.description || "",
    category: income.category || "salary",
    dateObj: getExpenseDate(income),
    raw: income,
    source: "frontend",
  }));

  return [...incomeEntries, ...expenseEntries].sort((a, b) => {
    const timeA = a.dateObj ? a.dateObj.getTime() : 0;
    const timeB = b.dateObj ? b.dateObj.getTime() : 0;
    return timeB - timeA;
  });
}

export function getFilteredTransactions(
  expenses,
  incomes,
  period = "all",
  selectedDate = new Date(),
  typeFilter = "all",
) {
  return getAllTransactions(expenses, incomes).filter((tx) => {
    if (typeFilter !== "all" && tx.type !== typeFilter) {
      return false;
    }
    return matchesPeriod(tx.dateObj, period, selectedDate);
  });
}

export function formatDisplayDate(dateObj) {
  if (!dateObj) return "N/A";
  return dateObj.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export function formatCurrency(amount) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0);
}

export function getProfileInitial(username) {
  const trimmed = String(username || "").trim();
  if (!trimmed) return "U";

  const firstAlphabet = trimmed.match(/[a-zA-Z]/);
  return (firstAlphabet ? firstAlphabet[0] : trimmed[0]).toUpperCase();
}

export function readIncomesFromStorage(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`incomes_${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read incomes from storage:", error);
    return [];
  }
}

export function writeIncomesToStorage(userId, incomes) {
  if (!userId) return;
  try {
    localStorage.setItem(`incomes_${userId}`, JSON.stringify(incomes));
  } catch (error) {
    console.error("Failed to save incomes to storage:", error);
  }
}

export function readReportNotesFromStorage(userId) {
  if (!userId) return [];
  try {
    const raw = localStorage.getItem(`report_notes_${userId}`);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("Failed to read report notes:", error);
    return [];
  }
}

export function writeReportNotesToStorage(userId, notes) {
  if (!userId) return;
  try {
    localStorage.setItem(`report_notes_${userId}`, JSON.stringify(notes));
  } catch (error) {
    console.error("Failed to save report notes:", error);
  }
}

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

export function downloadTransactionsCSV({
  isPremium,
  username,
  transactions = [],
  periodLabel = "All Time",
  filename = `expense-income-report-${formatDateInputValue(new Date())}.csv`,
} = {}) {
  if (!isPremium) return false;

  if (!transactions.length) {
    alert("No expenses or incomes found for this period to download.");
    return false;
  }

  let totalIncome = 0;
  let totalExpense = 0;

  const rows = [
    ["Day to Day Expenses - Financial Report"],
    ["User", username || "Premium User"],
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
