import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { restore } from './transfer.js';
const appData = process.env.LOCALAPPDATA;
if (!appData || !process.env.SystemRoot)
    throw Error('Se requiere Windows.');
const target = join(appData, 'GestionNexoTrabajo');
const system = join(process.env.SystemRoot, 'System32');
if (!existsSync(target)) {
    console.log('Seleccioná la llave de traslado de Nexo para abrir la copia cifrada.');
    try {
        const path = execFileSync(join(system, 'WindowsPowerShell', 'v1.0', 'powershell.exe'), [
            '-NoProfile', '-STA', '-Command',
            "[Console]::OutputEncoding=[Text.Encoding]::UTF8; Add-Type -AssemblyName System.Windows.Forms; " +
                "$d=New-Object System.Windows.Forms.OpenFileDialog; $d.Title='Nexo - Elegir llave de traslado'; " +
                "$d.Filter='Llave de traslado (*.txt)|*.txt'; if ($d.ShowDialog() -eq 'OK') { [Console]::Write($d.FileName) }"
        ], { encoding: 'utf8', windowsHide: true }).trim();
        if (!path)
            process.exit(1);
        restore(target, readFileSync(join(import.meta.dirname, '..', 'datos.nexo')), readFileSync(path, 'utf8').trim());
    }
    catch {
        console.error('No se pudo abrir la copia. Revisá la llave, el espacio libre y que hayas extraído el ZIP completo.');
        process.exit(1);
    }
}
for (const file of ['nexo-trabajo', '.data/gestion-nexo.sqlite', 'acceso.txt', 'documentos']) {
    if (!existsSync(join(target, file)))
        throw Error('Instalación incompleta. Conservá la carpeta y revisá el respaldo.');
}
process.env.NEXO_HOME = target;
process.env.NEXO_COMPANY = '';
process.env.API_PORT = '3002';
process.chdir(target);
const { server } = await import('./index.js');
server.once('error', () => {
    console.error('No se pudo iniciar el servicio. Revisá si ya está abierto.');
    process.exitCode = 1;
});
function showBrowser() {
    console.log('Dejá esta ventana abierta. Para entrar, usá la opción Copiar ruta del archivo en el navegador.');
    console.log('Los cambios se guardan en esta PC. No se sincronizan con el equipo de origen.');
    const browser = spawn(join(system, 'rundll32.exe'), ['url.dll,FileProtocolHandler', 'http://127.0.0.1:3002/'], { stdio: 'ignore', windowsHide: true });
    browser.on('error', () => console.log('Abrí http://127.0.0.1:3002/ en tu navegador.'));
    browser.unref();
}
if (server.listening)
    showBrowser();
else
    server.once('listening', showBrowser);
