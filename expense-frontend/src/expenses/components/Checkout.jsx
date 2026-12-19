import { load } from "@cashfreepayments/cashfree-js";
import { useState } from "react";
import Modal from "react-bootstrap/Modal";
import { useInitiatePayment } from "../../customHooks/usePaymentApi";
import { useApp } from "../../context/AppContext";

const PREMIUM_AMOUNT = 100;

export function Checkout() {
  const { userId, checkoutModalOpen, setCheckoutModalOpen } = useApp();
  const { initiatePaymentOrder, loading: isInitiating } = useInitiatePayment();
  const [customerPhone, setCustomerPhone] = useState("9876543210");

  const handleClose = () => {
    if (isInitiating) return;
    setCheckoutModalOpen(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isInitiating) return;

    const trimmedPhone = customerPhone.trim();
    if (!/^\d{10}$/.test(trimmedPhone)) {
      alert("Please enter a valid 10-digit phone number.");
      return;
    }

    try {
      const cashfree = await load({ mode: "sandbox" });
      if (!cashfree) {
        alert("Cashfree SDK failed to load. Please refresh and try again.");
        return;
      }

      const data = await initiatePaymentOrder({
        orderAmount: PREMIUM_AMOUNT,
        customerId: userId ? String(userId) : "cust_001",
        customerPhone: trimmedPhone,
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
    }
  };

  return (
    <Modal
      show={checkoutModalOpen}
      onHide={handleClose}
      centered
      id="checkoutModal"
      aria-labelledby="checkoutModalTitle"
    >
      <Modal.Header closeButton>
        <Modal.Title id="checkoutModalTitle">
          <i className="bi bi-gem me-2 text-warning" />
          Buy Premium
        </Modal.Title>
      </Modal.Header>

      <Modal.Body>
        <div className="p-3 rounded-3 bg-light border mb-3">
          <div className="d-flex justify-content-between align-items-center mb-1">
            <strong>Premium Membership</strong>
            <span className="badge text-bg-warning">₹{PREMIUM_AMOUNT}</span>
          </div>
          <p className="text-muted small mb-0">
            Unlock premium insights and features for your expense tracker.
          </p>
        </div>

        <form id="checkoutForm" onSubmit={handleSubmit}>
          <div className="mb-3">
            <label htmlFor="customerPhone" className="form-label">
              Phone Number
            </label>
            <input
              type="tel"
              className="form-control"
              id="customerPhone"
              value={customerPhone}
              onChange={(e) => setCustomerPhone(e.target.value)}
              placeholder="Enter 10-digit phone number"
              pattern="[0-9]{10}"
              maxLength={10}
              required
            />
          </div>

          <button
            type="submit"
            id="pay-btn"
            className="btn btn-warning w-100 fw-semibold"
            disabled={isInitiating}
          >
            {isInitiating ? "Processing..." : `Pay ₹${PREMIUM_AMOUNT}`}
          </button>
        </form>
      </Modal.Body>
    </Modal>
  );
}
