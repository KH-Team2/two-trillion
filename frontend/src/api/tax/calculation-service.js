// 세액 계산 API 연결 (F-03-01) · POST /api/calculations/{taxYear}
// back이 저장된 소득 · 카드 내역으로 계산 서버를 불러 계산하고 결과를 저장해요. 요청 본문은 없어요.
import { apiRequest, checkTaxYear } from '../common/api-client.js';
import { parseCalculationResult } from './calculation-contract.js';
import { saveIncome } from './income-service.js';
import { saveQualification } from '../member/qualification-service.js'; // [추가 12/01 고은]
import { getTaxYear } from '../../utils/tax-year.js';

/** 계산 요청 → 응답 모양 검사 (빠진 값을 임의로 채우지 않아요) */
export async function requestCalculation(taxYear, options = {}) {
  checkTaxYear(taxYear);
  const body = await apiRequest(`/api/calculations/${taxYear}`, {
    ...options,
    method: 'POST',
    offlineMessage: '지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
  });
  return parseCalculationResult(body);
}

/** 입력값 저장(PUT) 후 계산(POST). 저장이 실패하면 계산하지 않아요. */
export async function saveAndCalculate(d, options = {}) {
  await saveIncome(d, options);
  // [추가 12/01 고은] 자격 정보(군 복무 · 입사일 · 회사 규모 · 무주택 세대주)도 회원정보에 저장
  // 이유: 계산 서버는 회원정보(MEMBER)의 자격 정보로 계산해요 → 저장하지 않으면 화면에 입력한 값이 계산에 안 쓰였음
  //   마이페이지에서 저장한 값과 같은 곳에 저장되므로, 어느 화면에서 바꾸든 최신 값이 같아요
  await saveQualification(d, options);
  return requestCalculation(getTaxYear(d), options);
}

/** 저장된 계산 결과 조회 (가장 최근 1건) · 계산한 적이 없으면 code 'NOT_FOUND' 오류 */
export async function fetchLatestCalculation(taxYear, options = {}) {
  checkTaxYear(taxYear);
  const body = await apiRequest(`/api/calculations/${taxYear}`, {
    ...options,
    offlineMessage: '지금 연결이 원활하지 않아요. 잠시 후 다시 시도해 주세요.',
  });
  return parseCalculationResult(body);
}
