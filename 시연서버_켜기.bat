@echo off
chcp 65001 > nul
cd /d "%~dp0"
rem [추가 12/03 · 이우진] 시연 서버 켜기 - 도커(backend · calc · chatbot) + 화면 빌드본(npm run preview)
rem 화면은 도커 밖에서 실행: 윈도우 Docker Desktop 은 접속 IP 를 172.18.0.1 로 바꿔 넘겨서 접근 기록 · 같은 IP 로그인 실패가 섞임 (DOCKER.md)
echo ==================================================
echo  희망환급 시연 서버 켜기 (도커: backend · calc · chatbot / 화면: 빌드본)
echo ==================================================
echo.
set MISSING=
if not exist "backend\.env" set MISSING=%MISSING% backend\.env
if not exist "calc\.env" set MISSING=%MISSING% calc\.env
if not exist "chatbot\.env" set MISSING=%MISSING% chatbot\.env
if not exist "frontend\.env" set MISSING=%MISSING% frontend\.env
if not "%MISSING%"=="" (
  echo [중지] .env 파일이 없습니다:%MISSING%
  echo 각 폴더의 .env 를 넣은 뒤 다시 실행하세요. ^(.env 는 git 에 없음 · 팀에서 따로 전달^)
  pause
  exit /b 1
)
docker version > nul 2>&1
if errorlevel 1 (
  echo [중지] Docker Desktop 이 켜져 있지 않습니다. 실행 후 왼쪽 아래 Engine running 이 되면 다시 실행하세요.
  pause
  exit /b 1
)
echo [1/4] 이 폴더로 띄운 예전 컨테이너가 있으면 끕니다
docker compose --profile nginx down > nul 2>&1
echo.
echo [2/4] 서버 3개 이미지 만들고 켜기 (처음은 5~10분)
echo       STS 백엔드 · calc · chatbot uvicorn 창이 켜져 있으면 먼저 꺼 주세요 (포트 8080 · 8000 · 8001 겹침)
docker compose up -d --build
if errorlevel 1 (
  echo [중지] docker compose 실패. 다른 폴더로 띄운 컨테이너가 8080 을 쓰고 있으면 그 폴더에서 docker compose down 후 다시 실행하세요.
  pause
  exit /b 1
)
docker compose ps
echo.
echo [3/4] 화면 빌드
cd frontend
if not exist "node_modules" (
  echo       처음이라 npm install 부터 합니다
  call npm install
)
call npm run build
if errorlevel 1 (
  echo [중지] 화면 빌드 실패. 위 에러를 캡처해 주세요.
  pause
  exit /b 1
)
echo.
echo [4/4] 화면 켜기 - 이 창은 시연 내내 닫지 마세요
echo       이 PC: http://localhost:3000   다른 PC: http://^<이 PC IP^>:3000  (IP 는 ipconfig 의 IPv4 주소)
echo       Ollama(챗봇)도 켜 두세요
set VITE_API_PROXY=http://127.0.0.1:8080
call npm run preview -- --host 0.0.0.0 --port 3000
pause
