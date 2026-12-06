import { useState } from "react";
import { useForgotPassword } from "../customHooks/useAuthApi";
import { useApp } from "../context/AppContext";

export function ForgotPassword() {
  const { setAuthView } = useApp();
  const { sendResetLink, loading: isSubmitting } = useForgotPassword();

  const [email, setEmail] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;

    try {
      const data = await sendResetLink(email.trim());

      if (data?.success === false) {
        alert(data.message || "Failed to send password reset email.");
      } else {
        alert(data?.message || "Password reset link sent to your email!");
        setEmail("");
        setAuthView("login");
      }
    } catch (error) {
      console.error("Forgot Password Error:", error);
      alert(
        error.response?.data?.message ||
          "Failed to send password reset email. Please try again.",
      );
    }
  };

  return (
    <div id="forgotPasswordSection">
      <h3>Forgot Password?</h3>
      <p className="text-muted">
        Enter your email address to reset your password.
      </p>

      <form id="forgotPasswordForm" onSubmit={handleSubmit}>
        <div className="mb-4">
          <label htmlFor="forgotPasswordEmail" className="form-label">
            Email Address
          </label>
          <input
            type="email"
            className="form-control"
            id="forgotPasswordEmail"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <button
          type="submit"
          className="btn btn-success w-100"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sending..." : "Send Reset Link"}
        </button>
      </form>

      <p className="auth-toggle">
        Remember your password?{" "}
        <button
          type="button"
          id="backToLoginBtn"
          onClick={() => setAuthView("login")}
        >
          Back to Login
        </button>
      </p>
    </div>
  );
}
