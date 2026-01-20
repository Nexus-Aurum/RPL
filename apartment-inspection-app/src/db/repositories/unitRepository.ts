import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database';
import { Unit, UnitWithInspections, Inspection } from '../../types';

export const unitRepository = {
  async getByComplexId(complexId: string): Promise<Unit[]> {
    const db = await getDatabase();
    return db.getAllAsync<Unit>(
      'SELECT * FROM units WHERE complex_id = ? ORDER BY unit_label ASC',
      [complexId]
    );
  },

  async getById(id: string): Promise<Unit | null> {
    const db = await getDatabase();
    return db.getFirstAsync<Unit>(
      'SELECT * FROM units WHERE id = ?',
      [id]
    );
  },

  async getByIdWithInspections(id: string): Promise<UnitWithInspections | null> {
    const db = await getDatabase();
    const unit = await db.getFirstAsync<Unit>(
      'SELECT * FROM units WHERE id = ?',
      [id]
    );

    if (!unit) return null;

    const entryInspection = await db.getFirstAsync<Inspection>(
      `SELECT * FROM inspections
       WHERE unit_id = ? AND inspection_type = 'ENTRY'
       ORDER BY created_at DESC LIMIT 1`,
      [id]
    );

    const exitInspection = await db.getFirstAsync<Inspection>(
      `SELECT * FROM inspections
       WHERE unit_id = ? AND inspection_type = 'EXIT'
       ORDER BY created_at DESC LIMIT 1`,
      [id]
    );

    return {
      ...unit,
      entryInspection: entryInspection || undefined,
      exitInspection: exitInspection || undefined,
    };
  },

  async create(data: {
    complex_id: string;
    unit_label: string;
    tenant_full_name?: string;
    notes?: string;
    template_id?: string;
  }): Promise<Unit> {
    const db = await getDatabase();
    const now = Date.now();
    const id = uuidv4();

    await db.runAsync(
      `INSERT INTO units (id, complex_id, unit_label, tenant_full_name, notes, template_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        data.complex_id,
        data.unit_label,
        data.tenant_full_name || null,
        data.notes || null,
        data.template_id || null,
        now,
        now,
      ]
    );

    return {
      id,
      complex_id: data.complex_id,
      unit_label: data.unit_label,
      tenant_full_name: data.tenant_full_name || null,
      notes: data.notes || null,
      template_id: data.template_id || null,
      created_at: now,
      updated_at: now,
    };
  },

  async createBulk(
    complexId: string,
    prefix: string,
    startNumber: number,
    count: number,
    templateId?: string
  ): Promise<Unit[]> {
    const db = await getDatabase();
    const now = Date.now();
    const units: Unit[] = [];

    for (let i = 0; i < count; i++) {
      const id = uuidv4();
      const unitLabel = `${prefix}${startNumber + i}`;

      await db.runAsync(
        `INSERT INTO units (id, complex_id, unit_label, tenant_full_name, notes, template_id, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [id, complexId, unitLabel, null, null, templateId || null, now, now]
      );

      units.push({
        id,
        complex_id: complexId,
        unit_label: unitLabel,
        tenant_full_name: null,
        notes: null,
        template_id: templateId || null,
        created_at: now,
        updated_at: now,
      });
    }

    return units;
  },

  async update(
    id: string,
    data: {
      unit_label?: string;
      tenant_full_name?: string | null;
      notes?: string | null;
      template_id?: string | null;
    }
  ): Promise<void> {
    const db = await getDatabase();
    const updates: string[] = [];
    const values: (string | number | null)[] = [];

    if (data.unit_label !== undefined) {
      updates.push('unit_label = ?');
      values.push(data.unit_label);
    }
    if (data.tenant_full_name !== undefined) {
      updates.push('tenant_full_name = ?');
      values.push(data.tenant_full_name);
    }
    if (data.notes !== undefined) {
      updates.push('notes = ?');
      values.push(data.notes);
    }
    if (data.template_id !== undefined) {
      updates.push('template_id = ?');
      values.push(data.template_id);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(Date.now());
      values.push(id);

      await db.runAsync(
        `UPDATE units SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }
  },

  async assignTemplateToUnits(unitIds: string[], templateId: string): Promise<void> {
    const db = await getDatabase();
    const now = Date.now();

    for (const unitId of unitIds) {
      await db.runAsync(
        'UPDATE units SET template_id = ?, updated_at = ? WHERE id = ?',
        [templateId, now, unitId]
      );
    }
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM units WHERE id = ?', [id]);
  },

  async search(complexId: string, query: string): Promise<Unit[]> {
    const db = await getDatabase();
    return db.getAllAsync<Unit>(
      `SELECT * FROM units
       WHERE complex_id = ? AND (unit_label LIKE ? OR tenant_full_name LIKE ?)
       ORDER BY unit_label ASC`,
      [complexId, `%${query}%`, `%${query}%`]
    );
  },
};
