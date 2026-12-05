import { loginUser } from "../api.js";
import {
    state,
    setUserSession,
    showExpenseTracker,
    showSignupForm,
    showForgotPasswordForm,
} from "../js/script.js";
import { loadExpenses } from "../Expenses/components/ExpenseList.js";
import { updateUserHeader } from "../Expenses/components/Header.js";

export function Login() {
    return `
        <div id="loginSection" class="d-none">

            <h3>Welcome Back!</h3>

            <p class="text-muted">
                Login to manage your expenses.
            </p>

            <form id="loginForm">

                <div class="mb-3">
                    <label for="loginEmail" class="form-label">
                        Email Address
                    </label>

                    <input
                        type="email"
                        class="form-control"
                        id="loginEmail"
                        placeholder="Enter your email"
                        required
                    />
                </div>


                <div class="mb-4">
                    <label for="loginPassword" class="form-label">
                        Password
                    </label>

                    <input
                        type="password"
                        class="form-control"
                        id="loginPassword"
                        placeholder="Enter your password"
                        required
                    />
                </div>


                <button type="submit" class="btn btn-success w-100">
                    Login
                </button>

            </form>


            <div class="auth-forgot">
                <button type="button" id="forgotPasswordBtn">
                    Forgot Password?
                </button>
            </div>


            <p class="auth-toggle">
                New User?

                <button type="button" id="showSignupBtn">
                    Signup
                </button>
            </p>

        </div>
    `;
}

export function initLogin() {
    const loginForm = document.getElementById("loginForm");
    const loginEmailInput = document.getElementById("loginEmail");
    const loginPasswordInput = document.getElementById("loginPassword");
    const showSignupBtn = document.getElementById("showSignupBtn");
    const forgotPasswordBtn = document.getElementById("forgotPasswordBtn");

    showSignupBtn.addEventListener("click", () => {
        showSignupForm();
    });

    forgotPasswordBtn.addEventListener("click", () => {
        showForgotPasswordForm();
    });

    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (state.isSubmitting) return;

        const loginData = {
            email: loginEmailInput.value.trim(),
            password: loginPasswordInput.value,
        };

        const loginButton = loginForm.querySelector('button[type="submit"]');

        try {
            state.isSubmitting = true;
            loginButton.disabled = true;
            loginButton.textContent = "Logging in...";

            const data = await loginUser(loginData);

            if (data.success && data.user) {
                setUserSession({
                    id: data.user.id,
                    username: data.user.username,
                    isPremium: Boolean(data.user.isPremium),
                });
                updateUserHeader();

                loginForm.reset();
                showExpenseTracker();
                await loadExpenses();

                alert("Login successful!");
            } else {
                alert(data.message || "Login failed.");
            }
        } catch (error) {
            console.error("Login Error:", error);
            alert(error.response?.data?.message || "Invalid email or password.");
        } finally {
            state.isSubmitting = false;
            loginButton.disabled = false;
            loginButton.textContent = "Login";
        }
    });
}
