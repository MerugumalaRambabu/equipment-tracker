import { useState } from 'react';
import { STATUS_LABELS } from '../api.js';

const EMPTY = { name: '', type: '', status: 'available' };

/** Adds a new item, or edits `item` when one is given. */
export default function ItemForm({ item, onSubmit, onCancel }) {
  const [values, setValues] = useState(item ?? EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const field = (name) => ({
    value: values[name],
    onChange: (e) => setValues({ ...values, [name]: e.target.value }),
  });

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const { name, type, status, version } = values;
      await onSubmit({ name, type, status, version });
      if (item) onCancel();
      else setValues(EMPTY);
    } catch (err) {
      setError(err.message);
      // After a conflict, show the latest saved values.
      if (err.item) setValues(err.item);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="item-form" onSubmit={submit}>
      <h2>{item ? `Edit ${item.name}` : 'Add equipment'}</h2>
      <label>Name<input {...field('name')} maxLength={100} required /></label>
      <label>Type<input {...field('type')} maxLength={50} placeholder="ROV, sensor, tether…" required /></label>
      <label>Status
        <select {...field('status')}>
          {Object.entries(STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </label>
      <div className="actions">
        <button className="primary" disabled={busy}>{item ? 'Save changes' : 'Add item'}</button>
        {item && <button type="button" onClick={onCancel}>Cancel</button>}
      </div>
      {error && <p className="error" role="alert">{error}</p>}
    </form>
  );
}
