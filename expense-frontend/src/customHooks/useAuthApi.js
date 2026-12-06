import { useCallback, useState } from "react";
import { ENDPOINTS } from "../endpoint";
import { httpClient } from "./httpClient";

export function useSignup() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const signup = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.SIGNUP, userData);
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { signup, loading, error };
}

export function useLogin() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const login = useCallback(async (userData) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.LOGIN, userData);
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { login, loading, error };
}

export function useForgotPassword() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const sendResetLink = useCallback(async (email) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.FORGOT_PASSWORD, {
        email,
      });
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { sendResetLink, loading, error };
}

export function useResetPassword() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const resetUserPassword = useCallback(async (id, password) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.RESET_PASSWORD(id), {
        password,
      });
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { resetUserPassword, loading, error };
}

export function useFetchUser() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchUserById = useCallback(async (userId) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.get(ENDPOINTS.USER_BY_ID(userId));
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { fetchUserById, loading, error };
}
