@echo off
cd /d "%~dp0"
set PY=
where python >nul 2>nul && set PY=python
if not defined PY where py >nul 2>nul && set PY=py -3
if defined PY (
  echo Demarrage du serveur local... Fermez cette fenetre pour arreter.
  start "" http://localhost:8080
  %PY% server.py
) else (
  echo Python absent : mode autonome.
  start "" "%~dp0index.html"
  pause
)
