// 일반 입력과 시뮬레이션이 함께 사용하는 6단계 폼입니다. 입력은 임시 상태에 두고 완료 시 상위로 전달합니다.
// [수정 11/20 고은] useRef 추가 (아래 formRef에서 씀)
import React, { useState, useEffect, useRef } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  Check,
  Info,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
// [수정 12/03 고은] amountLimitError(금액 상한) · draftStore(임시 보관) · reviveAmounts 추가
// [수정 12/08 · 이우진 · TT-243] validateTaxData · uploadBlocker 대신 틀린 칸 이름도 돌려주는 taxDataProblem · uploadProblem
//   + amountLimitProblem(상한) · submitProblem(계산 버튼 검사) · FIELD_STEP(칸 → 단계)
import {
  normalizeTaxData,
  taxDataProblem,
  amountLimitError,
  amountLimitProblem,
  submitProblem,
  FIELD_STEP,
  draftStore,
  reviveAmounts,
} from '@/api/tax/services.js';
import { uploadTotals, uploadProblem } from '@/api/expense/expense-service.js';
import { SCENARIO_NAME_MAX } from '@/api/simulation/prediction-service.js';
import { ExpenseUpload } from '@/components/expense/ExpenseUpload.jsx';
// [추가 11/27 고은] 내 회원정보 조회(GET /api/members/me)와 성별 코드표 (TT-131)
import { memberApi, GENDER_CODE } from '@/api/member/member-api.js';
// [추가 12/01 고은] 서버 회원정보의 자격 정보 → 화면 칸 값 (회사 규모 · 무주택 세대주 모양 바꾸기 포함)
import { qualificationToInput } from '@/api/member/qualification-service.js';
// [추가 12/02 고은] 서버에 저장된 소득 조회(GET /api/incomes/{연도}) · 서버 값 → 화면 칸 값 (INC-08)
// [수정 12/03 고은] saveIncomeStep 추가 (2단계를 벗어날 때 서버 저장)
import { fetchIncome, incomeToInput, saveIncomeStep } from '@/api/tax/income-service.js';
import { SimulationSpend } from '@/components/expense/SimulationSpend.jsx';
const steps = ['기본 정보', '소득 정보', '지출 정보', '부양가족', '주거 정보', '공제·감면'];
// [추가 12/03 · 이우진 · TT-225] 단계 제목 조사: 받침 있으면 「을」 (부양가족을 · 공제·감면을) · 없으면 「를」
const objectParticle = (word) => ((word.charCodeAt(word.length - 1) - 0xac00) % 28 ? '을' : '를');
// [추가 11/27 고은] 서버 성별 코드(M/F) → 화면 선택지(남성/여성)
// GENDER_CODE는 {남성: 'M', 여성: 'F'} → Object.entries로 [['남성','M'], ...]을 만든 뒤
//   [코드, 이름] 순서로 뒤집어 {M: '남성', F: '여성'}을 만듦 (Object.fromEntries: [키, 값] 목록 → 객체)
const GENDER_LABEL = Object.fromEntries(
  Object.entries(GENDER_CODE).map(([label, code]) => [code, label]),
);
// [추가 12/03 고은] 빈칸으로 두면 0원으로 보는 금액 칸
const BLANK_AS_ZERO = ['nationalPension', 'healthEmploymentInsurance'];
// [추가 12/03 고은] 단계 번호(0부터) → 그 단계에 있는 금액 칸 (상한을 넘으면 그 단계를 못 벗어남)
const STEP_AMOUNT_KEYS = {
  1: ['salary', 'paid', 'nationalPension', 'healthEmploymentInsurance'],
  4: ['rent', 'housingSaving'],
  5: ['pensionSaving', 'irp'],
};
// [수정 12/08 · 이우진 · TT-243] name · invalid 추가: 틀린 칸(invalid)이 이 칸(name)이면 빨간 테두리
// data-field: 틀린 칸을 찾아 포커스 · 스크롤할 때 씀
function Field({ label, children, hint, name, invalid }) {
  return (
    <label className={name && name === invalid ? 'field field-invalid' : 'field'} data-field={name}>
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}
// 무주택 세대주 Y/N을 정할 수 없는 상태 (세대주 「아니요」 또는 「주택 보유」면 N · 「무주택」 + 「예」면 Y · 나머지는 미확정)
function housingUnconfirmed(d) {
  if (d.headOfHousehold === '아니요' || d.housing === '주택 보유') return false;
  return !(d.headOfHousehold === '예' && d.housing === '무주택');
}

export default function TaxInfoForm({
  mode,
  data,
  transactions,
  upload,
  spendTotals = null, // 시뮬레이션 출발 카드 합계 {credit, debit, cash} (서버 · 없으면 업로드 거래로 계산)
  spendTotalsMissing = false, // 서버 카드 합계를 못 불러옴 (계산할 때 다시 시도)
  onSubmit,
  onCancel,
  onTaxYearChange,
  serverMember = false, // [추가 11/27 고은] 서버 로그인 회원이면 true (TaxInputPage가 넘겨줌)
  notify = () => {}, // [추가 12/03 고은] 화면 아래 잠깐 뜨는 알림(토스트) · App의 notify를 받음
  draftOwner = 'guest', // [추가 12/03 고은] 임시 보관을 회원별로 나누는 이름 (TaxInputPage가 넘겨줌)
}) {
  // [추가 12/03 고은] 새로고침 전에 임시 보관한 값 (없으면 null) · 같은 모드(일반/시뮬레이션)일 때만 씀
  // useState(함수)[0]: 화면이 처음 나타날 때 한 번만 읽음
  const [restored] = useState(() => {
    const saved = draftStore.load('form', draftOwner);
    return saved?.mode === mode ? saved : null;
  });
  // 편집 중인 값은 임시 상태입니다. 완료할 때만 App의 저장/계산 처리에 전달합니다.
  // [수정 12/03 고은] 임시 보관값이 있으면 그 값 · 단계에서 이어서 시작 (새로고침하면 1단계로 가던 문제 · EXP-33)
  const [d, setD] = useState(() => normalizeTaxData(restored ? reviveAmounts(restored.d) : data)),
    [step, setStep] = useState(restored?.step ?? 0),
    [saveNote, setSaveNote] = useState(''), // [추가 12/03 고은] 2단계 서버 저장에 실패했을 때 안내
    [profileError, setProfileError] = useState(''), // [추가 11/27 고은] 회원정보를 못 불러왔을 때 안내 문구
    [err, setErr] = useState(''),
    // [추가 12/08 · 이우진 · TT-243] 빠지거나 틀린 칸 이름 (없으면 null) · 빨간 테두리 + 포커스
    [invalid, setInvalid] = useState(null);
  // [추가 11/20 고은] 입력 폼(<form>)을 가리키는 손잡이
  // 이유: 위쪽 단계 버튼은 폼 바깥에 있어서, 눌러도 브라우저의 「이 입력란을 작성하세요」 검사가 돌지 않음
  //   → 단계 버튼을 누를 때 이 손잡이로 폼을 찾아 검사를 직접 시킴
  // useRef: 화면이 다시 그려져도 바뀌지 않는 상자 · .current에 실제 <form> 요소가 들어감
  const formRef = useRef(null);
  // [추가 11/27 고은] 기본 정보(생년월일 · 성별 · 이메일)를 서버 회원정보에서 불러오기 (TT-131 · F-01-04 API)
  // 이유: 로그인 응답에는 아이디 · 권한만 있어서, 서버 로그인 회원은 이 세 칸이 비어 있었음
  // - 화면이 처음 나타날 때 한 번 GET /api/members/me 를 부름 ([serverMember]: 이 값이 바뀔 때만 다시 실행)
  // - setD((prev) => ...): 응답이 늦게 와도 그사이 입력한 다른 칸은 그대로 두고 세 칸만 바꿈
  //   [수정 12/01 고은] 정보 입력 화면에서는 자격 정보 칸도 같이 바꿈 (아래 qualificationToInput)
  // - 이메일은 서버가 일부를 가려서(maskedEmail · 예: ab****@gmail.com) 줌 · 세 칸 모두 읽기 전용
  // - active: 응답이 오기 전에 화면을 떠났으면 상태를 바꾸지 않음 (닫힌 화면을 고치려다 나는 경고 방지)
  useEffect(() => {
    if (!serverMember) return undefined; // 서버 로그인 회원이 아니면(로그인 전 · 테스트 화면) 부르지 않음
    let active = true;
    memberApi
      .getMyProfile()
      .then((profile) => {
        if (!active) return;
        setProfileError('');
        setD((prev) => ({
          ...prev,
          // [추가 12/01 고은] 자격 정보(군 복무 · 입사일 · 회사 규모 · 무주택 세대주)도 서버 값으로 채움
          // 이유: 마이페이지에서 바꾼 값이 이 화면에 안 보였음 · 계산할 때 이 값을 다시 서버에 저장함(calculation-service)
          // 시뮬레이션에서는 채우지 않음: 「바꿔 보는 값」이라 서버 값으로 되돌리면 안 됨
          //   (시뮬레이션 시작값은 App startSim에서 이미 서버 값으로 맞춰요)
          // [수정 12/03 고은] 임시 보관값을 되살린 경우도 제외 · 이유: 새로고침 전에 고친 자격 정보가 서버 값으로 되돌아감
          ...(mode === 'simulation' || restored ? {} : qualificationToInput(profile)),
          birth: profile.birthDate || '',
          gender: GENDER_LABEL[profile.gender] || '',
          email: profile.maskedEmail || '',
        }));
      })
      .catch(() => {
        if (active) setProfileError('회원정보를 불러오지 못했어요. 마이페이지에서 확인해 주세요.');
      });
    // 정리 함수: 화면이 사라질 때 실행 → 늦게 온 응답 무시
    return () => {
      active = false;
    };
    // [수정 12/01 고은] mode 추가 · 이유: 위에서 mode 값을 읽어서 (화면마다 key가 달라 실제로는 처음 한 번만 실행)
  }, [serverMember, mode, restored]);
  // [추가 12/03 고은] 임시 보관값을 되살린 귀속 연도 (그 연도는 서버 값으로 덮어쓰지 않음)
  const draftYear = useRef(restored?.d.taxYear ?? null);
  // [추가 12/02 고은] 저장한 소득(총급여 · 기납부세액 · 보험료 · 가족 · 월세 · 청약 · 연금 · 감면)을 서버 값으로 채움 (INC-08)
  // 이유: 화면 값은 이 브라우저(localStorage)에 보관된 것이라, 다른 PC · 시크릿 창에서는 서버에 저장돼 있어도 빈칸이었음
  // - 정보 입력(normal)에서만 채움: 시뮬레이션은 「바꿔 보는 값」이라 App startSim이 정한 출발값을 유지
  // - 귀속 연도(d.taxYear)가 바뀌면 그 연도의 저장값으로 다시 채움
  // - 저장된 소득이 없으면(NOT_FOUND) · 연결 실패 · 연도를 입력하는 중(예: 「20」)이면 화면 값 그대로 둠
  // - Promise.resolve().then(...): fetchIncome이 바로 던지는 오류(연도 형식 오류)도 아래 catch로 보냄
  // - active: 응답이 오기 전에 연도가 또 바뀌었거나 화면을 떠났으면 늦은 응답을 무시
  useEffect(() => {
    if (!serverMember || mode === 'simulation') return undefined;
    // [추가 12/03 고은] 새로고침으로 되살린 값은 그대로 둠 · 연도를 바꾸면 그때부터 다시 서버 값을 불러옴
    if (draftYear.current === d.taxYear) return undefined;
    draftYear.current = null;
    let active = true;
    Promise.resolve()
      .then(() => fetchIncome(d.taxYear))
      .then((saved) => {
        if (active) setD((prev) => ({ ...prev, ...incomeToInput(saved) }));
      })
      .catch(() => {
        // 저장된 소득이 없거나 못 불러오면 브라우저 입력값 그대로 둠
      });
    return () => {
      active = false;
    };
  }, [serverMember, mode, d.taxYear]);
  // [수정 12/03 고은] 거래 목록 · 파일 목록도 임시 보관값이 있으면 그것부터
  const [tx, setTx] = useState(() => structuredClone(restored?.tx ?? transactions)),
    [uploadMeta, setUploadMeta] = useState(() =>
      structuredClone(restored?.tx ? restored.uploadMeta : upload),
    );
  // [추가 12/03 고은] 사용자가 화면을 한 번이라도 만진 뒤부터 값 · 단계를 임시 보관
  // 이유: 만지기 전에도 저장하면, 화면이 막 열렸을 때의 기본값이 진짜 값을 덮을 수 있음
  const touched = useRef(Boolean(restored));
  useEffect(() => {
    if (!touched.current) return;
    const base = { mode, step, d };
    // 거래가 아주 많아 용량을 넘으면 거래 목록은 빼고 저장 (3단계에 가면 서버에서 다시 불러옴)
    if (!draftStore.save('form', draftOwner, { ...base, tx, uploadMeta }))
      draftStore.save('form', draftOwner, base);
  }, [mode, step, d, tx, uploadMeta, draftOwner]);
  // [추가 12/03 고은] 2단계(step 1)를 벗어날 때 소득 4칸을 서버에 저장 · 화면 이동은 기다리지 않고 바로 함
  // [수정 12/03 고은] d 대신 data를 받음 · 이유: 빈칸을 0으로 바꾼 값을 바로 저장하려고
  //   (setD로 바꾼 값은 다음 화면 갱신 때야 d에 반영됨)
  const saveStepIncome = (data) => {
    const filled = Number.isFinite(data.salary) && Number.isFinite(data.paid);
    const problem = filled
      ? amountLimitError(data)
      : '총급여 · 기납부 소득세를 모두 입력해 주세요.';
    if (problem) {
      setSaveNote(`소득은 아직 저장하지 않았어요. ${problem}`);
      return;
    }
    setSaveNote('');
    saveIncomeStep(data).catch((error) =>
      setSaveNote(`소득을 저장하지 못했어요. ${error.message}`),
    );
  };
  // 파일 추가·삭제 또는 귀속 연도 변경 시 업로드 거래에서만 실제 지출 합계를 갱신합니다.
  // 시뮬레이션은 서버 카드 합계(spendTotals)를 보여 줘요 (기준 계산과 같은 값 · TT-118)
  useEffect(() => {
    setD((current) => ({ ...current, ...(spendTotals ?? uploadTotals(tx, current.taxYear)) }));
  }, [tx, d.taxYear, spendTotals]);
  const familyError =
    (d.children ?? 0) > d.family
      ? '20세 이하 자녀 수는 추가 부양가족 수(본인 제외)보다 많을 수 없습니다.'
      : '';
  // [추가 12/08 · 이우진 · TT-243] 틀린 칸 표시: 안내 문구 + 그 칸을 빨갛게 · 그 칸이 다른 단계면 그 단계로 이동
  // toast: 금액 상한은 지금처럼 토스트로 (12/03 고은 · 폼 안의 빨간 글씨는 지움)
  const flag = (problem, toast = false) => {
    if (toast) {
      setErr('');
      notify(problem.message);
    } else setErr(problem.message);
    setInvalid(problem.field);
    const target = FIELD_STEP[problem.field];
    if (target !== undefined && target !== step) setStep(target);
  };
  // 틀린 칸이 정해지면(또는 그 단계로 이동하면) 그 칸을 화면 가운데로 · 포커스
  useEffect(() => {
    if (!invalid) return;
    const box = formRef.current?.querySelector(`[data-field="${invalid}"]`);
    if (!box) return;
    const control = box.matches('input, select, textarea')
      ? box
      : box.querySelector('input, select, textarea');
    box.scrollIntoView?.({ block: 'center', behavior: 'smooth' });
    control?.focus({ preventScroll: true });
  }, [invalid, step]);
  const move = (next) => {
    touched.current = true; // [추가 12/03 고은] 단계 이동도 「만진 것」
    // [추가 12/03 고은] 지금 단계의 금액이 상한을 넘으면 「이전」 · 「다음」 · 위 단계 버튼 모두 막음 (INC-18)
    // 이유: 「이전」으로는 넘어갈 수 있었고, 그 뒤 앞 단계에서 같은 오류로 막혀 고치러 돌아오지 못할 수 있었음
    // ?? []: 금액 칸이 없는 단계는 빈 목록 → 검사할 것이 없음
    const limit = amountLimitProblem(d, STEP_AMOUNT_KEYS[step] ?? []);
    if (limit) {
      flag(limit, true); // [수정 12/03 고은] setErr → 토스트 · [수정 12/08 TT-243] 그 칸도 빨갛게
      return;
    }
    // [추가 12/03 고은] 2단계를 벗어날 때 국민연금 · 건강·고용보험료가 빈칸(NaN)이면 0으로 채움
    // Number.isFinite(값): 정상적인 숫자면 true
    let data = d;
    if (step === 1) {
      data = { ...d };
      BLANK_AS_ZERO.forEach((key) => {
        if (!Number.isFinite(data[key])) data[key] = 0;
      });
      setD(data);
    }
    if (next > step) {
      // [추가 11/20 고은] 앞으로 넘어갈 때 지금 단계 입력칸을 브라우저 규칙(필수 · 정수 · 0 이상)으로 검사
      // reportValidity(): 틀린 칸이 있으면 그 칸에 말풍선을 띄우고 false를 돌려줌 → 넘어가지 않음
      // formRef.current가 아직 없으면(null) 검사를 건너뜀 (오류 방지)
      // [수정 12/08 · TT-243] 걸린 칸은 아래 <form onInvalidCapture> 가 빨갛게 표시
      if (formRef.current && !formRef.current.reportValidity()) return;
      // [수정 11/23 고은] 기본 정보(0) → 소득 정보(1)로 갈 때는 전체 검사(validateTaxData)를 건너뜀
      // 이유: 전체 검사는 아직 안 지나간 소득 정보 칸까지 봐서, 소득 칸을 비우고 뒤로 왔다가
      //   다시 소득 정보로 가려 하면 「금액은 0 이상으로 입력해주세요」로 막혔음 (그 칸을 채우러 가는 길인데 막힘)
      //   → 귀속 연도 같은 기본 정보 칸은 바로 위 reportValidity가 검사하고,
      //     소득 정보 칸은 소득 정보를 지나갈 때(1 → 2 이상) 지금처럼 전체 검사로 막음
      const toIncomeOnly = step === 0 && next === 1;
      const problem = toIncomeOnly
        ? null
        : taxDataProblem(data) || (step >= 2 && mode !== 'simulation' ? uploadProblem(tx) : null);
      if (problem) {
        flag(problem);
        return;
      }
      if (step === 1 && (!Number.isFinite(d.salary) || !Number.isFinite(d.paid))) {
        flag({
          field: Number.isFinite(d.salary) ? 'paid' : 'salary',
          message: '총급여·기납부 소득세는 필수입니다.',
        });
        return;
      }
      // 주거 정보(5단계)를 넘어갈 때 무주택 세대주 여부가 정해져야 함 (정보 입력 · 시뮬레이션 공통)
      // 단계 번호를 눌러 건너뛰어도 같이 막음 · 기준은 prediction-service homelessHeadYn과 같음
      if (step <= 4 && next > 4 && housingUnconfirmed(d)) {
        // [수정 12/08 · TT-243] 정해지지 않은 칸을 빨갛게 (주택 보유 상태가 「확인 필요」면 그 칸 · 아니면 세대주 칸)
        flag({
          field: d.housing === '확인 필요' ? 'housing' : 'headOfHousehold',
          message: '주택 보유 상태와 무주택 세대주 여부를 선택해주세요.',
        });
        return;
      }
    }
    setErr('');
    setInvalid(null);
    // [추가 12/03 고은] 위 검사를 통과해 2단계를 벗어나면 서버 저장
    // 시뮬레이션은 제외: 「만약에」 값이라 저장하면 실제 소득(연도별 1행)을 덮어씀
    if (step === 1 && next !== 1 && mode !== 'simulation' && serverMember) saveStepIncome(data);
    setStep(next);
  };
  // [수정 11/29 고은] 금액 칸(type 'number')은 쉼표를 찍어 보여 주는 글자 칸으로 바꿈
  // 이유: <input type="number">는 쉼표를 표시할 수 없어서 36000000처럼 읽기 어려웠음
  //   - 화면에는 36,000,000으로 보이고, 저장되는 값(d[key])은 지금처럼 숫자 36000000
  //   - type="text" + inputMode="numeric": 글자 칸이지만 휴대폰에서는 숫자 키패드가 뜸
  //   - placeholder: 비어 있을 때 흐리게 보이는 예시 문구 (값이 아님 · 지우지 않아도 됨)
  const f = (key, label, type = 'number', hint = '', unit = '원', placeholder = '') => (
    <Field label={label} hint={hint} name={key} invalid={invalid}>
      <input
        aria-invalid={invalid === key || undefined}
        // [수정 12/03 고은] 빈칸을 0으로 보는 칸은 필수(required)에서 뺌 · 흐린 0을 보여 줌
        required={!BLANK_AS_ZERO.includes(key)}
        type={type === 'number' ? 'text' : type}
        inputMode={type === 'number' ? 'numeric' : undefined}
        placeholder={BLANK_AS_ZERO.includes(key) ? '0' : placeholder || undefined}
        readOnly={
          ['name', 'birth', 'email'].includes(String(key)) ||
          (mode === 'simulation' && key === 'employed')
        }
        // [수정 11/29 고은] 금액은 쉼표를 찍어 보여 줌 (toLocaleString('ko-KR'): 36000000 → '36,000,000')
        //   값이 없으면(NaN · null) 빈칸 → placeholder가 보임
        value={
          type === 'number'
            ? Number.isFinite(d[key])
              ? d[key].toLocaleString('ko-KR')
              : ''
            : String(d[key] ?? '')
        }
        // [수정 11/29 고은] 칸을 벗어나면 남아 있는 안내 문구를 지움 (지우지 않으면 제출이 계속 막힘)
        onBlur={(e) => e.target.setCustomValidity('')}
        onChange={(e) => {
          // [추가 11/20 고은] 다시 입력하면 바꿔 둔 문구를 지움
          // 이유: 지우지 않으면 정수로 고쳐도 브라우저가 계속 「틀린 값」으로 보고 넘어가지 못함
          e.target.setCustomValidity('');
          // [수정 11/29 고은] 금액 칸: 쉼표를 뺀 뒤 숫자만 들어왔는지 확인
          //   replace(/,/g, ''): 모든 쉼표 지우기 (g = 전부) · /^\d*$/: 처음부터 끝까지 숫자(0~9)만
          //   숫자가 아닌 글자(소수점 · 빼기 · 글자)가 있으면 값을 바꾸지 않고 말풍선으로 안내
          //   → 「1.5」를 「15」로 몰래 바꾸는 일 없이 아예 입력이 안 됨 (소수 막기는 11/20부터 같은 규칙)
          const raw = type === 'number' ? e.target.value.replace(/,/g, '') : e.target.value;
          if (type === 'number' && !/^\d*$/.test(raw)) {
            e.target.setCustomValidity(
              raw.includes('.') ? '소수는 입력할 수 없어요.' : '숫자만 입력할 수 있어요.',
            );
            e.target.reportValidity(); // 말풍선을 바로 띄움
            return;
          }
          setD({
            ...d,
            ...(key === 'rent' ? { legacyRentNeedsReview: false } : {}),
            ...(['nationalPension', 'healthEmploymentInsurance'].includes(key)
              ? { legacyInsuranceNeedsReview: false }
              : {}),
            // [수정 11/29 고은] e.target.value(쉼표 포함) 대신 쉼표를 뺀 raw로 숫자 만들기
            [key]: type === 'number' ? (raw === '' ? NaN : Number(raw)) : e.target.value,
          });
        }}
      />
      {type === 'number' && <span className="input-unit">{unit}</span>}
    </Field>
  );
  return (
    <>
      <div className="heading">
        <div>
          <div className="eyebrow">MY TAX INFORMATION</div>
          <h1>{mode === 'simulation' ? '조건 변경 시뮬레이션' : '연말정산 정보 입력'}</h1>
          <p>나의 정보를 하나씩 채우고, 환급의 가능성을 확인해보세요.</p>
        </div>
        <span className="tag blue">{step + 1} / 6 단계</span>
      </div>
      {mode === 'simulation' && (
        <div className="notice amber">
          <SlidersHorizontal size={18} />
          시뮬레이션 모드 · 변경한 값은 실제 저장정보에 반영되지 않습니다.
        </div>
      )}
      <div className="stepper">
        {steps.map((s, i) => (
          <button
            type="button"
            key={s}
            onClick={() => move(i)}
            className={i === step ? 'current' : i < step ? 'done' : ''}
          >
            <span>{i < step ? <Check size={16} /> : i + 1}</span>
            {s}
          </button>
        ))}
      </div>
      <form
        // [추가 11/20 고은] 위 formRef가 이 폼을 가리키게 연결
        ref={formRef}
        className="card form-card"
        // [추가 12/03 고은] 폼 안에서 값을 바꾸거나 버튼을 누르면 임시 보관 시작 (Capture: 안쪽 요소보다 먼저 알아챔)
        onChangeCapture={(e) => {
          touched.current = true;
          // [추가 12/08 · TT-243] 빨갛게 표시한 칸을 고치면 표시 · 그 칸 안내 문구 해제
          if (invalid && e.target.closest?.('[data-field]')?.dataset.field === invalid) {
            setInvalid(null);
            setErr('');
          }
        }}
        onClickCapture={() => {
          touched.current = true;
        }}
        // [추가 12/08 · 이우진 · TT-243] 브라우저 검사(필수 · 최솟값 등)에 걸리면 첫 번째 칸을 빨갛게
        // 「다음 단계」 · 「계산하기」(submit)와 위 단계 버튼(reportValidity) 모두 invalid 이벤트가 생김
        // 말풍선은 잠깐 떴다 사라져서 어느 칸인지 놓치기 쉬웠음
        onInvalidCapture={() => {
          const first = formRef.current?.querySelector(':invalid')?.closest('[data-field]');
          if (first) setInvalid(first.dataset.field);
        }}
        onSubmit={(e) => {
          e.preventDefault();
          // [수정 11/23 고은] 마지막 단계 전에는 「다음 단계」 검사를 move 함수에 맡김
          // 이유: 여기서 전체 검사(validateTaxData)를 먼저 하면, move에서 「기본 정보 → 소득 정보는 전체 검사 건너뛰기」로
          //   고친 것이 「다음 단계」 버튼에는 적용되지 않아 같은 곳에서 또 막혔음
          //   → 위쪽 단계 버튼과 「다음 단계」 버튼이 같은 규칙(move)으로 검사하도록 맞춤
          if (step < 5) {
            move(step + 1);
            return;
          }
          // [추가 12/03 고은] 마지막 「저장하고 계산하기」에서도 금액 상한은 토스트로 안내
          const limit = amountLimitProblem(d);
          if (limit) {
            flag(limit, true);
            return;
          }
          // [수정 12/08 · 이우진 · TT-243] 틀린 칸 이름도 받아 빨갛게 · 중소기업 감면 신청 여부 · 안내 확인 체크도 여기서
          // [수정 11/23] 「시연용 예시 결과」 문구 → 예상 결과 안내 · 이유: 체험판 기능 삭제 결정 (계산은 서버가 해요)
          const problem =
            taxDataProblem(d) ||
            (step >= 2 && mode !== 'simulation' ? uploadProblem(tx) : null) ||
            submitProblem(d);
          if (problem) {
            flag(problem);
            return;
          }
          setErr('');
          setInvalid(null);
          try {
            onSubmit(d, tx, uploadMeta);
          } catch (error) {
            setErr(error.message || '계산 요청을 확인해주세요.');
          }
        }}
      >
        <div className="section-number">STEP 0{step + 1}</div>
        <h2>
          {steps[step]}
          {objectParticle(steps[step])} 확인해주세요
        </h2>
        <p className="muted">
          {mode === 'simulation'
            ? '저장된 정보가 자동으로 입력되어 있어요. 원하는 항목만 바꿔보세요.'
            : // [수정 12/03 고은] 2단계 서버 저장이 생겨 문구를 맞춤
              '소득 정보는 2단계에서 이동할 때, 나머지 정보는 계산할 때 내 계정에 저장됩니다.'}
        </p>
        <div className="form-grid">
          {step === 0 && (
            <>
              <p className="full muted">
                실명은 수집하지 않습니다. 아이디·생년월일·이메일은 조회 전용입니다. 가입 성별 변경은
                마이페이지에서 진행해주세요.
              </p>
              <Field
                label="귀속 연도"
                hint="기본 연도는 서비스 정책에 따라 1~3월 전년도, 4~12월 해당 연도로 선택합니다."
                name="taxYear"
                invalid={invalid}
              >
                <input
                  aria-invalid={invalid === 'taxYear' || undefined}
                  type="number"
                  required
                  min="1900"
                  max="9999"
                  value={d.taxYear}
                  onChange={(e) => {
                    const year = Number(e.target.value);
                    setD({ ...d, taxYear: year });
                    onTaxYearChange?.(year);
                  }}
                />
              </Field>
              {f('birth', '생년월일', 'date')}
              <Field label="성별">
                <select
                  disabled
                  value={d.gender}
                  onChange={(e) => setD({ ...d, gender: e.target.value })}
                >
                  <option value="">선택해주세요</option>
                  <option>여성</option>
                  <option>남성</option>
                </select>
              </Field>
              {f('email', '이메일', 'email')}
              {/* [추가 11/27 고은] 회원정보를 못 불러왔을 때만 안내 (role="status": 화면 읽기 프로그램도 읽어 줌) */}
              {profileError && <p role="status">{profileError}</p>}
            </>
          )}
          {step === 1 && (
            <>
              {/* [수정 11/29 고은] 기본값(36,000,000 · 1,523,000)을 없애고 예시 문구(placeholder)로 안내 */}
              {f(
                'salary',
                '연간 총급여',
                'number',
                '비과세 소득을 제외한 연간 급여입니다.',
                '원',
                '예: 36,000,000',
              )}
              {f(
                'paid',
                '연간 기납부 소득세',
                'number',
                // [수정 12/01 고은] 설명 한 줄 → 설명 + 확인하는 곳 안내 · 이유: 어디서 금액을 찾는지 알 수 없었음
                //   <>...</> : 태그 여러 개를 하나로 묶는 빈 태그(Fragment) · <br /> : 줄바꿈
                <>
                  지방소득세·4대 보험료가 아니라 급여에서 미리 납부한 소득세입니다.
                  <br />
                  올해 확인: 급여명세서의 「소득세」 (남은 달은 예상액 더하기)
                  <br />
                  지난 연도 확인: 원천징수영수증의 「기납부세액」 소득세 (홈택스 지급명세서)
                </>,
                '원',
                '급여명세서의 「소득세」를 1년치로 더한 금액이에요',
              )}
              {d.legacyInsuranceNeedsReview && (
                <p className="notice amber full">
                  기존 사회보험료 합계는 임의로 나누지 않았습니다. 두 항목을 확인해 다시
                  입력해주세요.
                </p>
              )}
              {f(
                'nationalPension',
                '국민연금 연간 납부액',
                'number',
                '급여명세서 등에 표시된 국민연금 본인 납부액입니다.',
              )}
              {f(
                'healthEmploymentInsurance',
                '건강보험료·고용보험료 연간 납부액',
                'number',
                '본인 납부액을 국민연금과 구분하여 입력합니다.',
              )}
            </>
          )}
          {step === 2 && (
            <>
              <div className="review full">
                {/* [수정 12/01 고은] 제목 줄 오른쪽에 전체 합계 추가 · 이유: 결제수단별 합계만 있고 전체 합계가 없었음
                    h3 안에 넣어서 제목과 같은 글자색 · 크기 (양끝 배치는 globals.css .review-title)
                    toLocaleString('ko-KR'): 5290010 → '5,290,010' (콤마 찍기) */}
                <h3 className="review-title">
                  <span>{d.taxYear}년 업로드 거래 집계</span>
                  <span>전체 {(d.credit + d.debit + d.cash).toLocaleString('ko-KR')}원</span>
                </h3>
                <div>
                  신용카드 <b>{d.credit.toLocaleString()}원</b>
                </div>
                <div>
                  체크카드 <b>{d.debit.toLocaleString()}원</b>
                </div>
                <div>
                  현금영수증 <b>{d.cash.toLocaleString()}원</b>
                </div>
                {spendTotals ? (
                  <p>저장된 카드 사용 내역 합계예요. 기존 계산 결과와 같은 값이에요.</p>
                ) : spendTotalsMissing ? (
                  <p>
                    저장된 카드 사용 내역을 불러오지 못해 이 화면에 있는 거래로 보여 줘요. 계산할 때
                    다시 불러와요.
                  </p>
                ) : (
                  <p>
                    다른 연도 거래{' '}
                    {tx.filter((row) => Number(row.date.slice(0, 4)) !== d.taxYear).length}건은
                    보존하며 이번 계산에서만 제외합니다.
                  </p>
                )}
              </div>
              <p className="full muted">
                {mode === 'simulation'
                  ? '실제 지출은 유지됩니다. 아래에 소비 유형·결제수단별 가상 추가 금액을 입력하세요.'
                  : '실제 사용금액은 CSV·XLSX 업로드로만 입력합니다. 선택 연도의 집계 포함 거래를 자동 합산합니다.'}
              </p>
              {mode === 'simulation' ? (
                // [수정 12/03 고은] 여기 있던 가상 항목 코드를 SimulationSpend로 옮김
                // 이유: 항목을 카드로 묶고 선택 삭제 · 0원 추가 막기를 넣으면서 코드가 길어짐
                <SimulationSpend
                  rows={d.simulationSpend || []}
                  onChange={(simulationSpend) => setD({ ...d, simulationSpend })}
                  notify={notify}
                />
              ) : (
                <ExpenseUpload
                  markUnknown={invalid === 'upload'} // [추가 12/08 · TT-243] 결제수단 없는 파일 카드를 빨갛게
                  taxYear={d.taxYear} // [추가 12/03 고은] 거래 조회의 「집계 포함 합계」에서 다른 연도를 빼려고
                  rows={tx}
                  meta={uploadMeta}
                  onChange={(rows, meta) => {
                    setErr('');
                    setTx(rows);
                    setUploadMeta(meta);
                    setD((current) => ({ ...current, ...uploadTotals(rows, current.taxYear) }));
                  }}
                />
              )}
            </>
          )}
          {step === 3 && (
            <>
              <Field
                label="추가 부양가족 수 (본인 제외)"
                hint="소득·연령·중복 공제 요건 별도 확인"
                name="family"
                invalid={invalid}
              >
                <input
                  aria-invalid={invalid === 'family' || undefined}
                  required
                  type="number"
                  min="0"
                  max="20"
                  step="1"
                  value={d.family}
                  onChange={(e) => setD({ ...d, family: Number(e.target.value) })}
                />
              </Field>
              <Field
                label="20세 이하 자녀 수"
                hint="추가 부양가족 중 해당 자녀 수를 입력해주세요."
                name="children"
                invalid={invalid}
              >
                <input
                  aria-invalid={invalid === 'children' || undefined}
                  required
                  type="number"
                  min="0"
                  max="20"
                  step="1"
                  value={d.children ?? 0}
                  onChange={(e) => setD({ ...d, children: Number(e.target.value) })}
                />
              </Field>
              {familyError && (
                <p className="error full" role="alert">
                  {familyError}
                </p>
              )}
              <div className="inline-note">
                <Users />
                <b>기본공제 요건을 확인해주세요</b>
                <p>
                  실제 공제 가능 여부는 가족별 연령·소득·중복 공제를 확인해야 합니다. 인적공제는
                  입력한 인원으로 계산합니다.
                </p>
              </div>
            </>
          )}
          {step === 4 && (
            <>
              <Field label="주택 보유 상태" name="housing" invalid={invalid}>
                <select
                  aria-invalid={invalid === 'housing' || undefined}
                  value={d.housing}
                  onChange={(e) => setD({ ...d, housing: e.target.value })}
                >
                  <option>무주택</option>
                  <option>주택 보유</option>
                  <option>확인 필요</option>
                </select>
              </Field>
              <Field label="무주택 세대주 여부" name="headOfHousehold" invalid={invalid}>
                <select
                  aria-invalid={invalid === 'headOfHousehold' || undefined}
                  required
                  value={d.headOfHousehold}
                  onChange={(e) => setD({ ...d, headOfHousehold: e.target.value })}
                >
                  <option value="확인 필요">확인 필요</option>
                  <option>예</option>
                  <option>아니요</option>
                </select>
                <small>무주택이면서 세대주인 경우 예를 선택해주세요.</small>
              </Field>
              {f(
                'rent',
                '월세 월 납부액 (원)',
                'number',
                '한 달에 납부하는 월세입니다. 계산할 때 월 납부액 × 12개월로 환산합니다. 실제 납부 기간·계약·증빙은 본인 확인이 필요합니다.',
              )}
              {d.legacyRentNeedsReview && (
                <p className="notice amber full">
                  과거 연간 월세 {d.legacyAnnualRent?.toLocaleString()}원은 보존했습니다. 월
                  납부액을 확인하여 다시 입력해주세요.
                </p>
              )}
              {f('housingSaving', '주택청약 연간 납입액')}
              <p>연간 환산 월세: {((d.rent || 0) * 12).toLocaleString()}원</p>
            </>
          )}
          {step === 5 && (
            <>
              <Field label="중소기업 취업자 감면 신청 여부" name="sme" invalid={invalid}>
                <select
                  aria-invalid={invalid === 'sme' || undefined}
                  value={{ 해당: '예', 미해당: '아니요' }[d.sme] || d.sme}
                  onChange={(e) => setD({ ...d, sme: e.target.value })}
                >
                  <option>확인 필요</option>
                  <option value="예">예</option>
                  <option value="아니요">아니요</option>
                </select>
              </Field>
              {f('pensionSaving', '연금저축 연간 납입액')}
              {f('irp', 'IRP 연간 납입액')}
              {f('employed', '입사일', 'date')}
              <Field label="군 복무 개월 수" name="militaryMonths" invalid={invalid}>
                <input
                  aria-invalid={invalid === 'militaryMonths' || undefined}
                  required
                  type="number"
                  min="0"
                  // [수정 12/01 고은] 120 → 999 (services.js validateTaxData · 서버 @Max 999와 같게)
                  max="999"
                  step="1"
                  disabled={mode === 'simulation'}
                  value={d.militaryMonths ?? 0}
                  onChange={(e) => setD({ ...d, militaryMonths: Number(e.target.value) })}
                />
                <small>복무 이력이 없으면 0개월을 입력해주세요.</small>
              </Field>
              <Field label="회사 규모" name="companySize" invalid={invalid}>
                <select
                  aria-invalid={invalid === 'companySize' || undefined}
                  disabled={mode === 'simulation'}
                  required
                  value={d.companySize}
                  onChange={(e) => setD({ ...d, companySize: e.target.value })}
                >
                  <option value="확인 필요">확인 필요</option>
                  <option>중소기업</option>
                  <option>중견기업</option>
                  <option>대기업</option>
                </select>
              </Field>
              <div className="notice amber full">
                <Info size={16} />
                {/* [수정 12/08 · 이우진 · TT-242] 「법정 자격 판정·계산은 아직 연결되지 않아 …」 → 지금 동작에 맞게 */}
                입사일·군 복무·회사 규모·무주택 세대주 정보는 계산할 때 회원정보에 저장되어 청년
                혜택 자격 진단에 쓰입니다. 무주택 세대주 여부는 월세·주택청약 공제에도 반영되고,
                중소기업 취업자 감면은 위의 신청 여부로 계산합니다. 입사일·군 복무·회사 규모는
                시뮬레이션에서 바꿀 수 없습니다.
              </div>
              <div className="review full">
                {mode === 'simulation' && (
                  <Field label="시나리오 이름">
                    {/* [추가 11/27 · TT-192] 16자까지만 입력 (PREDICTION.SCENARIO_NAME) · 넘으면 계산 때 알림만 잠깐 떠서 놓치기 쉬웠음 */}
                    <input
                      maxLength={SCENARIO_NAME_MAX}
                      value={d.scenarioName || ''}
                      onChange={(e) => setD({ ...d, scenarioName: e.target.value })}
                      placeholder="예: 연금 추가 납입"
                    />
                    <small>
                      {SCENARIO_NAME_MAX}자까지 입력할 수 있어요. ({(d.scenarioName || '').length}/
                      {SCENARIO_NAME_MAX})
                    </small>
                  </Field>
                )}
                <p>보험료·청약·연금은 계산할 때 공제율·한도를 적용해 반영됩니다.</p>
                <h3>계산 전 마지막 확인</h3>
                <div>
                  총급여 <b>{d.salary.toLocaleString()}원</b>
                </div>
                <div>
                  기납부세액 <b>{d.paid.toLocaleString()}원</b>
                </div>
                <div>
                  카드·현금 사용 합계 <b>{(d.credit + d.debit + d.cash).toLocaleString()}원</b>
                </div>
                <div>
                  추가 가족 / 20세 이하 자녀{' '}
                  <b>
                    {d.family}명 / {d.children ?? 0}명
                  </b>
                </div>
                <label
                  className={invalid === 'consent' ? 'checkline field-invalid' : 'checkline'}
                  data-field="consent"
                >
                  <input
                    aria-invalid={invalid === 'consent' || undefined}
                    type="checkbox"
                    required
                    checked={d.consent}
                    onChange={(e) => setD({ ...d, consent: e.target.checked })}
                  />
                  입력값 기준 예상 결과이며 실제 신고 결과와 다를 수 있음을 확인했습니다.
                </label>
              </div>
            </>
          )}
        </div>
        {err && (
          <p className="error" role="alert">
            {err}
          </p>
        )}
        {/* [추가 12/03 고은] 2단계 서버 저장 실패 안내 (다음 단계 이동은 막지 않음) */}
        {saveNote && mode !== 'simulation' && (
          <p className="error" role="status">
            {saveNote}
          </p>
        )}
        <div className="form-bottom">
          <button
            className="btn secondary"
            type="button"
            onClick={() => (step ? move(step - 1) : onCancel())}
          >
            <ChevronLeft size={16} />
            {step ? '이전 단계' : '취소'}
          </button>
          <span>입력 정보는 이 브라우저에서 보관됩니다</span>
          <button className="btn" type="submit">
            {step === 5
              ? mode === 'simulation'
                ? '변경 조건으로 계산하기'
                : '정보 저장하고 계산하기'
              : '다음 단계'}
            <ArrowRight size={16} />
          </button>
        </div>
      </form>
      <div className="privacy">
        <ShieldCheck size={16} />
        주민등록번호와 카드번호 전체는 수집하지 않습니다.
      </div>
    </>
  );
}
