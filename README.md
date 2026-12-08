# two-trillion

# 희망환급
> 청년 대상 연말정산 예측 및 AI 절세 전략 추천 웹서비스

## 📌 프로젝트 소개

"쉽게 알아보는 연말정산 시뮬레이터"

연말정산 쉽게 이해하기 도우미
현재 상황에 따른 연말정산 예상 결과를 제공한다.
적용되었거나 추가 적용 가능한 혜택 정보를 제공한다.

절세 시뮬레이션 제공
상황 변동 시의 연말정산 예상 결과와 결과별 대시보드를 제공한다.
비슷한 그룹 내의 결과 통계를 제공한다.

## 📅 프로젝트 기간

2026.10.12 ~ 2026.12.07

## 👥 팀

**팀명: 희망연봉2조**

| 역할 | 담당 |
| --- | --- |
| 조장 | 이고은 |
| 형상관리 | 김동석 |
| DB 관리 | 이우진 |
| 이슈 관리 | 이윤경 |
| 문서 관리 | 김홍은 |

## 🛠 기술 스택

### Backend
- Java 17
- Spring Boot 4.1.0
- MyBatis (Spring Boot Starter 4.0.1)
- Maven

### Frontend
- React 19.2.6
- JavaScript (JSX)
- Vite 8.0.13 · Node.js 22.13 이상
- HTML5
- CSS3

### Database
- Oracle Database 21c Express Edition (21.3.0.0.0)

### Calculation / AI
- Python 3.11.9
- FastAPI
- Ollama (Gemma 3 4B)

### Deployment
- Docker · Docker Compose (Docker Desktop · WSL 2) · 시연용 로컬 배포 (`DOCKER.md`)

### Collaboration
- Git
- GitHub

## 🌿 Git Branch

- `main` : 최종 버전
- `develop` : 기능 통합 및 테스트
- 작업 브랜치 : 개발 된 기능 업로드
- 개인 브랜치 : 개인 기능 개발 업로드

### 개발 흐름

개인 브랜치 → 팀깃 기능 브랜치 → Pull Request(모두 승인) → develop(테스트 및 통합) → Pull Request(조장, 형상 승인) → main

## 📌 Git 규칙

- 기능 개발은 각 담당자의 개인 브랜치에서 진행한다.
- 개발이 완료된 기능은 해당 `feature/기능명` 브랜치에 반영한다.
- 기능명세서 1행 완료 시 `develop` 브랜치로 PR하여 통합한다.
- 2개 이상의 행이 연결되어 개별 검증이 불가능한 경우 하나의 PR로 통합하고, 그 이유를 PR 본문에 작성한다.
- `feature/기능명` → `develop`: PR 작성자 외 팀원 2인 승인
- `develop` → `main`: 형상관리자·조장 승인
- `develop`은 기능 통합 및 최종 검증을 위한 브랜치로 사용한다.
- `main`은 최종 안정 버전만 반영하는 브랜치로 사용한다.
- 공통 브랜치나 다른 담당자의 개인·기능 브랜치에 직접 커밋하지 않는다.
- 커밋은 의미 있는 기능 구현·수정 단위로 한다.
- 커밋 메시지는 종류: `무엇을 했는지` 형식으로 작성하고 설명은 한글로 작성한다.
- `커밋 종류`는 feat, fix, chore, docs, test, refactor, ci 등을 사용한다.
- 사용자 확인 없이 git push, 브랜치 삭제, 강제 푸시(git push -f)를 수행하지 않는다.

## 🚀 주요 기능

- 회원 관리
- 회원 정보 분석 및 관리
- 연말정산 시뮬레이션
- 연말정산 이해 도우미(AI 절세 가이드)
- 고객센터
- 관리자 권한

## 📂 프로젝트 구조

