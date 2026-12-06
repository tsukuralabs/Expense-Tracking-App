import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { useFetchUser } from "../customHooks/useAuthApi";
import { useFetchExpenses } from "../customHooks/useExpensesApi";
import {
  formatDateInputValue,
  readIncomesFromStorage,
  writeIncomesToStorage,
} from "../utils/expenseHelpers";
import { getResetIdFromUrl } from "../utils/resetPasswordUrl";

const AppContext = createContext(null);

function getInitialAuthState() {
  const storedUserId = Number(localStorage.getItem("userId")) || null;
  const resetId = getResetIdFromUrl();
  const params = new URLSearchParams(window.location.search);
  const requestedView = params.get("view");

  if (resetId) {
    return { isAuthenticated: false, authView: "resetPassword" };
  }
  if (requestedView === "login") {
    return { isAuthenticated: false, authView: "login" };
  }
  if (storedUserId) {
    return { isAuthenticated: true, authView: "login" };
  }
  return { isAuthenticated: false, authView: "signup" };
}

export function AppProvider({ children }) {
  const { fetchExpenses } = useFetchExpenses();
  const { fetchUserById } = useFetchUser();

  const initialAuth = useMemo(() => getInitialAuthState(), []);

  const [userId, setUserId] = useState(
    () => Number(localStorage.getItem("userId")) || null,
  );
  const [username, setUsername] = useState(
    () => localStorage.getItem("username") || "",
  );
  const [isPremium, setIsPremium] = useState(
    () => localStorage.getItem("isPremium") === "true",
  );

  const [isAuthenticated, setIsAuthenticated] = useState(
    initialAuth.isAuthenticated,
  );
  const [authView, setAuthView] = useState(initialAuth.authView);
  const [dashboardView, setDashboardView] = useState("expenses");

  const [expenses, setExpenses] = useState([]);
  const [expensesError, setExpensesError] = useState(false);
  const [incomes, setIncomes] = useState(() => {
    const initialId = Number(localStorage.getItem("userId")) || null;
    return initialId ? readIncomesFromStorage(initialId) : [];
  });

  const [currentPeriod, setCurrentPeriod] = useState("daily");
  const [selectedDate, setSelectedDate] = useState(() => new Date());

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  // Modal state
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState(null);

  const [incomeModalOpen, setIncomeModalOpen] = useState(false);
  const [editingIncome, setEditingIncome] = useState(null);

  const [checkoutModalOpen, setCheckoutModalOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatbotResetKey, setChatbotResetKey] = useState(0);

  // Clean ?view=login query param on mount if present
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("view") === "login") {
      params.delete("view");
      const query = params.toString();
      window.history.replaceState(
        {},
        document.title,
        `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`,
      );
    }
  }, []);

  const setUserSession = useCallback(
    ({ id, username: nextUsername, isPremium: nextIsPremium } = {}) => {
      if (id !== undefined) {
        const numericId = id ? Number(id) : null;
        setUserId(numericId);
        if (numericId) {
          localStorage.setItem("userId", String(numericId));
          setIncomes(readIncomesFromStorage(numericId));
        } else {
          localStorage.removeItem("userId");
          setIncomes([]);
        }
      }

      if (nextUsername !== undefined) {
        const trimmed = String(nextUsername || "").trim();
        setUsername(trimmed);
        if (trimmed) {
          localStorage.setItem("username", trimmed);
        } else {
          localStorage.removeItem("username");
        }
      }

      if (nextIsPremium !== undefined) {
        const premiumBool = Boolean(nextIsPremium);
        setIsPremium(premiumBool);
        localStorage.setItem("isPremium", String(premiumBool));
        if (!premiumBool) {
          setCurrentPeriod((prev) => (prev === "weekly" ? "daily" : prev));
          setDashboardView("expenses");
        }
      }
    },
    [],
  );

  const clearUserSession = useCallback(() => {
    setUserId(null);
    setUsername("");
    setIsPremium(false);
    setExpenses([]);
    setExpensesError(false);
    setIncomes([]);
    setEditingExpense(null);
    setEditingIncome(null);
    setExpenseModalOpen(false);
    setIncomeModalOpen(false);
    setCheckoutModalOpen(false);
    setSearchOpen(false);
    setSearchQuery("");
    setMobileSidebarOpen(false);
    setDashboardView("expenses");
    setCurrentPeriod("daily");
    setSelectedDate(new Date());
    setChatOpen(false);
    setChatbotResetKey((prev) => prev + 1);
    localStorage.removeItem("userId");
    localStorage.removeItem("username");
    localStorage.removeItem("isPremium");
  }, []);

  const loadExpenses = useCallback(
    async (targetUserId = userId) => {
      if (!targetUserId) return;
      try {
        setExpensesError(false);
        const data = await fetchExpenses(targetUserId);
        const loadedExpenses = data.expenses || [];
        setExpenses(loadedExpenses);

        const embeddedUser = loadedExpenses[0]?.User;
        if (embeddedUser) {
          setUserSession({
            username: embeddedUser.username ?? undefined,
            isPremium:
              embeddedUser.isPremium !== undefined
                ? embeddedUser.isPremium
                : undefined,
          });
        }
      } catch (error) {
        console.error("Failed to fetch expenses:", error);
        setExpensesError(true);
      }
    },
    [fetchExpenses, setUserSession, userId],
  );

  // Fetch fresh user profile and expenses when logged in on initial load
  useEffect(() => {
    if (!isAuthenticated || !userId) return;

    let cancelled = false;

    async function hydrateSession() {
      try {
        const userData = await fetchUserById(userId);
        if (!cancelled && userData?.success && userData.user) {
          setUserSession({
            username: userData.user.username,
            isPremium: Boolean(userData.user.isPremium),
          });
        }
      } catch (error) {
        console.error("Failed to fetch user profile:", error);
      }
      if (!cancelled) {
        await loadExpenses(userId);
      }
    }

    hydrateSession();

    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, userId, fetchUserById, loadExpenses, setUserSession]);

  const addFrontendIncome = useCallback(
    ({ amount, description, category, date }) => {
      const numericAmount = Number(amount);
      const newIncome = {
        id: `inc_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        amount: Number.isFinite(numericAmount) ? numericAmount : 0,
        description: String(description || "").trim(),
        category: String(category || "salary"),
        date: date || formatDateInputValue(new Date()),
        createdAt: new Date().toISOString(),
      };

      setIncomes((prev) => {
        const next = [newIncome, ...prev];
        writeIncomesToStorage(userId, next);
        return next;
      });
      return newIncome;
    },
    [userId],
  );

  const updateFrontendIncome = useCallback(
    (id, { amount, description, category, date }) => {
      const numericAmount = Number(amount);
      setIncomes((prev) => {
        const next = prev.map((income) => {
          if (String(income.id) !== String(id)) return income;
          return {
            ...income,
            amount: Number.isFinite(numericAmount)
              ? numericAmount
              : income.amount,
            description: String(description || "").trim(),
            category: String(category || income.category || "salary"),
            date: date || income.date || formatDateInputValue(new Date()),
            updatedAt: new Date().toISOString(),
          };
        });
        writeIncomesToStorage(userId, next);
        return next;
      });
    },
    [userId],
  );

  const deleteFrontendIncome = useCallback(
    (id) => {
      setIncomes((prev) => {
        const next = prev.filter((income) => String(income.id) !== String(id));
        writeIncomesToStorage(userId, next);
        return next;
      });
    },
    [userId],
  );

  const openAddExpenseModal = useCallback(() => {
    setEditingExpense(null);
    setExpenseModalOpen(true);
  }, []);

  const openEditExpenseModal = useCallback((expense) => {
    setEditingExpense(expense);
    setExpenseModalOpen(true);
  }, []);

  const closeExpenseModal = useCallback(() => {
    setExpenseModalOpen(false);
    setEditingExpense(null);
  }, []);

  const openAddIncomeModal = useCallback(() => {
    if (!isPremium) return;
    setEditingIncome(null);
    setIncomeModalOpen(true);
  }, [isPremium]);

  const openEditIncomeModal = useCallback(
    (income) => {
      if (!isPremium || !income) return;
      setEditingIncome(income);
      setIncomeModalOpen(true);
    },
    [isPremium],
  );

  const closeIncomeModal = useCallback(() => {
    setIncomeModalOpen(false);
    setEditingIncome(null);
  }, []);

  const value = {
    userId,
    username,
    isPremium,
    isAuthenticated,
    setIsAuthenticated,
    authView,
    setAuthView,
    dashboardView,
    setDashboardView,
    expenses,
    expensesError,
    incomes,
    currentPeriod,
    setCurrentPeriod,
    selectedDate,
    setSelectedDate,
    searchOpen,
    setSearchOpen,
    searchQuery,
    setSearchQuery,
    mobileSidebarOpen,
    setMobileSidebarOpen,
    expenseModalOpen,
    editingExpense,
    openAddExpenseModal,
    openEditExpenseModal,
    closeExpenseModal,
    incomeModalOpen,
    editingIncome,
    openAddIncomeModal,
    openEditIncomeModal,
    closeIncomeModal,
    checkoutModalOpen,
    setCheckoutModalOpen,
    chatOpen,
    setChatOpen,
    chatbotResetKey,
    setUserSession,
    clearUserSession,
    loadExpenses,
    addFrontendIncome,
    updateFrontendIncome,
    deleteFrontendIncome,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error("useApp must be used within an AppProvider");
  }
  return ctx;
}
