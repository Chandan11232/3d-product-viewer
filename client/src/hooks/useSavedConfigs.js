import { useCallback, useEffect, useState } from 'react';
import { api } from '../api/client.js';

/** CRUD state for saved viewer configurations. */
export function useSavedConfigs({ enabled, onError }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.listSettings({ limit: 30 });
      setItems(data);
    } catch (err) {
      onError?.(err);
    } finally {
      setLoading(false);
    }
  }, [onError]);

  useEffect(() => {
    if (enabled) refresh();
  }, [enabled, refresh]);

  const save = useCallback(async (payload) => {
    const { data } = await api.saveSettings(payload);
    setItems((list) => [data, ...list]);
    return data;
  }, []);

  const remove = useCallback(async (id) => {
    await api.deleteSettings(id);
    setItems((list) => list.filter((item) => item.id !== id));
  }, []);

  return { items, loading, refresh, save, remove };
}
