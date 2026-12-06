import { useState } from "react";
import { useSignup } from "../customHooks/useAuthApi";
import { useApp } from "../context/AppContext";

export function Signup() {
  const { setUserSession, setIsAuthenticated, setAuthView, loadExpenses } =
    useApp();

  const { signup, loading: isSubmitting } = useSignup();

  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const userData = {
      username: username.trim(),
      email: email.trim(),
      password,
    };

    try {
      const data = await signup(userData);

      if (data.success && data.user) {
        setUserSession({
          id: data.user.id,
          username: data.user.username,
          isPremium: Boolean(data.user.isPremium),
        });
        setUsername("");
        setEmail("");
        setPassword("");
        setIsAuthenticated(true);
        await loadExpenses(data.user.id);
        alert("Signup successful!");
      } else {
        alert(data.message || "Signup failed.");
      }
    } catch (error) {
      console.error("Signup Error:", error);
      alert(
        error.response?.data?.message || "Signup failed. Please try again.",
      );
    }
  };

  return (
    <div id="signupSection">
      <h3>Create Account</h3>
      <p className="text-muted">Start managing your daily expenses.</p>

      <form id="signupForm" onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="username" className="form-label">
            Username
          </label>
          <input
            type="text"
            className="form-control"
            id="username"
            placeholder="Enter username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="signupEmail" className="form-label">
            Email Address
          </label>
          <input
            type="email"
            className="form-control"
            id="signupEmail"
            placeholder="example@gmail.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="mb-3">
          <label htmlFor="signupPassword" className="form-label">
            Password
          </label>
          <input
            type="password"
            className="form-control"
            id="signupPassword"
            placeholder="Enter password"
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
          {isSubmitting ? "Creating account..." : "Signup"}
        </button>
      </form>

      <p className="auth-toggle">
        Already registered?{" "}
        <button
          type="button"
          id="showLoginBtn"
          onClick={() => setAuthView("login")}
        >
          Login
        </button>
      </p>
    </div>
  );
}
