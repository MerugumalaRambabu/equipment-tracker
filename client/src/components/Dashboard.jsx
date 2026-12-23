import { useState } from 'react';
import { STATUS_LABELS } from '../api.js';
import { useEquipment } from '../useEquipment.js';
import ItemForm from './ItemForm.jsx';
import EquipmentList from './EquipmentList.jsx';

export default function Dashboard({ token, onSignOut }) {
  const { items, loading, live, error, changedId, createItem, updateItem, deleteItem } =
    useEquipment(token, onSignOut);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');
  const [search, setSearch] = useState('');
  const [actionError, setActionError] = useState('');

  const query = search.trim().toLowerCase();
  const visible = items.filter((i) =>
    (filter === 'all' || i.status === filter)
    && `${i.name} ${i.type}`.toLowerCase().includes(query));

  async function run(action) {
    setActionError('');
    try {
      await action();
    } catch (err) {
      setActionError(err.message);
    }
  }

  const filters = [['all', 'All'], ...Object.entries(STATUS_LABELS)];

  return (
    <>
      <header>
        <h1>Equipment Tracker</h1>
        <span className={live ? 'link on' : 'link'} role="status">
          {live ? 'Live' : 'Reconnecting…'}
        </span>
        <button onClick={onSignOut}>Sign out</button>
      </header>
      <main className="layout">
        <ItemForm
          key={editing?.id ?? 'new'}
          item={editing}
          onSubmit={(values) => (editing ? updateItem(editing.id, values) : createItem(values))}
          onCancel={() => setEditing(null)}
        />
        <section aria-label="Equipment">
          <div className="filters">
            {filters.map(([value, label]) => (
              <button key={value} className={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>
                <b>{value === 'all' ? items.length : items.filter((i) => i.status === value).length}</b>
                {label}
              </button>
            ))}
          </div>
          <input
            type="search" aria-label="Search by name or type" placeholder="Search by name or type"
            value={search} onChange={(e) => setSearch(e.target.value)}
          />
          {(error || actionError) && <p className="error" role="alert">{error || actionError}</p>}
          {loading ? <p>Loading equipment…</p>
            : visible.length === 0 ? (
              <p>{items.length ? 'No items match. Clear the search or pick All.' : 'No equipment yet. Add your first item with the form.'}</p>
            ) : (
              <EquipmentList
                items={visible}
                changedId={changedId}
                onStatus={(item, status) => run(() => updateItem(item.id, { status, version: item.version }))}
                onEdit={(item) => { setEditing(item); window.scrollTo({ top: 0 }); }}
                onDelete={(item) => {
                  if (!window.confirm(`Delete ${item.name}?`)) return;
                  run(async () => {
                    await deleteItem(item.id);
                    if (editing?.id === item.id) setEditing(null);
                  });
                }}
              />
            )}
        </section>
      </main>
    </>
  );
}
