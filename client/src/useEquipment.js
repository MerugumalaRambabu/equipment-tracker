import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { request } from './api.js';

/** Keeps the equipment list in sync with the server over REST and WebSockets. */
export function useEquipment(token, onSignedOut) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [live, setLive] = useState(false);
  const [error, setError] = useState('');
  const [changedId, setChangedId] = useState(null);
  const deleted = useRef(new Set());

  // Keep whichever copy is newer, so a slow response cannot undo a live update.
  const save = useCallback((item) => {
    if (deleted.current.has(item.id)) return;
    setItems((list) => {
      const old = list.find((i) => i.id === item.id);
      if (!old) return [item, ...list].sort((a, b) => b.id - a.id);
      if (old.version > item.version) return list;
      return list.map((i) => (i.id === item.id ? item : i));
    });
  }, []);

  const drop = useCallback((id) => {
    deleted.current.add(id);
    setItems((list) => list.filter((i) => i.id !== id));
  }, []);

  useEffect(() => {
    const socket = io({ auth: { token } });

    // Reload on every (re)connect to pick up changes missed while offline.
    socket.on('connect', async () => {
      setLive(true);
      try {
        const list = await request('/equipment', { token });
        setItems(list.filter((i) => !deleted.current.has(i.id)));
        setError('');
      } catch (err) {
        if (err.status === 401) onSignedOut();
        else setError(err.message);
      } finally {
        setLoading(false);
      }
    });
    socket.on('disconnect', () => setLive(false));
    socket.on('connect_error', (err) => {
      setLive(false);
      if (err.message === 'unauthorized') onSignedOut();
    });
    socket.on('equipment:saved', (item) => {
      save(item);
      setChangedId(item.id);
    });
    socket.on('equipment:deleted', ({ id }) => drop(id));

    return () => socket.close();
  }, [token, onSignedOut, save, drop]);

  useEffect(() => {
    if (changedId === null) return;
    const timer = setTimeout(() => setChangedId(null), 1500);
    return () => clearTimeout(timer);
  }, [changedId]);

  const call = useCallback(async (path, options) => {
    try {
      return await request(path, { token, ...options });
    } catch (err) {
      if (err.status === 401) onSignedOut();
      if (err.item) save(err.item);
      throw err;
    }
  }, [token, onSignedOut, save]);

  return {
    items, loading, live, error, changedId,
    createItem: async (values) => save(await call('/equipment', { method: 'POST', body: values })),
    updateItem: async (id, values) =>
      save(await call(`/equipment/${id}`, { method: 'PATCH', body: values })),
    deleteItem: async (id) => {
      await call(`/equipment/${id}`, { method: 'DELETE' });
      drop(id);
    },
  };
}
