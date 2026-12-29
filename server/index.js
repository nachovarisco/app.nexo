import { createServer } from 'node:http';
import { copyFileSync, constants, mkdirSync, readFileSync, writeFileSync, existsSync, unlinkSync, statSync } from 'node:fs';
import { resolve, join, extname } from 'node:path';
import { homedir } from 'node:os';
import { randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { migrate } from './schema.js';
import { checkFile, categoryName, progressFields, serviceFields, documentFields, ownerFields, field, maxTotal } from '../shared/domain.js';
const port = Number(process.env.API_PORT || 3001);
const home = resolve(process.env.NEXO_HOME || join(process.env.LOCALAPPDATA || homedir(), 'GestionNexo'));
const directory = join(home, 'documentos');
mkdirSync(directory, { recursive: true, mode: 0o700 });
mkdirSync('.data', { recursive: true });
const token = () => randomBytes(32).toString('hex');
const keyPath = join(home, 'acceso.txt');
if (!existsSync(keyPath))
    writeFileSync(keyPath, token(), { flag: 'wx', mode: 0o600 });
const key = readFileSync(keyPath, 'utf8').trim();
if (!/^[0-9a-f]{64}$/.test(key))
    throw Error('Revisá el archivo local de acceso.');
const db = new DatabaseSync('.data/gestion-nexo.sqlite');
db.exec('PRAGMA busy_timeout = 5000');
if (db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='documents'").get() &&
    !db.prepare('PRAGMA table_info(documents)').all().some(row => row.name === 'files')) {
    const backup = join(home, 'respaldo-previo-' + Date.now() + '.sqlite');
    db.prepare('VACUUM INTO ?').run(backup);
}
migrate(db);
// Mantener los archivos previos intactos y verificar su copia privada antes de utilizarla.
for (const row of db.prepare('SELECT id FROM documents WHERE storage_path IS NOT NULL').all()) {
    const id = String(row.id);
    if (!/^[a-f0-9-]{36}$/.test(id))
        continue;
    const source = join('.data', 'private-documents', id), target = join(directory, id);
    if (!existsSync(source) || existsSync(target))
        continue;
    copyFileSync(source, target, constants.COPYFILE_EXCL);
    if (!readFileSync(source).equals(readFileSync(target)))
        throw Error('No se pudo verificar un adjunto anterior.');
}
const sessions = new Map();
const uuid = () => randomUUID();
const now = () => new Date().toISOString();
class Failure extends Error {
    status;
    constructor(message, status = 400) { super(message); this.status = status; }
}
function reject(message, status = 400) { throw new Failure(message, status); }
function send(r, data, status = 200) {
    r.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
    r.end(JSON.stringify(data));
}
function transaction(operation) {
    db.exec('BEGIN IMMEDIATE');
    try {
        const value = operation();
        db.exec('COMMIT');
        return value;
    }
    catch (e) {
        db.exec('ROLLBACK');
        throw e;
    }
}
function parse(operation) {
    try {
        return operation();
    }
    catch (e) {
        return reject(e instanceof Error ? e.message : 'Datos inválidos.');
    }
}
async function read(req, limit) {
    if (!req.headers['content-type']?.startsWith('application/json'))
        reject('Enviá datos JSON.', 415);
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
        size += chunk.length;
        if (size > limit)
            reject('La carga supera el límite permitido.', 413);
        chunks.push(chunk);
    }
    try {
        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        if (body && typeof body === 'object' && !Array.isArray(body))
            return body;
    }
    catch { }
    return reject('Solicitud inválida.');
}
function membership() {
    const rows = db.prepare("SELECT m.company_id,m.user_id,c.name FROM memberships m JOIN companies c ON c.id=m.company_id WHERE m.role='admin' AND (? IS NULL OR m.company_id=?)")
        .all(process.env.NEXO_COMPANY || null, process.env.NEXO_COMPANY || null);
    if (rows.length > 1)
        reject('Configurá una única empresa local mediante NEXO_COMPANY.', 409);
    if (!rows.length && db.prepare('SELECT id FROM companies LIMIT 1').get())
        reject('Sin administrador local para esa empresa.', 403);
    return rows[0];
}
function setup(b) {
    const name = parse(() => field(b.name)), locality = parse(() => field(b.locality));
    if (!name)
        reject('Ingresá el nombre de la empresa.');
    transaction(() => {
        if (membership())
            reject('Ya hay una empresa configurada en esta PC.', 409);
        const user = uuid(), company = uuid();
        db.prepare('INSERT INTO companies(id,name,locality,created_at) VALUES(?,?,?,?)').run(company, name, locality, now());
        db.prepare('INSERT INTO users(id,display_name,created_at) VALUES(?,?,?)').run(user, 'Administrador local', now());
        db.prepare("INSERT INTO memberships(user_id,company_id,role,created_at) VALUES(?,?,'admin',?)").run(user, company, now());
    });
}
function documents(company) {
    return db.prepare('SELECT id,owner_type,owner_id,category_id,name,document_type,document_number,issue_date,expiry_date,no_expiry,notes,file_name,file_mime,file_size,files,previous_id,action,created_at FROM documents WHERE company_id=? AND deleted_at IS NULL ORDER BY created_at DESC').all(company)
        .map(({ file_name, file_mime, file_size, files, ...doc }) => ({ ...doc, files: files ? JSON.parse(String(files)) :
            file_name ? [{ id: doc.id, name: file_name, mime: file_mime, size: file_size }] : [] }));
}
function workspace(company, user) {
    return {
        company: db.prepare('SELECT id,name AS company_name FROM companies WHERE id=?').get(company),
        categories: db.prepare('SELECT id,name FROM document_categories WHERE company_id=? ORDER BY name_key').all(company),
        progress: db.prepare('SELECT tour,step,state FROM tour_progress WHERE company_id=? AND user_id=?').all(company, user),
        drivers: db.prepare('SELECT * FROM drivers WHERE company_id=? ORDER BY last_name,first_name').all(company),
        vehicles: db.prepare('SELECT * FROM vehicles WHERE company_id=? ORDER BY plate,internal_number').all(company),
        assignments: db.prepare('SELECT driver_id,vehicle_id,trailer_id,started_at,ended_at,slot FROM truck_assignments WHERE company_id=? ORDER BY started_at DESC').all(company),
        services: db.prepare('SELECT id,vehicle_id,service_date,approx_km,work_done,work_pending,revision,created_at FROM fleet_services WHERE company_id=?').all(company),
        documents: documents(company)
    };
}
function getOwner(company, table, id) {
    return db.prepare('SELECT * FROM ' + table + ' WHERE company_id=? AND id=?').get(company, id) || reject('Ficha no encontrada.', 404);
}
function saveOwner(company, table, b) {
    const id = parse(() => field(b.id));
    const values = parse(() => ownerFields(table === 'drivers' ? 'driver' : 'vehicle', b));
    if (id) {
        const old = getOwner(company, table, id);
        if (Array.isArray(b.excelFill)) {
            const baseline = parse(() => ownerFields(table === 'drivers' ? 'driver' : 'vehicle', { ...old }));
            for (const [k, v] of Object.entries(values)) {
                if (b.excelFill.includes(k) ? old[k] != null : Reflect.get(baseline, k) !== v)
                    reject('La ficha cambió. Volvé a revisar la planilla.', 409);
            }
        }
        if (('type' in values && old.type !== values.type) || ('status' in values && values.status === 'inactive')) {
            if (db.prepare('SELECT 1 FROM truck_assignments WHERE company_id=? AND ended_at IS NULL AND ? IN (driver_id,vehicle_id,trailer_id)').get(company, id))
                reject('Desvinculá primero el equipo para cambiar el tipo o archivar.', 409);
        }
    }
    if ('internal_number' in values && values.internal_number &&
        db.prepare("SELECT 1 FROM vehicles WHERE company_id=? AND upper(trim(internal_number))=? AND id<>?").get(company, values.internal_number, id || ''))
        reject('Ese número interno ya está en uso.', 409);
    if ('dni' in values && values.dni && db.prepare("SELECT 1 FROM drivers WHERE company_id=? AND replace(replace(dni,'.',''),' ','')=? AND id<>?").get(company, values.dni, id || ''))
        reject('Ese DNI ya está en uso.', 409);
    // Column names are from ownerFields' allowlist only.
    const cols = Object.keys(values), params = Object.values(values);
    if (id) {
        db.prepare('UPDATE ' + table + ' SET ' + cols.map(c => c + '=?').join(',') + ' WHERE company_id=? AND id=?').run(...params, company, id);
        return id;
    }
    const next = uuid();
    db.prepare('INSERT INTO ' + table + '(id,company_id,created_at,' + cols.join(',') + ') VALUES(?,?,?,' + cols.map(() => '?').join(',') + ')')
        .run(next, company, now(), ...params);
    return next;
}
function assign(company, user, b) {
    const driver = parse(() => field(b.driver_id)), vehicle = parse(() => field(b.vehicle_id)), trailer = parse(() => field(b.trailer_id));
    if (!driver || !('vehicle_id' in b) || !('trailer_id' in b))
        reject('Completá el equipo.');
    const owner = getOwner(company, 'drivers', driver);
    if (trailer && !vehicle)
        reject('Elegí primero la unidad motriz.');
    if (vehicle) {
        if (owner.status === 'inactive')
            reject('Reactivá al chofer antes de asignar.');
        const type = getOwner(company, 'vehicles', vehicle).type;
        if (type !== 'truck' && type !== 'tractor')
            reject('Elegí un camión o tractor.');
        if (trailer && getOwner(company, 'vehicles', trailer).type !== (type === 'truck' ? 'drawbar' : 'trailer'))
            reject('El tractor lleva semirremolque y el camión lleva acoplado.');
    }
    const slot = b.slot === undefined ? 1 : b.slot;
    if (typeof slot !== 'number' || !Number.isInteger(slot) || slot < 1 || slot > 2147483647)
        reject('Equipo inválido.');
    const old = db.prepare('SELECT * FROM truck_assignments WHERE company_id=? AND driver_id=? AND slot=? AND ended_at IS NULL').get(company, driver, slot);
    if ((old?.started_at ?? null) !== (b.expected ?? null) || ('prior' in b && (old?.vehicle_id ?? null) !== b.prior))
        reject('El equipo cambió. Actualizá la ficha.', 409);
    if (old && old.vehicle_id === vehicle && old.trailer_id === trailer)
        return driver;
    if (db.prepare('SELECT 1 FROM truck_assignments WHERE company_id=? AND NOT (driver_id=? AND slot=?) AND ended_at IS NULL AND (vehicle_id=? OR trailer_id=?)').get(company, driver, slot, vehicle, trailer))
        reject('Una de las unidades ya pertenece a otro equipo.', 409);
    const stamp = new Date(Math.max(Date.now(), old ? Date.parse(String(old.started_at)) + 1 : 0)).toISOString();
    db.prepare('UPDATE truck_assignments SET ended_at=? WHERE company_id=? AND driver_id=? AND slot=? AND ended_at IS NULL').run(stamp, company, driver, slot);
    if (vehicle)
        db.prepare('INSERT INTO truck_assignments(company_id,driver_id,vehicle_id,trailer_id,started_at,created_by,slot) VALUES(?,?,?,?,?,?,?)')
            .run(company, driver, vehicle, trailer, stamp, user, slot);
    return driver;
}
function saveService(company, user, b) {
    const id = parse(() => field(b.id));
    const { vehicle_id, service_date, approx_km, work_done, work_pending } = parse(() => serviceFields(b));
    getOwner(company, 'vehicles', vehicle_id);
    const stamp = now();
    if (id) {
        if (typeof b.revision !== 'number' || !Number.isSafeInteger(b.revision))
            reject('Revisión inválida.');
        const result = db.prepare(`UPDATE fleet_services SET service_date=?,approx_km=?,work_done=?,work_pending=?,
      revision=revision+1,updated_at=?,updated_by=? WHERE company_id=? AND vehicle_id=? AND id=? AND revision=?`)
            .run(service_date, approx_km, work_done, work_pending, stamp, user, company, vehicle_id, id, b.revision);
        if (!result.changes)
            reject('El service cambió o no existe. Actualizá la ficha.', 409);
        return id;
    }
    const next = uuid();
    db.prepare(`INSERT INTO fleet_services(id,company_id,vehicle_id,service_date,approx_km,work_done,work_pending,created_at,created_by,updated_at,updated_by)
    VALUES(?,?,?,?,?,?,?,?,?,?,?)`).run(next, company, vehicle_id, service_date, approx_km, work_done, work_pending, stamp, user, stamp, user);
    return next;
}
function removeDocument(company, user, b) {
    const id = parse(() => field(b.id));
    const docs = documents(company);
    const target = docs.find(d => d.id === id);
    if (!target || !id)
        reject('Documento no encontrado.', 404);
    const child = docs.find(d => d.previous_id === id);
    if ((child?.id ?? null) !== (b.next_id ?? null) || child && b.all === true)
        reject('El historial cambió. Actualizá la ficha.', 409);
    const stamp = now();
    const remove = db.prepare(`UPDATE documents SET deleted_at=?,deleted_by=?,deleted_previous_id=previous_id,previous_id=NULL
    WHERE company_id=? AND id=? AND deleted_at IS NULL`);
    let current = target;
    const visited = new Set();
    while (current) {
        if (visited.has(current.id) || current.owner_id !== target.owner_id || current.owner_type !== target.owner_type)
            reject('Revisá los vínculos del documento.', 409);
        visited.add(current.id);
        remove.run(stamp, user, company, String(current.id));
        if (b.all !== true)
            break;
        const previous = current.previous_id;
        current = docs.find(d => d.id === previous);
    }
    if (child)
        db.prepare('UPDATE documents SET previous_id=? WHERE company_id=? AND id=?')
            .run(target.previous_id ? String(target.previous_id) : null, company, String(child.id));
    return id;
}
function saveCategory(company, user, b) {
    const id = parse(() => field(b.id)), name = parse(() => categoryName(b.name));
    const key = name.toLocaleLowerCase('es-AR');
    if (db.prepare("SELECT 1 FROM document_categories WHERE company_id=? AND name_key=? AND id<>?").get(company, key, id ?? ''))
        reject('Ya existe una categoría con ese nombre.', 409);
    if (id) {
        const result = db.prepare('UPDATE document_categories SET name=?,name_key=?,updated_by=?,updated_at=? WHERE company_id=? AND id=? AND name=?')
            .run(name, key, user, now(), company, id, parse(() => field(b.previous)));
        if (!result.changes)
            reject('La categoría cambió. Actualizá la lista.', 409);
        return id;
    }
    const next = uuid();
    db.prepare('INSERT INTO document_categories(id,company_id,name,name_key,updated_by,updated_at) VALUES(?,?,?,?,?,?)')
        .run(next, company, name, key, user, now());
    return next;
}
function saveProgress(company, user, b) {
    const { tour, step, state } = parse(() => progressFields(b));
    db.prepare(`INSERT INTO tour_progress VALUES(?,?,?,?,?) ON CONFLICT(company_id,user_id,tour)
    DO UPDATE SET step=excluded.step,state=excluded.state`).run(company, user, tour, step, state);
    return tour;
}
function saveDocument(company, user, b, written) {
    const owner = parse(() => field(b.owner_id)), kind = b.owner_type, prev = parse(() => field(b.previous_id));
    if (!owner || (kind !== 'driver' && kind !== 'vehicle' && kind !== 'company'))
        reject('Elegí la ficha correspondiente.');
    if (kind === 'company') {
        if (owner !== company)
            reject('La empresa no coincide.', 404);
    }
    else
        getOwner(company, kind === 'driver' ? 'drivers' : 'vehicles', owner);
    const category = parse(() => field(b.category_id));
    if (category && !db.prepare('SELECT 1 FROM document_categories WHERE company_id=? AND id=?').get(company, category))
        reject('Categoría no disponible en esta empresa.', 404);
    const values = parse(() => documentFields(b));
    let existing = [];
    if (prev) {
        const before = documents(company).find(d => d.id === prev && d.owner_id === owner && d.owner_type === kind);
        if (!before)
            reject('El documento no pertenece a esta ficha.', 404);
        if (db.prepare('SELECT 1 FROM documents WHERE company_id=? AND previous_id=?').get(company, prev))
            reject('Ya hay una versión más reciente. Actualizá la ficha.', 409);
        existing = before.files;
    }
    const keep = b.keep ?? [], incoming = b.uploads ?? [];
    if (!Array.isArray(keep) || !Array.isArray(incoming) || keep.length + incoming.length > 12)
        reject('Se admiten hasta 12 páginas o archivos.');
    const files = existing.filter(f => keep.includes(f.id));
    if (files.length !== keep.length)
        reject('Adjunto ajeno a esta versión.');
    let total = files.reduce((n, f) => n + f.size, 0);
    for (const item of incoming) {
        const mime = parse(() => field(item?.mime)), name = parse(() => field(item?.name, 255));
        if (!mime || !name || /[\x00-\x1f\\/]/.test(name) || typeof item?.data !== 'string')
            reject('Archivo inválido.');
        const bytes = Buffer.from(item.data, 'base64');
        if (bytes.toString('base64') !== item.data)
            reject('El archivo no llegó completo.');
        total += bytes.length;
        if (total > maxTotal)
            reject('Máximo 30 MB por versión.', 413);
        const file = { id: uuid(), name, mime, size: bytes.length };
        parse(() => checkFile(file, bytes));
        const path = join(directory, file.id);
        writeFileSync(path, bytes, { flag: 'wx', mode: 0o600 });
        written.push(path);
        db.prepare('INSERT INTO file_store(id,company_id,created_by,name,mime,size) VALUES(?,?,?,?,?,?)').run(file.id, company, user, name, mime, file.size);
        files.push(file);
    }
    const id = uuid();
    db.prepare('INSERT INTO documents(id,company_id,owner_type,owner_id,name,document_type,document_number,issue_date,expiry_date,no_expiry,notes,created_at,files,previous_id,action,created_by,category_id) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
        .run(id, company, kind, owner, values.name, values.document_type, values.document_number, values.issue_date, values.expiry_date, Number(values.no_expiry), values.notes, now(), JSON.stringify(files), prev, prev ? (b.action === 'renew' ? 'renew' : 'edit') : 'create', user, category);
    return id;
}
function fileResponse(res, company, id) {
    if (!/^[a-f0-9-]{36}$/.test(id))
        reject('Archivo inválido.', 404);
    if (!documents(company).some(doc => doc.files.some(f => f.id === id)))
        reject('Archivo no encontrado.', 404);
    const file = db.prepare('SELECT mime FROM file_store WHERE company_id=? AND id=?').get(company, id);
    const legacy = file ? null : db.prepare('SELECT file_mime AS mime FROM documents WHERE company_id=? AND id=? AND storage_path IS NOT NULL').get(company, id);
    if (!file && !legacy)
        reject('Archivo no encontrado.', 404);
    const path = join(directory, id);
    if (!existsSync(path))
        reject('Falta el original en esta PC.', 404);
    const bytes = readFileSync(path);
    res.writeHead(200, { 'Content-Type': String((file || legacy)?.mime), 'Content-Disposition': 'attachment', 'Content-Security-Policy': "default-src 'none'; sandbox" });
    res.end(bytes);
}
const allowedHosts = ['localhost', '127.0.0.1'].flatMap(host => [port, 5173].map(p => host + ':' + p));
function serve(res, path) {
    const file = path === '/' || path === '/oficina' ? 'index.html' : path.slice(1);
    if (!/^(index\.html|sw\.js|manifest\.webmanifest|assets\/[\w.-]+)$/.test(file))
        reject('Página no encontrada.', 404);
    const target = join(import.meta.dirname, '..', 'dist', file);
    if (!existsSync(target) || !statSync(target).isFile())
        reject('Ejecutá npm run build para preparar la aplicación.', 404);
    const mime = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json' };
    res.writeHead(200, { 'Content-Type': (mime[extname(file)] || 'application/octet-stream') + '; charset=utf-8' });
    res.end(readFileSync(target));
}
async function handle(req, res) {
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    const host = req.headers.host || '';
    if (!allowedHosts.includes(host) || (req.headers.origin && req.headers.origin !== 'http://' + host))
        reject('Origen no permitido.', 403);
    const path = new URL(req.url || '/', 'http://' + host).pathname;
    const post = req.method === 'POST';
    if (!post && req.method !== 'GET')
        reject('Método no permitido.', 405);
    if (!path.startsWith('/api/'))
        return serve(res, path);
    if (path === '/api/health')
        return send(res, { status: 'ok' });
    const session = req.headers.cookie?.match(/(?:^|;\s*)nexo=([a-f0-9]{64})(?:;|$)/)?.[1] || '';
    const cookie = '; Path=/api; SameSite=Strict; HttpOnly';
    for (const [token, end] of sessions)
        if (end <= Date.now())
            sessions.delete(token);
    if (post && path === '/api/login') {
        const body = await read(req, 1024);
        const candidate = String(body.key || '').trim();
        if (!/^[a-f0-9]{64}$/.test(candidate) || !timingSafeEqual(Buffer.from(candidate), Buffer.from(key)))
            reject('La llave de acceso no coincide con esta PC.', 401);
        sessions.delete(session);
        const sid = token();
        sessions.set(sid, Date.now() + 8 * 3600000);
        res.setHeader('Set-Cookie', 'nexo=' + sid + cookie);
        return send(res, { ok: true });
    }
    if (post && path === '/api/logout') {
        sessions.delete(session);
        res.setHeader('Set-Cookie', 'nexo=; Max-Age=0' + cookie);
        return send(res, { ok: true });
    }
    if (!sessions.has(session))
        reject('Abrí la sesión local para continuar.', 401);
    const body = post ? await read(req, path === '/api/documents' ? 43 * 1024 * 1024 : 32768) : {};
    if (!sessions.has(session))
        reject('La sesión está cerrada.', 401);
    if (path === '/api/companies' && post) {
        setup(body);
        return send(res, { ok: true }, 201);
    }
    const member = membership();
    if (!post && path === '/api/session')
        return send(res, { company: member ? { id: member.company_id, name: member.name } : null });
    if (!member)
        reject('Primero configurá una empresa.', 409);
    const { company_id: company, user_id: user } = member;
    if (!post && path === '/api/workspace')
        return send(res, workspace(company, user));
    if (!post && path.startsWith('/api/files/'))
        return fileResponse(res, company, path.slice(11));
    if (post && path === '/api/progress')
        return send(res, { id: saveProgress(company, user, body) }, 201);
    if (post) {
        const written = [];
        let id;
        try {
            id = transaction(() => {
                const target = path === '/api/drivers' ? saveOwner(company, 'drivers', body) :
                    path === '/api/vehicles' ? saveOwner(company, 'vehicles', body) :
                        path === '/api/assignments' ? assign(company, user, body) :
                            path === '/api/categories' ? saveCategory(company, user, body) :
                                path === '/api/services' ? saveService(company, user, body) :
                                    path === '/api/documents/remove' ? removeDocument(company, user, body) :
                                        path === '/api/documents' ? saveDocument(company, user, body, written) : reject('Ruta desconocida.', 404);
                db.prepare('INSERT INTO operations VALUES(?,?,?,?,?)').run(company, user, Array.isArray(body.excelFill) ? 'excel:' + path : path, target, now());
                return target;
            });
        }
        catch (e) {
            for (const file of written)
                if (existsSync(file))
                    unlinkSync(file);
            throw e;
        }
        return send(res, { id }, 201);
    }
    reject('Ruta desconocida.', 404);
}
export const server = createServer((req, res) => {
    handle(req, res).catch(e => {
        if (res.headersSent)
            return res.end();
        if (e instanceof Failure)
            return send(res, { error: e.message }, e.status);
        if (e instanceof Error && /UNIQUE constraint/.test(e.message))
            return send(res, { error: 'Ya existe un registro con ese identificador.' }, 409);
        send(res, { error: 'No se pudo completar la operación. Revisá el almacenamiento local.' }, 500);
    });
}).listen(port, '127.0.0.1', () => console.log('Gestión Nexo en http://127.0.0.1:' + port));
