"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "./api";

export interface Resource<T> {
  data: T | null;
  error: string | null;
  /** True only while there is no data yet — refreshes keep the old data visible. */
  loading: boolean;
  /** True while a background refresh is in flight. */
  refreshing: boolean;
  reload: () => Promise<void>;
  /** Local, optimistic mutation of the loaded value. */
  setData: (updater: T | ((prev: T | null) => T | null)) => void;
}

/**
 * Fetch-on-mount resource with the two things hand-rolled `useEffect` fetches in
 * this app kept getting wrong: out-of-order responses (a slower earlier request
 * overwriting a newer one) and state writes after unmount.
 *
 * `deps` behaves like a `useEffect` dependency list.
 */
export function useResource<T>(fetcher: () => Promise<T>, deps: unknown[] = []): Resource<T> {
  const [data, setDataState] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const mounted = useRef(true);
  const runId = useRef(0);
  const hasData = useRef(false);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const run = useCallback(async () => {
    const id = ++runId.current;
    if (hasData.current) setRefreshing(true);
    else setLoading(true);

    try {
      const value = await fetcherRef.current();
      if (!mounted.current || id !== runId.current) return; // stale response — drop it
      setDataState(value);
      hasData.current = true;
      setError(null);
    } catch (e) {
      if (!mounted.current || id !== runId.current) return;
      setError(errorMessage(e));
    } finally {
      if (mounted.current && id === runId.current) {
        setLoading(false);
        setRefreshing(false);
      }
    }
  }, []);

  useEffect(() => {
    void run();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const setData = useCallback((updater: T | ((prev: T | null) => T | null)) => {
    setDataState((prev) =>
      typeof updater === "function" ? (updater as (p: T | null) => T | null)(prev) : updater,
    );
    hasData.current = true;
  }, []);

  return { data, error, loading, refreshing, reload: run, setData };
}
