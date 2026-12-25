import axios from 'axios';
import { useEffect, useState } from 'react';

export const staffApi = `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api`;

export function useStaffData<T>(path: string | null) {
  const [attempt, retry] = useState(0);
  const [result, setResult] = useState<{ path: string; data?: T; error?: string }>();
  useEffect(() => {
    if (!path) return;
    const controller = new AbortController();
    axios.get<T>(staffApi + path, { signal: controller.signal })
      .then(({ data }) => setResult({ path, data }))
      .catch(error => {
        if (controller.signal.aborted) return;
        const status = error.response?.status;
        setResult({ path, error: status === 403 ? 'Sinulla ei ole oikeutta näihin tietoihin.'
          : status === 404 ? 'Tietoja ei löytynyt.' : 'Tietojen lataaminen epäonnistui.' });
      });
    return () => controller.abort();
  }, [path, attempt]);
  return {
    ...(result?.path === path ? result : {}),
    retry: () => { setResult(undefined); retry(n => n + 1); },
  };
}

export function formatDate(value?: string | null, time = false) {
  if (!value) return '–';
  return new Date(value).toLocaleString('fi-FI', {
    dateStyle: 'short', timeStyle: time ? 'short' : undefined,
  });
}

export interface Submission {
  id: number;
  status: string;
  submitted_at: string | null;
  version?: number | null;
  customer_name: string;
  customer_email: string;
}
