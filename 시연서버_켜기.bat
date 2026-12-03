@echo off
cd /d "%~dp0"
rem Demo server start: docker (backend, calc, chatbot) + frontend build (npm run preview)
rem ASCII only on purpose: Korean text in .bat breaks cmd line parsing on some PCs
echo ==================================================
echo  Hope Refund demo server START
echo  docker: backend / calc / chatbot   +   frontend: build
echo ==================================================
echo.
set MISSING=
if not exist "backend\.env" set MISSING=%MISSING% backend\.env
if not exist "calc\.env" set MISSING=%MISSING% calc\.env
if not exist "chatbot\.env" set MISSING=%MISSING% chatbot\.env
if not exist "frontend\.env" set MISSING=%MISSING% frontend\.env
if not "%MISSING%"=="" (
  echo [STOP] .env file missing:%MISSING%
  echo Put each .env file in place and run again. ^(.env is not in git^)
  pause
  exit /b 1
)
docker version > nul 2>&1
if errorlevel 1 (
  echo [STOP] Docker Desktop is not running. Start it, wait for "Engine running", then run again.
  pause
  exit /b 1
)
echo [1/4] Stop old containers started from this folder
docker compose --profile nginx down > nul 2>&1
echo.
echo [2/4] Build and start 3 server images (first time: 5-10 min)
echo       Close STS backend / calc / chatbot uvicorn windows first (ports 8080, 8000, 8001)
docker compose up -d --build
if errorlevel 1 (
  echo [STOP] docker compose failed. If another folder's containers use port 8080, run "docker compose down" there and try again.
  pause
  exit /b 1
)
docker compose ps
echo.
echo [3/4] Build frontend
cd frontend
if not exist "node_modules" (
  echo       First run: npm install
  call npm install
)
call npm run build
if errorlevel 1 (
  echo [STOP] Frontend build failed. Please capture the error above.
  pause
  exit /b 1
)
echo.
echo [4/4] Start frontend - keep this window open during the demo
echo       This PC: http://localhost:3000   Other PCs: http://^<this PC IP^>:3000  (IPv4 in ipconfig)
echo       Keep Ollama (chatbot) running too
set VITE_API_PROXY=http://127.0.0.1:8080
call npm run preview -- --host 0.0.0.0 --port 3000
pause
