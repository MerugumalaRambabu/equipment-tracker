import { Router } from 'express';
import { validateItem } from './validate.js';

/** REST routes. Every successful write is broadcast to all connected tabs. */
export function equipmentRoutes(repo, io) {
  const router = Router();

  router.get('/', (req, res) => res.json(repo.list()));

  router.post('/', (req, res) => {
    const { values, error } = validateItem(req.body);
    if (error) return res.status(400).json({ error });

    const item = repo.create(values);
    io.emit('equipment:saved', item);
    res.status(201).json(item);
  });

  router.patch('/:id', (req, res) => {
    const current = repo.find(Number(req.params.id));
    if (!current) return res.status(404).json({ error: 'This item no longer exists.' });

    const { values, error } = validateItem(req.body, { partial: true });
    if (error) return res.status(400).json({ error });

    // Optimistic locking: refuse to overwrite a change the caller has not seen.
    if (req.body.version !== current.version) {
      return res.status(409).json({
        error: 'Someone else changed this item. Check the latest values and try again.',
        item: current,
      });
    }

    const item = repo.update({ ...current, ...values });
    io.emit('equipment:saved', item);
    res.json(item);
  });

  router.delete('/:id', (req, res) => {
    const id = Number(req.params.id);
    if (!repo.remove(id)) {
      return res.status(404).json({ error: 'This item no longer exists.' });
    }
    io.emit('equipment:deleted', { id });
    res.status(204).end();
  });

  return router;
}
