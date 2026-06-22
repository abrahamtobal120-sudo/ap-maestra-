import { useState, useEffect, useCallback } from 'react';
import api from '../api/client';

export function useFetch(path, deps = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const reload = useCallback(() => {
    let active = true;
    setLoading(true);
    api.get(path)
      .then((d) => { if (active) { setData(d); setError(null); } })
      .catch((e) => { if (active) setError(e); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [path]);

  useEffect(() => { const cleanup = reload(); return cleanup; }, deps); // eslint-disable-line

  return { data, loading, error, reload, setData };
}
