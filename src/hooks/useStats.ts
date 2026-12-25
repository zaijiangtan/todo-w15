import { useCallback, useEffect, useState } from 'react';
import { fetchStats, getErrorMessage, isAbortError } from '../api/todos';
import type { TodoStats } from '../core/todo';

export function useStats(query?: string) {
  const [data, setData] = useState<TodoStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [reloadToken, setReloadToken] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchStats({ signal: controller.signal, query })
      .then((stats) => {
        if (controller.signal.aborted) return;
        setData(stats);
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted || isAbortError(err)) return;
        setError(getErrorMessage(err));
      })
      .finally(() => {
        if (controller.signal.aborted) return;
        setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [query, reloadToken]);

  const refresh = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  return { stats: data, loading, error, refresh };
}
