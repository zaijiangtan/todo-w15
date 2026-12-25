import { useCallback, useEffect, useRef, useState } from 'react';
import {
  createTodo,
  deleteTodo,
  fetchTodos,
  getErrorMessage,
  isAbortError,
  updateTodo,
} from '../api/todos';
import type { Filter, Todo } from '../core/todo';

interface UseTodosOptions {
  readonly filter: Filter;
  readonly query?: string;
  readonly onMutated?: () => void;
}

export function useTodos({ filter, query, onMutated }: UseTodosOptions) {
  const [data, setData] = useState<readonly Todo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState('');
  const [pendingIds, setPendingIds] = useState<ReadonlySet<number>>(new Set());
  const [reloadToken, setReloadToken] = useState(0);

  const submittingRef = useRef(false);
  const pendingIdsRef = useRef<Set<number>>(new Set());
  const onMutatedRef = useRef(onMutated);
  onMutatedRef.current = onMutated;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError('');

    fetchTodos({ filter, query, signal: controller.signal })
      .then((items) => {
        if (controller.signal.aborted) return;
        setData(items);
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
  }, [filter, query, reloadToken]);

  const retry = useCallback(() => {
    setReloadToken((n) => n + 1);
  }, []);

  const addTodo = useCallback(async (text: string): Promise<boolean> => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setSubmitting(true);
    setMutationError('');
    try {
      const idempotencyKey =
        typeof crypto !== 'undefined' && 'randomUUID' in crypto
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random()}`;
      await createTodo(text, idempotencyKey);
      setReloadToken((n) => n + 1);
      onMutatedRef.current?.();
      return true;
    } catch (err: unknown) {
      setMutationError(getErrorMessage(err));
      return false;
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }, []);

  const toggleTodo = useCallback(async (todo: Todo): Promise<void> => {
    if (pendingIdsRef.current.has(todo.id)) return;
    pendingIdsRef.current.add(todo.id);
    setPendingIds(new Set(pendingIdsRef.current));
    setMutationError('');
    try {
      const updated = await updateTodo(todo.id, !todo.completed);
      setData((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item)),
      );
      onMutatedRef.current?.();
    } catch (err: unknown) {
      setMutationError(getErrorMessage(err));
    } finally {
      pendingIdsRef.current.delete(todo.id);
      setPendingIds(new Set(pendingIdsRef.current));
    }
  }, []);

  const removeTodo = useCallback(async (id: number): Promise<void> => {
    if (pendingIdsRef.current.has(id)) return;
    pendingIdsRef.current.add(id);
    setPendingIds(new Set(pendingIdsRef.current));
    setMutationError('');
    try {
      await deleteTodo(id);
      setData((prev) => prev.filter((item) => item.id !== id));
      onMutatedRef.current?.();
    } catch (err: unknown) {
      setMutationError(getErrorMessage(err));
    } finally {
      pendingIdsRef.current.delete(id);
      setPendingIds(new Set(pendingIdsRef.current));
    }
  }, []);

  return {
    todos: data,
    loading,
    error,
    submitting,
    mutationError,
    pendingIds,
    retry,
    addTodo,
    toggleTodo,
    removeTodo,
  };
}
