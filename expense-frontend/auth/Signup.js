import { signupUser } from "../api.js";
import {
    state,
    setUserSession,
    showExpenseTracker,
    showLoginForm,
} from "../js/script.js";
import { loadExpenses } from "../Expenses/components/ExpenseList.js";
import { updateUserHeader } from "../Expenses/components/Header.js";

export function Signup() {
    return `
        <div id="signupSection">

            <h3>Create Account</h3>

            <p class="text-muted">
                Start managing your daily expenses.
            </p>

            <form id="signupForm">

                <div class="mb-3">
                    <label for="username" class="form-label">
                        Username
                    </label>

                    <input
                        type="text"
                        class="form-control"
                        id="username"
                        placeholder="Enter username"
                        required
                    />
                </div>


                <div class="mb-3">
                    <label for="signupEmail" class="form-label">
                        Email Address
                    </label>

                    <input
                        type="email"
                        class="form-control"
                        id="signupEmail"
                        placeholder="example@gmail.com"
                        required
                    />
                </div>


                <div class="mb-3">
                    <label for="signupPassword" class="form-label">
                        Password
                    </label>

                    <input
                        type="password"
                        class="form-control"
                        id="signupPassword"
                        placeholder="Enter password"
                        required
                    />
                </div>


                <button type="submit" class="btn btn-success w-100">
                    Signup
                </button>

            </form>


            <p class="auth-toggle">
                Already registered?

                <button type="button" id="showLoginBtn">
                    Login
                </button>
            </p>

        </div>
    `;
}

export function initSignup() {
    const signupForm = document.getElementById("signupForm");
    const usernameInput = document.getElementById("username");
    const signupEmailInput = document.getElementById("signupEmail");
    const signupPasswordInput = document.getElementById("signupPassword");
    const showLoginBtn = document.getElementById("showLoginBtn");

    showLoginBtn.addEventListener("click", () => {
        showLoginForm();
    });

    signupForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        if (state.isSubmitting) return;

        const userData = {
            username: usernameInput.value.trim(),
            email: signupEmailInput.value.trim(),
            password: signupPasswordInput.value,
        };

        const signupButton = signupForm.querySelector('button[type="submit"]');

        try {
            state.isSubmitting = true;
            signupButton.disabled = true;
            signupButton.textContent = "Creating account...";

            const data = await signupUser(userData);

            if (data.success && data.user) {
                setUserSession({
                    id: data.user.id,
                    username: data.user.username,
                    isPremium: Boolean(data.user.isPremium),
                });
                updateUserHeader();

                signupForm.reset();
                showExpenseTracker();
                await loadExpenses();

                alert("Signup successful!");
            } else {
                alert(data.message || "Signup failed.");
            }
        } catch (error) {
            console.error("Signup Error:", error);
            alert(error.response?.data?.message || "Signup failed. Please try again.");
        } finally {
            state.isSubmitting = false;
            signupButton.disabled = false;
            signupButton.textContent = "Signup";
        }
    });
}