```text
 two-trillion/
 ├── .gitattributes                           # 시연서버 bat · cmd 줄바꿈 CRLF 고정 (윈도우에서 실행되게)
 ├── .gitignore                               # 4개 프로젝트 공통 Git 제외 설정
 ├── README.md                                # 저장소 최상위 안내
 ├── DOCKER.md                                # 도커로 시연 서버 실행 방법 · 화면을 도커 밖에서 띄우는 이유
 ├── docker-compose.yml                       # backend · calc · chatbot 컨테이너 (화면 nginx 는 profile 선택)
 ├── 시연서버_켜기.bat                         # .env · Docker 확인 → compose up → 화면 build · preview(3000)
 ├── 시연서버_끄기.bat                         # 컨테이너 정리 (docker compose down)
 │
 ├── frontend/                                # React + Vite · 화면/UI
 │   ├── .env.example                         # 약관·개인정보·금융정보 동의 버전 변수 예시
 │   ├── .gitignore                           # 프론트엔드 개별 Git 제외 설정
 │   ├── .prettierignore                      # Prettier 검사 제외 파일
 │   ├── .prettierrc.json                     # Prettier 코드 형식 설정
 │   ├── .openai/
 │   │   └── hosting.json                     # 기존 배포 설정
 │   ├── AGENTS.md                            # 프론트 개발 규칙
 │   ├── README.md                            # 프론트 설치·실행·상태 안내
 │   ├── index.html                           # Vite HTML 진입점
 │   ├── jsconfig.json                        # JS 프로젝트 설정
 │   ├── package.json                         # npm 패키지·실행 명령
 │   ├── package-lock.json                    # npm 의존성 잠금 파일
 │   ├── postcss.config.js                    # PostCSS 설정
 │   ├── vite.config.js                       # Vite 설정
 │   ├── Dockerfile                           # 화면 빌드 → nginx 이미지 (선택 · DOCKER.md)
 │   ├── .dockerignore                        # 도커 빌드에서 뺄 파일 (node_modules · .env 등)
 │   ├── docker/
 │   │   └── nginx.conf                       # nginx 화면 서버 · /api · /ws 프록시 설정
 │   ├── public/
 │   │   └── favicon.svg                      # 파비콘
 │   ├── docs/                                # 기존 구현·검증·추출 관련 기록
 │   │   ├── history.md                       # 작업 이력 (최신이 맨 위)
 │   │   ├── API_INTEGRATION.md               # API 연동 참고
 │   │   ├── EXPORT_VERIFICATION.md           # 원본 추출 검증
 │   │   ├── FEEDBACK_REPORT.md               # 수정 사항 및 보류 항목
 │   │   ├── PROJECT_STRUCTURE.md             # 기존 프로젝트 구조 설명
 │   │   ├── SOURCE_MAP.md                    # 원본 소스 구성 안내
 │   │   ├── VERIFICATION.md                  # 검증 기록
 │   │   ├── export-provenance.json           # 추출 출처 메타데이터
 │   │   ├── source-provenance.json           # 원본 출처 메타데이터
 │   │   └── insurance-input.jpg              # 보험료 입력 관련 참고 이미지
 │   ├── src/
 │   │   ├── main.jsx                         # React 진입점
 │   │   ├── App.jsx                          # 앱 최상위 컴포넌트·상태 연결
 │   │   ├── api/                             # Spring Boot API 호출 · 화면용 데이터 변환 (12/08 기능별 폴더 · TT-245)
 │   │   │   ├── common/                      # 공통 요청 · 응답 처리
 │   │   │   │   ├── api-client.js            # JWT 포함 공통 HTTP 요청 처리
 │   │   │   │   ├── http.js                  # 공통 응답 봉투 {success, data, meta, error} 처리 · 오류를 ApiError로
 │   │   │   │   └── http.test.js             # http.js 단위 테스트
 │   │   │   ├── member/                      # 로그인 · 회원정보 · 자격 정보
 │   │   │   │   ├── account-service.js       # 로그인 · 로그아웃 · 현재 로그인 회원
 │   │   │   │   ├── member-api.js            # 회원가입 · 로그인 · 아이디 찾기 · 비밀번호 재설정 · 회원정보 수정 · 탈퇴
 │   │   │   │   ├── qualification-service.js # 자격 정보(군 복무 · 입사일 · 회사 규모 · 무주택 세대주) 저장 · 조회
 │   │   │   │   └── *.test.js                # member-api · qualification-service 단위 테스트
 │   │   │   ├── tax/                         # 정보 입력 · 세액 계산 · 혜택 진단
 │   │   │   │   ├── services.js              # 입력 기본값 · 입력 검사 · 화면 표기
 │   │   │   │   ├── income-service.js        # 소득 · 공제 정보 저장 · 조회 API 호출
 │   │   │   │   ├── calculation-service.js   # 예상 세액 계산 · 저장된 계산 결과 조회 API 호출
 │   │   │   │   ├── calculation-contract.js  # 계산 응답 계약 관련 로직
 │   │   │   │   ├── erd-contract.js          # ERD 관련 데이터 계약
 │   │   │   │   └── benefit-service.js       # 청년 혜택 자격 진단 API 호출 · 준비 서류 안내
 │   │   │   ├── expense/                     # 카드 · 현금영수증 업로드 · 지출 집계
 │   │   │   │   ├── expense-service.js       # 지출·업로드 관련 서비스
 │   │   │   │   └── card-upload-service.js   # 카드 업로드 · 거래 내역 서버 API 호출 (업로드 · 이력 · 거래 목록 · 삭제)
 │   │   │   ├── simulation/                  # 조건 변경 시뮬레이션
 │   │   │   │   └── prediction-service.js    # 조건 변경 시뮬레이션 · 카드 합계 조회 API 호출
 │   │   │   ├── statistics/                  # 그룹 비교 통계
 │   │   │   │   └── statistics-service.js    # 그룹 비교 통계 API 호출
 │   │   │   ├── support/                     # 고객센터 · FAQ · 절세 가이드 · 상담 채팅
 │   │   │   │   ├── inquiry-service.js       # 고객센터 문의 작성 · 내 문의 목록 · 상세
 │   │   │   │   ├── faq-service.js           # FAQ 목록·상세·질문 분류 API 호출
 │   │   │   │   ├── guide-service.js         # 맞춤 절세 가이드 생성·조회 API 호출
 │   │   │   │   ├── consult-service.js       # 상담 방 만들기 · 지난 메시지 · 관리자 방 목록 API 호출
 │   │   │   │   └── consult-socket.js        # 상담 채팅 WebSocket(STOMP) 연결 · 구독 · 보내기
 │   │   │   ├── notification/                # 알림
 │   │   │   │   ├── notification-service.js  # 알림 목록 · 모두 읽음 API 호출
 │   │   │   │   └── notification-stream.js   # 실시간 알림(SSE) 연결 · 끊기면 다시 연결
 │   │   │   └── admin/                       # 관리자
 │   │   │       ├── admin-member-service.js  # 관리자 회원 목록 · 관리자 권한 부여/해제
 │   │   │       ├── admin-prediction-service.js # 관리자 예측 결과 조회
 │   │   │       ├── tax-criteria-service.js  # 관리자 세법 기준값 조회 · 수정 · 구간 추가 · 새 연도 · 변경 이력
 │   │   │       └── access-log-service.js    # 관리자 접근 기록 조회
 │   │   ├── components/
 │   │   │   ├── common/                      # 공통 표현 컴포넌트
 │   │   │   │   ├── ComingSoon.jsx           # 서버 API 전 화면의 「준비 중」 안내
 │   │   │   │   ├── DeductionDetails.jsx     # 공제·감면 상세 표시
 │   │   │   │   └── site-primitives.jsx      # 공통 사이트 UI 요소
 │   │   │   ├── expense/
 │   │   │   │   ├── ExpenseUpload.jsx        # 카드·홈택스 CSV/XLSX/XLS 업로드 UI (서버 업로드 · 이력 · 삭제)
 │   │   │   │   └── SimulationSpend.jsx      # 시뮬레이션 가상 추가 사용액 (카드 · 선택 삭제)
 │   │   │   ├── layout/
 │   │   │   │   ├── PublicHeader.jsx         # 비로그인 화면 헤더
 │   │   │   │   ├── Sidebar.jsx              # 사이드바
 │   │   │   │   └── Topbar.jsx               # 상단바
 │   │   │   ├── chatbot/                     # 로그인 후 이용하는 FAQ 챗봇 UI·상태 관리
 │   │   │   │   ├── FaqChatbot.jsx           # FAQ 챗봇 팝업·질문·답변 화면
 │   │   │   │   ├── FaqContext.jsx           # 질문 제출 및 메시지 상태
 │   │   │   │   └── FaqLayout.jsx            # FAQ 챗봇 레이아웃
 │   │   │   ├── guide/                       # 맞춤 절세 가이드 UI
 │   │   │   │   └── TaxGuidePanel.jsx        # 추천 항목별 설명 표시·접기/펼치기·로딩 및 오류 처리
 │   │   │   └── ui/                          # 재사용 UI 컴포넌트 (shadcn/ui · 12/08 용도별 폴더 · TT-246)
 │   │   │       ├── button/                  # button · button-group · toggle · toggle-group
 │   │   │       ├── input/                   # input · input-group · input-otp · textarea · switch · select · checkbox · field · label 등
 │   │   │       ├── message/                 # message · message-scroller · bubble · attachment · marker
 │   │   │       ├── overlay/                 # dialog · alert-dialog · sheet · drawer · popover · tooltip · 메뉴 · command
 │   │   │       ├── navigation/              # navigation-menu · breadcrumb · pagination · tabs · sidebar
 │   │   │       ├── layout/                  # card · separator · scroll-area · accordion · carousel · table 등
 │   │   │       └── feedback/                # alert · badge · progress · skeleton · spinner · sonner · empty · avatar · chart · kbd
 │   │   │       # button.jsx, input.jsx, dialog.jsx, chart.jsx, table.jsx 등
 │   │   ├── pages/                           # 실제 화면 구성
 │   │   │   ├── admin/
 │   │   │   │   ├── AdminPage.jsx            # 관리자 화면 (문의 · 회원 · 기준값 · 예측 결과 · 접근 기록)
 │   │   │   │   ├── AdminTools.jsx           # 관리자 문의 관리 (목록 · 답변)
 │   │   │   │   └── AdminCriteria.module.css # 기준값 관리 화면 스타일
 │   │   │   ├── auth/
 │   │   │   │   ├── AccountForms.jsx         # 회원 관련 입력 폼
 │   │   │   │   └── AuthPage.jsx             # 로그인·가입 등 인증 화면
 │   │   │   ├── dashboard/
 │   │   │   │   ├── Dashboard.jsx            # 대시보드 UI
 │   │   │   │   └── DashboardPage.jsx        # 대시보드 페이지
 │   │   │   ├── home/
 │   │   │   │   └── HomePage.jsx             # 시작 화면
 │   │   │   ├── profile/
 │   │   │   │   ├── ProfileDetails.jsx       # 회원정보 조회 · 수정 · 비밀번호 변경 폼
 │   │   │   │   └── ProfilePage.jsx          # 마이페이지
 │   │   │   ├── simulation/
 │   │   │   │   └── SimulationPage.jsx       # 조건 변경 시뮬레이션
 │   │   │   ├── statistics/
 │   │   │   │   ├── GroupStats.jsx           # 그룹 통계 시각화
 │   │   │   │   └── StatisticsPage.jsx       # 그룹 통계 페이지
 │   │   │   ├── support/
 │   │   │   │   ├── ConsultChat.jsx          # 관리자 상담 채팅 (회원 화면 · 관리자 방 목록)
 │   │   │   │   ├── ConsultChat.module.css   # 상담 채팅 스타일
 │   │   │   │   └── SupportPage.jsx          # 고객센터
 │   │   │   └── tax/
 │   │   │       ├── BenefitsPage.jsx         # 청년 혜택 화면
 │   │   │       ├── TaxInfoForm.jsx          # 연말정산 입력 폼
 │   │   │       └── TaxInputPage.jsx         # 연말정산 입력 페이지
 │   │   ├── config/
 │   │   │   └── consent-versions.js          # 동의 버전 설정
 │   │   ├── data/statistics/                 # 그룹 통계 화면용 2024년 스냅샷 (원본 · 갱신 스크립트는 database/)
 │   │   │   ├── group-stat-2024.json
 │   │   │   └── group-stat-metadata.json
 │   │   ├── hooks/
 │   │   │   └── use-mobile.js                # 모바일 화면 대응 훅
 │   │   ├── routes/
 │   │   │   └── paths.js                     # 화면 이름 ↔ 주소 (react-router-dom · /dashboard 등 · 12/08 TT-248)
 │   │   ├── styles/
 │   │   │   ├── globals.css                  # 전역 스타일
 │   │   │   └── chatbot.css                  # 챗봇 FAQ 스타일
 │   │   └── utils/
 │   │       ├── cn.js                        # 클래스명 처리 유틸
 │   │       ├── dashboard-model.js           # 대시보드 모델
 │   │       ├── group-model.js               # 그룹 통계 모델
 │   │       └── tax-year.js                  # 귀속 연도 유틸
 │   └── tests/
 │       ├── feedback-contract.mjs            # 응답 계약 관련 테스트
 │       ├── calculation-service.mjs          # 계산 API 호출 테스트
 │       ├── benefit-service.mjs              # 혜택 진단 API 호출 테스트
 │       ├── prediction-service.mjs           # 시뮬레이션 API 호출 테스트
 │       ├── notification-stream.mjs          # 실시간 알림(SSE) 연결 테스트
 │       ├── consult-chat.mjs                 # 상담 채팅 API · 소켓 테스트
 │       ├── inquiry-service.mjs              # 고객센터 문의 API 호출 테스트
 │       ├── admin-member-service.mjs         # 관리자 회원 관리 API 호출 테스트
 │       ├── admin-prediction-service.mjs     # 관리자 예측 결과 API 호출 테스트
 │       ├── tax-criteria-service.mjs         # 관리자 기준값 API 호출 테스트
 │       ├── access-log-service.mjs           # 관리자 접근 기록 API 호출 테스트
 │       ├── prototype-flows.mjs              # 업로드 집계 · 입력 검사 · 그룹 통계 테스트
 │       └── render-pages.mjs                 # 화면 렌더링 테스트
 │
 ├── backend/                                 # Spring Boot · MyBatis · Oracle 연동
 │   ├── .gitattributes                       # 파일 속성/줄바꿈 설정
 │   ├── .gitignore                           # 백엔드 개별 제외 규칙
 │   ├── AGENTS.md                            # 백엔드 개발 규칙
 │   ├── README.md                            # 실행·DB 환경변수·검증 안내
 │   ├── pom.xml                              # Maven 의존성·빌드 설정
 │   ├── Dockerfile                           # Maven 빌드 → JRE 17 실행 이미지
 │   ├── .dockerignore                        # 도커 빌드에서 뺄 파일 (target · .env 등)
 │   ├── .mvn/
 │   ├── .env.example                         # 환경변수 이름 안내 (.env는 커밋하지 않음)
 │   ├── docs/
 │   │    ├── api-rules.md                    # API 공통 규칙 (주소 모양 · 응답 봉투 · 오류 응답)
 │   │    └── history.md                      # 작업 이력 (최신이 맨 위)
 │   │   
 │   └── src/
 │       ├── main/
 │       │   ├── java/com/hoperefund/
 │       │   │   ├── HopeRefundBackendApplication.java
 │       │   │   │
 │       │   │   ├── common/                    # 공통 설정·응답·예외 처리
 │       │   │   │   ├── config/
 │       │   │   │   │    ├── CorsConfig.java          # 허용 화면 주소 (ALLOWED_ORIGINS)
 │       │   │   │   │    ├── SecurityConfig.java      # 로그인 · 권한 검사 (JWT 필터 · /api/admin/** 는 ADMIN)
 │       │   │   │   │    └── PasswordConfig.java      # 비밀번호 암호화 (BCrypt)
 │       │   │   │   ├── controller/
 │       │   │   │   │    └── HealthController.java
 │       │   │   │   ├── dto/
 │       │   │   │   │    ├── ApiResponse.java  # 공통 응답 봉투 {success, data, meta, error}
 │       │   │   │   │    └── PageMeta.java     # 목록 응답의 페이지 정보
 │       │   │   │   ├── exception/
 │       │   │   │   │    ├── GlobalExceptionHandler.java   # 모든 오류를 공통 봉투의 error로
 │       │   │   │   │    └── *Exception.java               # BadRequest · NotFound · Conflict · NoCriteria · CalcRejected · CalcUnavailable · ChatbotUnavailable
 │       │   │   │   ├── filter/
 │       │   │   │   │    └── AccessLogFilter.java     # 주요 동작 접근 기록(ACCESS_LOG) 남기기
 │       │   │   │   ├── mapper/
 │       │   │   │   │    └── AccessLogMapper.java
 │       │   │   │   └── service/
 │       │   │   │        ├── TokenService.java        # 로그인 토큰(JWT) 발급 · 검사 · 로그아웃 무효 처리
 │       │   │   │        └── AccessLogService.java    # 접근 기록 저장
 │       │   │   │
 │       │   │   ├── member/                    # 회원가입 · 로그인 · 이메일 인증 · 아이디 찾기 · 비밀번호 재설정 · 회원정보 · 탈퇴
 │       │   │   │   ├── controller/            # MemberController · MemberProfileController · EmailVerificationController · PasswordResetController
 │       │   │   │   ├── service/               # MemberService · LoginService · MemberProfileService · MemberWithdrawalService · EmailVerificationService · PasswordResetService
 │       │   │   │   ├── client/                # EmailSender · SmtpEmailSender(메일 발송) · LogEmailSender(로그로 대신)
 │       │   │   │   ├── mapper/                # MemberMapper · PasswordResetMapper
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── admin/                     # 관리자 (/api/admin/** · ROLE=ADMIN)
 │       │   │   │   ├── controller/            # 문의(회원 작성 · 관리자 답변) · 회원 관리 · 기준값 관리 · 예측 결과 · 접근 기록
 │       │   │   │   ├── service/               # AdminInquiryService · AdminMemberService · AdminTaxCriteriaService · AdminPredictionService · AdminAccessLogService
 │       │   │   │   ├── mapper/
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── income/                    # 소득 정보 입력·조회 (GET·PUT /api/incomes/{taxYear})
 │       │   │   │   ├── controller/
 │       │   │   │   ├── service/
 │       │   │   │   ├── mapper/
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── expense/                   # 카드내역 업로드 · 거래내역 조회·삭제
 │       │   │   │   ├── controller/            # CardUploadController (POST /api/card-uploads) · ExpenseController (업로드 이력 · 거래 목록 · 합계 · 삭제)
 │       │   │   │   ├── service/               # CardUploadService · CardUploadSaveService(저장 트랜잭션) · ExpenseService
 │       │   │   │   ├── client/                # CardParseClient (계산 서버 POST /card/parse 호출)
 │       │   │   │   ├── mapper/
 │       │   │   │   ├── exception/
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── prediction/                # 예상 세액 계산 · 청년 혜택 진단 · 시뮬레이션 · 결과 이력
 │       │   │   │   ├── controller/            # Calculation · Benefit · Simulation · Prediction (주소는 backend/docs/api-rules.md 7번)
 │       │   │   │   ├── service/               # CalculationService · BenefitService · PredictionSaveService(결과 저장 트랜잭션)
 │       │   │   │   ├── client/                # CalcClient (계산 서버 호출) · HttpCalcClient · MockCalcClient
 │       │   │   │   ├── mapper/                # PredictionMapper (PREDICTION · 기준값 · 카드 합계 조회)
 │       │   │   │   └── dto/                   # 계산 · 혜택 · 시뮬레이션 · 이력 요청·응답 DTO
 │       │   │   │
 │       │   │   ├── statistics/                # 그룹 비교 통계 (GET /api/group-stats/{taxYear})
 │       │   │   │   ├── controller/
 │       │   │   │   ├── service/
 │       │   │   │   ├── mapper/
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── notification/              # 실시간 알림 (SSE) · 알림 저장 · 목록 · 읽음 · 12월 마감 안내
 │       │   │   │   ├── config/                # NotificationSchedulingConfig (@EnableScheduling)
 │       │   │   │   ├── controller/            # NotificationController (GET /api/notifications/stream · GET /api/notifications · PUT /api/notifications/read)
 │       │   │   │   ├── service/               # NotificationService · DeadlineNotificationScheduler
 │       │   │   │   ├── mapper/                # NotificationMapper (NOTIFICATION)
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   ├── consult/                   # 관리자 상담 채팅 (WebSocket · STOMP)
 │       │   │   │   ├── config/                # WebSocketConfig (/ws · /pub · /sub) · StompAuthChannelInterceptor (토큰 · 방 권한 확인)
 │       │   │   │   ├── controller/            # ConsultController (방 만들기 · 지난 메시지 · 관리자 방 목록) · ConsultMessageController (메시지 받기)
 │       │   │   │   ├── service/               # ConsultService · ConsultNotifier (상담 알림)
 │       │   │   │   ├── mapper/                # ConsultMapper (CONSULT_ROOM · CONSULT_MESSAGE)
 │       │   │   │   └── dto/
 │       │   │   │
 │       │   │   └── chatbot/                   # FAQ 챗봇 및 맞춤 절세 가이드
 │       │   │       ├── controller/            # ChatbotController(FAQ 조회·질문 분류) · GuideController(가이드 생성·조회)
 │       │   │       ├── service/               # ChatbotService · GuideService · GuideServiceImpl(추천 판정·생성·저장·재사용)
 │       │   │       ├── client/                # FaqClient(FAQ FastAPI 호출) · GuideClient(가이드 FastAPI 호출)
 │       │   │       ├── mapper/                # GuideMapper(추천 조건 조회·동시성 제어·저장)
 │       │   │       └── dto/                   # 가이드 추천 입력 및 챗봇 관련 DTO
 │       │   │
 │       │   └── resources/
 │       │       ├── application.yml            # Spring Boot 공통 설정
 │       │       └── mapper/                    # MyBatis SQL (기능별 폴더)
 │       │           ├── member/MemberMapper.xml · PasswordResetMapper.xml
 │       │           ├── admin/AdminInquiryMapper.xml · AdminMemberMapper.xml · AdminTaxCriteriaMapper.xml · AdminPredictionMapper.xml · AdminAccessLogMapper.xml
 │       │           ├── common/AccessLogMapper.xml
 │       │           ├── income/IncomeMapper.xml
 │       │           ├── expense/CardUploadMapper.xml · ExpenseMapper.xml
 │       │           ├── prediction/PredictionMapper.xml
 │       │           ├── notification/NotificationMapper.xml
 │       │           ├── consult/ConsultMapper.xml
 │       │           ├── chatbot/GuideMapper.xml 
 │       │           └── statistics/GroupStatMapper.xml
 │       │
 │       └── test/java/com/hoperefund/
 │           ├── common/
 │           ├── member/
 │           ├── admin/
 │           ├── income/
 │           ├── expense/
 │           ├── prediction/
 │           ├── notification/
 │           ├── consult/
 │           ├── chatbot/                      
 │           └── statistics/
 │
 ├── calc/                                    # Python FastAPI · 세액 계산·혜택·카드 처리 서버
 │   ├── .env.example                         # DB · 내부 토큰 변수 예시
 │   ├── AGENTS.md                            # 계산 서버 개발 규칙
 │   ├── README.md                            # 계산 서버 설치·실행 안내
 │   ├── requirements.txt                     # 서버 의존성
 │   ├── requirements-dev.txt                 # 개발·검증 의존성
 │   ├── pyproject.toml                       # Ruff·pytest 설정
 │   ├── Dockerfile                           # Python 3.11 · uvicorn 8000 실행 이미지
 │   ├── .dockerignore                        # 도커 빌드에서 뺄 파일 (.venv · .env 등)
 │   ├── docs/
 │   │   └── history.md                       # 작업 이력 (최신이 맨 위)
 │   │
 │   ├── app/
 │   │   ├── __init__.py
 │   │   ├── main.py                          # FastAPI 진입점
 │   │   │
 │   │   ├── api/                             # API 엔드포인트
 │   │   │   ├── __init__.py
 │   │   │   ├── benefit.py                   # 청년 혜택 API
 │   │   │   ├── calculate.py                 # 연말정산 계산 API
 │   │   │   ├── card.py                      # 카드·홈택스 파일 해석 + 지출 분류 API (POST /card/parse)
 │   │   │   ├── deps.py                      # API 공통 의존성
 │   │   │   └── health.py                    # 서버 상태 확인 API
 │   │   │
 │   │   ├── card/                            # 카드 파일 처리 · 지출 분류
 │   │   │   ├── __init__.py
 │   │   │   ├── parser.py                    # 카드사·홈택스 파일(csv·xlsx·xls) → 공통 4칸
 │   │   │   ├── normalize.py                 # 가맹점명 정제 (04_분류쿼리.sql과 같은 규칙)
 │   │   │   ├── matcher.py                   # 정제한 이름을 목록과 대조해 분류
 │   │   │   └── merchant_repo.py             # MERCHANT_LIST 읽기 (사용 중인 목록만)
 │   │   │
 │   │   ├── db/                              # Oracle DB 연결
 │   │   │   ├── __init__.py
 │   │   │   └── oracle.py                    # Oracle 연결 처리
 │   │   │
 │   │   ├── repositories/                    # 계산 기준 데이터 조회
 │   │   │   ├── __init__.py
 │   │   │   ├── criteria.py                  # 기준 데이터 조회 인터페이스
 │   │   │   └── oracle_criteria.py           # Oracle 기준 데이터 조회
 │   │   │
 │   │   ├── schemas/                         # API 요청·응답 모델
 │   │   │   ├── __init__.py
 │   │   │   ├── benefit.py                   # 혜택 요청·응답 모델
 │   │   │   ├── calculation.py               # 계산 요청·응답 모델
 │   │   │   ├── card.py                      # 카드 파일 해석 응답 모델
 │   │   │   └── common.py                    # 공통 데이터 모델
 │   │   │
 │   │   └── services/                        # 연말정산 계산 비즈니스 로직
 │   │       ├── __init__.py
 │   │       ├── benefit.py                    # 청년 혜택 판정
 │   │       ├── bracket.py                    # 과세표준·세율 구간 처리
 │   │       ├── card_deduction.py             # 카드 사용액 소득공제 계산
 │   │       ├── errors.py                     # 계산 서버 오류 정의
 │   │       ├── models.py                     # 계산 내부 모델
 │   │       ├── tax_calculator.py             # 연말정산 세액 계산
 │   │       └── tax_rules.py                  # 세액 계산 규칙
 │   │
 │   ├── scripts/                             # 직접 돌리는 검증 도구
 │   │   └── compare_card_classify.py         # 파이썬 분류 vs SQL 분류 비교 (10,453건)
 │   │
 │   └── tests/                               # 계산 서버 테스트
 │       ├── __init__.py
 │       ├── criteria_data.py                  # 테스트용 기준 데이터
 │       ├── test_api.py                       # 계산 API 테스트
 │       ├── test_benefit.py                   # 청년 혜택 테스트
 │       ├── test_bracket.py                   # 세율 구간 테스트
 │       ├── fixtures/                         # 더미 카드·홈택스 파일
 │       ├── test_card_api.py                  # 카드 파일 해석 API 테스트
 │       ├── test_card_deduction.py            # 카드 공제 테스트
 │       ├── test_card_matcher.py              # 지출 분류 테스트
 │       ├── test_card_merchant_repo.py        # 분류 목록 읽기 테스트
 │       ├── test_card_normalize.py            # 가맹점명 정제 테스트
 │       ├── test_card_parser.py               # 카드 파일 해석 테스트
 │       ├── test_health.py                    # Health API 테스트
 │       ├── test_oracle_criteria.py           # Oracle 기준 데이터 조회 테스트
 │       ├── test_tax_calculator.py            # 세액 계산 테스트
 │       └── test_tax_rules.py                 # 세액 계산 규칙 테스트
 │
 ├── database/                                # Oracle DB 작업 파일 (실행 순서 · 계정 권한은 database/README.md)
 │   ├── README.md
 │   ├── docs/
 │   │   └── history.md                       # 작업 이력 (최신이 맨 위)
 │   ├── 계정_1_생성.sql                       # 주인 계정 · 계산 서버 계정 만들기 (DB 관리자)
 │   ├── 00_초기화.sql
 │   ├── 01_schema.sql                        # 테이블 22개 · 제약조건 · 시퀀스 · 인덱스
 │   ├── 02_기준데이터.sql                     # 공제 · 세율 · 혜택 조건 등 기준값
 │   ├── 04_분류함수.sql                       # 가맹점명 정제 함수 FN_NORMALIZE_NAME
 │   ├── statistics/                          # 그룹 통계 원본(국세청 xlsx) · 정제(csv) · 파일 목록(stat-file.json)
 │   ├── scripts/
 │   │   └── refresh-group-stat.mjs           # 원본 xlsx → 정제 csv · 화면 스냅샷 다시 만들기
 │   └── 계정_2_계산서버_권한.sql               # 계산 서버 계정 읽기 권한 (DB 관리자)
 │   # 03_데이터적재.sql · cp949/ 복사본은 크기 때문에 팀 노션 「DB 작업 파일 — Oracle 적재용 (v4.6)」 페이지의 DB_v4.6.zip에만 있음
 │
 ├── chatbot/                                 # Python FastAPI · Ollama 기반 FAQ 분류 및 맞춤 절세 가이드 생성 서버
 │   ├── .env.example                         # 내부 토큰·Ollama 환경변수 예시 (실제 .env 커밋 금지)
 │   ├── AGENTS.md                            # 챗봇 개발 규칙
 │   ├── README.md                            # 챗봇 설치·실행·API 안내
 │   ├── requirements.txt                     # 실행 의존성
 │   ├── requirements-dev.txt                 # 테스트·개발 의존성
 │   ├── pyproject.toml                       # Ruff·pytest 설정
 │   ├── Dockerfile                           # Python 3.11 · uvicorn 8001 실행 이미지
 │   ├── .dockerignore                        # 도커 빌드에서 뺄 파일 (.venv · .env 등)
 │   ├── app/
 │   │   ├── __init__.py
 │   │   ├── main.py                          # FastAPI 진입점·환경변수 로딩
 │   │   ├── api/
 │   │   │   ├── __init__.py
 │   │   │   ├── deps.py                      # X-Chatbot-Token 내부 인증
 │   │   │   ├── faq.py                       # FAQ HTTP 요청·응답 처리
 │   │   │   ├── guide.py                     # 절세 가이드 HTTP 요청·응답 처리
 │   │   │   └── health.py                    # GET /health (인증 제외)
 │   │   ├── repositories/
 │   │   │   ├── __init__.py
 │   │   │   ├── guide_repository.py          # tax_guides.json 조회
 │   │   │   └── faq_repository.py            # tax_terms.json 조회      
 │   │   ├── data/
 │   │   │   ├── tax_guides.json              # 검증된 Gemma 가이드 생성 자료
 │   │   │   └── tax_terms.json               # 검증된 FAQ 답변 원본
 │   │   └── services/
 │   │       ├── privacy_filter.py            # 자유 질문 개인정보 검사
 │   │       ├── faq_service.py               # FAQ 조회·자유 질문 처리 업무 흐름
 │   │       ├── guide_service.py             # Ollama Gemma 3 가이드 생성
 │   │       └── classifier.py                # Ollama Gemma 3 FAQ ID 분류
 │   └── tests/
 │       ├── test_health.py                   # 상태 확인 테스트
 │       └── test_faq.py                      # FAQ 조회 테스트 (내부 인증 반영 점검 필요)
──────────────────────────────────────────────────────────────────
```
## 🖥 실행 방법

각 프로젝트의 자세한 설치 및 실행 방법은 해당 폴더의 `README.md`를 참고합니다.

- Frontend: `frontend/README.md`
- Backend: `backend/README.md`
- Calculation Server: `calc/README.md`
- Chatbot Server: `chatbot/README.md`

### 시연(로컬 배포) — 도커

- Docker Desktop · Ollama 실행 → 각 폴더에 `.env` 넣기 → `시연서버_켜기.bat` 더블클릭 → `http://localhost:3000` (다른 PC는 `http://<이 PC IP>:3000`)
- 끄기: 화면 창 `Ctrl + C` → `시연서버_끄기.bat` · 자세한 내용과 직접 실행 순서는 `DOCKER.md`
