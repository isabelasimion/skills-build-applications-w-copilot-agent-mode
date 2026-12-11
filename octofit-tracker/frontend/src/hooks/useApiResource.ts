import { useEffect, useState } from 'react';
import { getJson } from '../api/client.js';

type ApiResource<T> =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'success'; data: T };

export function useApiResource<T>(path: string): ApiResource<T> {
  const [resource, setResource] = useState<ApiResource<T>>({ status: 'loading' });

  useEffect(() => {
    let active = true;
    setResource({ status: 'loading' });
    void getJson<T>(path)
      .then((data) => {
        if (active) setResource({ status: 'success', data });
      })
      .catch((error: unknown) => {
        if (!active) return;
        const message = error instanceof Error ? error.message : 'An unexpected error occurred';
        setResource({ status: 'error', message });
      });

    return () => {
      active = false;
    };
  }, [path]);

  return resource;
}
