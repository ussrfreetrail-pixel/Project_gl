import { useEffect, useRef, useState } from 'react';

type AsyncState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

const UNRESOLVED = Symbol('unresolved');

/**
 * Async read helper for the mock data façade.
 * `reloadKey` is the only reload trigger; the latest `load` closure is kept in a ref.
 */
export function useAsyncData<T>(load: () => Promise<T>, reloadKey: unknown = null): AsyncState<T> {
  const loadRef = useRef(load);
  const [result, setResult] = useState<AsyncState<T>>({
    data: null,
    error: null,
    loading: false,
  });
  const [resolvedKey, setResolvedKey] = useState<unknown>(UNRESOLVED);

  useEffect(() => {
    loadRef.current = load;
  }, [load]);

  useEffect(() => {
    let active = true;
    loadRef
      .current()
      .then((data) => {
        if (active) {
          setResult({ data, error: null, loading: false });
          setResolvedKey(reloadKey);
        }
      })
      .catch(() => {
        if (active) {
          setResult({ data: null, error: 'load_error', loading: false });
          setResolvedKey(reloadKey);
        }
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  if (resolvedKey !== reloadKey) {
    return { data: null, error: null, loading: true };
  }

  return result;
}
