import { v4 as uuidv4 } from 'uuid';
import { getDatabase, withTransaction } from '../database';
import {
  Inspection,
  InspectionRecord,
  InspectionRecordWithPhotos,
  InspectionWithRecords,
  InspectionType,
  Photo,
  ConditionLevel,
  TemplateItem,
  TemplateArea,
} from '../../types';
import { templateRepository } from './templateRepository';

export const inspectionRepository = {
  async getById(id: string): Promise<Inspection | null> {
    const db = await getDatabase();
    return db.getFirstAsync<Inspection>(
      'SELECT * FROM inspections WHERE id = ?',
      [id]
    );
  },

  async getByIdWithRecords(id: string): Promise<InspectionWithRecords | null> {
    const db = await getDatabase();
    const inspection = await db.getFirstAsync<Inspection>(
      'SELECT * FROM inspections WHERE id = ?',
      [id]
    );

    if (!inspection) return null;

    const records = await db.getAllAsync<InspectionRecord & { item_name: string; area_name: string; area_id: string; allow_multiple_photos: number; area_sort_order: number; item_sort_order: number }>(
      `SELECT ir.*, ti.item_name, ti.allow_multiple_photos, ta.area_name, ta.id as area_id, ta.sort_order as area_sort_order, ti.sort_order as item_sort_order
       FROM inspection_records ir
       JOIN template_items ti ON ir.template_item_id = ti.id
       JOIN template_areas ta ON ti.area_id = ta.id
       WHERE ir.inspection_id = ?
       ORDER BY ta.sort_order ASC, ti.sort_order ASC`,
      [id]
    );

    const recordsWithPhotos: InspectionRecordWithPhotos[] = await Promise.all(
      records.map(async (record) => {
        const photos = await db.getAllAsync<Photo>(
          'SELECT * FROM photos WHERE inspection_record_id = ? ORDER BY created_at ASC',
          [record.id]
        );

        return {
          id: record.id,
          inspection_id: record.inspection_id,
          template_item_id: record.template_item_id,
          condition_level: record.condition_level as ConditionLevel | null,
          comment: record.comment,
          created_at: record.created_at,
          updated_at: record.updated_at,
          photos,
          item: {
            id: record.template_item_id,
            area_id: record.area_id,
            item_name: record.item_name,
            allow_multiple_photos: Boolean(record.allow_multiple_photos),
            sort_order: record.item_sort_order,
          },
          area: {
            id: record.area_id,
            template_id: inspection.template_id,
            area_name: record.area_name,
            sort_order: record.area_sort_order,
          },
        };
      })
    );

    return { ...inspection, records: recordsWithPhotos };
  },

  async getByUnitId(unitId: string): Promise<Inspection[]> {
    const db = await getDatabase();
    return db.getAllAsync<Inspection>(
      'SELECT * FROM inspections WHERE unit_id = ? ORDER BY created_at DESC',
      [unitId]
    );
  },

  async getLatestByUnitAndType(
    unitId: string,
    inspectionType: InspectionType
  ): Promise<Inspection | null> {
    const db = await getDatabase();
    return db.getFirstAsync<Inspection>(
      `SELECT * FROM inspections
       WHERE unit_id = ? AND inspection_type = ?
       ORDER BY created_at DESC LIMIT 1`,
      [unitId, inspectionType]
    );
  },

  async create(data: {
    unit_id: string;
    template_id: string;
    inspection_type: InspectionType;
    inspector_full_name: string;
    tenant_confirmed_name: string;
  }): Promise<Inspection> {
    return withTransaction(async (db) => {
      const now = Date.now();
      const id = uuidv4();

      await db.runAsync(
        `INSERT INTO inspections (id, unit_id, template_id, inspection_type, inspector_full_name, tenant_confirmed_name, started_at, completed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          data.unit_id,
          data.template_id,
          data.inspection_type,
          data.inspector_full_name,
          data.tenant_confirmed_name,
          now,
          null,
          now,
          now,
        ]
      );

      // Get all template items and create inspection records
      const items = await templateRepository.getItemsByTemplateId(data.template_id);

      for (const item of items) {
        await db.runAsync(
          `INSERT INTO inspection_records (id, inspection_id, template_item_id, condition_level, comment, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [uuidv4(), id, item.id, null, null, now, now]
        );
      }

      return {
        id,
        unit_id: data.unit_id,
        template_id: data.template_id,
        inspection_type: data.inspection_type,
        inspector_full_name: data.inspector_full_name,
        tenant_confirmed_name: data.tenant_confirmed_name,
        started_at: now,
        completed_at: null,
        created_at: now,
        updated_at: now,
      };
    });
  },

  async complete(id: string): Promise<void> {
    const db = await getDatabase();
    const now = Date.now();
    await db.runAsync(
      'UPDATE inspections SET completed_at = ?, updated_at = ? WHERE id = ?',
      [now, now, id]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM inspections WHERE id = ?', [id]);
  },

  // Inspection Record operations
  async getRecord(id: string): Promise<InspectionRecordWithPhotos | null> {
    const db = await getDatabase();
    const record = await db.getFirstAsync<InspectionRecord & { item_name: string; area_name: string; area_id: string; allow_multiple_photos: number; template_id: string }>(
      `SELECT ir.*, ti.item_name, ti.allow_multiple_photos, ta.area_name, ta.id as area_id, ta.template_id
       FROM inspection_records ir
       JOIN template_items ti ON ir.template_item_id = ti.id
       JOIN template_areas ta ON ti.area_id = ta.id
       WHERE ir.id = ?`,
      [id]
    );

    if (!record) return null;

    const photos = await db.getAllAsync<Photo>(
      'SELECT * FROM photos WHERE inspection_record_id = ? ORDER BY created_at ASC',
      [id]
    );

    return {
      id: record.id,
      inspection_id: record.inspection_id,
      template_item_id: record.template_item_id,
      condition_level: record.condition_level as ConditionLevel | null,
      comment: record.comment,
      created_at: record.created_at,
      updated_at: record.updated_at,
      photos,
      item: {
        id: record.template_item_id,
        area_id: record.area_id,
        item_name: record.item_name,
        allow_multiple_photos: Boolean(record.allow_multiple_photos),
        sort_order: 0,
      },
      area: {
        id: record.area_id,
        template_id: record.template_id,
        area_name: record.area_name,
        sort_order: 0,
      },
    };
  },

  async updateRecord(
    id: string,
    data: { condition_level?: ConditionLevel | null; comment?: string | null }
  ): Promise<void> {
    const db = await getDatabase();
    const updates: string[] = [];
    const values: (number | string | null)[] = [];

    if (data.condition_level !== undefined) {
      updates.push('condition_level = ?');
      values.push(data.condition_level);
    }
    if (data.comment !== undefined) {
      updates.push('comment = ?');
      values.push(data.comment);
    }

    if (updates.length > 0) {
      updates.push('updated_at = ?');
      values.push(Date.now());
      values.push(id);

      await db.runAsync(
        `UPDATE inspection_records SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }
  },

  // Photo operations
  async addPhoto(inspectionRecordId: string, uri: string): Promise<Photo> {
    const db = await getDatabase();
    const id = uuidv4();
    const now = Date.now();

    await db.runAsync(
      'INSERT INTO photos (id, inspection_record_id, uri, created_at) VALUES (?, ?, ?, ?)',
      [id, inspectionRecordId, uri, now]
    );

    return { id, inspection_record_id: inspectionRecordId, uri, created_at: now };
  },

  async getPhotosByRecordId(recordId: string): Promise<Photo[]> {
    const db = await getDatabase();
    return db.getAllAsync<Photo>(
      'SELECT * FROM photos WHERE inspection_record_id = ? ORDER BY created_at ASC',
      [recordId]
    );
  },

  async deletePhoto(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM photos WHERE id = ?', [id]);
  },

  // Get completion progress
  async getProgress(id: string): Promise<{ completed: number; total: number }> {
    const db = await getDatabase();
    const total = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM inspection_records WHERE inspection_id = ?',
      [id]
    );
    const completed = await db.getFirstAsync<{ count: number }>(
      'SELECT COUNT(*) as count FROM inspection_records WHERE inspection_id = ? AND condition_level IS NOT NULL',
      [id]
    );

    return {
      total: total?.count || 0,
      completed: completed?.count || 0,
    };
  },

  // Get first incomplete record index
  async getFirstIncompleteRecordIndex(id: string): Promise<number> {
    const db = await getDatabase();
    const records = await db.getAllAsync<{ condition_level: number | null }>(
      `SELECT ir.condition_level
       FROM inspection_records ir
       JOIN template_items ti ON ir.template_item_id = ti.id
       JOIN template_areas ta ON ti.area_id = ta.id
       WHERE ir.inspection_id = ?
       ORDER BY ta.sort_order ASC, ti.sort_order ASC`,
      [id]
    );

    for (let i = 0; i < records.length; i++) {
      if (records[i].condition_level === null) {
        return i;
      }
    }

    return 0;
  },
};
