import { STATUS_LABELS } from '../api.js';

export default function EquipmentList({ items, changedId, onStatus, onEdit, onDelete }) {
  return (
    <ul className="list">
      {items.map((item) => (
        <li key={item.id} className={`${item.status}${item.id === changedId ? ' changed' : ''}`}>
          <div className="what">
            <strong>{item.name}</strong>
            <span>{item.type}</span>
          </div>
          <select
            aria-label={`Status of ${item.name}`}
            value={item.status}
            onChange={(e) => onStatus(item, e.target.value)}
          >
            {Object.entries(STATUS_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <div className="actions">
            <button onClick={() => onEdit(item)}>Edit</button>
            <button className="danger" onClick={() => onDelete(item)}>Delete</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
