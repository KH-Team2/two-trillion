import { getDefaultTaxYear, getTaxYear } from '../utils/tax-year.js';
// 입력 기본값 · 입력 검사 · 화면 표기 · 브라우저 입력 저장(userService)입니다.
// [수정 11/23] 체험용 코드 삭제 · 이유: 체험판 기능 삭제 결정
//   sampleTransactions(예시 거래) · taxService(체험용 계산) · merchantService · parseCSV(예시 상호명 대조)
//   · aiService(미리 써 둔 AI 답변) · annualRent(체험용 계산에서만 씀)
export const initial = {
  taxYear: getDefaultTaxYear(),
  nationalPension: 0,
  healthEmploymentInsurance: 0,
  housingSaving: 0,
  pensionSaving: 0,
  irp: 0,
  name: '사용자',
  birth: '1999-05-20',
  gender: '여성',
  email: 'hope@example.com',
  salary: 36000000,
  paid: 1523000,
  credit: 0,
  debit: 0,
  cash: 0,
  family: 0,
  children: 0,
  militaryMonths: 0,
  companySize: '확인 필요',
  headOfHousehold: '확인 필요',
  rentPeriod: 'monthly',
  rent: 0,
  housing: '무주택',
  sme: '확인 필요',
  // [수정 12/08 우진] 입사일 기본값 '2023-03-01' → 빈 값
  // 이유: 입사일을 넣은 적 없는 회원도 계산하면 이 값이 회원정보(HIRE_DATE)에 저장돼
  //   청년 혜택 자격진단에 「입사일 2023-03-01」로 나오고 판정에 쓰였음 (서버에 입사일이 있으면 화면은 그 값으로 채워짐)
  employed: '',
  consent: false,
};
export function normalizeTaxData(d) {
  return {
    ...d,
    taxYear: getTaxYear(d),
    nationalPension: d.nationalPension ?? 0,
    healthEmploymentInsurance: d.healthEmploymentInsurance ?? 0,
    // 과거 통합 보험료를 임의로 배분하지 않습니다. 원본 값은 보존하고 재입력 안내만 합니다.
    legacyInsuranceNeedsReview:
      d.legacyInsuranceNeedsReview || (d.socialInsurance > 0 && d.nationalPension == null),
    housingSaving: d.housingSaving ?? 0,
    pensionSaving: d.pensionSaving ?? 0,
    irp: d.irp ?? 0,
    children: d.children ?? 0,
    militaryMonths: d.militaryMonths ?? 0,
    companySize: d.companySize ?? '확인 필요',
    headOfHousehold: d.headOfHousehold ?? '확인 필요',
    rent: d.rentPeriod === 'monthly' ? d.rent : 0,
    legacyAnnualRent: d.legacyAnnualRent ?? (d.rentPeriod !== 'monthly' ? d.rent : null),
    legacyRentNeedsReview: d.legacyRentNeedsReview || (d.rentPeriod !== 'monthly' && d.rent > 0),
    rentPeriod: 'monthly',
  };
}
// [추가 12/03 고은] 금액 상한 (back IncomeRequestDTO의 @Max와 같은 값 · 같은 문구)
// 이유: 상한을 서버만 검사해서 6단계 저장까지 가서야 알 수 있었고, 아주 큰 수는 「요청 데이터 형식」 안내가 떴음 (INC-18 · INC-19)
// [화면 칸 이름, 최댓값, 안내 문구] · 1_000_000_000 = 10억 (숫자 사이 _는 읽기 쉽게 넣는 구분선)
const AMOUNT_LIMITS = [
  ['salary', 1_000_000_000, '총급여가 너무 커요'],
  ['paid', 1_000_000_000, '기납부세액이 너무 커요'],
  ['nationalPension', 1_000_000_000, '금액이 너무 커요'],
  ['healthEmploymentInsurance', 1_000_000_000, '금액이 너무 커요'],
  ['rent', 100_000_000, '금액이 너무 커요'],
  ['housingSaving', 100_000_000, '금액이 너무 커요'],
  ['pensionSaving', 100_000_000, '금액이 너무 커요'],
  ['irp', 100_000_000, '금액이 너무 커요'],
];
/** 상한을 넘은 첫 번째 칸의 안내 문구 (없으면 빈 글자) */
// keys: 검사할 칸 이름 목록 (안 주면 모든 칸)
export function amountLimitError(d, keys) {
  // find: 조건에 맞는 첫 번째 줄을 찾음 · ?.[2]: 찾았으면 3번째 값(문구), 못 찾았으면 undefined
  // (!keys || keys.includes(key)): 목록이 없거나, 목록에 있는 칸일 때만
  return (
    AMOUNT_LIMITS.find(([key, max]) => (!keys || keys.includes(key)) && d[key] > max)?.[2] || ''
  );
}

