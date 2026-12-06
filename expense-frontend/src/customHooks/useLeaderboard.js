import { useCallback, useEffect, useState } from "react";
import { ENDPOINTS } from "../endpoint";
import { httpClient } from "./httpClient";

export function useLeaderboard(isPremium, params) {
  const [data, setData] = useState([]);
  const [responsePeriod, setResponsePeriod] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);

  const paramsKey = JSON.stringify(params || {});

  const refetch = useCallback(async () => {
    if (!isPremium) return;

    setLoading(true);
    setError(false);

    try {
      const parsedParams = JSON.parse(paramsKey);
      const response = await httpClient.get(ENDPOINTS.LEADERBOARD, {
        params: parsedParams,
      });
      const payload = response.data;

      if (!payload?.success) {
        throw new Error(payload?.message || "Failed to load leaderboard.");
      }

      setData(Array.isArray(payload.data) ? payload.data : []);
      setResponsePeriod(String(payload.period || ""));
    } catch (err) {
      console.error("Failed to load leaderboard:", err);
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [isPremium, paramsKey]);

  useEffect(() => {
    refetch();
  }, [refetch]);

  return { data, responsePeriod, loading, error, refetch };
}
