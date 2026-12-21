import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
const database = '.data/gestion-nexo.sqlite';
const allowed = /^(?:\.data\/gestion-nexo\.sqlite|documentos\/[0-9a-f-]{36}|revision\/(?:Control\.csv|Pendientes\/(?:\d+\.jpeg|LEEME\.txt)))$/;
function keyBytes(key) {
    if (!/^[a-f0-9]{64}$/.test(key))
        throw Error('Llave incorrecta.');
    return Buffer.from(key, 'hex');
}
export function seal(items, key) {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', keyBytes(key), iv);
    const ciphertext = Buffer.concat([cipher.update(JSON.stringify(items), 'utf8'), cipher.final()]);
    return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]);
}
export function openCopy(bytes, key) {
    const cipher = createDecipheriv('aes-256-gcm', keyBytes(key), bytes.subarray(0, 12));
    cipher.setAuthTag(bytes.subarray(12, 28));
    const items = JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString('utf8'));
    if (!Array.isArray(items) || items.some(item => !Array.isArray(item) || item.length !== 2 ||
        typeof item[0] !== 'string' || !allowed.test(item[0]) || typeof item[1] !== 'string'))
        throw Error('Formato inválido.');
    return items;
}
function validate(root) {
    const db = new DatabaseSync(join(root, database), { readOnly: true });
    try {
        if (db.prepare('PRAGMA integrity_check').get()?.integrity_check !== 'ok' || db.prepare('PRAGMA foreign_key_check').get() ||
            db.prepare('SELECT count(*) n FROM companies').get()?.n !== 1)
            throw Error('Base incompatible.');
        for (const row of db.prepare('SELECT id,files,file_name,file_size FROM documents').all()) {
            const pages = row.files ? JSON.parse(String(row.files)) : row.file_name ? [{ id: row.id, size: row.file_size }] : [];
            for (const f of pages) {
                if (!/^[0-9a-f-]{36}$/.test(f.id))
                    throw Error('Identificador de archivo inválido.');
                const bytes = readFileSync(join(root, 'documentos', f.id));
                if (!bytes.length || (f.size != null && bytes.length !== f.size))
                    throw Error('Adjunto incompleto.');
            }
        }
    }
    finally {
        db.close();
    }
}
export function restore(target, bytes, key) {
    const dest = resolve(target);
    if (existsSync(dest))
        throw Error('La carpeta de trabajo ya existe.');
    const items = openCopy(bytes, key);
    const parent = dirname(dest);
    const prefix = basename(dest) + '-tmp-';
    const stage = mkdtempSync(join(parent, prefix));
    try {
        for (const [path, value] of items) {
            const file = join(stage, path);
            mkdirSync(dirname(file), { recursive: true, mode: 0o700 });
            writeFileSync(file, Buffer.from(value, 'base64'), { flag: 'wx', mode: 0o600 });
        }
        validate(stage);
        writeFileSync(join(stage, 'acceso.txt'), randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
        writeFileSync(join(stage, 'nexo-trabajo'), '1', { flag: 'wx' });
        if (existsSync(dest))
            throw Error('La carpeta de trabajo ya existe.');
        renameSync(stage, dest);
    }
    catch (error) {
        if (dirname(stage) === parent && basename(stage).startsWith(prefix))
            rmSync(stage, { recursive: true, force: true });
        throw error;
    }
}
