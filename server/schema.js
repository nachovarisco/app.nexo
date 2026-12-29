export function migrate(database) {
    database.exec(`
  PRAGMA foreign_keys = ON;
  CREATE TABLE IF NOT EXISTS truck_assignments (
    company_id TEXT NOT NULL REFERENCES companies(id),
    driver_id TEXT NOT NULL REFERENCES drivers(id),
    vehicle_id TEXT NOT NULL REFERENCES vehicles(id),
    started_at TEXT NOT NULL, ended_at TEXT
  );
  CREATE UNIQUE INDEX IF NOT EXISTS current_truck ON truck_assignments(company_id, vehicle_id) WHERE ended_at IS NULL;

  CREATE TABLE IF NOT EXISTS companies (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    locality TEXT,
    timezone TEXT NOT NULL DEFAULT 'America/Argentina/Buenos_Aires',
    locale TEXT NOT NULL DEFAULT 'es-AR',
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    display_name TEXT NOT NULL,
    created_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS memberships (
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('admin', 'operator', 'maintenance', 'viewer')),
    created_at TEXT NOT NULL,
    PRIMARY KEY (user_id, company_id)
  );

  CREATE TABLE IF NOT EXISTS drivers (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    dni TEXT,
    phone TEXT,
    status TEXT NOT NULL DEFAULT 'available',
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS drivers_company_dni ON drivers(company_id, dni) WHERE dni IS NOT NULL AND dni <> '';

  CREATE TABLE IF NOT EXISTS vehicles (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    internal_number TEXT,
    plate TEXT,
    type TEXT NOT NULL DEFAULT 'truck',
    brand TEXT,
    model TEXT,
    status TEXT NOT NULL DEFAULT 'available',
    created_at TEXT NOT NULL
  );
  CREATE UNIQUE INDEX IF NOT EXISTS vehicles_company_plate ON vehicles(company_id, plate) WHERE plate IS NOT NULL AND plate <> '';

  CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    company_id TEXT NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
    owner_type TEXT NOT NULL CHECK (owner_type IN ('driver', 'vehicle', 'company')),
    owner_id TEXT NOT NULL,
    name TEXT NOT NULL,
    document_type TEXT NOT NULL,
    document_number TEXT,
    issue_date TEXT,
    expiry_date TEXT,
    no_expiry INTEGER NOT NULL DEFAULT 0,
    notes TEXT,
    file_name TEXT,
    file_mime TEXT,
    file_size INTEGER,
    storage_path TEXT,
    created_at TEXT NOT NULL
  );
  CREATE INDEX IF NOT EXISTS documents_owner ON documents(company_id, owner_type, owner_id);
`);
    database.exec('BEGIN IMMEDIATE');
    try {
        const additions = {
            truck_assignments: ['trailer_id', 'created_by'],
            drivers: ['cuil', 'email', 'address', 'emergency', 'birth_date', 'hired_on', 'notes'],
            vehicles: ['year', 'bodywork', 'chassis', 'engine', 'axles', 'capacity', 'holder', 'notes'],
            documents: ['previous_id', 'action', 'created_by', 'files', 'deleted_at', 'deleted_by', 'deleted_previous_id', 'category_id']
        };
        for (const [table, columns] of Object.entries(additions)) {
            const existing = database.prepare('PRAGMA table_info(' + table + ')').all();
            for (const column of columns)
                if (!existing.some(row => row.name === column))
                    database.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' TEXT');
        }
        const docSchema = String(database.prepare("SELECT sql FROM sqlite_master WHERE name='documents'").get().sql);
        if (!docSchema.includes("'company'")) {
            // Conservar columnas, archivos, fechas e identificadores al ampliar el CHECK de SQLite.
            const expanded = docSchema.replace(/CREATE TABLE (?:IF NOT EXISTS )?["`]?documents["`]?/i, 'CREATE TABLE expanded_documents')
                .replace(/owner_type\s+IN\s*\(\s*'driver'\s*,\s*'vehicle'\s*\)/i, "owner_type IN ('driver','vehicle','company')");
            if (!expanded.includes("'company'"))
                throw Error('No se reconoció la estructura de documentos.');
            database.exec(expanded);
            database.exec(`INSERT INTO expanded_documents SELECT * FROM documents;
        DROP TABLE documents;
        ALTER TABLE expanded_documents RENAME TO documents;
        CREATE INDEX documents_owner ON documents(company_id,owner_type,owner_id);`);
        }
        const schema = String(database.prepare("SELECT sql FROM sqlite_master WHERE name='truck_assignments'").get().sql);
        if (!database.prepare("SELECT 1 FROM pragma_table_info('truck_assignments') WHERE name='slot'").get()) {
            database.exec('ALTER TABLE truck_assignments ADD COLUMN slot INTEGER NOT NULL DEFAULT 1 CHECK(slot BETWEEN 1 AND 2147483647)');
        }
        else if (/slot\s+in\s*\(\s*1\s*,\s*2\s*\)/i.test(schema)) {
            // SQLite requiere reconstruir la tabla para ampliar el CHECK anterior.
            database.exec(`
        CREATE TABLE expanded_assignments (
          company_id TEXT NOT NULL REFERENCES companies(id), driver_id TEXT NOT NULL REFERENCES drivers(id),
          vehicle_id TEXT NOT NULL REFERENCES vehicles(id), started_at TEXT NOT NULL, ended_at TEXT,
          trailer_id TEXT, created_by TEXT, slot INTEGER NOT NULL DEFAULT 1 CHECK(slot BETWEEN 1 AND 2147483647)
        );
        INSERT INTO expanded_assignments SELECT company_id,driver_id,vehicle_id,started_at,ended_at,trailer_id,created_by,slot FROM truck_assignments;
        DROP TABLE truck_assignments;
        ALTER TABLE expanded_assignments RENAME TO truck_assignments;
      `);
        }
        database.exec(`
      DROP INDEX IF EXISTS current_driver;
      CREATE UNIQUE INDEX IF NOT EXISTS current_truck ON truck_assignments(company_id,vehicle_id) WHERE ended_at IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS current_driver_slot ON truck_assignments(company_id,driver_id,slot) WHERE ended_at IS NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS current_trailer ON truck_assignments(company_id,trailer_id)
        WHERE ended_at IS NULL AND trailer_id IS NOT NULL;
      CREATE UNIQUE INDEX IF NOT EXISTS next_version ON documents(company_id,previous_id) WHERE previous_id IS NOT NULL;
      CREATE TABLE IF NOT EXISTS file_store (
        id TEXT PRIMARY KEY,company_id TEXT NOT NULL REFERENCES companies(id),created_by TEXT NOT NULL,
        name TEXT NOT NULL,mime TEXT NOT NULL,size INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS operations (
        company_id TEXT NOT NULL,user_id TEXT NOT NULL,action TEXT NOT NULL,target_id TEXT NOT NULL,at TEXT NOT NULL
      );
      UPDATE drivers SET status='available' WHERE status='pending';
      UPDATE vehicles SET status='available' WHERE status='pending';
      CREATE UNIQUE INDEX IF NOT EXISTS company_vehicle ON vehicles(company_id,id);
      CREATE TABLE IF NOT EXISTS fleet_services (
        id TEXT PRIMARY KEY, company_id TEXT NOT NULL, vehicle_id TEXT NOT NULL,
        service_date TEXT NOT NULL, approx_km INTEGER CHECK(approx_km BETWEEN 0 AND 999999999),
        work_done TEXT, work_pending TEXT, revision INTEGER NOT NULL DEFAULT 1,
        created_at TEXT NOT NULL, created_by TEXT NOT NULL, updated_at TEXT NOT NULL, updated_by TEXT NOT NULL,
        FOREIGN KEY(company_id,vehicle_id) REFERENCES vehicles(company_id,id),
        CHECK(work_done IS NOT NULL OR work_pending IS NOT NULL)
      );
      CREATE TABLE IF NOT EXISTS document_categories(
        id TEXT PRIMARY KEY, company_id TEXT NOT NULL REFERENCES companies(id), name TEXT NOT NULL,
        name_key TEXT NOT NULL, updated_by TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(company_id,name_key)
      );
      CREATE TABLE IF NOT EXISTS tour_progress(
        company_id TEXT NOT NULL,user_id TEXT NOT NULL,tour TEXT NOT NULL,step INTEGER NOT NULL,state TEXT NOT NULL,
        PRIMARY KEY(company_id,user_id,tour), FOREIGN KEY(user_id,company_id) REFERENCES memberships(user_id,company_id)
      );
      COMMIT;`);
    }
    catch (err) {
        database.exec('ROLLBACK');
        throw err;
    }
}
