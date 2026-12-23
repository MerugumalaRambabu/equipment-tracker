const COLUMNS = `id, name, type, status, version,
  created_at AS createdAt, updated_at AS updatedAt`;

export function equipmentRepo(db) {
  const list = db.prepare(`SELECT ${COLUMNS} FROM equipment ORDER BY id DESC`);
  const find = db.prepare(`SELECT ${COLUMNS} FROM equipment WHERE id = ?`);
  const insert = db.prepare(
    'INSERT INTO equipment (name, type, status) VALUES (@name, @type, @status)',
  );
  const update = db.prepare(`
    UPDATE equipment
       SET name = @name, type = @type, status = @status,
           version = version + 1,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
     WHERE id = @id`);
  const remove = db.prepare('DELETE FROM equipment WHERE id = ?');

  return {
    list: () => list.all(),
    find: (id) => find.get(id),
    create: (item) => find.get(insert.run(item).lastInsertRowid),
    update: (item) => {
      const { id, name, type, status } = item;
      update.run({ id, name, type, status });
      return find.get(id);
    },
    remove: (id) => remove.run(id).changes > 0,
  };
}
