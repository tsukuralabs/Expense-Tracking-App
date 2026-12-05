import { resetPassword } from "../api.js";
import { state, showLoginForm } from "../js/script.js";

const RESET_PATH_REGEX = /\/password\/resetpassword\/([^/?#]+)\/?$/i;
const RESET_QUERY_KEYS = ["resetId", "reset_id", "token", "id"];

let activeResetId = null;

export function getResetIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    for (const key of RESET_QUERY_KEYS) {
        const value = params.get(key);
        if (value && value.trim()) {
            return value.trim();
        }
    }

    const pathMatch = window.location.pathname.match(RESET_PATH_REGEX);
    if (pathMatch?.[1]) {
        return decodeURIComponent(pathMatch[1]).trim();
    }

    const hash = window.location.hash || "";
    const hashPathMatch = hash.replace(/^#/, "").match(RESET_PATH_REGEX);
    if (hashPathMatch?.[1]) {
        return decodeURIComponent(hashPathMatch[1]).trim();
    }

    if (hash.startsWith("#resetId=")) {
        const value = decodeURIComponent(hash.slice("#resetId=".length)).trim();
        if (value) return value;
    }

    return null;
}

export function clearResetIdFromUrl() {
    const params = new URLSearchParams(window.location.search);
    let updated = false;

    for (const key of RESET_QUERY_KEYS) {
        if (params.has(key)) {
            params.delete(key);
            updated = true;
        }
    }

    let nextPathname = window.location.pathname;
    if (RESET_PATH_REGEX.test(nextPathname)) {
        nextPathname = "/";
        updated = true;
    }

    let nextHash = window.location.hash;
    if (
        RESET_PATH_REGEX.test(nextHash.replace(/^#/, "")) ||
        nextHash.startsWith("#resetId=")
    ) {
        nextHash = "";
        updated = true;
    }

    if (updated) {
        const query = params.toString();
        const nextUrl = `${nextPathname}${query ? `?${query}` : ""}${nextHash}`;
        window.history.replaceState({}, document.title, nextUrl);
    }
}

export function ResetPassword() {
    return `
        <div id="resetPasswordSection" class="d-none">

            <h3>Reset Password</h3>

            <p class="text-muted">
                Enter your new password below.
            </p>

            <form id="resetPasswordForm">

                <div class="mb-3">
                    <label for="resetNewPassword" class="form-label">
                        New Password
                    </label>

                    <input
                        type="password"
                        class="form-control"
                        id="resetNewPassword"
                        placeholder="Enter new password"
                        required
                    />
                </div>


                <div class="mb-4">
                    <label for="resetConfirmPassword" class="form-label">
                        Confirm Password
                    </label>

                    <input
                        type="password"
                        class="form-control"
                        id="resetConfirmPassword"
                        placeholder="Confirm new password"
                        required
                    />
                </div>


                <button type="submit" class="btn btn-success w-100">
                    Reset Password
                </button>

            </form>


            <p class="auth-toggle">
                Remember your password?

                <button type="button" id="resetBackToLoginBtn">
                    Back to Login
                </button>
            </p>

        </div>
    `;
}

export function initResetPassword({ onSuccess, onBackToLogin } = {}) {
    const resetPasswordForm = document.getElementById("resetPasswordForm");
    const newPasswordInput = document.getElementById("resetNewPassword");
    const confirmPasswordInput = document.getElementById("resetConfirmPassword");
    const backToLoginBtn = document.getElementById("resetBackToLoginBtn");

    if (!resetPasswordForm) return;

    activeResetId = getResetIdFromUrl();

    backToLoginBtn?.addEventListener("click", () => {
        activeResetId = null;
        if (typeof onBackToLogin === "function") {
            onBackToLogin();
        } else {
            clearResetIdFromUrl();
            showLoginForm();
        }
    });

    resetPasswordForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (state.isSubmitting) return;

        const password = newPasswordInput.value;
        const confirmPassword = confirmPasswordInput.value;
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

        const submitButton = resetPasswordForm.querySelector('button[type="submit"]');

        try {
            state.isSubmitting = true;
            submitButton.disabled = true;
            submitButton.textContent = "Resetting...";

            const data = await resetPassword(resetId, password);

            if (data?.success === false) {
                alert(data.message || "Failed to reset password.");
            } else {
                alert(data?.message || "Password reset successfully!");
                resetPasswordForm.reset();
                activeResetId = null;
                if (typeof onSuccess === "function") {
                    onSuccess();
                } else {
                    clearResetIdFromUrl();
                    showLoginForm();
                }
            }
        } catch (error) {
            console.error("Reset Password Error:", error);
            alert(
                error.response?.data?.message ||
                    "Failed to reset password. Please try again.",
            );
        } finally {
            state.isSubmitting = false;
            submitButton.disabled = false;
            submitButton.textContent = "Reset Password";
        }
    });
}
