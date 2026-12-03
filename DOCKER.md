# Docker로 시연 서버 실행

[추가 12/02 · 이우진] 강사님 「로컬에 배포하기」 가이드의 Docker Compose 방식. 기존 실행 방식(STS · `npm run dev` · uvicorn)은 그대로 쓸 수 있음.

## 구성

| 컨테이너 | 내용 | 포트 |
|---|---|---|
| backend | Spring Boot jar (JDK 17) | 이 PC 안에서만 8080 (127.0.0.1) |
| calc | 계산 FastAPI | 내부 8000 |
| chatbot | 챗봇 FastAPI | 내부 8001 |

- 화면은 Docker 밖에서 빌드본으로 실행 (`npm run preview` · 아래 「실행 · 종료」)
- Oracle DB · Ollama(Gemma 3)는 컨테이너에 넣지 않고 지금처럼 PC 에서 실행
- 각 폴더의 `.env` 를 그대로 씀 (이미지 안에 넣지 않고 실행할 때 연결)

### 화면을 Docker 밖에서 띄우는 이유 (12/02 확인)

- 윈도우 Docker Desktop 은 포트로 들어온 접속의 주소를 게이트웨이(`172.18.0.1`)로 바꿔서 컨테이너에 넘김
- nginx 컨테이너로 화면을 띄웠을 때 nginx 로그 · ACCESS_LOG 의 IP 가 전부 `172.18.0.1` 로 찍힘 (`.env` 와 무관)
- 이러면 로그인 실패 IP 차단(MEM-03)이 접속자 전원에게 걸림
- 화면 서버(`npm run preview`)를 PC 에서 직접 띄우면 실제 접속 IP 를 받아 `X-Forwarded-For` 로 넘기고, 백엔드는 Docker 게이트웨이(172.x)에서 온 이 값을 믿음
- nginx 컨테이너는 `docker compose --profile nginx up -d --build` 로 띄울 수 있으나 위 문제 때문에 시연에는 안 씀

## 실행 전 확인

1. Docker Desktop 설치 · 실행 (윈도우는 WSL2 필요)
2. `backend/.env`, `calc/.env`, `chatbot/.env`, `frontend/.env` 가 있어야 함 (없으면 Docker 가 같은 이름의 빈 폴더를 만들어 실행 실패)
3. `.env` 의 DB 주소가 `localhost` 면 안 됨 → DB PC 의 IP 로 (backend `DB_URL`, calc `DB_DSN`)
   - 컨테이너 안에서 localhost 는 컨테이너 자신

## 실행 · 종료 (한 번에 · 실행 파일)

[추가 12/03 · 이우진 · TT-226] 아래 「직접 실행」 순서를 묶은 실행 파일 (프로젝트 폴더 맨 위)

| 파일 | 하는 일 |
|---|---|
| `시연서버_켜기.bat` | `.env` 4개 · Docker Desktop 확인 → 예전 컨테이너 정리 → `docker compose up -d --build` → 화면 `npm install`(처음만) · `npm run build` · `npm run preview` (3000 · `VITE_API_PROXY=http://127.0.0.1:8080`) |
| `시연서버_끄기.bat` | `docker compose --profile nginx down` (화면 창은 먼저 `Ctrl + C`) |

- 켜기 전: Docker Desktop(Engine running) · Ollama 실행 · STS · uvicorn · `npm run dev` 끄기 (포트 8080 · 8000 · 8001 겹침)
- 켜기 창은 시연 내내 닫지 않기 (닫으면 화면이 꺼짐)
- 코드를 새로 받으면(develop 머지 후) `시연서버_켜기.bat` 다시 실행 → 바뀐 코드로 이미지를 다시 만듦
- 12/03 서버 PC(192.168.30.30) 적용: 접속 `http://192.168.30.30:3000` · 로그인 · 계산 · 챗봇 · 접근 기록 IP 확인

## 실행 · 종료 (직접 실행)

1. 서버 3개(backend · calc · chatbot) — 프로젝트 폴더(cmd)
   ```
   docker compose up -d --build
   docker compose ps
   ```
2. 화면 — 새 cmd 창
   ```
   cd frontend
   npm run build
   set VITE_API_PROXY=http://127.0.0.1:8080
   npm run preview -- --host 0.0.0.0 --port 3000
   ```
3. 접속: http://localhost:3000 (다른 PC: http://<이 PC IP>:3000)
   - `--host 0.0.0.0` 으로 띄워야 다른 PC 접속 IP 가 `192.168.x.x` 로 찍힘 (`--host` 만 쓰면 `::ffff:192.168.x.x` 모양으로 찍힘 · 12/02 확인)
4. 종료: 화면 창 `Ctrl + C` → 프로젝트 폴더에서 `docker compose --profile nginx down` (nginx 컨테이너를 띄운 적이 있어도 같이 정리됨)

- 백엔드 로그: `docker compose logs -f backend`
- 백엔드 · 파이썬 **코드**를 바꾸면 `docker compose up -d --build` 다시 (코드는 이미지 안에 들어 있음)
- `.env` 만 바꾸면 `docker compose restart backend` (또는 calc · chatbot) — `.env` 는 이미지 밖에서 연결한 파일이라 다시 켜기만 하면 됨
- 화면 코드나 `frontend/.env` 를 바꾸면 `npm run build` 다시

## 확인할 것

- 로그인 · 세액 계산 · 챗봇 · 알림(SSE) · 상담 채팅(WebSocket)
- 로그인 실패 IP 차단(MEM-03): 다른 PC 에서 실패해도 내 PC 는 안 막혀야 함
  - 관리자 접속 기록의 IP 가 실제 PC IP(192.168.x.x)로 찍히는지 확인
  - 전부 `172.18.0.1` 같은 한 IP 로 찍히면 화면을 nginx 컨테이너로 띄운 것 → 위 2번처럼 `npm run preview` 로
