@echo off
title ETSI Technical Officer Cockpit (TOC) - Local Runner
echo ====================================================================
echo   ETSI Technical Officer Cockpit (TOC) - Local Setup & Runner
echo ====================================================================
echo.

:: Check for Node.js
where node >nul 2>nul
if %ERRORLEVEL% neq 0 (
    echo [ERREUR] Node.js n'est pas installe sur votre poste.
    echo Veuillez installer Node.js (version 18 ou superieure) : https://nodejs.org/
    pause
    exit /b 1
)

:: Install dependencies if missing
if not exist "node_modules\" (
    echo [1/3] Installation des modules npm (premiere execution)...
    call npm install
) else (
    echo [1/3] Dependances deja installees.
)

:: Start Live Python Backend if Python is available
where python >nul 2>nul
if %ERRORLEVEL% equ 0 (
    echo [2/3] Demarrage du Backend SQL Server (etsibase) sur le port 8090...
    start "TOC Backend API" /min cmd /c "python -m uvicorn backend.app:app --host 127.0.0.1 --port 8090"
) else (
    echo [2/3] Python non detecte : mode autonome sur donnees locales active.
)

:: Launch Vite Web Interface
echo [3/3] Demarrage de l'interface graphique sur http://localhost:3000 ...
call npm run dev -- --open
