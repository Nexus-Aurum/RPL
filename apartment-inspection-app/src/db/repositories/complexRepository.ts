import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database';
import { Complex } from '../../types';

export const complexRepository = {
  async getAll(): Promise<Complex[]> {
    const db = await getDatabase();
    return db.getAllAsync<Complex>(
      'SELECT * FROM complexes ORDER BY name ASC'
    );
  },

  async getById(id: string): Promise<Complex | null> {
    const db = await getDatabase();
    return db.getFirstAsync<Complex>(
      'SELECT * FROM complexes WHERE id = ?',
      [id]
    );
  },

  async create(name: string): Promise<Complex> {
    const db = await getDatabase();
    const now = Date.now();
    const id = uuidv4();

    await db.runAsync(
      'INSERT INTO complexes (id, name, created_at, updated_at) VALUES (?, ?, ?, ?)',
      [id, name, now, now]
    );

    return { id, name, created_at: now, updated_at: now };
  },

  async update(id: string, name: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE complexes SET name = ?, updated_at = ? WHERE id = ?',
      [name, Date.now(), id]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM complexes WHERE id = ?', [id]);
  },

  async search(query: string): Promise<Complex[]> {
    const db = await getDatabase();
    return db.getAllAsync<Complex>(
      'SELECT * FROM complexes WHERE name LIKE ? ORDER BY name ASC',
      [`%${query}%`]
    );
  },
};
