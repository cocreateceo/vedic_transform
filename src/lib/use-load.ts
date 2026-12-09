"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type LoadState<T> =
  | { status: "loading" }
  | { status: "ready"; data: T }
  | { status: "failed" };

/**
 * Runs a loader on mount and exposes retry. A rejected loader ends in
 * "failed" — never an endless skeleton, which is what every records page
 * showed when its request failed (2026-12 redesign kit, "Show Retry").
 */
export function useLoad<T>(loader: () => Promise<T>) {
  const ref = useRef(loader);
  useEffect(() => {
    ref.current = loader;
  });
  const [state, setState] = useState<LoadState<T>>({ status: "loading" });

  const run = useCallback(() => {
    let live = true;
    ref.current().then(
      (data) => live && setState({ status: "ready", data }),
      () => live && setState({ status: "failed" }),
    );
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => run(), [run]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    run();
  }, [run]);

  return { state, retry };
}
