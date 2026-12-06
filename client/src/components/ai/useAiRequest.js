import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Runs one AI request at a time. `run(fn)` calls `fn(signal)` and stores the result.
 * Errors are kept as a message (never thrown) so AI failures cannot break a page.
 * Any in-flight request is aborted on unmount or when a new one starts.
 */
export function useAiRequest() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const controllerRef = useRef(null);

  useEffect(() => () => controllerRef.current?.abort(), []);

  const run = useCallback(async (fn) => {
    controllerRef.current?.abort();
    const controller = new AbortController();
    controllerRef.current = controller;
    setLoading(true);
    setError("");
    try {
      const result = await fn(controller.signal);
      if (controller.signal.aborted) return null;
      setData(result);
      return result;
    } catch (err) {
      if (err?.name === "AbortError" || controller.signal.aborted) return null;
      setError(err?.message || "AI request failed.");
      return null;
    } finally {
      if (controllerRef.current === controller) {
        setLoading(false);
        controllerRef.current = null;
      }
    }
  }, []);

  const reset = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    setData(null);
    setError("");
    setLoading(false);
  }, []);

  return { data, loading, error, run, reset };
}
