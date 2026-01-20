import * as SQLite from 'expo-sqlite';

export const MIGRATIONS = [
  // Migration 1: Initial schema
  `
  CREATE TABLE IF NOT EXISTS complexes (
    id TEXT PRIMARY KEY NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS units (
    id TEXT PRIMARY KEY NOT NULL,
    complex_id TEXT NOT NULL,
    unit_label TEXT NOT NULL,
    tenant_full_name TEXT,
    notes TEXT,
    template_id TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (complex_id) REFERENCES complexes(id) ON DELETE CASCADE,
    FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE SET NULL
  );

  CREATE TABLE IF NOT EXISTS templates (
    id TEXT PRIMARY KEY NOT NULL,
    complex_id TEXT NOT NULL,
    name TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (complex_id) REFERENCES complexes(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS template_areas (
    id TEXT PRIMARY KEY NOT NULL,
    template_id TEXT NOT NULL,
    area_name TEXT NOT NULL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS template_items (
    id TEXT PRIMARY KEY NOT NULL,
    area_id TEXT NOT NULL,
    item_name TEXT NOT NULL,
    allow_multiple_photos INTEGER NOT NULL DEFAULT 1,
    sort_order INTEGER NOT NULL DEFAULT 0,
    FOREIGN KEY (area_id) REFERENCES template_areas(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS inspections (
    id TEXT PRIMARY KEY NOT NULL,
    unit_id TEXT NOT NULL,
    template_id TEXT NOT NULL,
    inspection_type TEXT NOT NULL CHECK (inspection_type IN ('ENTRY', 'EXIT')),
    inspector_full_name TEXT NOT NULL,
    tenant_confirmed_name TEXT NOT NULL,
    started_at INTEGER NOT NULL,
    completed_at INTEGER,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (unit_id) REFERENCES units(id) ON DELETE CASCADE,
    FOREIGN KEY (template_id) REFERENCES templates(id) ON DELETE RESTRICT
  );

  CREATE TABLE IF NOT EXISTS inspection_records (
    id TEXT PRIMARY KEY NOT NULL,
    inspection_id TEXT NOT NULL,
    template_item_id TEXT NOT NULL,
    condition_level INTEGER CHECK (condition_level IS NULL OR (condition_level >= 1 AND condition_level <= 5)),
    comment TEXT,
    created_at INTEGER NOT NULL,
    updated_at INTEGER NOT NULL,
    FOREIGN KEY (inspection_id) REFERENCES inspections(id) ON DELETE CASCADE,
    FOREIGN KEY (template_item_id) REFERENCES template_items(id) ON DELETE RESTRICT
  );

  CREATE TABLE IF NOT EXISTS photos (
    id TEXT PRIMARY KEY NOT NULL,
    inspection_record_id TEXT NOT NULL,
    uri TEXT NOT NULL,
    created_at INTEGER NOT NULL,
    FOREIGN KEY (inspection_record_id) REFERENCES inspection_records(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS schema_migrations (
    version INTEGER PRIMARY KEY NOT NULL,
    applied_at INTEGER NOT NULL
  );

  CREATE INDEX IF NOT EXISTS idx_units_complex_id ON units(complex_id);
  CREATE INDEX IF NOT EXISTS idx_templates_complex_id ON templates(complex_id);
  CREATE INDEX IF NOT EXISTS idx_template_areas_template_id ON template_areas(template_id);
  CREATE INDEX IF NOT EXISTS idx_template_items_area_id ON template_items(area_id);
  CREATE INDEX IF NOT EXISTS idx_inspections_unit_id ON inspections(unit_id);
  CREATE INDEX IF NOT EXISTS idx_inspection_records_inspection_id ON inspection_records(inspection_id);
  CREATE INDEX IF NOT EXISTS idx_photos_inspection_record_id ON photos(inspection_record_id);
  `,
];

export async function runMigrations(db: SQLite.SQLiteDatabase): Promise<void> {
  // Get current version
  let currentVersion = 0;

  try {
    const result = await db.getFirstAsync<{ max_version: number }>(
      'SELECT MAX(version) as max_version FROM schema_migrations'
    );
    currentVersion = result?.max_version || 0;
  } catch {
    // Table doesn't exist yet, will be created in first migration
    currentVersion = 0;
  }

  // Run pending migrations
  for (let i = currentVersion; i < MIGRATIONS.length; i++) {
    const version = i + 1;
    console.log(`Running migration ${version}...`);

    const statements = MIGRATIONS[i]
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0);

    for (const statement of statements) {
      await db.execAsync(statement);
    }

    await db.runAsync(
      'INSERT INTO schema_migrations (version, applied_at) VALUES (?, ?)',
      [version, Date.now()]
    );

    console.log(`Migration ${version} completed`);
  }
}
