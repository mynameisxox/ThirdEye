import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

export function usePolling(key, fetcher, { interval, enabled = true } = {}) {
    const [result, setResult] = useState({ key: null, data: null, error: null, updatedAt: null });
    const [attempt, setAttempt] = useState(0);
    const fetcherRef = useRef(fetcher);

    useLayoutEffect(() => {
        fetcherRef.current = fetcher;
    });

    useEffect(() => {
        if (!enabled) return;
        const controller = new AbortController();

        const load = async () => {
            try {
                const data = await fetcherRef.current(controller.signal);
                setResult({ key, data, error: null, updatedAt: Date.now() });
            } catch (error) {
                if (controller.signal.aborted) return;
                setResult(prev => ({ ...prev, key, error, data: prev.key === key ? prev.data : null }));
            }
        };

        load();
        const id = interval ? setInterval(load, interval) : null;
        return () => {
            controller.abort();
            clearInterval(id);
        };
    }, [key, enabled, interval, attempt]);

    const retry = useCallback(() => setAttempt(n => n + 1), []);
    const current = enabled && result.key === key;

    return {
        data: current ? result.data : null,
        error: current ? result.error : null,
        updatedAt: current ? result.updatedAt : null,
        loading: enabled && !current,
        retry,
    };
}
