@echo off
chcp 65001 > nul
cd /d "%~dp0"
rem [추가 12/03 · 이우진] 시연 서버 끄기 - 도커 컨테이너 정리 (화면 창은 Ctrl + C 로 먼저 끄기)
echo 희망환급 시연 서버 끄기
echo 화면 창은 Ctrl + C 로 먼저 끄세요.
docker compose --profile nginx down
echo.
echo 다 꺼졌습니다. 개발 방식(STS · uvicorn · npm run dev)으로 돌아가려면 평소처럼 켜면 됩니다.
pause
