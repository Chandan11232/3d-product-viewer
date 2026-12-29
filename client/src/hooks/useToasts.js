import { useCallback, useRef, useState } from 'react';
import { createId } from '../lib/format.js';

const DURATION = { success: 3000, info: 3500, warning: 6000, error: 6000 };

export function useToasts() {
  const [toasts, setToasts] = useState([]);
  const timers = useRef(new Map());

  const dismiss = useCallback((id) => {
    clearTimeout(timers.current.get(id));
    timers.current.delete(id);
    setToasts((list) => list.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (message, type = 'info') => {
      const id = createId();
      setToasts((list) => [...list.slice(-3), { id, message, type }]);
      timers.current.set(id, setTimeout(() => dismiss(id), DURATION[type] ?? 4000));
    },
    [dismiss],
  );

  return { toasts, notify, dismiss };
}
