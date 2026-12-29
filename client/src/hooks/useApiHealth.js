import { useEffect, useState } from 'react';
import { api } from '../api/client.js';

const POLL_MS = 30_000;

/** Polls /api/health so the UI can show whether saving/uploading is available. */
export function useApiHealth() {
  const [status, setStatus] = useState('checking'); // checking | online | degraded | offline

  useEffect(() => {
    let cancelled = false;
    const check = async () => {
      try {
        const health = await api.health();
        if (!cancelled) setStatus(health.status === 'ok' ? 'online' : 'degraded');
      } catch (err) {
        if (!cancelled) setStatus(err.status === 503 ? 'degraded' : 'offline');
      }
    };
    check();
    const timer = setInterval(check, POLL_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, []);

  return status;
}
