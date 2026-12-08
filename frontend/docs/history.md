# 작업 이력

최신 작업이 맨 위에 오도록 기록한다.

### [2026-12-08] react-router-dom 적용 · 해시 주소(#dashboard) → 주소(/dashboard) (TT-248)
- **작업 내용** (노션 「내 파트 라우터 전환 계획」 ① 라우터만 교체):
  - `react-router-dom` 7.18.5 추가 · `main.jsx` 에서 `BrowserRouter` 로 감쌈
  - `routes/useHashRouting.js` 삭제 → `routes/paths.js` (화면 이름 ↔ 주소: `home` ↔ `/` · `dashboard` ↔ `/dashboard` · 예전 해시 주소 변환)
  - `App.jsx`: 지금 화면(`page`)을 상태 대신 주소(`useLocation`)에서 읽음 · `go()` 는 `navigate()` (화면 · 컴포넌트의 `go('…')` 는 그대로) · 로그인 만료 · 로그인 검사 이동도 주소로 (`replace` 라 뒤로 가기로 막힌 화면에 다시 오지 않음) · 예전 주소(`/#dashboard`)로 들어오면 새 주소로 · `/expenses` 는 예전처럼 정보 입력 · 홈 앵커(`#features` · `#how`)는 그대로
  - 시뮬레이션 입력 새로고침 복구(12/03 고은)는 `/input` 주소로 확인 (예전 `#input` 도 같게)
  - `tests/render-pages.mjs` 는 `MemoryRouter` 로 감쌈 · `tests/prototype-flows.mjs` 에 주소 변환 검사 · `README.md` · `AGENTS.md` · 루트 README 구조도
- **변경 사유**: 발표 후 개선 메모 3번 · 강사님 12/03 「발표 끝나면 react-router-dom 적용」 (주소의 `#home`)
- **검증 결과**: `npm test` 통과 · `vite build` 성공 · prettier 통과 · 브라우저(Playwright · 서버 없이)로 확인: 홈 → 로그인 → 뒤로 가기 · 비로그인 `/dashboard` → `/login` · 로그인 상태 `/login` → `/dashboard` · 사이드바 이동 · 뒤로 가기 · 예전 주소 `/#stats` → `/stats` · `/expenses` → `/input` · `/profile` 새로고침 유지 · 홈 `#how` 앵커 유지 · `vite preview` 에서 `/stats` 직접 열기 200
- **남은 것**: 계획 ② (App.jsx 상태를 화면 · Context 로 나누기)는 팀과 주소 · 공용 상태 정한 뒤

### [2026-12-08] globals.css 의 페이지 전용 스타일을 *.module.css 로 분리 (TT-247)
- **작업 내용**:
  - 한 컴포넌트에서만 쓰는 클래스의 규칙(미디어 쿼리 안 포함)을 `globals.css`에서 옮김 · 클래스 이름은 모듈 방식(camelCase)으로 · 다른 전역 클래스와 같이 쓰는 선택자는 `:global(...)`
    - `components/expense/SimulationSpend.module.css`: `.spend-row` · `.spend-amount` · `.spend-delete` (리뷰 예시)
    - `components/guide/TaxGuidePanel.module.css`: `.tax-guide` · `-title` · `-list` · `-item` · `-toggle` · `-name` · `-body` · `-notice` · `-status` (대시보드 `.dash-ai` 안 스크롤 규칙 포함)
    - `pages/statistics/GroupStats.module.css`: `.comparison-bars` · `.comparison-bar` · `.bar-track` · `.stats-explanation`
    - `components/common/DeductionDetails.module.css`: `.deduction-response-scroll` · `.deduction-response-table` · `.deduction-signed-track` · `.negative-amount`
  - `globals.css` 329줄 → 각 모듈 · 4개 컴포넌트 `className` 을 `styles.이름` 으로 · `AGENTS.md` 규칙 한 줄
  - 모듈 CSS 는 `main.jsx` 에서 `globals.css` 보다 먼저 읽혀서, `.card` 와 같은 칸(padding)을 덮어쓰는 `.tax-guide` 는 `:global(.card).taxGuide` 로 우선순위를 올림
- **변경 사유**: 발표 후 개선 메모 10번 · PR #103 리뷰 「페이지 안에서만 쓰는 스타일(예: .spend-row)은 *.module.css 로」 · 여러 화면이 같이 쓰는 클래스(`.card` · `.upload-file` · `.dash-*` 등)는 그대로 둠
- **검증 결과**: 옮기기 전 · 후 같은 화면(가상 소비 카드 · 절세 가이드(대시보드 칸 안 · 밖) · 그룹 통계 · 공제 상세 표(결과 이력 표 안 · 밖))을 브라우저에 띄워 요소 339개의 계산된 스타일 · 크기를 비교 → 폭 1280 · 700 · 360 모두 차이 0 · `npm test` 통과 · `vite build` 성공 · prettier 통과

### [2026-12-08] components/ui 를 용도별 폴더로 묶기 (TT-246)
- **작업 내용** (파일 위치 · import 경로만 · 컴포넌트 내용 변경 없음):
  - shadcn/ui 기본 구성(한 폴더 60개) → `ui/button/`(4) · `ui/input/`(15 · input · input-group · input-otp · textarea · switch · select 등) · `ui/message/`(5 · message · message-scroller 등) · `ui/overlay/`(11) · `ui/navigation/`(5) · `ui/layout/`(11) · `ui/feedback/`(10)
  - ui 끼리 · 화면에서 부르는 import 경로 수정 (16개 파일 · 스크립트로 일괄 변환 후 남은 옛 경로 0건 확인) · 루트 README 구조도 · `docs/PROJECT_STRUCTURE.md`
- **변경 사유**: 발표 후 개선 메모 9번 · PR #103 리뷰 「ui/input/ · ui/message/ 처럼 용도 · 구성요소별 폴더」
- **검증 결과**: `npm test` 통과 (전체 모듈 번들 128 포함) · `vite build` 성공 · 바꾼 파일 prettier 통과

### [2026-12-08] src/api 파일을 기능별 폴더로 나누기 (TT-245)
- **작업 내용** (파일 위치 · import 경로만 · 코드 내용 변경 없음):
  - `api/common/`(api-client · http) · `member/`(account · member-api · qualification) · `tax/`(services · income · calculation · calculation-contract · erd-contract · benefit) · `expense/`(expense · card-upload) · `simulation/`(prediction) · `statistics/`(statistics) · `support/`(inquiry · faq · guide · consult · consult-socket) · `notification/`(notification · notification-stream) · `admin/`(admin-member · admin-prediction · tax-criteria · access-log) · 단위 테스트(`*.test.js`)는 대상 파일 옆
  - 화면 · 컴포넌트 · `tests/*.mjs` · `package.json` test 스크립트의 경로 수정 (55개 파일 · 스크립트로 일괄 변환 후 남은 옛 경로 0건 확인)
  - 루트 README 구조도 · `frontend/README.md` · `AGENTS.md` · `docs/PROJECT_STRUCTURE.md`
- **변경 사유**: 발표 후 개선 메모 8번 · PR #103 리뷰 「api 파일을 페이지 · 기능별 폴더로」
- **검증 결과**: `npm test` 통과 (화면 렌더 · 전체 모듈 번들 128 포함) · `vite build` 성공 · 바꾼 파일 prettier 통과

### [2026-12-08] 그룹 통계 원본 · 갱신 스크립트를 database/ 로 이동 (TT-244)
- **작업 내용**: `src/data/statistics/` 원본 · 정제 파일 5개와 `scripts/refresh-group-stat.mjs` 를 `database/statistics` · `database/scripts` 로 옮김 · 화면이 읽는 `group-stat-2024.json` · `group-stat-metadata.json` 은 그대로 (`utils/group-model.js`) · `docs/PROJECT_STRUCTURE.md` 목록
- **변경 사유**: 발표 후 개선 메모 7번 · PR #103 리뷰 (자세한 내용은 `database/docs/history.md`)
- **검증 결과**: `npm test` 통과 · `vite build` 성공 (화면 코드 · import 변경 없음)

