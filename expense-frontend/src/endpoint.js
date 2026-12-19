export const API_URL =
  process.env.VITE_API_URL || "http://localhost:4000";

export const ENDPOINTS = {
  SIGNUP: `${API_URL}/signup`,
  LOGIN: `${API_URL}/login`,
  FORGOT_PASSWORD: `${API_URL}/password/forgotpassword`,
  RESET_PASSWORD: (id) => `${API_URL}/password/resetPassword/${id}`,
  EXPENSES: `${API_URL}/expense`,
  EXPENSE_BY_ID: (id) => `${API_URL}/expense/${id}`,
  USER_BY_ID: (id) => `${API_URL}/user/${id}`,
  PAYMENT_INITIATE: `${API_URL}/payment/initiate`,
  PAYMENT_VERIFY: (orderId) => `${API_URL}/payment/verify/${orderId}`,
  LEADERBOARD: `${API_URL}/premium/showLeaderboard`,
  GEMINI_ASK: `${API_URL}/gemini/ask`,
  GEMINI_SUGGEST_CATEGORY: `${API_URL}/gemini/suggest-category`,
};
