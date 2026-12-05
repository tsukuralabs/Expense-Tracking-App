import { ResetPassword, initResetPassword } from "../auth/ResetPassword.js";

function initializeResetPasswordPage() {
  const container = document.getElementById("resetPasswordContainer");
  if (!container) return;

  container.innerHTML = `
    <section id="authSection" class="auth-wrapper">
      <div class="auth-card">
        <div class="brand-icon">
          <i class="bi bi-wallet2"></i>
        </div>
        ${ResetPassword()}
      </div>
    </section>
  `;

  document.getElementById("resetPasswordSection")?.classList.remove("d-none");

  const goToLogin = () => {
    window.location.href = "./index.html?view=login";
  };

  initResetPassword({
    onSuccess: goToLogin,
    onBackToLogin: goToLogin,
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initializeResetPasswordPage);
} else {
  initializeResetPasswordPage();
}
