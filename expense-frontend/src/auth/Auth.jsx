import { useApp } from "../context/AppContext";
import { ForgotPassword } from "./ForgotPassword";
import { Login } from "./Login";
import { ResetPassword } from "./ResetPassword";
import { Signup } from "./Signup";

export function Auth() {
  const { authView } = useApp();

  return (
    <section id="authSection" className="auth-wrapper">
      <div className="auth-card">
        <div className="brand-icon">
          <i className="bi bi-wallet2" />
        </div>

        {authView === "signup" && <Signup />}
        {authView === "login" && <Login />}
        {authView === "forgotPassword" && <ForgotPassword />}
        {authView === "resetPassword" && <ResetPassword />}
      </div>
    </section>
  );
}
