import { STATUSES } from './config.js';

const RULES = { name: 100, type: 50 };

/** Returns { values } or { error }. With partial = true, fields may be omitted. */
export function validateItem(body = {}, { partial = false } = {}) {
  const values = {};

  for (const [field, max] of Object.entries(RULES)) {
    if (partial && body[field] === undefined) continue;
    const value = typeof body[field] === 'string' ? body[field].trim() : '';
    if (!value || value.length > max) {
      return { error: `Enter a ${field} of 1 to ${max} characters.` };
    }
    values[field] = value;
  }

  if (!partial || body.status !== undefined) {
    if (!STATUSES.includes(body.status)) {
      return { error: `Status must be one of: ${STATUSES.join(', ')}.` };
    }
    values.status = body.status;
  }

  return { values };
}
