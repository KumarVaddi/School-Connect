"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { apiGet } from "./api";

interface ApiState<T> {
  key: string | null; // which request the data/error belongs to
  data?: T;
  error: string | null;
}

/**
 * Fetches `url` (skips when null) and exposes data/error/loading/reload.
 * Previous data is kept while a new request (e.g. a filter change) loads, so
 * tables don't flicker. `reload()` resolves once fresh data has arrived.
 */
export function useApi<T>(url: string | null) {
  const [nonce, setNonce] = useState(0);
  const [state, setState] = useState<ApiState<T>>({ key: null, error: null });
  const waiters = useRef<Array<() => void>>([]);
  const key = url ? `${nonce}|${url}` : null;

  useEffect(() => {
    if (!url) return;
    let cancelled = false;
    const done = () => {
      const w = waiters.current;
      waiters.current = [];
      w.forEach((r) => r());
    };
    apiGet<T>(url).then(
      (data) => {
        if (cancelled) return;
        setState({ key: `${nonce}|${url}`, data, error: null });
        done();
      },
      (e: Error) => {
        if (cancelled) return;
        setState((s) => ({ key: `${nonce}|${url}`, data: s.data, error: e.message }));
        done();
      },
    );
    return () => {
      cancelled = true;
    };
  }, [url, nonce]);

  const reload = useCallback(
    () =>
      new Promise<void>((resolve) => {
        waiters.current.push(resolve);
        setNonce((n) => n + 1);
      }),
    [],
  );

  return {
    data: state.data,
    error: state.error,
    loading: key !== null && state.key !== key,
    reload,
  };
}

export function useDebounced<T>(value: T, ms = 300): T {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/** A boolean persisted in localStorage, safe for server rendering. */
export function useLocalFlag(key: string): [boolean, (v: boolean) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      const h = (e: Event) => (e instanceof StorageEvent ? e.key === key && cb() : cb());
      window.addEventListener("storage", h);
      window.addEventListener(`local-flag:${key}`, h);
      return () => {
        window.removeEventListener("storage", h);
        window.removeEventListener(`local-flag:${key}`, h);
      };
    },
    [key],
  );
  const value = useSyncExternalStore(
    subscribe,
    () => localStorage.getItem(key) === "1",
    () => false,
  );
  const set = useCallback(
    (v: boolean) => {
      localStorage.setItem(key, v ? "1" : "0");
      window.dispatchEvent(new Event(`local-flag:${key}`));
    },
    [key],
  );
  return [value, set];
}

export interface Paged<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  pages: number;
}
