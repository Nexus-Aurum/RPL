import { v4 as uuidv4 } from 'uuid';
import { getDatabase } from '../database';
import {
  Template,
  TemplateArea,
  TemplateItem,
  TemplateWithAreas,
  TemplateAreaWithItems,
} from '../../types';

export const templateRepository = {
  async getByComplexId(complexId: string): Promise<Template[]> {
    const db = await getDatabase();
    return db.getAllAsync<Template>(
      'SELECT * FROM templates WHERE complex_id = ? ORDER BY name ASC',
      [complexId]
    );
  },

  async getById(id: string): Promise<Template | null> {
    const db = await getDatabase();
    return db.getFirstAsync<Template>(
      'SELECT * FROM templates WHERE id = ?',
      [id]
    );
  },

  async getByIdWithAreas(id: string): Promise<TemplateWithAreas | null> {
    const db = await getDatabase();
    const template = await db.getFirstAsync<Template>(
      'SELECT * FROM templates WHERE id = ?',
      [id]
    );

    if (!template) return null;

    const areas = await db.getAllAsync<TemplateArea>(
      'SELECT * FROM template_areas WHERE template_id = ? ORDER BY sort_order ASC',
      [id]
    );

    const areasWithItems: TemplateAreaWithItems[] = await Promise.all(
      areas.map(async (area) => {
        const items = await db.getAllAsync<TemplateItem>(
          'SELECT * FROM template_items WHERE area_id = ? ORDER BY sort_order ASC',
          [area.id]
        );
        return {
          ...area,
          items: items.map((item) => ({
            ...item,
            allow_multiple_photos: Boolean(item.allow_multiple_photos),
          })),
        };
      })
    );

    return { ...template, areas: areasWithItems };
  },

  async create(complexId: string, name: string): Promise<Template> {
    const db = await getDatabase();
    const now = Date.now();
    const id = uuidv4();

    await db.runAsync(
      'INSERT INTO templates (id, complex_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [id, complexId, name, now, now]
    );

    return { id, complex_id: complexId, name, created_at: now, updated_at: now };
  },

  async update(id: string, name: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE templates SET name = ?, updated_at = ? WHERE id = ?',
      [name, Date.now(), id]
    );
  },

  async delete(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM templates WHERE id = ?', [id]);
  },

  async duplicate(id: string, newName: string): Promise<Template | null> {
    const db = await getDatabase();
    const original = await this.getByIdWithAreas(id);
    if (!original) return null;

    const now = Date.now();
    const newId = uuidv4();

    await db.runAsync(
      'INSERT INTO templates (id, complex_id, name, created_at, updated_at) VALUES (?, ?, ?, ?, ?)',
      [newId, original.complex_id, newName, now, now]
    );

    for (const area of original.areas) {
      const newAreaId = uuidv4();
      await db.runAsync(
        'INSERT INTO template_areas (id, template_id, area_name, sort_order) VALUES (?, ?, ?, ?)',
        [newAreaId, newId, area.area_name, area.sort_order]
      );

      for (const item of area.items) {
        await db.runAsync(
          'INSERT INTO template_items (id, area_id, item_name, allow_multiple_photos, sort_order) VALUES (?, ?, ?, ?, ?)',
          [uuidv4(), newAreaId, item.item_name, item.allow_multiple_photos ? 1 : 0, item.sort_order]
        );
      }
    }

    return { id: newId, complex_id: original.complex_id, name: newName, created_at: now, updated_at: now };
  },

  // Area operations
  async createArea(templateId: string, areaName: string): Promise<TemplateArea> {
    const db = await getDatabase();
    const id = uuidv4();

    const lastArea = await db.getFirstAsync<{ max_order: number }>(
      'SELECT MAX(sort_order) as max_order FROM template_areas WHERE template_id = ?',
      [templateId]
    );
    const sortOrder = (lastArea?.max_order ?? -1) + 1;

    await db.runAsync(
      'INSERT INTO template_areas (id, template_id, area_name, sort_order) VALUES (?, ?, ?, ?)',
      [id, templateId, areaName, sortOrder]
    );

    return { id, template_id: templateId, area_name: areaName, sort_order: sortOrder };
  },

  async getArea(id: string): Promise<TemplateArea | null> {
    const db = await getDatabase();
    return db.getFirstAsync<TemplateArea>(
      'SELECT * FROM template_areas WHERE id = ?',
      [id]
    );
  },

  async getAreaWithItems(id: string): Promise<TemplateAreaWithItems | null> {
    const db = await getDatabase();
    const area = await db.getFirstAsync<TemplateArea>(
      'SELECT * FROM template_areas WHERE id = ?',
      [id]
    );

    if (!area) return null;

    const items = await db.getAllAsync<TemplateItem>(
      'SELECT * FROM template_items WHERE area_id = ? ORDER BY sort_order ASC',
      [id]
    );

    return {
      ...area,
      items: items.map((item) => ({
        ...item,
        allow_multiple_photos: Boolean(item.allow_multiple_photos),
      })),
    };
  },

  async updateArea(id: string, areaName: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync(
      'UPDATE template_areas SET area_name = ? WHERE id = ?',
      [areaName, id]
    );
  },

  async deleteArea(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM template_areas WHERE id = ?', [id]);
  },

  async reorderAreas(areaIds: string[]): Promise<void> {
    const db = await getDatabase();
    for (let i = 0; i < areaIds.length; i++) {
      await db.runAsync(
        'UPDATE template_areas SET sort_order = ? WHERE id = ?',
        [i, areaIds[i]]
      );
    }
  },

  // Item operations
  async createItem(
    areaId: string,
    itemName: string,
    allowMultiplePhotos: boolean = true
  ): Promise<TemplateItem> {
    const db = await getDatabase();
    const id = uuidv4();

    const lastItem = await db.getFirstAsync<{ max_order: number }>(
      'SELECT MAX(sort_order) as max_order FROM template_items WHERE area_id = ?',
      [areaId]
    );
    const sortOrder = (lastItem?.max_order ?? -1) + 1;

    await db.runAsync(
      'INSERT INTO template_items (id, area_id, item_name, allow_multiple_photos, sort_order) VALUES (?, ?, ?, ?, ?)',
      [id, areaId, itemName, allowMultiplePhotos ? 1 : 0, sortOrder]
    );

    return { id, area_id: areaId, item_name: itemName, allow_multiple_photos: allowMultiplePhotos, sort_order: sortOrder };
  },

  async getItem(id: string): Promise<TemplateItem | null> {
    const db = await getDatabase();
    const item = await db.getFirstAsync<TemplateItem>(
      'SELECT * FROM template_items WHERE id = ?',
      [id]
    );
    if (item) {
      item.allow_multiple_photos = Boolean(item.allow_multiple_photos);
    }
    return item;
  },

  async updateItem(
    id: string,
    data: { item_name?: string; allow_multiple_photos?: boolean }
  ): Promise<void> {
    const db = await getDatabase();
    const updates: string[] = [];
    const values: (string | number)[] = [];

    if (data.item_name !== undefined) {
      updates.push('item_name = ?');
      values.push(data.item_name);
    }
    if (data.allow_multiple_photos !== undefined) {
      updates.push('allow_multiple_photos = ?');
      values.push(data.allow_multiple_photos ? 1 : 0);
    }

    if (updates.length > 0) {
      values.push(id);
      await db.runAsync(
        `UPDATE template_items SET ${updates.join(', ')} WHERE id = ?`,
        values
      );
    }
  },

  async deleteItem(id: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM template_items WHERE id = ?', [id]);
  },

  async reorderItems(itemIds: string[]): Promise<void> {
    const db = await getDatabase();
    for (let i = 0; i < itemIds.length; i++) {
      await db.runAsync(
        'UPDATE template_items SET sort_order = ? WHERE id = ?',
        [i, itemIds[i]]
      );
    }
  },

  async getItemsByTemplateId(templateId: string): Promise<(TemplateItem & { area_name: string })[]> {
    const db = await getDatabase();
    return db.getAllAsync<TemplateItem & { area_name: string }>(
      `SELECT ti.*, ta.area_name
       FROM template_items ti
       JOIN template_areas ta ON ti.area_id = ta.id
       WHERE ta.template_id = ?
       ORDER BY ta.sort_order ASC, ti.sort_order ASC`,
      [templateId]
    );
  },
};
