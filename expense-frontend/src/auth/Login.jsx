import { useState } from "react";
import { useLogin } from "../customHooks/useAuthApi";
import { useApp } from "../context/AppContext";

export function Login() {
  const { setUserSession, setIsAuthenticated, setAuthView, loadExpenses } =
    useApp();

  const { login, loading: isSubmitting } = useLogin();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const loginData = {
      email: email.trim(),
      password,
    };

    try {
      const data = await login(loginData);

      if (data.success && data.user) {
        setUserSession({
          id: data.user.id,
          username: data.user.username,
          isPremium: Boolean(data.user.isPremium),
        });
        setEmail("");
        setPassword("");
        setIsAuthenticated(true);
        await loadExpenses(data.user.id);
        alert("Login successful!");
      } else {
        alert(data.message || "Login failed.");
      }
    } catch (error) {
      console.error("Login Error:", error);
      alert(error.response?.data?.message || "Invalid email or password.");
    }
  };

  return (
    <div id="loginSection">
      <h3>Welcome Back!</h3>
      <p className="text-muted">Login to manage your expenses.</p>

      <form id="loginForm" onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="loginEmail" className="form-label">
            Email Address
          </label>
          <input
            type="email"
            className="form-control"
            id="loginEmail"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="loginPassword" className="form-label">
            Password
          </label>
          <input
            type="password"
            className="form-control"
            id="loginPassword"
            placeholder="Enter your password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-success w-100"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Logging in..." : "Login"}
        </button>
      </form>

      <div className="auth-forgot">
        <button
          type="button"
          id="forgotPasswordBtn"
          onClick={() => setAuthView("forgotPassword")}
        >
          Forgot Password?
        </button>
      </div>

      <p className="auth-toggle">
        New User?{" "}
        <button
          type="button"
          id="showSignupBtn"
          onClick={() => setAuthView("signup")}
        >
          Signup
        </button>
      </p>
    </div>
  );
}
