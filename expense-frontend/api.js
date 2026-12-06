import axios from "https://cdn.jsdelivr.net/npm/axios@1.7.9/+esm";

const API_BASE_URL = "http://localhost:4000";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Authenticate the user
export const signupUser = async (userData) => {
  const response = await api.post("/signup", userData);
  console.log('Signup user response', response.data);
  return response.data;
}

export const loginUser = async (userData) => {
  const response = await api.post("/login", userData);
  console.log('Login user response', response.data);
  return response.data;
}

// Request password reset (POST /password/forgotpassword)
export const forgotPassword = async (email) => {
  const response = await api.post("/password/forgotpassword", { email });
  return response.data;
};

// Reset password (POST /password/resetPassword/:id)
export const resetPassword = async (id, password) => {
  const response = await api.post(`/password/resetPassword/${id}`, {
    password,
  });
  return response.data;
};

// Add a new expense (POST /expense)
export const addExpense = async (expenseData) => {
  const response = await api.post("/expense", expenseData);
  return response.data;
};

// Get all expenses for a user (GET /expense?userId=1)
export const getExpenses = async (userId) => {
  const response = await api.get("/expense", {
    params: { userId },
  });
  return response.data;
};

// Update an existing expense (PUT /expense/:id)
export const updateExpense = async (id, expenseData, userId) => {
  const response = await api.put(`/expense/${id}`, { ...expenseData, userId }, {
    params: { userId },
  });
  return response.data;
};

// Delete an expense (DELETE /expense/:id?userId=1)
export const deleteExpense = async (id, userId) => {
  const response = await api.delete(`/expense/${id}`, {
    params: { userId },
  });
  return response.data;
};

// Initiate payment order (POST /payment/initiate)
export const initiatePayment = async (paymentData) => {
  const response = await api.post("/payment/initiate", paymentData);
  return response.data;
};

// Get user profile by ID (GET /user/:id)
export const getUserById = async (userId) => {
  const response = await api.get(`/user/${userId}`);
  return response.data;
};

// Get premium leaderboard (GET /premium/showLeaderboard)
export const showLeaderboard = async (params = {}) => {
  const response = await api.get("/premium/showLeaderboard", { params });
  console.log('leader board data', response.data);
  return response.data;
};

// Verify payment order status (GET /payment/verify/:orderId)
export const verifyPayment = async (orderId) => {
  const response = await api.get(`/payment/verify/${orderId}`);
  return response.data;
};

// Ask Gemini AI assistant (POST /gemini/ask)
export const askGemini = async (prompt) => {
  const response = await api.post("/gemini/ask", { prompt });
  return response.data;
};

export default api;
