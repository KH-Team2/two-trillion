@echo off
cd /d "%~dp0"
rem Demo server stop: remove docker containers (stop the frontend window with Ctrl + C first)
echo Hope Refund demo server STOP
echo Stop the frontend window with Ctrl + C first.
docker compose --profile nginx down
echo.
echo All stopped. For dev mode (STS / uvicorn / npm run dev), start as usual.
pause
