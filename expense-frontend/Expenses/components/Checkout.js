import { initiatePayment } from "../../api.js";
import { state } from "../../js/script.js";

let checkoutModal = null;
const PREMIUM_AMOUNT = 100;

/**
 * Render the Cashfree Checkout modal markup.
 */
export function Checkout() {
  return `
        <!-- PREMIUM CHECKOUT MODAL -->
        <div class="modal fade" id="checkoutModal" tabindex="-1" aria-labelledby="checkoutModalTitle" aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h5 class="modal-title" id="checkoutModalTitle">
                            <i class="bi bi-gem me-2 text-warning"></i>Buy Premium
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close"
                        ></button>

                    </div>

                    <div class="modal-body">

                        <div class="p-3 rounded-3 bg-light border mb-3">
                            <div class="d-flex justify-content-between align-items-center mb-1">
                                <strong>Premium Membership</strong>
                                <span class="badge text-bg-warning">₹${PREMIUM_AMOUNT}</span>
                            </div>
                            <p class="text-muted small mb-0">
                                Unlock premium insights and features for your expense tracker.
                            </p>
                        </div>

                        <form id="checkoutForm">

                            <div class="mb-3">
                                <label for="customerPhone" class="form-label">
                                    Phone Number
                                </label>
                                <input
                                    type="tel"
                                    class="form-control"
                                    id="customerPhone"
                                    value="9876543210"
                                    placeholder="Enter 10-digit phone number"
                                    pattern="[0-9]{10}"
                                    maxlength="10"
                                    required
                                />
                            </div>

                            <button
                                type="submit"
                                id="pay-btn"
                                class="btn btn-warning w-100 fw-semibold"
                            >
                                Pay ₹${PREMIUM_AMOUNT}
                            </button>

                        </form>

                    </div>

                </div>

            </div>

        </div>
    `;
}

/**
 * Open the Premium Checkout modal.
 */
export function openCheckoutModal() {
  if (!checkoutModal) return;
  checkoutModal.show();
}

/**
 * Initialize Checkout modal and Cashfree payment initiation handler.
 */
export function initCheckout() {
  const checkoutModalElement = document.getElementById("checkoutModal");
  if (!checkoutModalElement) return;

  checkoutModal = new bootstrap.Modal(checkoutModalElement);

  const checkoutForm = document.getElementById("checkoutForm");
  const customerPhoneInput = document.getElementById("customerPhone");
  const payBtn = document.getElementById("pay-btn");

  let isInitiating = false;

  checkoutForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    if (isInitiating) return;

    const customerPhone = customerPhoneInput.value.trim();
    if (!/^\d{10}$/.test(customerPhone)) {
      alert("Please enter a valid 10-digit phone number.");
      return;
    }

    if (typeof window.Cashfree !== "function") {
      alert("Cashfree SDK failed to load. Please refresh and try again.");
      return;
    }

    const cashfree = window.Cashfree({ mode: "sandbox" });

    try {
      isInitiating = true;
      payBtn.disabled = true;
      payBtn.textContent = "Processing...";

      const data = await initiatePayment({
        orderAmount: PREMIUM_AMOUNT,
        customerId: state.userId ? String(state.userId) : "cust_001",
        customerPhone,
        returnUrl: `${window.location.origin}${window.location.pathname}`,
      });

      if (data.success && data.paymentSessionId) {
        cashfree.checkout({
          paymentSessionId: data.paymentSessionId,
          redirectTarget: "_self",
        });
      } else {
        alert("Error: " + (data.message || "Unable to initiate payment."));
      }
    } catch (error) {
      console.error("Payment Initiation Error:", error);
      alert(
        "Error: " +
        (error.response?.data?.message ||
          error.message ||
          "Failed to initiate payment."),
      );
    } finally {
      isInitiating = false;
      payBtn.disabled = false;
      payBtn.textContent = `Pay ₹${PREMIUM_AMOUNT}`;
    }
  });
}
