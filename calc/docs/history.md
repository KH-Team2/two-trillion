# 작업 이력

최신 작업이 맨 위에 오도록 기록한다.

### [2026-12-03] 테스트 기준값 근거 문장을 02_기준데이터.sql과 맞춤 (TT-227)
- **작업 내용**: `tests/criteria_data.py` 근거 문장 6행 (「TAX_BRACKET EARNED_DEDUCTION · EARNED_CREDIT」 · 「계산 코드」 · 「PENSION 행」 → 사용자 말) · 계산 코드 변경 없음
- **변경 사유**: `database/02_기준데이터.sql` 근거 문장 수정(화면 「적용 근거」 칸의 개발 용어 빼기)과 테스트 데이터를 같게 유지
- **검증 결과**: pytest 132개 통과

### [2026-12-03] 카드 파일 날짜 칸 이름 「거래일자」 지원 (F-02-02 · EXP-08)
- **작업 내용**: `app/card/parser.py` 날짜 칸 후보에 `거래일자` 추가
- **변경 사유**: 화면 안내에는 거래일자 칸이 된다고 적혀 있는데 지원하지 않는 형식으로 거절됨
- **검증 결과**: `tests/test_card_parser.py` 27개 통과 (API 테스트는 작업 환경에 fastapi가 없어 미실행)

### [2026-11-17] 계산 서버 토큰 필수 통일 · 환경변수 문서 맞춤 (TT-116 · PR #31)
- **작업 내용**:
  - 계산 서버 `calc/app/main.py`: 토큰(`X-Calc-Token`)이 비어 있으면 서버가 시작되지 않음 · `calc/tests/test_api.py` 2개 추가(토큰 없으면 시작 안 함 · 있으면 정상)
  - `backend/.env.example` · `backend/README.md` · `calc/.env.example` · `calc/README.md` · 루트 `README.md`: 토큰 · 환경변수 · 언어 버전 설명을 실제와 맞춤
- **변경 사유**: 강사님 피드백 · 예전엔 토큰이 비면 계산 서버는 켜지고 요청만 막아서 설정 실수를 늦게 알게 됨 · README와 `.env.example` 설명이 실제와 달랐음
- **검증 결과**: 계산 서버 pytest 65개 · ruff check · format 통과

### [2026-11-13] 계산 서버(FastAPI) 세액 계산 · 카드 소득공제 · 혜택 진단 (F-03-01 · F-03-02 · PR #21)
- **작업 내용**: 계산 서버 `POST /calculate`(예상 세액) · `POST /benefit`(청년 혜택 진단) · `services/`(tax_calculator · card_deduction · bracket · benefit · tax_rules) · `repositories/oracle_criteria.py`(DB 기준값 읽기 · 읽기 전용 계정 · 5분 캐시) · `X-Calc-Token` 검사 · 테스트
- **변경 사유**: 세율 · 공제율 · 한도를 코드가 아니라 DB 기준값에서 읽음 (기준이 바뀌면 행만 수정) · 닫은 PR #15에서 계산 서버 부분만 나눔
- **검증 결과**: pytest 63개 · ruff 통과
