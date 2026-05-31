@echo off
cd /d "%~dp0"
echo Iniciando ESTOQ...
echo.
echo Acesse: http://localhost:5501
echo.
set APP_URL=http://localhost:5501/?v=%RANDOM%
start "" powershell -WindowStyle Hidden -Command "Start-Sleep -Seconds 2; Start-Process '%APP_URL%'"
python server.py
