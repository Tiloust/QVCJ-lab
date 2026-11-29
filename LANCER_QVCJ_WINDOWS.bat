@echo off
setlocal EnableExtensions
chcp 65001 >nul
cd /d "%~dp0"
title QVCJ Lab ^& Field
echo.
echo === QVCJ Lab ^& Field : verification de l'installation ===
echo Systeme detecte : Windows %PROCESSOR_ARCHITECTURE%
set "PY="
set "PYVER=3.12.8"

rem 1. Python deja installe ? (le faux python du Microsoft Store est ignore)
python --version >nul 2>nul
if not errorlevel 1 set "PY=python"
if not defined PY py -3 --version >nul 2>nul
if not defined PY if not errorlevel 1 set "PY=py -3"

rem 2. Python portable deja telecharge ?
if not defined PY if exist "tools\python\python.exe" set "PY=tools\python\python.exe"
if defined PY goto :run

rem 3. Installation portable (sans droits administrateur, internet requis une fois)
echo [!] Python introuvable. Telechargement de Python portable, patientez...
set "ARCH=win32"
if /I "%PROCESSOR_ARCHITECTURE%"=="AMD64" set "ARCH=amd64"
if /I "%PROCESSOR_ARCHITECTURE%"=="ARM64" set "ARCH=arm64"
if /I "%PROCESSOR_ARCHITEW6432%"=="AMD64" set "ARCH=amd64"
set "URL=https://www.python.org/ftp/python/%PYVER%/python-%PYVER%-embed-%ARCH%.zip"
if not exist tools mkdir tools
powershell -NoProfile -ExecutionPolicy Bypass -Command "try{[Net.ServicePointManager]::SecurityProtocol=[Net.SecurityProtocolType]::Tls12;Invoke-WebRequest -UseBasicParsing '%URL%' -OutFile 'tools\py.zip';Expand-Archive -Force 'tools\py.zip' 'tools\python';Remove-Item 'tools\py.zip';exit 0}catch{exit 1}"
if errorlevel 1 goto :nopy
if exist "tools\python\python.exe" set "PY=tools\python\python.exe"
if defined PY goto :run

:nopy
echo.
echo [!] Installation impossible (pas d'internet ?). Ouverture en mode autonome.
echo     Le questionnaire et le mode QR code camera fonctionnent. Pas de Wi-Fi eleves.
start "" "%~dp0index.html"
pause
exit /b

:run
echo [OK] Python pret :
%PY% --version
echo.
echo Serveur local en marche. FERMEZ CETTE FENETRE POUR ARRETER.
start "" http://localhost:8080
%PY% server.py
pause
