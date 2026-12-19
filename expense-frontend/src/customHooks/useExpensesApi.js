import { useCallback, useState } from "react";
import { ENDPOINTS } from "../endpoint";
import { httpClient } from "./httpClient";

export function useFetchExpenses() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchExpenses = useCallback(async (userId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.get(ENDPOINTS.EXPENSES, {
        params: { userId },
      });
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { fetchExpenses, loading, error };
}

export function useSaveExpense() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const createExpense = useCallback(async (expenseData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.EXPENSES, expenseData);
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const editExpense = useCallback(async (id, expenseData, userId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.put(
        ENDPOINTS.EXPENSE_BY_ID(id),
        { ...expenseData, userId },
        { params: { userId } },
      );
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { createExpense, editExpense, loading, error };
}

export function useDeleteExpense() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const removeExpense = useCallback(async (id, userId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.delete(ENDPOINTS.EXPENSE_BY_ID(id), {
        params: { userId },
      });
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { removeExpense, loading, error };
}

export function useSuggestCategory() {
  const [loading, setLoading] = useState(false);

  const suggestCategory = useCallback(async (description, signal) => {
    setLoading(true);
    try {
      const response = await httpClient.post(
        ENDPOINTS.GEMINI_SUGGEST_CATEGORY,
        { description },
        { signal },
      );
      return response.data?.category || null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { suggestCategory, loading };
}
