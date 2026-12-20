import { useCallback, useEffect, useRef, useState } from 'react';
import { parseError } from '../services/api.js';

// Small helper that loads data and tracks loading / error state.
//   const { data, loading, error, reload } = useFetch(() => incidentApi.list(), [dependencies]);
export default function useFetch(fetcher, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const latestRequest = useRef(0);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const load = useCallback(async () => {
    const requestId = ++latestRequest.current;
    setLoading(true);
    setError(null);
    try {
      const result = await fetcher();
      if (requestId === latestRequest.current) setData(result); // ignore out-of-date responses
    } catch (err) {
      if (requestId === latestRequest.current) setError(parseError(err));
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, deps);

  useEffect(() => {
    load();
  }, [load]);

  return { data, loading, error, reload: load };
}