### [2026-12-08] 정보 입력 · 시뮬레이션에서 빠지거나 틀린 칸을 빨간색으로 표시 (TT-243)
- **작업 내용**:
  - `api/services.js`: `taxDataProblem()` 추가 · `validateTaxData()` 와 같은 검사인데 문구와 함께 틀린 칸 이름(`field`)도 돌려줌 (`validateTaxData` 는 그대로 문구만) · `amountLimitProblem()` (상한 넘은 칸) · `submitProblem()` (계산 버튼에서만: 중소기업 감면 신청 여부 · 예상 결과 안내 확인 체크) · `FIELD_STEP` (칸 → 단계 번호)
  - `api/expense-service.js`: `uploadProblem()` 추가 (결제수단 없는 파일 → `field: 'upload'`) · `uploadBlocker` 는 그대로 문구만
  - `TaxInfoForm.jsx`: 틀린 칸을 빨간 테두리 + 연한 빨간 배경 · `aria-invalid` 로 표시 → 그 칸으로 포커스 · 화면 가운데로 스크롤 · 다른 단계 칸이면 그 단계로 이동 · 그 칸을 고치면 표시와 안내 문구 해제 · 브라우저 필수 검사(말풍선)에 걸린 칸도 `onInvalidCapture` 로 같이 표시 · 중소기업 감면 「확인 필요」를 서버 요청 전에 폼에서 먼저 막음
  - `ExpenseUpload.jsx`: `markUnknown` · 결제수단 없는 파일 카드와 결제수단 선택 칸을 빨갛게
  - `styles/globals.css`: `.field-invalid` · `.checkline.field-invalid` · `.upload-file-invalid`
  - `tests/prototype-flows.mjs`: 칸 이름 · 단계 · 계산 버튼 검사 추가
- **변경 사유**: 발표 후 개선 메모 18번 · 필수값을 빼고 다음 단계 · 계산을 누르면 토스트나 폼 아래 안내만 나와 어느 칸인지 알 수 없었음 · 중소기업 감면은 서버 요청 직전에야 토스트로 막혔음
- **검증 결과**: `npm test` 통과 · `vite build` 성공 · prettier 통과 · 브라우저(Playwright)로 확인: 총급여 · 기납부 빈칸 · 자녀 수 > 부양가족 · 무주택 세대주 「확인 필요」 · 안내 확인 체크 · 중소기업 감면 「확인 필요」 · IRP 상한 · 결제수단 없는 파일 → 각각 그 칸만 빨갛게 · 포커스 · 1단계에서 6단계 버튼을 누르면 2단계 총급여로 이동 · 고치면 해제 · 다 맞으면 계산 진행

### [2026-12-08] 정보 입력 6단계 자격 정보 안내 문구 현행화 (TT-242)
- **작업 내용**: `TaxInfoForm.jsx` 6단계 노란 안내 · 「법정 자격 판정·계산은 아직 연결되지 않아 이 입력만으로 공제·감면을 확정하지 않습니다」 · 「시나리오 저장 컬럼이 없어」 → 계산할 때 회원정보에 저장되어 청년 혜택 자격 진단에 쓰임 · 무주택 세대주는 월세 · 주택청약 공제에도 반영 · 중소기업 감면은 신청 여부로 계산 · 입사일 · 군 복무 · 회사 규모는 시뮬레이션에서 바꿀 수 없음 (화면 문구만 · 동작 변경 없음)
- **변경 사유**: 발표 후 개선 메모 13번 · 12/01 자격 정보 저장(`qualification-service.js`) 뒤로 서버가 이 값으로 진단 · 계산하는데 안내는 11월 초 문구 그대로였음
- **검증 결과**: 근거 확인 · 계산 서버 `tax_calculator.py` (무주택 세대주 → 주택청약 · 월세 · `sme_reduction_yn` → 중소기업 감면) · `HttpCalcClient` (혜택 진단에 입사일 · 군 복무 · 회사 규모) · prettier 통과

### [2026-12-08] 대시보드가 브라우저에 남은 예전 결과를 DB 결과보다 먼저 보여 주는 문제 (TT-237)
- **작업 내용**:
  - `App.jsx`: 대시보드 · 통계 화면에 들어오면 항상 DB 최신 결과(`fetchLatestCalculation`)를 불러와 씀 · 같은 결과(`predictionId`)면 그대로 둬서 다시 그리지 않음 · 계산한 적 없거나 연결이 안 되면 지금 화면 유지
- **변경 사유**: 예전엔 브라우저에 결과가 있으면 DB를 묻지 않아서, 다른 브라우저 · 다른 PC에서 다시 계산했어도 예전 결과가 보였음 (다시 계산해야 맞춰졌음)
- **검증 결과**: `npm test` 통과 · prettier 통과

### [2026-12-03] 시뮬레이션 시작 전 저장된 소득과 마지막 계산 결과 비교 (TT-228 · F-04-01)
- **작업 내용**:
  - `api/income-service.js`: `incomeDiffFromResult()` 추가 · 저장된 소득과 계산 결과의 총급여 · 기납부세액 · 국민연금 · 건강·고용보험(항목별 내역의 대상 금액) 비교 → 다른 항목 이름 목록
  - `App.jsx` `startSim()`: 다른 항목이 있으면 시뮬레이션을 시작하지 않고 「저장한 소득(○○)이 마지막 계산 결과와 달라요. 정보 입력에서 다시 계산한 뒤 시뮬레이션을 시작해 주세요.」 안내 · 소득을 못 불러오거나 계산 결과가 없으면 지금처럼 시작
  - `tests/calculation-service.mjs`: 같을 때 · 다를 때 · 결과에 값이 없을 때 검사 추가
