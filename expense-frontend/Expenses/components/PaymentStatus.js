import { verifyPayment } from "../../api.js";
import { setUserSession } from "../../js/script.js";
import { updateUserHeader } from "./Header.js";

let paymentStatusModal = null;

/**
 * Render the Payment Status modal markup.
 */
export function PaymentStatus() {
  return `
        <!-- PAYMENT STATUS MODAL -->
        <div class="modal fade" id="paymentStatusModal" tabindex="-1" aria-labelledby="paymentStatusTitle" aria-hidden="true">

            <div class="modal-dialog modal-dialog-centered">

                <div class="modal-content">

                    <div class="modal-header">

                        <h5 class="modal-title" id="paymentStatusTitle">
                            Payment Status
                        </h5>

                        <button
                            type="button"
                            class="btn-close"
                            data-bs-dismiss="modal"
                            aria-label="Close"
                        ></button>

                    </div>

                    <div class="modal-body text-center py-4">

                        <h4 id="status-text" class="mb-2">
                            Checking payment status...
                        </h4>

                        <p id="paymentOrderIdText" class="text-muted small mb-0 d-none"></p>

                    </div>

                    <div class="modal-footer justify-content-center border-0 pt-0">

                        <button
                            type="button"
                            class="btn btn-primary px-4"
                            data-bs-dismiss="modal"
                        >
                            Done
                        </button>

                    </div>

                </div>

            </div>

        </div>
    `;
}

function getOrderIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const queryOrderId = params.get("order_id") || params.get("orderId");
  if (queryOrderId) return queryOrderId;

  const pathMatch = window.location.pathname.match(/\/payment-status\/([^/]+)$/);
  return pathMatch ? decodeURIComponent(pathMatch[1]) : null;
}

/**
 * Verify a Cashfree order and update the status modal UI.
 */
export async function verifyOrder(orderId = getOrderIdFromUrl()) {
  const statusText = document.getElementById("status-text");
  const orderIdText = document.getElementById("paymentOrderIdText");

  if (!statusText) return;

  if (!orderId) {
    statusText.innerText = "No Order ID found!";
    if (orderIdText) orderIdText.classList.add("d-none");
    return;
  }

  statusText.innerText = "Checking payment status...";
  if (orderIdText) {
    orderIdText.textContent = `Order ID: ${orderId}`;
    orderIdText.classList.remove("d-none");
  }

  if (paymentStatusModal) {
    paymentStatusModal.show();
  }

  try {
    const data = await verifyPayment(orderId);
    const normalizedStatus = String(data.orderStatus || "").toUpperCase();

    if (normalizedStatus === "SUCCESS") {
      statusText.innerText = "Transaction successful";
      setUserSession({ isPremium: true });
      updateUserHeader();
      alert("Transaction successful");
    } else if (normalizedStatus === "PENDING") {
      statusText.innerText = "⏳ Payment Pending...";
    } else {
      statusText.innerText = "TRANSACTION FAILED";
      alert("TRANSACTION FAILED");
    }
  } catch (error) {
    console.error("Payment Verification Error:", error);
    statusText.innerText = "TRANSACTION FAILED";
    alert(error.response?.data?.message || "TRANSACTION FAILED");
  }
}

/**
 * Initialize Payment Status modal and auto-verify when redirected back with an order_id.
 */
export async function initPaymentStatus() {
  const modalElement = document.getElementById("paymentStatusModal");
  if (!modalElement) return;

  paymentStatusModal = new bootstrap.Modal(modalElement);

  modalElement.addEventListener("hidden.bs.modal", () => {
    const params = new URLSearchParams(window.location.search);
    if (params.has("order_id") || params.has("orderId")) {
      params.delete("order_id");
      params.delete("orderId");
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      window.history.replaceState({}, document.title, nextUrl);
    }
  });

  const orderId = getOrderIdFromUrl();
  if (orderId) {
    await verifyOrder(orderId);
  }
}
