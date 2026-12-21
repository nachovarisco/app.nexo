@echo off
setlocal
cd /d "%~dp0"
set API_PORT=3001
if not exist "dist\index.html" (
  call npm.cmd run build
  if errorlevel 1 goto fin
)
echo Acceso local en http://127.0.0.1:3001/
echo Elegi el archivo de acceso en "%LOCALAPPDATA%\GestionNexo\acceso.txt".
echo Deja esta ventana abierta mientras usas la aplicacion.
node server\index.ts
:fin
pause
