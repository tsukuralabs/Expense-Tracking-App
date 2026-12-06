import { useCallback, useState } from "react";
import { ENDPOINTS } from "../endpoint";
import { httpClient } from "./httpClient";

export function useInitiatePayment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const initiatePaymentOrder = useCallback(async (paymentData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(
        ENDPOINTS.PAYMENT_INITIATE,
        paymentData,
      );
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { initiatePaymentOrder, loading, error };
}

export function useVerifyPayment() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const verifyPaymentOrder = useCallback(async (orderId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.get(ENDPOINTS.PAYMENT_VERIFY(orderId));
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { verifyPaymentOrder, loading, error };
}
