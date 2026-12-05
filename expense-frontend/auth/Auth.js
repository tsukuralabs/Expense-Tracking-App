import { Signup } from "./Signup.js";
import { Login } from "./Login.js";
import { ForgotPassword } from "./ForgotPassword.js";
import { ResetPassword } from "./ResetPassword.js";

export function Auth() {
  return `
        <section id="authSection" class="auth-wrapper">

            <div class="auth-card">

                <!-- BRAND ICON -->
                <div class="brand-icon">
                    <i class="bi bi-wallet2"></i>
                </div>

                <!-- SIGNUP -->
                ${Signup()}

                <!-- LOGIN -->
                ${Login()}

                <!-- FORGOT PASSWORD -->
                ${ForgotPassword()}

                <!-- RESET PASSWORD -->
                ${ResetPassword()}

            </div>

        </section>
    `;
}
