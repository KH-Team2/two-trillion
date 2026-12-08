// [추가 12/01 고은] 자격 정보(군 복무 · 입사일 · 회사 규모 · 무주택 세대주)를 정보 입력 화면과 마이페이지가 같이 쓰게 하는 파일
// 왜 필요한가:
//   - 세액 계산(F-03-01) · 혜택 진단(F-03-02)은 서버의 회원정보(MEMBER)에 저장된 자격 정보를 읽어요
//   - 그런데 정보 입력 화면에서 고친 자격 정보는 서버에 저장되지 않아서, 화면 값과 계산 값이 달랐어요
//   → 정보 입력 화면을 열 때 서버 값으로 채우고(qualificationToInput),
//     계산할 때 서버에 저장해요(saveQualification) · 마이페이지와 같은 API(PUT /api/members/me)
// 화면과 서버는 값 모양이 달라서 여기서 바꿔요
//   - 회사 규모: 화면 「중소기업 · 중견기업 · 대기업 · 확인 필요」 ↔ 서버 SME · MID · LARGE · null
//   - 무주택 세대주: 화면 두 칸(주택 보유 상태 · 세대주 여부) ↔ 서버 Y/N 한 칸 (prediction-service 함수 그대로 씀)
//   - 입사일: 화면 칸 이름 employed ↔ 서버 hireDate
import { apiRequest } from '../common/api-client.js';
import { COMPANY_SIZE_OPTIONS, toProfileRequest } from './member-api.js';
import { homelessHeadToInput, homelessHeadYn } from '../simulation/prediction-service.js';

// [['SME', '중소기업'], ...] → { SME: '중소기업', ... } (서버 → 화면)
const COMPANY_LABEL = Object.fromEntries(COMPANY_SIZE_OPTIONS);
// 반대 방향 { 중소기업: 'SME', ... } (화면 → 서버) · map: 배열의 칸마다 [이름, 코드]로 뒤집음
const COMPANY_CODE = Object.fromEntries(COMPANY_SIZE_OPTIONS.map(([code, label]) => [label, code]));

/**
 * 서버 회원정보 → 정보 입력 화면 칸 값
 * - 서버에 값이 있는 칸만 바꿔요 (입사일이 비어 있으면 화면 값 그대로 · 필수 칸이라 빈칸으로 만들지 않음)
 * - 회사 규모가 비어 있으면 「확인 필요」
 */
export function qualificationToInput(profile) {
  if (!profile) return {};
  const input = {
    companySize: COMPANY_LABEL[profile.companySize] || '확인 필요',
    ...homelessHeadToInput(profile.homelessHeadYn),
  };
  // Number.isInteger: 정수인지 확인 (null · undefined면 false → 화면 값 그대로)
  if (Number.isInteger(profile.militaryMonths)) input.militaryMonths = profile.militaryMonths;
  if (profile.hireDate) input.employed = profile.hireDate;
  return input;
}

/**
 * 정보 입력 화면 값 + 서버 회원정보 → 회원정보 저장 요청 값 (마이페이지 폼과 같은 모양)
 * 서버 저장(PUT)은 5칸을 한꺼번에 덮어써서, 화면에서 정하지 않은 칸은 서버 값을 그대로 넣어요
 * - 성별: 정보 입력 화면에서는 읽기 전용 → 항상 서버 값
 * - 입사일: 비어 있으면 서버 값
 * - 회사 규모: 「확인 필요」면 서버 값
 * - 무주택 세대주: 두 칸이 정해지지 않았으면(「확인 필요」) 서버 값
 */
export function qualificationRequest(d, profile) {
  let homeless = profile.homelessHeadYn;
  try {
    homeless = homelessHeadYn(d); // 정해지지 않았으면 오류를 던짐 → 서버 값 유지
  } catch {
    // 서버 값 그대로
  }
  return {
    gender: profile.gender,
    militaryMonths: Number.isInteger(d.militaryMonths)
      ? d.militaryMonths
      : (profile.militaryMonths ?? 0),
    hireDate: d.employed || profile.hireDate || '',
    companySize: COMPANY_CODE[d.companySize] || profile.companySize || '',
    homelessHeadYn: homeless,
  };
}

/**
 * 정보 입력 화면의 자격 정보를 서버 회원정보에 저장 (계산 직전에 불러요)
 * 지금 서버 값을 먼저 읽어 와서(GET) 합친 뒤 저장(PUT) → 화면에 없는 칸(성별 등)이 지워지지 않아요
 * 실패하면 서버 문구 그대로 오류를 던져요 (예: 「성별을 선택해 주세요」 → 마이페이지에서 성별 입력)
 * options: 소득 저장(saveIncome)과 같은 요청 옵션 (테스트에서 가짜 fetch · 토큰을 넣을 때 씀)
 */
export async function saveQualification(d, options = {}) {
  const offlineMessage = '지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.';
  const profile = await apiRequest('/api/members/me', { ...options, offlineMessage });
  return apiRequest('/api/members/me', {
    ...options,
    method: 'PUT',
    // toProfileRequest: 마이페이지 저장과 같은 모양으로 (빈 입사일 · 회사 규모는 null)
    body: toProfileRequest(qualificationRequest(d, profile)),
    offlineMessage,
  });
}
