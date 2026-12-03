import { openCheckoutModal } from "./Checkout.js";
import { state } from "../../js/script.js";

export function BuyPremium() {
  const hiddenClass = state.isPremium ? " d-none" : "";
  return `
        <button
            type="button"
            class="premium-btn${hiddenClass}"
            id="buyPremiumBtn"
        >
            <i class="bi bi-gem"></i>
            <span>Buy Premium</span>
        </button>
    `;
}

/**
 * Show or hide the Buy Premium button based on premium status.
 */
export function updateBuyPremiumUI(isPremium = state.isPremium) {
  const buyPremiumBtn = document.getElementById("buyPremiumBtn");
  if (!buyPremiumBtn) return;

  buyPremiumBtn.classList.toggle("d-none", Boolean(isPremium));
}

/**
 * Connect the Buy Premium button to the Checkout modal.
 */
export function initBuyPremium() {
  const buyPremiumBtn = document.getElementById("buyPremiumBtn");
  if (!buyPremiumBtn) return;

  updateBuyPremiumUI(state.isPremium);

  buyPremiumBtn.addEventListener("click", () => {
    if (state.isPremium) return;
    openCheckoutModal();
  });
}