// ───────── [추가 12/03 고은] 새로고침해도 남는 「입력 중 임시 보관」 ─────────
// sessionStorage: 브라우저 탭 하나가 열려 있는 동안 값을 보관하는 곳 (새로고침 O · 탭을 닫으면 사라짐)
// name: 'form'(입력 화면 값 · 단계) · 'sim'(시뮬레이션 출발값) · owner: 회원 구분 (다른 계정 값이 섞이지 않게)
const draftKey = (name, owner) => `hope-draft-${owner}-${name}`;
export const draftStore = {
  load(name, owner) {
    try {
      // JSON.parse: 저장해 둔 글자를 다시 객체로 바꿈
      return JSON.parse(sessionStorage.getItem(draftKey(name, owner)));
    } catch {
      return null; // 저장소를 못 쓰거나 깨진 값
    }
  },
  /** 저장에 성공하면 true (용량 초과 등으로 실패하면 false) */
  save(name, owner, value) {
    try {
      sessionStorage.setItem(draftKey(name, owner), JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  },
  clear(owner) {
    try {
      ['form', 'sim'].forEach((name) => sessionStorage.removeItem(draftKey(name, owner)));
    } catch {
      // 저장소를 못 쓰는 브라우저 → 지울 것도 없음
    }
  },
};
/** JSON으로 저장하면 NaN(빈 금액 칸)이 null로 바뀜 → 다시 NaN으로 (null이면 화면의 toLocaleString에서 오류) */
export function reviveAmounts(d) {
  const out = { ...d };
  AMOUNT_LIMITS.forEach(([key]) => {
    if (out[key] === null) out[key] = NaN;
  });
  return out;
}

export function validateTaxData(d) {
  if (!Number.isInteger(d.taxYear) || d.taxYear < 1900 || d.taxYear > 9999)
    return '귀속 연도를 확인해주세요.';
  if (!['확인 필요', '예', '아니요'].includes(d.headOfHousehold))
    return '무주택 세대주 여부를 확인해주세요.';
  if (!['확인 필요', '예', '아니요', '해당', '미해당'].includes(d.sme))
    return '감면 신청 여부를 확인해주세요.';
  if (
    !Number.isInteger(d.family) ||
    d.family < 0 ||
    d.family > 20 ||
    !Number.isInteger(d.children ?? 0) ||
    (d.children ?? 0) < 0 ||
    (d.children ?? 0) > d.family
  )
    return '20세 이하 자녀 수는 추가 부양가족 수(본인 제외) 이하여야 합니다.';
  // [수정 12/01 고은] 최대 120 → 999 · 이유: DB(MILITARY_MONTHS NUMBER(3)) · 서버 검사(@Max 999) ·
  //   마이페이지(member-api.js)와 같게 맞춤 (계산에서 인정하는 최대 72개월은 계산 서버가 따로 처리)
  if (
    !Number.isInteger(d.militaryMonths ?? 0) ||
    (d.militaryMonths ?? 0) < 0 ||
    (d.militaryMonths ?? 0) > 999
  )
    return '군 복무 개월 수는 0~999 사이의 정수로 입력해주세요.';
  if (
    [
      d.salary,
      d.paid,
      d.credit,
      d.debit,
      d.cash,
      d.rent,
      d.nationalPension ?? 0,
      d.healthEmploymentInsurance ?? 0,
      d.housingSaving ?? 0,
      d.pensionSaving ?? 0,
      d.irp ?? 0,
      ...(d.simulationSpend || []).map((r) => r.amount),
    ].some((v) => !Number.isFinite(v) || v < 0)
  )
    return '금액은 0 이상으로 입력해주세요.';
  // [추가 12/03 고은] 상한 검사 → 해당 단계의 「다음 단계」에서 바로 막힘 (INC-18 · INC-19)
  const limitError = amountLimitError(d);
  if (limitError) return limitError;
  if (!['중소기업', '중견기업', '대기업', '확인 필요'].includes(d.companySize ?? '확인 필요'))
    return '회사 규모를 선택해주세요.';
  return '';
}
export function settlementLabel(refund) {
  return refund > 0 ? '예상 환급액' : refund < 0 ? '예상 추가 납부액' : '환급 및 추가 납부 예상액';
}
// 환급(돌려받음) · 추가 납부(더 냄)를 색으로도 구분하는 CSS 클래스 (글자 표기와 함께 씀 · 색만으로 구분하지 않음)
export function settlementTone(refund) {
  return refund > 0 ? 'amount-refund' : refund < 0 ? 'amount-pay' : 'amount-zero';
}
// 표 한 칸처럼 좁은 곳에 쓰는 표기: 「환급 446,240원」 · 「추가 납부 12,000원」 · 「0원」
export function settlementText(refund) {
  const amount = `${Math.abs(refund).toLocaleString('ko-KR')}원`;
  return refund > 0 ? `환급 ${amount}` : refund < 0 ? `추가 납부 ${amount}` : amount;
}
export const categories = ['일반', '대중교통', '전통시장', '문화체육', '공제 대상 아님'];
export const categoryCodes = {
  일반: 'GENERAL',
  대중교통: 'TRANSIT',
  전통시장: 'MARKET',
  문화체육: 'CULTURE',
  '공제 제외': 'EXCLUDED',
  '공제 대상 아님': 'EXCLUDED',
};
const scopedKey = (key) =>
  key.startsWith('admin-')
    ? 'hope-' + key
    : 'hope-user-' +
      (typeof window !== 'undefined'
        ? sessionStorage.getItem('hope-session-v1') || 'guest'
        : 'guest') +
      '-' +
      key;
export const userService = {
  load: (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(scopedKey(key)) || 'null') ?? fallback;
    } catch {
      return fallback;
    }
  },
  save: (key, value) => localStorage.setItem(scopedKey(key), JSON.stringify(value)),
};
