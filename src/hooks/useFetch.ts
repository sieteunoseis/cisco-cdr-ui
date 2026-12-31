import { useCallback, useEffect, useState } from "react";
import { errMsg } from "@/components/anomalies/util";

interface Settled<T> {
  fetcher: () => Promise<T>;
  run: number;
  data: T | null;
  error: string | null;
}

// Runs `fetcher` now, whenever it changes (wrap it in useCallback), and on
// reload(). `data` always belongs to the current fetcher: answers for older
// filters are dropped rather than shown under the new ones.
export function useFetch<T>(fetcher: () => Promise<T>) {
  const [run, setRun] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    let current = true;
    fetcher().then(
      (data) => {
        if (current) setSettled({ fetcher, run, data, error: null });
      },
      (err) => {
        if (!current) return;
        setSettled((prev) => ({
          fetcher,
          run,
          data: prev?.fetcher === fetcher ? prev.data : null,
          error: errMsg(err),
        }));
      },
    );
    return () => {
      current = false;
    };
  }, [fetcher, run]);

  const reload = useCallback(() => setRun((n) => n + 1), []);
  const mine = settled?.fetcher === fetcher ? settled : null;
  return {
    data: mine?.data ?? null,
    error: mine?.error ?? null,
    loading: mine?.run !== run,
    reload,
  };
}
