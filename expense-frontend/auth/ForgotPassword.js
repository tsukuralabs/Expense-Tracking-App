import { forgotPassword } from "../api.js";
import { state, showLoginForm } from "../js/script.js";

export function ForgotPassword() {
    return `
        <div id="forgotPasswordSection" class="d-none">

            <h3>Forgot Password?</h3>

            <p class="text-muted">
                Enter your email address to reset your password.
            </p>

            <form id="forgotPasswordForm">

                <div class="mb-4">
                    <label for="forgotPasswordEmail" class="form-label">
                        Email Address
                    </label>

                    <input
                        type="email"
                        class="form-control"
                        id="forgotPasswordEmail"
                        placeholder="Enter your email"
                        required
                    />
                </div>


                <button type="submit" class="btn btn-success w-100">
                    Send Reset Link
                </button>

            </form>


            <p class="auth-toggle">
                Remember your password?

                <button type="button" id="backToLoginBtn">
                    Back to Login
                </button>
            </p>

        </div>
    `;
}

export function initForgotPassword() {
    const forgotPasswordForm = document.getElementById("forgotPasswordForm");
    const forgotPasswordEmailInput = document.getElementById("forgotPasswordEmail");
    const backToLoginBtn = document.getElementById("backToLoginBtn");

    backToLoginBtn.addEventListener("click", () => {
        showLoginForm();
    });

    forgotPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (state.isSubmitting) return;

        const email = forgotPasswordEmailInput.value.trim();
        const submitButton = forgotPasswordForm.querySelector('button[type="submit"]');

        try {
            state.isSubmitting = true;
            submitButton.disabled = true;
            submitButton.textContent = "Sending...";

            const data = await forgotPassword(email);

            if (data?.success === false) {
                alert(data.message || "Failed to send password reset email.");
            } else {
                alert(data?.message || "Password reset link sent to your email!");
                forgotPasswordForm.reset();
                showLoginForm();
            }
        } catch (error) {
            console.error("Forgot Password Error:", error);
            alert(error.response?.data?.message || "Failed to send password reset email. Please try again.");
        } finally {
            state.isSubmitting = false;
            submitButton.disabled = false;
            submitButton.textContent = "Send Reset Link";
        }
    });
}
