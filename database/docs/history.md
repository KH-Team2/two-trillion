# 작업 이력

최신 작업이 맨 위에 오도록 기록한다.

### [2026-12-08] 그룹 통계 원본 · 갱신 스크립트를 database/ 로 이동 (TT-244)
- **작업 내용**:
  - `frontend/src/data/statistics/` 의 원본 · 정제 파일 5개(`gender-age-2024.xlsx` · `.csv` · `salary-2024.xlsx` · `.csv` · `stat-file.json`) → `database/statistics/` (내용 그대로 · `stat-file.json` 의 `FILE_PATH` 만 `database/statistics/...` 로)
  - `frontend/scripts/refresh-group-stat.mjs` → `database/scripts/` · 경로를 스크립트 위치 기준으로 계산(어느 폴더에서 실행해도 됨) · xlsx 패키지는 `frontend` 것을 `createRequire` 로 씀 · 화면용 스냅샷 2개는 `frontend/src/data/statistics` 에 씀
  - `database/README.md` 「그룹 통계 원본 · 갱신 스크립트」 · 루트 README 구조도
- **변경 사유**: 발표 후 개선 메모 7번 · PR #103 리뷰 「화면과 직접 관련 없는 데이터 검증 용도 → database/」
- **검증 결과**: 옮긴 스크립트 실행 → 화면용 json 2개 · csv 2개가 기존 파일과 같음(차이 0) · `stat-file.json` 은 경로 4줄만 다름 · DB(`02_기준데이터.sql`) 변경 없음

### [2026-12-03] 기준값 근거 문장에서 코드 이름 빼기 · DEDUCTION_TYPE.SOURCE_NOTE 6행 (TT-227)
- **작업 내용**:
  - `database/02_기준데이터.sql`: 2025 · 2026 귀속 근거 문장 6행 (구조 · 숫자 변경 없음)
    - 근로소득공제(EARNED_DEDUCTION): 「TAX_BRACKET EARNED_DEDUCTION」 → 「근로소득공제 구간표」
    - 근로소득세액공제(EARNED_CREDIT): 「TAX_BRACKET EARNED_CREDIT」 → 「근로소득세액공제 구간표」 · 「계산 코드」 → 「세법에 정해진 값」
    - 연금저축 단독 한도: 「PENSION 행」 → 「연금계좌 세액공제 항목」
  - 공용 DB: DB 담당이 `UPDATE DEDUCTION_TYPE SET SOURCE_NOTE = REPLACE(...)`로 같은 문장 적용 · 2025 · 2026 6행 + `02`에 없는 공용 DB 전용 2024 · 2027~2030 · 2036 18행 (트리거가 CRITERIA_HISTORY에 이력 남김 · 스크립트로 바꿔 CHANGED_BY는 비어 있음)
- **변경 사유**: 회원 대시보드 「공제·감면 상세 내역」의 「적용 근거」 칸에 테이블 · 코드 이름이 보임 · 강사님 12/03 피드백(개발 용어 빼기)
- **검증 결과**: 바꾼 문장 모두 200바이트 이하(SOURCE_NOTE VARCHAR2(200)) · 계산 서버 pytest 132개 통과 · 공용 DB에서 옛 문장(`TAX_BRACKET EARNED` · `PENSION 행` · `계산 코드`) 남은 행 0건 확인

### [2026-11-30] 계산 서버 권한 스크립트 동의어 OR REPLACE · 초기화 뒤 권한은 주인 계정에서 GRANT만 (TT-210 · PR #78)
- **작업 내용**:
  - `database/계정_2_계산서버_권한.sql`: `CREATE SYNONYM` 5줄 → `CREATE OR REPLACE SYNONYM` (이미 있어도 다시 실행 가능) · 「처음 세팅 때 한 번만 실행 · 초기화(00) 뒤에는 주인 계정에서 GRANT SELECT 5줄만」 주석
  - `database/README.md`: 계정 · 권한 스크립트는 처음 세팅 때 한 번만 (강사님 11/30 안내 · 공용 서버는 다른 팀도 사용) · 초기화 뒤 주인 계정에서 실행할 `GRANT SELECT` 5줄(DEDUCTION_TYPE · TAX_BRACKET · BENEFIT_CONDITION · MERCHANT_LIST · SPEND_CATEGORY) · DEFINE 두 줄로 계정 이름 넣는 방법 · 예시 SQL도 OR REPLACE
