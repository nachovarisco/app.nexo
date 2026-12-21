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
    owner_type TEXT NOT NULL CHECK (owner_type IN ('driver', 'vehicle')),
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
            documents: ['previous_id', 'action', 'created_by', 'files']
        };
        for (const [table, columns] of Object.entries(additions)) {
            const existing = database.prepare('PRAGMA table_info(' + table + ')').all();
            for (const column of columns)
                if (!existing.some(row => row.name === column))
                    database.exec('ALTER TABLE ' + table + ' ADD COLUMN ' + column + ' TEXT');
        }
        if (!database.prepare("SELECT 1 FROM pragma_table_info('truck_assignments') WHERE name='slot'").get()) {
            database.exec(`
        ALTER TABLE truck_assignments ADD COLUMN slot INTEGER NOT NULL DEFAULT 1 CHECK(slot IN (1,2));
        DROP INDEX IF EXISTS current_driver;
      `);
        }
        database.exec(`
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
      COMMIT;`);
    }
    catch (err) {
        database.exec('ROLLBACK');
        throw err;
    }
}
