import { useEffect, useState } from "react";
import Modal from "react-bootstrap/Modal";
import { useVerifyPayment } from "../../customHooks/usePaymentApi";
import { useApp } from "../../context/AppContext";

function getOrderIdFromUrl() {
  const params = new URLSearchParams(window.location.search);
  const queryOrderId = params.get("order_id") || params.get("orderId");
  if (queryOrderId) return queryOrderId;

  const pathMatch = window.location.pathname.match(/\/payment-status\/([^/]+)$/);
  return pathMatch ? decodeURIComponent(pathMatch[1]) : null;
}

export function PaymentStatus() {
  const { setUserSession } = useApp();
  const { verifyPaymentOrder } = useVerifyPayment();
  const [show, setShow] = useState(false);
  const [orderId, setOrderId] = useState(null);
  const [statusText, setStatusText] = useState("Checking payment status...");

  useEffect(() => {
    const detectedOrderId = getOrderIdFromUrl();
    if (!detectedOrderId) return;

    let cancelled = false;
    setOrderId(detectedOrderId);
    setStatusText("Checking payment status...");
    setShow(true);

    async function verify() {
      try {
        const data = await verifyPaymentOrder(detectedOrderId);
        if (cancelled) return;

        const normalizedStatus = String(data.orderStatus || "").toUpperCase();

        if (normalizedStatus === "SUCCESS") {
          setStatusText("Transaction successful");
          setUserSession({ isPremium: true });
          alert("Transaction successful");
        } else if (normalizedStatus === "PENDING") {
          setStatusText("⏳ Payment Pending...");
        } else {
          setStatusText("TRANSACTION FAILED");
          alert("TRANSACTION FAILED");
        }
      } catch (error) {
        if (cancelled) return;
        console.error("Payment Verification Error:", error);
        setStatusText("TRANSACTION FAILED");
        alert(error.response?.data?.message || "TRANSACTION FAILED");
      }
    }

    verify();

    return () => {
      cancelled = true;
    };
  }, [setUserSession, verifyPaymentOrder]);

  const handleClose = () => {
    setShow(false);
    const params = new URLSearchParams(window.location.search);
    if (params.has("order_id") || params.has("orderId")) {
      params.delete("order_id");
      params.delete("orderId");
      const query = params.toString();
      const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
      window.history.replaceState({}, document.title, nextUrl);
    }
  };

  return (
    <Modal
      show={show}
      onHide={handleClose}
      centered
      id="paymentStatusModal"
      aria-labelledby="paymentStatusTitle"
    >
      <Modal.Header closeButton>
        <Modal.Title id="paymentStatusTitle">Payment Status</Modal.Title>
      </Modal.Header>

      <Modal.Body className="text-center py-4">
        <h4 id="status-text" className="mb-2">
          {statusText}
        </h4>
        {orderId && (
          <p id="paymentOrderIdText" className="text-muted small mb-0">
            Order ID: {orderId}
          </p>
        )}
      </Modal.Body>

      <Modal.Footer className="justify-content-center border-0 pt-0">
        <button
          type="button"
          className="btn btn-primary px-4"
          onClick={handleClose}
        >
          Done
        </button>
      </Modal.Footer>
    </Modal>
  );
}