- **변경 사유**:
  - `00_초기화.sql`로 테이블을 지우면 계산 서버 계정에 준 SELECT 권한도 같이 사라짐 · 동의어는 계산 서버 계정에 남아 있어 기존 스크립트를 다시 돌리면 「이미 있음」이 날 수 있는 구조였음
  - 강사님 안내(11/30): 공용 서버에서 계정 생성 · 권한은 처음에만, 이후는 테이블 · 다른 DB 객체만 작업
- **검증 결과**:
  - 11/30 공용 DB 초기화(00 → 01 → 02 → 03) 뒤 권한 다시 부여 · `DBA_TAB_PRIVS` 5줄 확인
  - 로컬 DB(C##TEST_OWNER · C##TEST_CALC)도 같은 순서로 초기화 · 테이블 22 · 시퀀스 20 · 트리거 3 · IX 인덱스 27 확인

### [2026-11-30] DB 문서 표기 정리 · README 노션 페이지 이름 v4.6 · 계정 스크립트 테이블 수 22 (TT-209 · PR #77)
- **작업 내용**:
  - `database/README.md` 4 · 13줄: 노션 「DB 작업 파일」 페이지 이름 (v4.1) → (v4.6)
  - `database/계정_1_생성.sql` 20줄 주석: 「테이블 24개」 → 「22개」 (v4.5에서 챗봇 대화 테이블 2개 삭제)
- **변경 사유**:
  - ERD v4.6 최종(11/30 · 11/29 DB 변경 요청 마감 · 추가 요청 없음)에 맞춰 문서에 남은 옛 버전 표기 정리 · 코드 · 스키마 변경 없음
- **검증 결과**:
  - 문서 · 주석만 수정 · 11/30 공용 · 로컬 DB 초기화 결과 테이블 22개 확인

### [2026-11-26] ERD v4.6 · 안 쓰는 칸 7개 삭제 (MEMBER.NAME · GROUP_STAT 6칸) (TT-187)
- **작업 내용**:
  - `database/01_schema.sql`: `MEMBER.NAME` · `GROUP_STAT`의 `TOTAL_SALARY_MIL` · `AVG_WITHHELD_TAX` · `AVG_PAYABLE_TAX` · `AVG_CARD_DEDUCTION` · `AVG_RENT_CREDIT` · `AVG_SME_REDUCTION` 칸 · COMMENT 삭제 · `CK_GROUP_STAT_AMOUNT`는 남는 4칸(인원 · 평균 급여 · 결정세액 · 환급세액)으로 (칸 226 → 219 · CHECK 53 그대로)
  - `database/02_기준데이터.sql`: `GROUP_STAT` 28행 INSERT에서 6칸 이름 · 값 삭제 (남는 칸 값은 그대로)
  - `database/README.md`: v4.6 안내 · zip 이름 · ERD 버전 표기
  - ERD 버전 표기 v4.5 → v4.6: `backend/README.md` · `backend/AGENTS.md` · `calc/README.md`
- **변경 사유**: 코드에서 안 쓰는 칸 정리 (11/26 팀 채널 공유) · 실명은 v3.5부터 안 받고, 그룹 비교(`GroupStatMapper`)는 4칸만 읽음 · `STAT_FILE` · `GROUP_STAT.FILE_ID` · `MERCHANT_LIST.EXCLUDE_ITEM` · `BASE_DATE`는 출처 · 근거 기록이라 남김
- **검증 결과**: 팀 깃 전체 브랜치 + PR #67에서 백엔드 · 계산 서버 · 챗봇 · 화면 코드가 지운 칸을 안 쓰는 것 확인 (가입 INSERT에 `NAME` 없음 · 화면 통계 정적 파일은 DB를 읽지 않음) · `02` GROUP_STAT 28행의 남는 칸 값이 v4.5와 같음을 대조 · 이미 만든 계정(공용 DB)은 DB 담당이 `74_v4.5에서_v4.6로.sql`로 적용

### [2026-11-26] ERD v4.5 · 챗봇 대화 테이블 CHAT_SESSION · CHAT_MESSAGE 삭제 (TT-186)
- **작업 내용**:
  - `database/01_schema.sql`: `CHAT_SESSION` · `CHAT_MESSAGE` 테이블 · 인덱스 3개 · 시퀀스 2개 · COMMENT 삭제 (테이블 24 → 22 · 칸 237 → 226 · CHECK 54 → 53 · 인덱스 30 → 27 · 시퀀스 22 → 20)
  - `database/00_초기화.sql`: 두 테이블 · 시퀀스 삭제 줄은 그대로 두고 주석만 추가 (v4.4 이하로 만든 계정을 비울 때 필요)
  - `database/README.md`: v4.5 안내 추가 · 테이블 수 · zip 이름 · ERD 버전 표기
- **변경 사유**: 팀 노션 DB 변경 요청(김동석 · 11/26) · 절세 가이드는 `RECOMMENDATION`만 쓰고 두 테이블을 쓰는 코드가 없음 (팀 깃 전체 브랜치에서 확인)
- **검증 결과**: 백엔드 · 계산 서버 · 화면 코드 변경 없음 · 다른 테이블이 두 테이블을 가리키는 FK 없음 · 이미 만든 계정(공용 DB)은 DB 담당이 `75_v4.4에서_v4.5로.sql`로 적용

### [2026-11-25] ERD v4.4 · 기준값 변경 이력 테이블 CRITERIA_HISTORY · 트리거 3개 (TT-177 · PR #57)
- **작업 내용**:
  - `database/01_schema.sql`: `CRITERIA_HISTORY`(바뀐 테이블 · 행 · 칸 · 이전 값 · 새 값 · 바꾼 관리자 `CHANGED_BY` · 시각) · `CK_CRITERIA_HISTORY_TABLE`(DEDUCTION_TYPE · TAX_BRACKET · BENEFIT_CONDITION만) · 인덱스 2개 · `SEQ_CRITERIA_HISTORY`
  - 트리거 3개 `TRG_DEDUCTION_TYPE_HISTORY` · `TRG_TAX_BRACKET_HISTORY` · `TRG_BENEFIT_CONDITION_HISTORY` (AFTER UPDATE · 바뀐 칸마다 1행 · 바꾼 관리자 = `UPDATED_BY`)
  - `database/00_초기화.sql` · `계정_1_생성.sql`(주인 계정에 `CREATE TRIGGER`) · `README.md` 수정
- **변경 사유**:
  - 기준값은 연도별 한 행이라 관리자가 고치면 이전 값이 사라졌음 → 팀 결정(11/24 D-13): 버전 칸 대신 이력 테이블(기존 테이블 · SQL · 계산 서버 그대로) · 강사님 의견으로 이력 INSERT는 트리거로
- **검증 결과**:
  - 공용 DB 적용 · 관리자 기준값 수정 → 이력 1행 확인 (11/27 TAX-13 · 관리자 기준값 화면)

### [2026-11-24] ERD v4.3 · 상담 채팅 테이블 CONSULT_ROOM · CONSULT_MESSAGE (TT-163 · PR #56)
- **작업 내용**:
  - `database/01_schema.sql`: `CONSULT_ROOM`(회원당 방 1개 · `UQ_CONSULT_ROOM_MEMBER`) · `CONSULT_MESSAGE`(보낸 사람 `SENDER_ID` · 내용 1000자 · 방 삭제 시 메시지도 삭제 `ON DELETE CASCADE`) · 인덱스 2개(방별 지난 메시지 · 보낸 사람) · 시퀀스 2개
  - `database/00_초기화.sql` · `계정_1_생성.sql` · `README.md` 테이블 수 · 버전 표기
- **변경 사유**:
  - 2차 미션 관리자 상담 채팅 저장 · 관리자 여러 명이 같은 방에 답하므로 참여자 테이블은 두지 않음
- **검증 결과**:
  - 공용 DB 적용 · 상담 채팅(PR #58) 회원 ↔ 관리자 실사용 확인

### [2026-11-23] ERD v4.2 · 알림 테이블 NOTIFICATION (PR #47)
- **작업 내용**:
  - `database/01_schema.sql`: `NOTIFICATION`(종류 CALCULATION · DEADLINE · CHAT · 문구 300자 · 이동 화면 · 읽음 `READ_YN` · `READ_AT`) · CHECK 3개(종류 · 읽음 · 읽음 시각) · `IX_NOTIFICATION_MEMBER` · `SEQ_NOTIFICATION`
  - `database/00_초기화.sql`: 테이블 21개 · 시퀀스 19개 · `계정_1_생성.sql` · `README.md` · 루트 · backend · calc 문서 ERD v4.2 · 기능명세서 v1.14 표기
- **변경 사유**:
  - PR #46 알림은 서버 메모리에만 있어서 접속하지 않은 동안 생긴 알림이 사라짐 → 강사님 SSE 교안(알림은 DB에 먼저 저장) · 팀 의견(읽은 알림은 일정 기간 뒤 정리 → `READ_AT`)
- **검증 결과**:
  - 공용 DB 적용 · 알림 저장 · 목록 · 읽음(PR #51)에서 사용 확인

### [2026-11-18] DB 계정 용도 정리 · 계산 서버 계정에 분류 목록 읽기 권한 (PR #38)
- **작업 내용**:
  - `database/계정_2_계산서버_권한.sql`: 계산 서버 계정에 `MERCHANT_LIST` · `SPEND_CATEGORY` SELECT + 동의어 추가 (기준값 3개 + 분류 목록 2개 · 5개만)
  - `database/README.md`: 계정 2개 용도 정리
- **변경 사유**:
  - 계산 서버 카드 파일 분류(`POST /card/parse` · 11/17)가 분류 목록 2개를 읽어야 해서
- **검증 결과**:
  - 문서 · 권한 스크립트 수정 · 11/30 공용 DB 초기화 뒤 권한 5개(`DBA_TAB_PRIVS`) 확인

### [2026-11-16] DB 계정 생성 스크립트 · 분류 함수 · 계정 2개 권한 정리 (PR #28)
- **작업 내용**:
  - `database/계정_1_생성.sql`: 주인 계정(CREATE SESSION · TABLE · SEQUENCE · PROCEDURE · USERS 2GB) · 계산 서버 계정(CREATE SESSION) 만들기
  - `database/계정_2_계산서버_권한.sql`: 계산 서버 계정에 기준값 테이블 읽기 권한 + 동의어
  - `database/04_분류함수.sql`: 가게 이름 정리 함수 `FN_NORMALIZE_NAME`
  - `database/README.md`: 실행 순서 · 권한 표
- **변경 사유**:
  - 저장소 파일만으로 새 계정을 처음부터 세팅할 수 있게 · 계정마다 필요한 권한만 주기(최소 권한)
- **검증 결과**:
  - 문서 · 스크립트 추가 · 11/30 로컬 DB(C##TEST_OWNER · C##TEST_CALC)를 이 스크립트로 다시 만들어 확인

### [2026-11-13] DB 작업 파일 추가 · ERD v4.1 스키마 · 기준데이터 · 초기화 · README (PR #20)
- **작업 내용**:
  - `database/00_초기화.sql`(기존 테이블 · 시퀀스 삭제) · `01_schema.sql`(테이블 20개 · 제약조건 · 시퀀스 · 인덱스) · `02_기준데이터.sql`(세법 기준값 · 세율 구간 · 혜택 조건 · 분류 · 그룹 통계) · `README.md`(실행 순서 · SQL Developer 한글 인코딩 안내)
  - `03_데이터적재.sql`(가맹점 공공 데이터 · 가상 회원 · 소득 · 카드 내역)은 크기 때문에 저장소에 두지 않고 팀 노션 zip에만 둠
- **변경 사유**:
  - ERD v4.1 기준 DB를 저장소 파일로 누구나 같은 모양으로 만들 수 있게
- **검증 결과**:
  - 공용 DB는 이 파일로 적재된 상태 · 이후 버전 변경은 각 버전 기록 참고
