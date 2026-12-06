import { useState } from "react";
import { useResetPassword } from "../customHooks/useAuthApi";
import { useApp } from "../context/AppContext";
import { clearResetIdFromUrl, getResetIdFromUrl } from "../utils/resetPasswordUrl";

export function ResetPassword({ onSuccess, onBackToLogin }) {
  const app = useAppOptional();
  const { resetUserPassword, loading: isSubmitting } = useResetPassword();

  const [activeResetId, setActiveResetId] = useState(() => getResetIdFromUrl());
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const navigateToLogin = () => {
    setActiveResetId(null);
    if (typeof onBackToLogin === "function") {
      onBackToLogin();
    } else {
      clearResetIdFromUrl();
      app?.setAuthView("login");
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    const resetId = activeResetId || getResetIdFromUrl();
    if (!resetId) {
      alert("Invalid or missing reset link.");
      return;
    }

    if (!password) {
      alert("Please enter a new password.");
      return;
    }

    if (password !== confirmPassword) {
      alert("Passwords do not match.");
      return;
    }

    try {
      const data = await resetUserPassword(resetId, password);

      if (data?.success === false) {
        alert(data.message || "Failed to reset password.");
      } else {
        alert(data?.message || "Password reset successfully!");
        setPassword("");
        setConfirmPassword("");
        setActiveResetId(null);

        if (typeof onSuccess === "function") {
          onSuccess();
        } else {
          clearResetIdFromUrl();
          app?.setAuthView("login");
        }
      }
    } catch (error) {
      console.error("Reset Password Error:", error);
      alert(
        error.response?.data?.message ||
          "Failed to reset password. Please try again.",
      );
    }
  };

  return (
    <div id="resetPasswordSection">
      <h3>Reset Password</h3>
      <p className="text-muted">Enter your new password below.</p>

      <form id="resetPasswordForm" onSubmit={handleSubmit}>
        <div className="mb-3">
          <label htmlFor="resetNewPassword" className="form-label">
            New Password
          </label>
          <input
            type="password"
            className="form-control"
            id="resetNewPassword"
            placeholder="Enter new password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <div className="mb-4">
          <label htmlFor="resetConfirmPassword" className="form-label">
            Confirm Password
          </label>
          <input
            type="password"
            className="form-control"
            id="resetConfirmPassword"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-success w-100"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Resetting..." : "Reset Password"}
        </button>
      </form>

      <p className="auth-toggle">
        Remember your password?{" "}
        <button
          type="button"
          id="resetBackToLoginBtn"
          onClick={navigateToLogin}
        >
          Back to Login
        </button>
      </p>
    </div>
  );
}

// Allows ResetPassword to work standalone on resetpassword.html without requiring AppProvider.
function useAppOptional() {
  try {
    return useApp();
  } catch {
    return null;
  }
}
