import { useCallback, useState } from "react";
import { ENDPOINTS } from "../endpoint";
import { httpClient } from "./httpClient";

export function useAskGemini() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const askAssistant = useCallback(async (prompt) => {
    setLoading(true);
    setError(null);
    try {
      const response = await httpClient.post(ENDPOINTS.GEMINI_ASK, { prompt });
      return response.data;
    } catch (err) {
      setError(err);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return { askAssistant, loading, error };
}
