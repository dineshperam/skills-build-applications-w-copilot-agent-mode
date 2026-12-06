import { useEffect, useState } from 'react';

type ApiDataState<T> = {
  data: T | undefined;
  error: string | null;
  loading: boolean;
};

export function useApiData<T>(load: () => Promise<T>): ApiDataState<T> {
  const [data, setData] = useState<T>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    load()
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Unknown error');
      });

    return () => {
      active = false;
    };
  }, [load]);

  return { data, error, loading: data === undefined && error === null };
}
