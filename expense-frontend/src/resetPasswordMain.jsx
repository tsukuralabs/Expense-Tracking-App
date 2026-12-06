import "bootstrap/dist/css/bootstrap.min.css";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ResetPassword } from "./auth/ResetPassword";
import "./styles/style.css";

function ResetPasswordPage() {
  const goToLogin = () => {
    window.location.href = "./index.html?view=login";
  };

  return (
    <section id="authSection" className="auth-wrapper">
      <div className="auth-card">
        <div className="brand-icon">
          <i className="bi bi-wallet2" />
        </div>
        <ResetPassword onSuccess={goToLogin} onBackToLogin={goToLogin} />
      </div>
    </section>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ResetPasswordPage />
  </StrictMode>,
);
