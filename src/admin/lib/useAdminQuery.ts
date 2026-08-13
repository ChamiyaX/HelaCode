import { useCallback, useEffect, useState } from "react";
import { adminJson } from "@/admin/lib/client";

export function useAdminQuery<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(Boolean(path));
  const [nonce, setNonce] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError("");
    setNonce((value) => value + 1);
  }, []);

  useEffect(() => {
    if (!path) return undefined;
    let cancelled = false;

    void adminJson<T>(path)
      .then((next) => {
        if (cancelled) return;
        setData(next);
        setError("");
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Request failed");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [path, nonce]);

  return { data, setData, error, loading, reload };
}