- **변경 사유**: 2단계에서 소득을 저장(PR #99)한 뒤 계산하지 않으면 출발값(저장된 소득)과 기준 결과(예전 소득으로 계산)가 달라 「변경한 조건 없음」인데도 환급액이 달라 보임 (재현: 1,000,000 → 803,701)
- **검증 결과**: `npm test` 37개 통과 (calculation-service에 비교 검사 4개 추가) · `npm run build` 성공 · 고친 코드 파일 prettier 통과

### [2026-12-03] 화면 문구에서 개발 용어 빼기 · 전체 화면 (TT-227)
- **작업 내용** (화면에 보이는 글자만 바꿈 · 동작 · API · DB 구조 변경 없음):
  - 고객센터 `pages/support/SupportPage.jsx`: 자주 묻는 질문 답변 5개 (서버 · DB · 머신러닝 · 계산 서버 · FAQ 챗봇 → 사용자 말 · 「세금 용어 도우미」 이름 맞춤)
  - 대시보드 `pages/dashboard/Dashboard.jsx`: 「계산 API 결과」 2곳 · 「계산 API에서 제공한 결과입니다」 · 「계산 연동 필요」 → 「아직 계산 전」 · 공제 설명의 「서버가 · 서버 계산」 7곳 · 「머신러닝 미사용」 배지 삭제 · 그룹 비교 설명의 서버(DB) · XLSX · 정제
  - `components/common/DeductionDetails.jsx`: 공제 유형 칸 한글 이름 아래 코드(INCOME_DEDUCTION · CARD 등) 줄 삭제
  - 그룹 통계 `pages/statistics/GroupStats.jsx` · 시뮬레이션 `pages/simulation/SimulationPage.jsx` · 혜택 진단 `pages/tax/BenefitsPage.jsx` · `App.jsx` 안내(계산 완료 · 시나리오 저장 안 됨)
  - 정보 입력 `pages/tax/TaxInfoForm.jsx` (#99 병합 후 2단계 저장 안내 · 저장 실패 문구 포함) · `components/expense/SimulationSpend.jsx` · 카드 업로드 `components/expense/ExpenseUpload.jsx` (서버 · 공공데이터 대조 · 머신러닝 · 「백엔드 · 계산 서버가 켜져 있는지」 · 삭제 확인 문구)
  - 회원가입 `pages/auth/AccountForms.jsx`: 안내 · 개인정보 동의 문구의 「희망환급 서버(DB)」
  - 연결이 끊겼을 때 문구: `api/*-service.js` · `api/http.js` · `api/api-client.js`의 「○○ 서버에 연결할 수 없어요」 → 「지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.」로 통일 (관리자 포함 · 오류 코드 OFFLINE은 그대로)
  - 관리자: 접근 기록 칸 이름 「화면 · API」 → 「접속한 주소」 · 「서버 연결 작업 중」 → 「준비 중」 · 기준값 안내(계산 코드 · 계산 서버가 5분 동안 기억)
  - 상담 채팅 `pages/support/ConsultChat.jsx`: 회원 화면 상태 「연결됨」 → 「메시지를 보내면 상담사가 확인 후 답변해요」 (상담사가 들어온 것으로 오해 · 강사님 허락 · 관리자 화면은 「연결됨」 그대로 · 상담사 접속 여부로 표시를 바꾸는 것은 발표 뒤)
  - 기준값 근거 문장(DEDUCTION_TYPE.SOURCE_NOTE) 6행: `database/02_기준데이터.sql`의 「TAX_BRACKET EARNED_DEDUCTION · EARNED_CREDIT」 · 「계산 코드」 · 「PENSION 행」 → 「근로소득공제 구간표」 · 「근로소득세액공제 구간표」 · 「세법에 정해진 값」 · 「연금계좌 세액공제 항목」 (대시보드 공제·감면 상세 「적용 근거」 칸 · 구조 변경 없음 · 공용 DB는 관리자 콘솔 「공제 기준값」에서 같은 문장으로 수정)
  - 테스트 `tests/*-service.mjs` 5개: 연결 끊김 문구 검사를 새 문구로
- **변경 사유**: 강사님 12/03 피드백 (사용자는 API · 서버 · DB를 모른다는 가정으로 문구 정리 · 텍스트만)
- **확인**: npm test (37개 PASS) · npm run build 통과 · 계산 서버 pytest 132개 통과 · Prettier(LF 기준) 통과 (FaqChatbot.jsx · admin-prediction-service 테스트의 기존 경고는 이번 변경 아님)
- **참고**: 백엔드가 보내는 오류 문구(예: 「계산 서버에 잠시 연결할 수 없어요」)는 이번에 안 바꿈

### [2026-12-03] 테스트케이스 소득/지출 비고 반영 · 새로고침 유지 · 2단계 서버 저장 (F-02-01 · F-02-02 · F-02-04)
- **작업 내용**:
  - 2단계(소득 정보)를 벗어날 때 소득 4칸 서버 저장 (`income-service.js` `saveIncomeStep` · 시뮬레이션 제외 · 첫 저장에서 감면 미선택은 N)
  - 새로고침해도 입력값 · 단계 · 시뮬레이션 유지 (sessionStorage · 입력 화면을 벗어나거나 로그아웃하면 삭제)
  - 금액 상한 안내를 화면 아래 토스트로 표시 · 가상 소비 금액에 「원」 단위 · 빈칸은 0원
  - 시뮬레이션 가상 소비 금액에 쉼표 표시
  - 가상 항목을 카드로 표시 · 선택 삭제 · 마지막 항목이 0원이면 추가 막기 (`SimulationSpend.jsx`로 분리)
  - 국민연금 · 건강·고용보험료 빈칸은 0원 · 홈택스 안내를 선택 상자 아래로 이동
  - 금액이 상한을 넘으면 그 단계에서 이전 · 다음 이동 모두 막음
  - 금액 상한을 해당 단계에서 검사 (INC-18 · INC-19) · 읽기 전용 칸 회색 바탕 (INC-05)
  - 5MB 초과 파일은 보내기 전에 안내 (EXP-12) · 거래 조회 「집계 포함 합계」에서 공제 대상 아님 · 다른 연도 제외 (EXP-16)
- **변경 사유**: 통합 테스트(소득/지출 시트) 비고 · 팀원 새로고침 확인 결과
- **검증 결과**: 화면 확인 통과 · `npm test` · `npm run build` · 고친 파일 prettier 통과

### [2026-12-03] UI 점검 · 대시보드 금액 카드 줄 맞춤 · 폭별 넘침 · 한글 줄바꿈 · 상담 채팅 글자 크기 (TT-225 · F-06-01)
- **작업 내용**:
  - `styles/globals.css` 맨 아래에 「화면 전체 다듬기」 묶음 추가 (API · 서버 · DB 변경 없음)
    - 공통: 한글 띄어쓰기 단위 줄바꿈(`word-break: keep-all` · 긴 이름만 예외로 끊음) · 마지막 줄 한 단어 줄이기(`text-wrap: pretty / balance`) · 표 · 금액 숫자 폭 통일(`tabular-nums`)
    - 대시보드: 금액 카드 3칸 줄 맞춤(폭 861 이상 · 팀 제안안: 「2026년 귀속 · 계산값」 태그를 카드 맨 위 한 줄로 빼고 세 칸 시작 · 끝 높이와 세로선 길이를 맞춤) · 폭 601~860 금액 카드 2칸 배치 · 폭 380 이하 한 줄씩 · 폭 400 이하 소비 도넛 범례를 아래로
    - 대시보드 · 시뮬레이션: 절세 가이드 칸 높이를 「세금 용어 도우미」 버튼 자리만큼 줄임(폭 1024 이상)
    - 폭 380 이하: 마이페이지 상단 배지 줄바꿈 · 그룹 통계 막대 금액 글자 한 단계 작게
    - 첫 화면(홈) 폭 600 이하: 본문 칸이 화면보다 넓어 글자 끝이 잘리던 것 (`.hero` 칸 폭 `minmax(0, 1fr)`)
    - 공통 탭(고객센터 · 마이페이지 · 관리자 콘솔) 폭 600 이하: 글자 한 단계 작게 · 간격 줄임 · 가로 스크롤 막대 숨김
    - 안내 상자(`.inline-note` · 정보 입력 3 · 4단계) 글자색 진하게(대비 2.2 → 4.4 : 1) · 시뮬레이션 6단계 「시나리오 이름」 아래 문장 간격 · 빈 화면 안내 · 마이페이지 계정 관리 안내 문장과 버튼 사이 간격
    - 정보 입력 좁은 폭: 폭 760 이하 한 칸 배치가 선택칸 긴 보기 폭에 늘어나 업로드 상자가 카드 밖으로 27px 넘치던 것(`minmax(0, 1fr)`) · 폭 380 이하 아래 버튼 줄 넘치면 계산 버튼 다음 줄
    - 정보 입력 3단계 업로드 버튼: 폭 600 이하에서는 「파일 추가」만 보이고 가운데 배치 (팀 제안안 · 폭 601 이상은 그대로)
    - 작은 화면에서 표 → 카드: 대시보드 「공제·감면 상세 내역」(시뮬레이션 비교 · 결과 이력 「열기」 포함) · 「소비 유형별 지출」 표는 폭 600 이하에서 줄마다 카드(칸 이름 ─ 값) · 시뮬레이션 결과 이력 표는 카드 안쪽 폭 540 이하에서 줄마다 카드(이름 / 금액 / 계산일 · 오른쪽 열기)
    - 시뮬레이션 비교 폭 380 이하: 「기존 → 변경 후」 금액 카드를 위아래로 쌓고 화살표를 아래 방향으로
  - `pages/support/ConsultChat.module.css`: 상담 채팅 글자 크기 (메시지 13 → 14px · 보낸 사람 · 시간 · 안내 10~11 → 12px · 시간 글자색 `var(--muted)`)
  - `components/expense/ExpenseUpload.jsx`: 업로드 버튼 문구를 「CSV·XLSX·XLS」 · 「파일 추가」 · 「(여러 개 가능)」으로 나눔 (작은 화면에서 앞뒤를 숨기려고 · 큰 화면 문구 · 동작 변경 없음)
  - `App.jsx` · `components/layout/PublicHeader.jsx` · `pages/home/HomePage.jsx`: 로그인 상태(`loggedIn`)를 홈에 전달 → 로그인한 채 홈에 오면 「로그인」 대신 「대시보드」 · 「나의 예상 환급액 확인하기」 · 「대시보드로 이동하기」(누르면 대시보드) · AI 문구를 실제 기능에 맞춤(「절세 혜택을 알아보세요」 · 「AI와 함께 이해하는 연말정산」 · 「예상 결과와 절세 가이드 확인」 · 흐름 끝 「조건 변경 시뮬레이션」) · 바닥글 「© 2026 희망환급. 청년을 위한 연말정산 서비스」 (팀 제안)
  - `pages/admin/AdminTools.jsx` · `globals.css`: 관리자 접근 기록 표에 `access-log-table` · 모든 칸(머리글 포함) 줄바꿈 안 함 · 표 최소 폭 900px · 표 전용 스크롤 대신 창 전체 가로 스크롤 (고은님 요청 · 좁은 창에서 「2026- / 12-03 / 11:44」로 쪼개지던 것)
  - `components/guide/TaxGuidePanel.jsx`: 「맞춤 절세 가이드」 → 「절세 가이드」 (제목 · 불러오는 중 문구 · 멘토링 의견 · 동석님 요청)
  - `globals.css` 24번: 그룹 통계 아래 설명 카드 문단 사이 12px · 제목 아래 14px · 「나의 예상 결과 보기」 버튼 위 22px (고은님 요청)
  - `components/common/DeductionDetails.jsx` · `pages/dashboard/Dashboard.jsx`: 표 칸마다 `data-label`(칸 이름) 추가 (작은 화면 카드에서 칸 이름 표시용 · 값 · 동작 변경 없음)
  - `pages/tax/TaxInfoForm.jsx`: 단계 제목 조사 「부양가족를 · 공제·감면를」 → 「부양가족을 · 공제·감면을」 (받침 있으면 「을」)
- **변경 사유**: 통합 테스트 뒤 UI 점검
  - 금액 카드 「예상 환급액」(위에 태그 28px)과 오른쪽 두 칸(위에 아이콘 18px)의 제목 줄이 21px 어긋남
  - 「저 / 축통장입니다」처럼 한글이 단어 중간에서 줄바꿈됨
  - 화면을 내렸을 때 절세 가이드 끝(안내 문구)이 오른쪽 아래 고정 버튼에 가려짐
  - 폭 768에서 금액이 칸 밖으로 넘침 · 폭 360에서 소비 범례 넘침
  - 상담 채팅 시간 글자 10px · 연회색이라 잘 안 보임 · 폭 360 고객센터 탭에서 「상담 채팅」이 잘리고 스크롤 막대가 보임
  - 정보 입력 업로드 안내 글자가 바탕과 대비가 낮아 흐림 · 4 · 6단계 제목 조사 틀림
  - 폭 360 · 320 정보 입력 3 · 6단계에서 화면이 옆으로 밀림(가로 스크롤)
  - 로그인한 채 홈에 가면 「로그인」 · 「회원가입하고 시작하기」가 그대로 보임 (App.jsx 가 로그인 상태를 홈에 넘기지 않았음) · 홈의 AI 문구가 실제 기능과 다름 · 바닥글 연도 2025 · 「프로토타입」
  - 폭 360 에서 공제 상세 표(640px) · 소비 표(530px)를 옆으로 2배 넘게 밀어야 함 · 결과 이력 「이름」 칸이 9px(폭 1024 는 78px)로 줄어 글자가 세로로 쌓임 · 폭 320 비교 카드 3px 넘침
- **검증 결과**:
  - `npm test` · `npm run build` · prettier 통과
  - 테스트 서버 데이터로 7개 화면(대시보드 · 정보 입력 · 혜택 진단 · 그룹 통계 · 마이페이지 · 고객센터 · 시뮬레이션 비교) × 폭 10단계(320~1440) 확인: 화면 밖으로 넘치는 요소 0개 (폭 320 그룹 통계 막대 3px 은 원래 있던 것) · 정보 입력 1~6단계 포함 폭 320 / 360 / 414 / 600 / 768 / 1024 / 1280 가로 넘침 0
  - 금액 카드: 폭 880 · 1024 · 1280 · 1440 에서 세 칸 시작 · 끝 높이 같음 · 「예상 환급액」 글자 줄 = 아이콘 줄 · 칸 밖 넘침 0 (팀 제안안 반영)
  - 로그아웃 · 일반 회원 · 관리자 화면 전체(정보 입력 1~6단계 · 시뮬레이션 · 알림 · 상담 채팅 · 챗봇 · 관리자 5탭)를 직접 눌러 확인 · 전체 화면 캡처 팀 공유
  - 모바일 상단 버튼 40px 안은 폭 360에서 「대시보드」 · 「2026년 귀속」이 붙어 제외

### [2026-12-02] 혜택 진단 자격 정보 값 정렬 · 결과 이력 「열기」 내역 넘침 수정 (TT-223 · TT-224 · F-03-02 · F-04-02)
- **작업 내용**:
  - `styles/globals.css`: 혜택 진단 「나의 자격 정보」 값을 줄 오른쪽 끝에 맞춤(`.benefit-row > span:last-child`) · 결과 이력 표 폭을 카드에 고정(`.history-table` · `table-layout: fixed` · 계산일 · 버튼 칸 폭 지정) · 펼친 공제 내역 표의 항목명 칸 최소 폭
  - `pages/simulation/SimulationPage.jsx`: 결과 이력 표에 `history-table` 클래스
  - API · 서버 · DB 변경 없음
- **변경 사유**: 통합 테스트(TAX-06 · TAX-09) 의견
  - TAX-06: 값이 설명 바로 옆에 붙어 줄마다 위치가 들쭉날쭉함 · 값 칸을 오른쪽으로 미는 선택자(`span:nth-last-child(2)`)가 실제 값 칸(마지막 span)에 걸리지 않았음
  - TAX-09: 창이 좁으면 결과 이력에서 「열기」 한 공제 내역이 카드 밖으로 넘침 · 표 안에 최소 폭 640px 공제 내역 표가 들어가 바깥 표가 그만큼 넓어졌음 (공제 내역 표는 원래 감싸는 칸 `.deduction-response-scroll` 안에서 가로 스크롤)
- **검증 결과**:
  - `npm test` · `npm run build` · 고친 파일 prettier 통과
  - 공용 서버 화면에 같은 CSS를 넣어 확인: 자격 정보 값 오른쪽 정렬 · 왼쪽 칸 560px에서 「열기」 내역이 카드 안에 들어오고 공제 내역 표는 가로 스크롤
  

### [2026-12-02] 회원가입 중복확인 복구 안내 · 한쪽만 같을 때 알림창 (TT-219 · F-01-01 · F-01-05 · PR #91)
- **작업 내용**:
  - `pages/auth/AccountForms.jsx`: 중복확인 결과가 복구 가능(`restorable`)이면 「사용 가능한 …입니다.」 대신 서버 안내 문구를 같은 자리에 표시 · 중복 · 형식 오류 문구도 각 입력칸 아래(`checkMessage`)에 빨간색으로 표시 · 가입 요청이 `RESTORE_MISMATCH`(아이디 · 이메일 중 한쪽만 기존 탈퇴 계정과 같음)로 실패하면 알림창으로 안내
  - `api/member-api.js`: 중복확인 응답 `{available, message, restorable}` 주석만 추가
  - 서버 · DB 변경은 backend 이력 참고
- **변경 사유**:
  - 탈퇴 후 30일 이내 계정은 아이디 · 이메일이 모두 같아야 복구되는데, 화면이 이를 알려 주지 않아 한쪽만 같게 입력하면 이유를 모른 채 가입이 막혔음
  - 중복 오류가 「동의하고 회원가입」 버튼 근처에 떠서 잘 보이지 않았음
- **검증 결과**:
  - `npm test` 통과 · 로컬 브라우저: 탈퇴 → 같은 아이디 · 이메일로 중복확인 시 각각 복구 안내 · 인증번호 발송 · 가입 후 복구 로그인 확인 · 아이디만 / 이메일만 같게 가입 시 알림창 확인

### [2026-12-01] 업로드 거래 전체 합계 · 파일 선택 삭제 · 기납부 소득세 확인처 안내 (F-02-01 · F-02-04)
- **작업 내용**:
  - `pages/tax/TaxInfoForm.jsx`: 업로드 거래 집계 제목 줄에 「전체 N원」(신용카드 + 체크카드 + 현금영수증) 추가 · 연간 기납부 소득세 칸에 올해 · 지난 연도 확인처 안내 추가
  - `components/expense/ExpenseUpload.jsx`: 파일 카드를 눌러 선택 · 해제(파일 이름 버튼은 키보드 선택) · 선택이 있으면 「전체 선택」 「전체 해제」 표시 · 「선택 삭제」는 선택이 있을 때만 눌림 · 개별 「파일 삭제」와 삭제 처리를 `deleteFiles` 하나로 합침 · 삭제 중에는 업로드 · 삭제 잠금 · 일부 실패하면 실패한 파일은 남기고 안내
  - `styles/globals.css`: 전체 합계 배치(`.review-title`) · 선택한 카드 파란 테두리(`.upload-file.selected`) · 파일 이름 버튼 모양
  - API · 서버 · DB 변경 없음 (업로드 삭제 API를 파일마다 한 번씩 호출)
- **변경 사유**: 결제수단별 합계만 있어 전체 금액을 바로 알 수 없었음 · 파일을 하나씩만 지울 수 있었음 · 기납부 소득세를 어디서 확인하는지 안내가 없었음
- **검증 결과**:
  - `npm run format:check`(작업 파일만) · `npm test` · `npm run build` 통과
  - 가짜 서버를 붙인 헤드리스 브라우저: 전체 합계 · 선택 · 해제 · 전체 선택 · 전체 해제 · 선택 삭제(취소 · 일부 실패 포함) · 개별 삭제 확인
  - 실제 서버 화면 확인:
    - 전체 합계가 결제수단별 합 · 마지막 단계 합계와 같음 · 귀속 연도 변경 반영
    - 카드 · 키보드 선택, 전체 선택 · 해제, 선택 삭제(취소 · 확인), 개별 삭제
    - 삭제 후 새로고침 · DB(CARD_UPLOAD · EXPENSE)에서 삭제 확인
    - 백엔드 중지 시 실패 안내 · 이미 삭제된 업로드 처리 · 「처리 실패」 카드 삭제
    - 안내문 좁은 화면 · 시뮬레이션 · 대시보드 거래 분류 정상

### [2026-12-01] 정보 입력 화면 자격 정보를 회원정보에 저장 · 비밀번호 변경 뒤 다시 로그인 (F-01-04)
- **작업 내용**:
  - `pages/auth/AccountForms.jsx`(탈퇴) · `pages/admin/AdminTools.jsx`(권한 해제): 서버가 409 `PROTECTED_ADMIN`을 주면 알림 창(`alert`)으로 서버 문구를 보여 줌 (다른 오류는 기존처럼 화면 안 문구)
  - `api/qualification-service.js` 추가: 서버 회원정보 ↔ 정보 입력 화면 자격 정보(군 복무 · 입사일 · 회사 규모 · 무주택 세대주) 변환 · `saveQualification`(GET 후 합쳐서 PUT `/api/members/me`)
    - 화면에서 정하지 않은 칸(입사일 빈칸 · 「확인 필요」)과 성별(읽기 전용)은 서버 값 유지 (PUT이 5칸을 덮어쓰므로)
  - `api/calculation-service.js` `saveAndCalculate`: 소득 저장 → 자격 정보 저장 → 계산
  - `pages/tax/TaxInfoForm.jsx`: 정보 입력 화면을 열 때 자격 정보도 서버 값으로 채움 (시뮬레이션은 제외) · 군 복무 `max` 120 → 999
  - `api/services.js` `validateTaxData`: 군 복무 최대 120 → 999 (DB `NUMBER(3)` · 서버 `@Max 999` · 마이페이지와 같게)
  - `api/account-service.js` `changePassword` 추가 · `pages/profile/ProfileDetails.jsx` · `ProfilePage.jsx`: 비밀번호 변경 성공 → 로그인 정보 삭제 → 로그인 화면 「비밀번호를 바꿨어요. 새 비밀번호로 다시 로그인해 주세요.」
  - 테스트: `src/api/qualification-service.test.js` 추가(`npm test`에 포함) · `tests/calculation-service.mjs` 호출 순서 4건으로 수정
- **변경 사유**: 계산 서버는 회원정보(MEMBER)의 자격 정보로 계산하는데 정보 입력 화면 값은 저장되지 않았음 → 어느 화면에서 바꾸든 같은 값 · 서버가 비밀번호 변경 시 토큰을 모두 무효로 함(backend 같은 날)
- **검증 결과**: `npm test` 통과 (전체 모듈 번들 127 · `qualification-service.test.js` 포함) · 화면 확인:
  - 마이페이지 저장값이 정보 입력 화면에 보임 · 정보 입력에서 바꿔 계산하면 마이페이지 · 혜택 진단에 같은 값 · 「확인 필요」는 기존 값 유지
  - 군 복무 150 통과 · 1000 막힘 · 시뮬레이션 수정값은 서버 값으로 되돌아가지 않음
  - 비밀번호 변경 → 로그인 화면 · 안내 문구 · 다른 창 세션도 로그아웃 · 틀린 비밀번호는 로그인 유지
  - 1001 탈퇴 · 권한 해제 시 alert 창으로 안내
  

### [2026-12-01] 종 알림 날짜 표시 · 바깥 클릭 시 닫기 · 상담 알림은 상담 채팅 탭으로 (TT-216 · F-09-03)
- **작업 내용**:
  - `api/notification-service.js`: `alertTimeLabel()` 추가 · 오늘 알림은 시각만, 지난 알림은 날짜도 (예: 11/30 오후 01:46)
  - `components/layout/Topbar.jsx`: 종 알림 목록 시각을 `alertTimeLabel`로 · 알림 창을 계정 메뉴처럼 바깥 클릭 · Esc로 닫기 · 고객센터로 가는 알림(상담)은 「상담 채팅」 탭을 열고 이동
  - `App.jsx`: Topbar에 `setSupportTab` 전달
  - `tests/notification-stream.mjs`: `alertTimeLabel` 검사 추가
  - 서버 · DB 변경 없음
- **변경 사유**:
  - 시각만 보여서 어제 온 알림이 오늘 것인지 알 수 없었음 (관리자 화면 「새 상담 메시지 · 오후 01:53」이 전날 알림이었음)
  - 알림 창이 종을 다시 누르기 전까지 닫히지 않아, 다른 화면으로 가도 본문을 가렸음
  - 상담 알림을 누르면 고객센터 「자주 묻는 질문」 탭이 열려, 「상담 채팅」 탭을 다시 눌러야 했음 (12/01 내 파트 전체 점검 중 발견)
- **검증 결과**:
  - `npm test` 통과 · 고친 파일 prettier 통과 · `npm run build` 성공 (develop e4b484f 기준)

### [2026-12-01] 대시보드 그룹 통계 · 청년 혜택 카드 표시를 서버 값과 맞춤 (TT-215 · F-06-01 · F-06-02)
- **작업 내용**:
  - `utils/group-model.js` · `utils/dashboard-model.js` · `pages/dashboard/Dashboard.jsx`: 「그룹 통계 비교」 카드 성별 칸을 브라우저 입력값(`data.gender`) 대신 서버 그룹 이름의 성별로 표시 (예: 「남성 20대 이하」 → 남성 · 서버 그룹이 없으면 입력값 · 둘 다 없으면 「성별 정보 확인 필요」)
  - 「청년 혜택 자격진단」 카드: 감면 신청 「아니요」일 때 배지 「비해당」 → 「신청 안 함」(회색) · 안내 「감면 자격은 [자격진단 상세 확인]에서 볼 수 있어요」
  - `tests/prototype-flows.mjs`: 성별 칸 · 「신청 안 함」 검사 추가
  - 서버 · DB 변경 없음
- **변경 사유**:
  - 정보 입력을 끝까지 거치지 않은 회원은 성별 칸이 비어 있었음 (그룹 통계 화면은 서버 값이라 「남성 20대 이하」로 정상)
  - 카드의 「비해당」은 자격 판정이 아니라 감면 신청 여부여서, 같은 회원이 혜택 진단 화면에서는 「정보 부족」으로 나와 서로 달라 보였음 (12/01 내 파트 전체 점검 중 발견)
- **검증 결과**:
  - `npm test` 통과 · 고친 파일 prettier 통과 · `npm run build` 성공 (develop e4b484f 기준)

### [2026-12-01] FAQ 챗봇 카테고리 버튼 스타일 수정 (TT-140)
- **작업 내용**:
  - `src/styles/chatbot.css`: develop 병합 후 FAQ 챗봇 카테고리 버튼 스타일 수정
  - 기존 FAQ 선택·질문 처리 기능은 유지
- **변경 사유**: develop 병합 후 발생한 챗봇 카테고리 버튼의 스타일 문제 수정
- **검증 결과**: 수정 커밋 `c078ce2` 확인 · 별도 테스트 실행 결과 미기록

### [2026-11-30] 시뮬레이션 「변경한 조건」에서 읽기 전용 칸(생년월일 · 성별 · 이메일) 제외 (TT-213 · F-04-01)
- **작업 내용**:
  - `pages/simulation/SimulationPage.jsx`: 「변경한 조건」 비교에서 빼는 칸을 `NOT_CONDITION` 한 곳으로 모으고 이름 · 생년월일 · 성별 · 이메일 추가 · 표와 「변경한 조건이 없습니다」 안내가 같은 함수(`changedKeys`)로 판단
  - 서버 · DB 변경 없음
- **변경 사유**:
  - 정보 입력 화면이 생년월일 · 성별 · 이메일을 회원정보로 채우는데(TT-208) 시뮬레이션 비교 기준값은 그 전에 복사돼 비어 있어서, 연금저축만 바꿔도 이 세 칸이 바뀐 것처럼 나왔음 (11/30 발표 캡처 중 발견)
  - 세 칸은 시뮬레이션에서 바꿀 수 없는 읽기 전용이라 조건 비교 대상이 아님
- **검증 결과**:
  - `npm test` 통과 · 고친 파일 prettier 통과 · `npm run build` 성공 (develop e4b484f 기준)

### [2026-11-30] 혜택 진단 「나의 자격 정보」를 서버 회원정보로 표시 · 수정 버튼 마이페이지 연결 (TT-211 · F-03-02)
- **작업 내용**:
  - `pages/tax/BenefitsPage.jsx`: 「나의 자격 정보」(생년월일 · 입사일 · 군 복무 · 회사 규모)를 브라우저 입력값 대신 내 회원정보(`GET /api/members/me` · `memberApi.getMyProfile`)로 표시 · 판정에 쓰는 무주택 세대주 줄 추가 · 회사 규모 코드(SME · MID · LARGE)는 `COMPANY_SIZE_OPTIONS` 이름으로
  - 회원정보를 못 불러오면 칸마다 「불러오지 못함」 + 「회원정보를 불러오지 못했어요. 마이페이지에서 확인해 주세요.」 (브라우저 값을 대신 보여 주지 않음)
  - 「자격 정보 수정」 버튼: 정보 입력 화면 → 마이페이지 개인정보 탭 (`App.jsx`에서 `editProfile`로 `setProfileTab('개인정보')` + `go('profile')`)
  - 안내 문구: 「아래 값은 이 브라우저에 입력한 값이에요…」 → 「혜택 판정은 마이페이지에 저장된 아래 정보로 해요. 바꾸려면 [자격 정보 수정]을 눌러 주세요.」
  - 서버 · DB 변경 없음
- **변경 사유**:
  - 판정은 서버 회원정보(`MEMBER`)로 하는데 화면은 브라우저 입력값을 보여 줘서 같은 화면에서 값이 서로 달랐음 (예: 위에는 입사일 2023-03-01 · 아래 판정은 「입사일을 입력하면 진단할 수 있어요」 · 11/30 TAX-15 확인 중 발견)
  - 정보 입력 화면에서 고친 입사일 · 회사 규모 · 군 복무는 브라우저에만 저장돼서, 버튼을 따라가 고쳐도 판정이 바뀌지 않았음
- **검증 결과**:
  - `npm test` 통과 · 고친 파일 prettier 통과 · `npm run build` 성공 (develop cff80a4 기준)
  - 로컬 DB 브라우저: 서버에 입사일 · 회사 규모가 없으면 위 「입력 필요」 · 아래 「정보 부족」으로 일치 → 마이페이지에 입사일 2025-03-01 · 중소기업 저장 → 위 값이 바뀌고 중소기업 감면 「해당」 · 무주택 「아니요」 = 월세 · 주택청약 「비해당」
  - 백엔드를 끈 상태: 다섯 칸 「불러오지 못함」 + 안내 확인

### [2026-11-27] 맞춤 절세 가이드 UI 및 API 연동
- **작업 내용**:
  - `src/components/guide/TaxGuidePanel.jsx`: 계산 결과별 맞춤 절세 가이드 표시
  - `src/api/guide-service.js`: Spring Boot의 가이드 생성·조회 API 연결
  - 대시보드에서 계산 결과에 연결된 가이드 확인
  - 주택청약종합저축·연금저축·IRP 상품별 설명 표시
  - 가이드 생성 결과는 서버에서 저장·재사용
- **변경 사유**: 사용자의 계산 결과에 따라 적절한 절세 상품 정보를 안내하고, FastAPI·Gemma 3로 생성한 설명을 화면에 제공
- **검증 결과**: Backend 작업 이력에 가이드 서비스 테스트 10건 통과 기록 존재 · Frontend 단독 검증 결과는 별도 확인 필요
- **참고**: `backend/docs/history.md`의 2026-11-27 항목 · `chatbot/README.md`

### [2026-11-27] 시뮬레이션 시나리오 이름 입력 칸 16자 제한 · 안내 문구 (TT-192 · F-04-01 · PR #73)
- **작업 내용**:
  - `pages/tax/TaxInfoForm.jsx`: 시뮬레이션 6단계 「시나리오 이름」 칸에 `maxLength={SCENARIO_NAME_MAX}`(16 · `prediction-service.js`) · 아래에 「16자까지 입력할 수 있어요. (지금 글자 수/16)」 안내
- **변경 사유**:
  - `PREDICTION.SCENARIO_NAME`은 서버 검사가 16자까지인데 화면은 제한이 없어서, 넘으면 계산 때 알림만 잠깐 떠서 놓치기 쉬웠음
- **검증 결과**:
  - 11/30 develop(#73 병합) 기준 `npm test` 통과 · 로컬 브라우저에서 입력 칸 `maxLength` 16 확인 · 서버에 17자로 보내면 400 「시나리오 이름은 16자까지예요」 확인 (DASH-13)

### [2026-11-27] 시뮬레이션 출발값에 회원정보의 무주택 세대주 여부 반영 (TT-188 · F-04-01 · PR #72)
- **작업 내용**:
  - `App.jsx` `startSim()`: 시뮬레이션을 시작할 때 내 회원정보(`GET /api/members/me`)도 불러와 「주택 보유 상태」 · 「무주택 세대주 여부」 두 칸의 출발값으로 사용 · 불러오지 못하면 지금처럼 브라우저 입력값으로 시작
  - `api/prediction-service.js`: `homelessHeadToInput(yn)` 추가 · Y → 「무주택」 + 「예」 · N → 「아니요」 · 값이 없으면 바꾸지 않음
  - `tests/prediction-service.mjs`: `homelessHeadToInput` 검사 추가
  - `docs/api_integ_logs/TT-105_시뮬레이션_결과이력.md`: 출발값 설명 한 줄 수정
- **변경 사유**:
  - 실제 계산은 `MEMBER.HOMELESS_HEAD_YN`을 쓰는데 시뮬레이션은 화면 값만 써서, 마이페이지에 「예」로 저장해도 시뮬레이션에서는 주택청약 · 월세 공제가 빠진 채 계산 · 저장됐음 (11/27 TAX-14 테스트 중 확인)
- **검증 결과**:
  - 11/30 develop(#72 병합) 기준 `npm test` 통과 · 로컬 브라우저: 마이페이지 무주택 세대주 「아니요」 회원으로 시뮬레이션 시작 → 「아니요」로 채워짐 확인 (DASH-12)

### [2026-11-25] develop 병합(#60 feature/member · #59 · #61) · 회원 기능의 체험판 코드 정리
- **작업 내용**:
  - develop을 remove-demo에 병합: 윤경님 #60 `feature/member`(아이디 찾기 · 비밀번호 재설정 · 회원정보 수정 · 비밀번호 변경 · 회원 탈퇴 서버 연결)와 충돌난 4개 파일 정리
  - `account-service.js`: 서버 탈퇴(`withdraw` → `memberApi.withdrawMe`)만 남기고 빠른 체험 · 브라우저 탈퇴 분기, `LOCK_MS` · `ACCOUNT_KEY`(브라우저 체험 계정 전용 상수) 삭제
  - `AccountForms.jsx`: member 버전 기준으로 아이디 찾기 · 비밀번호 재설정(`AccountRecovery`) · 이메일 인증 환경변수(`VITE_EMAIL_VERIFICATION_REQUIRED`) · 동의서 버전 표시 · 서버 탈퇴(`WithdrawAccount`)는 그대로 두고, 체험 부분(`notice` · 최초 관리자 설정 `setup` · 브라우저 가입/로그인/중복확인/인증번호 · `recordAccess` · `MemberManagement` · 체험 계정 탈퇴 안내) 삭제 · `demoCode` → `devCode`
  - `ProfileDetails.jsx`: remove-demo에서 지웠던 파일을 다시 살림 · 서버 화면(`ServerProfileDetails` · `ServerPasswordChange`)만 남기고 빠른 체험 폼(`ProfileDetails` 함수) 삭제
  - `ProfilePage.jsx`: 개인정보 · 비밀번호 변경 · 계정 관리(탈퇴) 탭을 「준비 중」 → 서버 화면으로 · 「브라우저 내 저장」 표시 · 시연용 비밀번호 변경 폼 삭제 · 탈퇴 후에는 로그아웃과 같이 로그인 화면으로
  - `App.jsx`: `ProfilePage`에 `setData` · `setSession` · `go` · `notify` 전달 (회원정보 저장 · 탈퇴 · 알림에 필요)
  - `render-pages.mjs`: 「준비 중」 검사 목록에서 `reset` 제외 (재설정 화면은 서버 연결 화면인지 따로 검사)
  - 문서: `frontend/README.md` 화면 표 · 「준비 중」 목록, `docs/API_INTEGRATION.md` 회원 기능 설명
- **변경 사유**:
  - 회원 기능(F-01-03 · 04 · 05)이 서버에 연결됐는데 remove-demo는 그 화면을 「준비 중」으로 바꾸고 `ProfileDetails.jsx`를 지워서 충돌함 → 서버 기능은 살리고 체험 코드만 지움
- **검증 결과**:
  - `npm test` 통과 (render-pages 포함 · 작업 환경에서는 `lucide-react` 아이콘을 빈 그림으로 바꿔서 실행) · esbuild 번들 성공 · ESLint 새 오류 없음 · 고친 파일 prettier 통과
  - `npm test` 120건 통과 · `npm run build` 통과 (11/25 · `npm install`로 #59의 `@stomp/stompjs` 설치 후)
  - 브라우저: 아이디 찾기 · 비밀번호 재설정 · 회원정보 조회 · 수정 · 비밀번호 변경 · 탈퇴 후 로그인 화면 이동 확인

### [2026-11-25] 체험판 기능 삭제 · 로그인 회원만 사용 (develop d09099a 기준 · #51 · #53 · #56 반영)
- **작업 내용**:
  - 로그인 검사: 로그인하지 않으면 홈 · 로그인 · 회원가입 · 아이디 찾기/비밀번호 재설정만 볼 수 있음 · 다른 주소는 로그인 화면으로 (`App.jsx` `PUBLIC_PAGES`) · 로그인한 회원이 로그인 · 가입 주소로 오면 대시보드로
  - 홈 화면: 「체험 먼저 해보기」 · 「예시 대시보드 둘러보기」 등 체험 진입 버튼 → 로그인 · 회원가입으로만 이동 · 공개 상단바의 「고객센터」 버튼 삭제
  - 체험 계정 삭제: `account-service.js`를 서버 로그인 · 로그아웃만 남김 (빠른 체험 · 브라우저 가입 · 체험 인증번호 · 관리자 회원 관리 · 성별 수정 · 비밀번호 변경 · 탈퇴 삭제) · `AccountForms.jsx`는 서버 가입 · 로그인만
  - 체험용 계산 삭제: `services.js`의 `taxService` · `sampleTransactions` · `merchantService` · `parseCSV` · `aiService`, `api-client.js`의 `canUseDemo` · `demoFallbackAllowed`, 화면의 `isDemo` · `calculationConnected` 분기(Dashboard · SimulationPage · GroupStats · DeductionDetails · group-model · dashboard-model), 혜택 진단 연결 실패 때 체험 판정(`benefit-model.js` 파일 삭제)
  - 서버 결과가 없으면: 대시보드 · 통계 · 비교 화면 대신 「먼저 계산해 주세요」 안내(`App.jsx` `NeedResult`) · 계산 · 시뮬레이션 오류는 안내 후 입력 화면에 머묾
  - 서버 API 전 화면은 「준비 중」(`components/common/ComingSoon.jsx` 추가): AI 절세 가이드 화면 · 대시보드 상담 카드(세금 용어는 #52 FAQ 챗봇 안내), 관리자의 회원 관리 · 공제 기준값 · 예측 결과 · 접근 기록 탭, 마이페이지 개인정보 · 비밀번호 변경 · 계정 관리(탈퇴), 비밀번호 재설정
  - 고객센터 · 관리자 문의 관리(PR #53 서버 API)는 그대로 사용: `SupportPage.jsx`는 #53 버전에 FAQ 답변의 체험 문구만 수정 · `AdminTools.jsx`는 서버 문의 관리(`InquiryManagement`)만 남기고 브라우저 시연 도구(기준값 · 접근 기록 · 예측 결과) 삭제 · `AdminPage.jsx`는 탭 상태를 직접 관리하고 「공공데이터 목록」(브라우저 예시 목록) 탭 삭제
  - 삭제한 파일: `api/prototype-records.js`(브라우저 문의 · 기준값 · 접근 기록), `pages/chatbot/ChatPanel.jsx`, `pages/profile/ProfileDetails.jsx`, `utils/benefit-model.js`
  - `expense-service.js`: 브라우저 파일 해석(`parseUploadTable` · `parseUploadCSV` · `parseUploadFile`)과 예시 상호명 분류 삭제 (업로드 · 분류는 서버) · `ExpenseUpload.jsx`: 서버에 없는 예전 체험 거래를 남기던 부분 · `recordAccess` 삭제
  - 마이페이지 「저장한 시뮬레이션」 탭 삭제 (시나리오는 서버 저장 · 비교 화면 결과 이력에서 확인) · 「이전 계산 결과」는 서버 결과만
  - 화면 문구: 「시연」 · 「체험」 · 「데모」 · 「미연동」 안내를 지금 서비스(서버 계산)에 맞게 수정 (입력 화면 확인 체크박스 · FAQ · 이용약관 초안 문구 포함)
  - 테스트: `prototype-flows.mjs` · `feedback-contract.mjs` · `calculation-service.mjs` · `render-pages.mjs`에서 삭제된 체험 코드 검사를 빼고, 서버 결과 모양으로 다시 작성 · 화면에 체험 · 시연 문구가 남지 않는지, 준비 중 화면이 안내를 보여 주는지, 관리자 문의 관리가 준비 중으로 보이지 않는지 검사 추가
  - 알림(`App.jsx`): #51(TT-159 저장된 알림 목록 · 이어 받기) 코드를 그대로 두고, `canUseDemo` · `demoFallbackAllowed` import와 「체험 계정」 주석만 정리
  - 문서: 최상위 `README.md` 구조도, `frontend/README.md`, `frontend/AGENTS.md`, `docs/API_INTEGRATION.md`, `docs/PROJECT_STRUCTURE.md`
  - 고치지 않은 문서: `docs/VERIFICATION.md` · `docs/FEEDBACK_REPORT.md` · `docs/EXPORT_VERIFICATION.md` · `docs/api_integ_logs/*`는 그때의 작업 기록이라 체험 관련 문장도 그대로 둠 (`API_INTEGRATION.md` 맨 위에 「지난 기록」 안내)
- **변경 사유**:
  - 팀 결정(11/23): 체험판 기능 자체를 삭제 · 비회원은 회원가입만, 비로그인 회원은 로그인만 사용
  - 체험 기능은 브라우저에만 저장되는 가짜 데이터라 서버 기능과 섞여 보이면 실제로 동작하는 것처럼 오해할 수 있음
- **검증 결과**:
  - `npm test` 116건 통과 · `npm run build` 통과 · 백엔드 `mvnw verify` 215건 통과 (11/25 · develop d09099a 병합 후)
  - `prettier --check --end-of-line auto "src/**/*.{js,jsx,css,json}" "tests/*.mjs"`: 이번에 고친 파일은 모두 통과 · `faq-service.js` · `components/chatbot/Faq*.jsx` · `styles/chatbot.css` 5개는 develop(#52)에 원래 있던 것이라 고치지 않음
  - ESLint(no-undef · no-unused-vars) 검사: 새 오류 없음 (남은 경고는 develop에 원래 있던 것)
  - import 검사 스크립트: 지운 파일 · 이름을 가져오는 곳 없음
  - 브라우저 (백엔드 · 계산 서버 · 챗봇 서버 실행):
    - 로그인 전 `#dashboard` → 로그인 화면 이동 · 홈 버튼은 로그인 · 회원가입으로만 이동 · 새 회원가입 → 대시보드 「아직 계산 결과가 없어요」 · 소득 입력 → 계산 → 대시보드
    - 카드 업로드 · 통계 · 시뮬레이션: 서버 결과로 표시 (개발자 도구 Network에서 `/api/calculations` · `/api/group-stats` · `/api/simulations` 200 확인)
    - 고객센터 문의 작성 · 관리자 문의 관리(#53) · 새로고침 후 알림 목록 유지(#51)
    - 「준비 중」 화면: AI 절세 가이드 · 관리자 회원 관리 · 공제 기준값 · 예측 결과 · 접근 기록 탭 · 마이페이지 개인정보 · 비밀번호 변경 · 계정 관리 · 로그아웃 후 `#dashboard` → 로그인 화면
  - 참고: 윈도우에서는 `prettier --check`가 거의 모든 파일을 경고함 → Git이 줄바꿈을 CRLF로 바꿔서 받기 때문 (팀 설정은 `endOfLine: lf` · 커밋하면 LF로 올라가서 코드 문제 아님) · `--end-of-line auto`로 확인하거나 루트 `.gitattributes`(`* text=auto eol=lf`) 추가를 팀에 제안
  - 참고: 확인 중 계산 서버가 DB에 접속하지 못함 (`DPY-4027` → `ORA-01045`) → 코드 문제가 아니라 PC 설정 문제
    - 윈도우 환경변수의 `DB_USERNAME` · `DB_DSN`이 `calc/.env` 값을 덮음 (`load_dotenv()`는 이미 있는 환경변수를 덮어쓰지 않음) → 환경변수 삭제
    - 로컬 DB는 `XE`에 권한이 있는데 `DB_DSN`이 `.env.example` 예시 `XEPDB1`을 가리킴 → `127.0.0.1:1521/XE`로 수정
  - 참고: 확인 중 백엔드 로그에 `HttpMessageNotWritableException … text/event-stream` 경고가 나옴 → SSE 알림 연결이 끊길 때 공통 오류 처리기가 JSON 응답을 쓰려다 나는 것으로, 이번 변경(프론트만)과 관계없음 · SSE 담당자에게 따로 전달
  - 참고: `xlsx` 패키지는 이제 `src`에서 쓰지 않음 (package.json에서 뺄지는 팀 확인 후)

### [2026-11-22] 세금 용어 FAQ 챗봇 UI 및 Spring Boot API 연동 (TT-140)
- **작업 내용**:
  - `src/components/chatbot/FaqLayout.jsx`: 로그인 사용자에게 챗봇 UI 제공
  - `src/components/chatbot/FaqContext.jsx`: 메시지 목록·요청 상태·중복 요청 방지 및 세션 변경 처리
  - `src/components/chatbot/FaqChatbot.jsx`: 카테고리·용어 선택 및 자유 질문 화면
  - `src/api/faq-service.js`: FAQ 목록·상세·질문 분류를 Spring Boot API와 연결
  - `src/styles/chatbot.css`: FAQ 챗봇 스타일
  - 기존 공통 `apiRequest()`와 `/api/...` 상대경로 방식 사용
- **변경 사유**: 사용자가 세법 용어를 선택하거나 자유 질문을 입력하면 서버에 등록된 검증된 FAQ 답변을 제공하도록 구현
- **검증 결과**: FAQ FastAPI pytest 8건 통과 및 Frontend 테스트·빌드 성공 기록 존재 · 자세한 Backend/FastAPI 검증은 관련 작업 문서 참고
- **참고**: `backend/docs/history.md`의 2026-11-22 항목 · `chatbot/README.md`

### [2026-11-19] 시뮬레이션 카드 사용액을 서버 합계 기준으로 (TT-118 · PR #43)
- **작업 내용**: 화면 `prediction-service.js` · `App.jsx` · `TaxInfoForm.jsx` · `TaxInputPage.jsx` · 카드 사용액 = 서버 합계(`GET /api/expense-totals?year=`) + 가상 추가액 · 합계를 못 받으면 계산 안 함 · 백엔드 변경 없음
- **변경 사유**: 시뮬레이션이 브라우저 값으로 카드 사용액을 셈 → 서버 계산과 달라질 수 있었음
- **검증 결과**: `npm test` · `npm run build` 통과 · PR #41 · #42와 합쳐도 충돌 없이 통과

### [2026-11-18] 계산 결과 환급 · 추가 납부 색 · 표기 구분 (TT-126 · PR #42)
- **작업 내용**: 화면 `services.js` · `DeductionDetails.jsx` · `Dashboard.jsx` · `SimulationPage.jsx` · `globals.css` · 환급 파랑 · 추가 납부 빨강 + 글자 표기 · 결과 이력 「환급 ○원 / 추가 납부 ○원」 · 변경 조건 표 연도 · 명 · 개월 · 원
- **변경 사유**: 11/18 중간 시연 피드백
- **검증 결과**: `npm test` · `npm run build` 통과

### [2026-11-18] 무주택 세대주 「확인 필요」면 다음 단계 막기 (TT-125 · PR #41)
- **작업 내용**: 화면 `TaxInfoForm.jsx` · 5단계(주거 정보)에서 무주택 세대주 미확인이면 다음 단계 · 단계 번호 건너뛰기 막음 · 정보 입력 · 시뮬레이션 공통
- **변경 사유**: 11/18 중간 시연 피드백 · 11/19 고은님 의견으로 정보 입력에도 적용
- **검증 결과**: 정보 입력 · 시뮬레이션에서 각각 막힘 확인 · `npm test` · `npm run build` 통과

### [2026-11-18] 계산 결과 화면 안내 문구 정리 (TT-124 · PR #40)
- **작업 내용**: 화면 `Dashboard.jsx` · `SimulationPage.jsx` · `dashboard-model.js` · 「확인 필요」 → 「증빙 확인」 등 서버 연결 상태에 맞게 · `render-pages.mjs` 테스트 추가
- **변경 사유**: 서버에 연결됐는데 「미연동 · 시연용」 문구가 남아 있었음
- **검증 결과**: PR 본문에 따로 적은 검증 기록 없음

### [2026-11-18] 다른 PC 접속 때 POST · PUT · DELETE 403 해결 (TT-123 · PR #39)
- **작업 내용**: 화면 `vite.config.js` 개발 프록시에서 Origin 헤더 제거
- **변경 사유**: 팀 서버처럼 다른 PC에서 `IP:5173`으로 접속하면 백엔드 CORS가 `localhost:5173`만 허용해서 403
- **검증 결과**: PR 본문에 따로 적은 검증 기록 없음

### [2026-11-16] 시뮬레이션 화면 서버 연결 · 결과 이력 (TT-105 · PR #30)
- **작업 내용**: 화면 `prediction-service.js`(새 파일) · `income-service.js` · `SimulationPage.jsx` · `App.jsx` · 가상 입력 → `POST /api/simulations/{taxYear}` · 결과 이력 `GET /api/predictions` · 열기는 누른 줄 아래 펼침 · 출발값은 서버 소득
- **변경 사유**: PR #27(시뮬레이션 · 결과 이력 API)의 화면 연결 · 11/17 사용자 흐름 테스트에서 시크릿 창 출발값 0 문제 발견 → 서버 소득으로
- **검증 결과**: 백엔드 91개 · 계산 서버 pytest 63개 · 화면 `npm test` · `npm run build` 통과 · 사용자 흐름 테스트 8개 (`frontend/docs/VERIFICATION.md`)

### [2026-11-16] 화면 API 연동: 소득 입력 · 계산 · 혜택 진단 (PR #24)
- **작업 내용**: 화면 `api-client.js`(봉투 응답을 `apiRequest()`에서 한 번에) · `income-service.js` · `calculation-service.js` · `benefit-service.js` · 대시보드 · 혜택 화면 · `vite.config.js` `/api` 프록시 · 테스트 3개
- **변경 사유**: 소득 저장 → 계산 → 대시보드 · 혜택 진단을 서버 API로 · 서버 연결 실패 때 체험용 계산은 개발 서버에서만
- **검증 결과**: `npm test` · `npm run build` 통과

### [2026-11-13] 그룹 비교 통계 화면 연결 (F-06-02 · PR #26)
- **작업 내용**: 화면 `statistics-service.js` · `group-model` · 대시보드 · 통계 화면 · 테스트 (API는 바로 아래 11/13 「그룹 비교 통계 조회 API」)
- **검증 결과**: 테스트 6개 추가 · 학원 DB로 회원 81 · 82 · 없는 회원 확인

### [2026-11-12] 저장된 계산 결과로 대시보드 표시 (F-06-01 · PR #25)
- **작업 내용**: 화면 `calculation-service.js` · `App.jsx` (API는 바로 아래 11/12 「저장된 계산 결과 조회 API」)
- **검증 결과**: 테스트 4개 추가 · curl 회원 81 → 200 · 82 → 404
