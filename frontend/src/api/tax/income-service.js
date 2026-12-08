// 소득 저장 · 조회 API 연결 (S-02 → INCOME) · GET · PUT /api/incomes/{taxYear}
// PUT은 보낸 값으로 한 해 소득 전체를 덮어써요 → 항상 모든 칸을 보내요.
import { apiError, apiRequest, checkTaxYear } from '../common/api-client.js';
import { getTaxYear } from '../../utils/tax-year.js';

// 선택 입력(보험료 · 저축 등)은 비어 있으면 0원 (back 기본값과 같음)
const won = (value) => (Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0);
const count = (value) => (Number.isInteger(value) ? Math.max(0, value) : 0);
// 필수 입력(총급여 · 기납부세액)은 비어 있거나 음수면 0으로 바꾸지 않고 막아요
const requiredWon = (value, message) => {
  if (!Number.isFinite(value) || value < 0) throw apiError('VALIDATION', message);
  return Math.round(value);
};
const SME_YN = { 예: 'Y', 해당: 'Y', 아니요: 'N', 미해당: 'N' };

/**
 * 화면 입력값 → back IncomeRequestDTO 이름.
 * - 월세는 월 납부액(rent)을 그대로 보내요.
 * - 연금저축과 IRP는 따로 보내요 (back에 칸이 따로 있음).
 * - 중소기업 감면 신청 여부는 Y/N만 저장돼요. '확인 필요'를 N으로 바꾸지 않고 선택하라고 안내해요.
 */
export function incomeRequest(d) {
  const smeReductionYn = SME_YN[d.sme];
  if (!smeReductionYn) {
    throw apiError('VALIDATION', '중소기업 취업자 감면 신청 여부(예/아니요)를 선택해주세요.');
  }
  return {
    totalSalary: requiredWon(d.salary, '총급여를 확인해주세요.'),
    withheldTax: requiredWon(d.paid, '기납부세액을 확인해주세요.'),
    nationalPension: won(d.nationalPension),
    healthInsurance: won(d.healthEmploymentInsurance),
    dependents: count(d.family),
    children: count(d.children),
    monthlyRent: won(d.rent),
    housingSaving: won(d.housingSaving),
    pensionSaving: won(d.pensionSaving),
    irpSaving: won(d.irp),
    smeReductionYn,
  };
}

/**
 * 서버에 저장된 소득(IncomeResponseDTO) → 화면 입력값 이름 (incomeRequest의 반대).
 * 시뮬레이션을 서버에 저장된 값에서 시작하게 할 때 써요 (브라우저 입력값과 다를 수 있음).
 * 서버 값이 숫자가 아니면 그 칸은 넣지 않아요 (화면 값 유지).
 */
export function incomeToInput(saved) {
  const out = {};
  const put = (key, value) => {
    if (Number.isFinite(value)) out[key] = value;
  };
  put('salary', saved?.totalSalary);
  put('paid', saved?.withheldTax);
  put('nationalPension', saved?.nationalPension);
  put('healthEmploymentInsurance', saved?.healthInsurance);
  put('family', saved?.dependents);
  put('children', saved?.children);
  put('rent', saved?.monthlyRent);
  put('housingSaving', saved?.housingSaving);
  put('pensionSaving', saved?.pensionSaving);
  put('irp', saved?.irpSaving);
  const sme = { Y: '예', N: '아니요' }[saved?.smeReductionYn];
  if (sme) out.sme = sme;
  return out;
}

/**
 * [추가 12/03 우진] 저장된 소득과 마지막 계산 결과의 입력값 비교 → 다른 항목 이름 목록 (같으면 빈 배열)
 * 이유: 2단계에서 소득을 저장(PR #99)한 뒤 계산하지 않으면, 시뮬레이션 출발값(저장된 소득)과
 *   기준 결과(예전 소득으로 계산)가 달라 「변경한 조건 없음」인데도 환급액이 달라 보였음
 * 비교: 총급여 · 기납부세액(결과 본문) · 국민연금 · 건강·고용보험(항목별 내역의 대상 금액)
 * 결과에 그 값이 없으면(예전 결과 등) 그 항목은 비교하지 않아요.
 */
export function incomeDiffFromResult(saved, result) {
  const detailBase = (code) => result?.details?.find((d) => d.typeCode === code)?.baseAmount;
  const pairs = [
    ['총급여', saved?.totalSalary, result?.totalSalary],
    ['기납부세액', saved?.withheldTax, result?.withheldTax],
    ['국민연금', saved?.nationalPension, detailBase('NATIONAL_PENSION')],
    ['건강·고용보험', saved?.healthInsurance, detailBase('HEALTH_INSURANCE')],
  ];
  return pairs
    .filter(([, a, b]) => Number.isFinite(a) && Number.isFinite(b) && a !== b)
    .map(([label]) => label);
}

/** 소득 저장 (PUT) */
export function saveIncome(d, options = {}) {
  const taxYear = getTaxYear(d);
  checkTaxYear(taxYear);
  return apiRequest(`/api/incomes/${taxYear}`, {
    ...options,
    method: 'PUT',
    body: incomeRequest(d),
    offlineMessage: '지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
  });
}

/** 소득 조회 (GET) · 저장된 소득이 없으면 code 'NOT_FOUND' 오류 */
export function fetchIncome(taxYear, options = {}) {
  checkTaxYear(taxYear);
  return apiRequest(`/api/incomes/${taxYear}`, {
    ...options,
    offlineMessage: '지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
  });
}

/**
 * [추가 12/03 고은] 2단계(소득 정보)를 벗어날 때 소득 4칸만 서버에 저장
 * 이유: 마지막 「계산하기」를 눌러야만 저장돼서, 그 전에 입력한 값은 다른 브라우저에서 안 보였음
 * PUT은 한 해 소득 전체를 덮어쓰므로, 서버에 저장된 값을 먼저 읽고(GET) 4칸만 바꿔서 보내요.
 * - 저장된 소득이 있으면: 나머지 칸(가족 · 월세 · 연금 · 감면 등)은 서버 값 그대로
 * - 처음 저장이면: 나머지 칸은 화면 값 · 감면을 아직 안 골랐으면 「아니요(N)」 (DB 칸이 Y/N만 가능)
 */
export async function saveIncomeStep(d, options = {}) {
  let saved = null;
  try {
    saved = await fetchIncome(getTaxYear(d), options);
  } catch (error) {
    // NOT_FOUND(아직 저장한 소득 없음)만 정상 · 다른 오류는 그대로 알림
    if (error.code !== 'NOT_FOUND') throw error;
  }
  const base = saved ? incomeToInput(saved) : { ...d, sme: SME_YN[d.sme] ? d.sme : '아니요' };
  return saveIncome(
    {
      ...base,
      taxYear: d.taxYear,
      salary: d.salary,
      paid: d.paid,
      nationalPension: d.nationalPension,
      healthEmploymentInsurance: d.healthEmploymentInsurance,
    },
    options,
  );
}
