import DeductionDetails from '@/components/common/DeductionDetails.jsx';
// 예상 계산 결과·공제 내역·거래 분포를 보여주는 기존 대시보드입니다.
// [수정 11/23] 체험용 계산(isDemo) 분기 삭제 · 이유: 체험판 기능 삭제 결정 → 서버 계산 결과만 표시해요
import React from 'react';
import { TransactionExamples } from '@/components/expense/ExpenseUpload.jsx';
import {
  ArrowRight,
  ChevronDown,
  Info,
  SlidersHorizontal,
  Wallet,
  ShieldCheck,
  ChartNoAxesCombined,
  Leaf,
} from 'lucide-react';
import { dashboardModel, TAX_GUIDANCE } from '@/utils/dashboard-model.js';
import { settlementLabel, settlementTone } from '@/api/services.js';
// [수정 11/29 고은] 값이 숫자가 아니면(NaN · null · 정보 입력 전) '-'로 표시
// 이유: 총급여 기본값을 없애서(services.js initial) 입력 전에는 'NaN원'이 보이거나 null이면 오류가 남
const money = (value) => (Number.isFinite(value) ? value.toLocaleString('ko-KR') : '-');
// [수정 12/03 이우진 · TT-227] 개발 용어 빼기 (계산 연동 · 서버 · 머신러닝 · XLSX · 정제)
const pending = '아직 계산 전';
// [수정 11/19 TT-124] 공제·감면 목록 상태 이름: 「확인 필요」 → 「증빙 확인」
// 이유: 공제액은 서버가 계산하고, 이 상태는 「입력은 됐고 요건·증빙 서류는 본인이 확인」이라는 뜻이라
//   「확인 필요」는 계산이 안 된 것처럼 읽힘 (증빙 확인은 본인 몫)
const REVIEW = '증빙 확인';
const reviewLabel = (status) => (status === '확인 필요' ? REVIEW : status);
function Badge({ children, tone = 'blue' }) {
  return <span className={'tag ' + tone}>{children}</span>;
}
function Jump({ children, onClick }) {
  return (
    <button type="button" className="dash-jump" onClick={onClick}>
      {children}
      <ArrowRight size={14} />
    </button>
  );
}
export default function Dashboard({
  data,
  transactions,
  startSim,
  normalInput,
  go,
  chart,
  chat,
  result,
  groupStats = null,
}) {
  const m = dashboardModel(data, transactions, result, groupStats),
    r = m.result;
  const resultLabel = settlementLabel(r.expectedRefund);
  // v10의 화면 그룹·펼침 구조를 유지하고 새 응답 필드는 이 표시 경계에서만 연결합니다.
  const insuranceTotal = (data.nationalPension ?? 0) + (data.healthEmploymentInsurance ?? 0);
  const cardDetails = r.details.filter((item) => ['CARD', 'CARD_RULE'].includes(item.kind));
  // [수정 12/08 우진] 항목 코드를 DB · 계산 서버(DEDUCTION_TYPE.TYPE_CODE)와 같게 맞춤
  // 이유: 처음 프로젝트 때 코드(FAMILY · HEALTH_EMPLOYMENT · PENSION_SAVING · SME)가 남아 있어
  //   추가 부양가족 · 연금저축·IRP · 중소기업 감면은 「제공된 계산 내역 없음」, 사회보험료는 국민연금만 더해졌음
  //   (환급액 계산과 「세금 계산 상세」는 원래 맞았음 · 이 펼침 안의 「최종 ○○ 반영액」 표시만 틀렸음)
  // - 추가 부양가족: 서버 PERSON_BASIC은 본인 포함 인적공제(1인당 금액 × (1 + 부양가족)) → 부양가족 몫만 보여 줌
  // - 중소기업 감면: 감면을 받지 않으면 서버 상세에 SME_YOUTH 줄 자체가 없음 → 「없음」 대신 0원
  const groupAmount = (group) => {
    const codes = {
      family: ['PERSON_BASIC'],
      rent: ['RENT'],
      social: ['NATIONAL_PENSION', 'HEALTH_INSURANCE'],
      housingSaving: ['HOUSING_SAVING'],
      pension: ['PENSION'],
      sme: ['SME_YOUTH'],
    };
    const items =
      group === 'cards'
        ? cardDetails
        : r.details.filter((item) => codes[group]?.includes(item.typeCode));
    if (group !== 'cards' && new Set(items.map((item) => item.kind)).size > 1)
      return '항목별 계산 상세 참조';
    if (!items.length) return group === 'sme' ? '0원' : '제공된 계산 내역 없음';
    const total = items.reduce((sum, item) => sum + item.deductionAmount, 0);
    if (group === 'family') {
      const dependents = Math.max(0, Number(data.family) || 0);
      return `${money(Math.round((total * dependents) / (1 + dependents)))}원`;
    }
    return `${money(total)}원`;
  };
  const deductions = [
    {
      id: 'cards',
      type: '소득공제',
      name: '신용·체크카드·현금영수증',
      status: REVIEW,
      reason:
        '올린 카드 내역을 분류해 문턱(총급여 25%)·공제율·한도를 적용해 계산했습니다. 카드 사용분의 적격 여부와 증빙은 본인 확인이 필요합니다.',
    },
    {
      id: 'family',
      type: '소득공제',
      name: '추가 부양가족',
      status: data.family > 0 ? REVIEW : '미적용',
      reason:
        data.family > 0
          ? `${data.family}명 입력 · 인적공제는 계산 결과에 반영됩니다. 가족별 소득·연령·중복공제 요건과 증빙은 본인 확인이 필요합니다.`
          : '추가 부양가족 0명 입력. 본인 기본공제만 계산에 반영됩니다.',
    },
    {
      id: 'rent',
      type: '세액공제',
      name: '월세',
      status: data.rent <= 0 || data.housing === '주택 보유' ? '미적용' : REVIEW,
      reason: `월세 월 납부액 ${money(data.rent)}원 입력 · 주택 상태 ${data.housing}. ${data.housing === '주택 보유' ? '무주택 요건 미충족으로 표시합니다.' : data.rent <= 0 ? '월세 입력 금액이 없습니다.' : '급여·세대·주택·계약·납부증빙 등 확인 필요.'} 세액공제액은 계산 결과에 반영됩니다.`,
    },
    {
      id: 'social',
      type: '소득공제',
      name: '사회보험료',
      status: insuranceTotal > 0 ? REVIEW : '미적용',
      reason: `국민연금 ${money(data.nationalPension ?? 0)}원 / 건강·고용보험료 ${money(data.healthEmploymentInsurance ?? 0)}원 (합계 ${money(insuranceTotal)}원). 본인 부담분이 소득공제로 계산에 반영됩니다. 납부액은 급여명세서로 확인하세요.`,
    },
    {
      id: 'housingSaving',
      type: '소득공제',
      name: '주택청약',
      status: (data.housingSaving ?? 0) > 0 ? REVIEW : '미적용',
      reason: `연간 납입액 ${money(data.housingSaving ?? 0)}원. 무주택 세대주·급여·납입 증빙 및 한도 확인 필요.`,
    },
    {
      id: 'pension',
      type: '세액공제',
      name: '연금저축·IRP',
      status: (data.pensionSaving ?? 0) + (data.irp ?? 0) > 0 ? REVIEW : '미적용',
      reason: `연금저축 ${money(data.pensionSaving ?? 0)}원 / IRP ${money(data.irp ?? 0)}원 입력. 세액공제율·한도는 계산 결과에 반영됩니다.`,
    },
    {
      id: 'sme',
      type: '세액감면',
      name: '중소기업 취업 청년 감면',
      status: reviewLabel(m.youth.status),
      reason: m.youth.reason,
    },
  ];
  // 계산 API 결과의 항목별 내역(details)에서 단계 금액을 모아요
  const sumOf = (filter) =>
    r.details.filter(filter).reduce((sum, item) => sum + item.deductionAmount, 0);
  const earnedDeduction = sumOf((item) => item.typeCode === 'EARNED_DEDUCTION');
  const otherIncomeDeduction = sumOf(
    (item) =>
      item.typeCode !== 'EARNED_DEDUCTION' &&
      ['INCOME_DEDUCTION', 'CARD', 'CARD_RULE'].includes(item.kind),
  );
  const step = (amount) => `${money(amount)}원`;
  const taxSteps = [
    ['총급여', `${money(r.totalSalary)}원`, `${r.taxYear}년 귀속 · 사용자 입력값`],
    ['근로소득공제', step(earnedDeduction), '총급여 구간별 공제'],
    [
      '근로소득금액',
      step(r.totalSalary - earnedDeduction),
      '총급여에서 근로소득공제를 차감하는 단계',
    ],
    ['그 밖의 소득공제', step(otherIncomeDeduction), '인적·보험료·주택·카드 등 합계'],
    [
      '과세표준',
      r.taxableIncome === null ? pending : `${money(r.taxableIncome)}원`,
      '소득공제와 종합한도 반영 후 산출',
    ],
    // [수정 12/03 이우진 · TT-227] 「계산 API 결과」 → 사용자 말로 (강사님 12/03 · 개발 용어 빼기)
    ['산출세액', `${money(r.calculatedTax)}원`, '과세표준에 세율을 적용한 금액'],
    ['세액감면·공제', step(r.calculatedTax - r.decidedTax), '산출세액 − 결정세액'],
    ['결정세액', `${money(r.decidedTax)}원`, '세액공제·감면을 빼고 최종으로 내는 세금'],
    [
      settlementLabel(r.expectedRefund),
      `${money(Math.abs(r.expectedRefund))}원`,
      '기납부세액과 결정세액의 차이',
    ],
  ];
  return (
    <div className="dashboard-v3">
      <div className="heading">
        <div>
          <div className="eyebrow">A LITTLE PREPARATION, A BRIGHTER TOMORROW</div>
          <h1>
            {data.name}님, 환급의 가능성을 확인해요 <span className="wave">✧</span>
          </h1>
          <p>결과부터 계산 근거까지, 나의 연말정산을 차근차근.</p>
        </div>
        <button className="btn" onClick={startSim}>
          <SlidersHorizontal size={16} />
          조건 변경 시뮬레이션
        </button>
      </div>
      <div className="notice">
        <Info size={16} />
        <span>
          <b>{r.taxYear}년 귀속 · 계산 결과</b>
        </span>
        <Badge tone="gray">계산 결과</Badge>
      </div>
      <div className="dashboard-grid">
        <div className="dashboard-left">
          <section className="dash-results" aria-label="연말정산 핵심 지표">
            <div className="dash-metrics">
              <div className="dash-primary">
                <Badge>{r.taxYear}년 귀속 · 계산값</Badge>
                <p>{resultLabel}</p>
                <h2 className={settlementTone(r.expectedRefund)}>
                  {money(Math.abs(r.expectedRefund))}
                  <span>원</span>
                </h2>
                <small>입력값 기준 예상 금액 · 실제 신고 결과와 다를 수 있어요</small>
              </div>
              <div className="dash-secondary">
                <Wallet size={18} />
                <span>기납부세액</span>
                <b>
                  {money(r.withheldTax)}
                  <small>원</small>
                </b>
                <p>이미 낸 세금 · 입력값</p>
              </div>
              <div className="dash-secondary">
                <ShieldCheck size={18} />
                <span>예상 결정세액</span>
                <b>
                  {money(r.decidedTax)}
                  <small>원</small>
                </b>
                <p>최종 부담할 세금 · 계산값</p>
              </div>
            </div>
            <div className="dash-equation">
              <span>기납부세액 − 결정세액 = 환급액 (음수면 추가 납부)</span>
              <b>
                {money(r.withheldTax)}원 − {money(r.decidedTax)}원 = {money(r.expectedRefund)}원
              </b>
              {r.expectedRefund < 0 && (
                <small>
                  차이가 음수이므로 {money(Math.abs(r.expectedRefund))}원을 예상 추가 납부액으로
                  표시합니다.
                </small>
              )}
              <Jump onClick={normalInput}>입력 정보 수정</Jump>
            </div>
          </section>
          <section className="card dash-calculation">
            <details>
              <summary className="dash-disclosure">
                <div>
                  <h3>세금 계산 상세</h3>
                  <p>과세표준과 공제 적용 흐름을 확인하세요.</p>
                </div>
                <span>
                  <Badge tone="gray">계산 결과</Badge>
                  <ChevronDown size={17} />
                </span>
              </summary>
              <ol className="dash-tax-steps">
                {taxSteps.map(([title, value, reason], i) => (
                  <li key={title}>
                    <span className="dash-step-number">{i + 1}</span>
                    <div>
                      <b>{title}</b>
                      <small>{reason}</small>
                    </div>
                    <strong>{value}</strong>
                  </li>
                ))}
              </ol>
              <div className="dash-note">
                {/* [수정 12/03 이우진 · TT-227] 「계산 API에서 제공한 결과입니다」 문장 삭제 (개발 용어) */}
                기납부세액 {money(r.withheldTax)}원은 결정세액과 비교해 환급액을 정하는 데 쓰여요.
              </div>
              <DeductionDetails details={r.details} />
            </details>
          </section>
          <section className="card deductions">
            <div className="card-heading">
              <h3>계산에 반영된 공제·감면</h3>
              <Badge tone="amber">계산 결과</Badge>
            </div>
            <p className="dash-description">
              아래 상태는 입력·증빙 확인 상태입니다. 실제 공제액은 계산 결과와 구분해 확인하세요.
            </p>
            {deductions.map((item) => (
              <details className="deduction-detail" key={item.id}>
                <summary>
                  <span className="deduction-label">
                    <Badge tone={item.type === '세액감면' ? 'gray' : 'blue'}>{item.type}</Badge>
                    <b>{item.name}</b>
                  </span>
                  <span className="deduction-value">
                    <Badge tone={item.status === '미적용' ? 'gray' : 'amber'}>{item.status}</Badge>
                    <small>
                      상세 확인 <ChevronDown size={12} />
                    </small>
                  </span>
                </summary>
                <div className="dash-deduction-body">
                  <p>{item.reason}</p>
                  <p className="dash-amount-state">
                    최종 {item.type} 반영액: <b>{groupAmount(item.id)}</b>
                  </p>
                  {item.id === 'cards' && (
                    <>
                      <h4>카드 소득공제 세부 내역</h4>
                      <p className="dash-description">
                        {m.taxYear}년 거래내역 기준 · 도넛 차트와 같은 자료 · 지출액은 저장된
                        거래금액의 집계이며 세법상 적격 확정 금액이 아닙니다.
                      </p>
                      <div className="dash-table-scroll">
                        {/* [수정 12/03 이우진 · TT-225] 금액 칸에 data-label(칸 이름) 추가 · 이유: 폭 600 이하에서 표 한 줄을 카드 한 장으로 보여 줄 때 칸 이름을 CSS 가 붙임 (globals.css 20번) */}
                        <table
                          className="dash-card-table"
                          aria-label="소비 유형별 실제 지출 및 분류 결과"
                        >
                          <thead>
                            <tr>
                              <th>소비 유형</th>
                              <th>
                                실제 지출액
                                <br />
                                <small>저장 내역 집계</small>
                              </th>
                              <th>
                                공제율 적용액
                                <br />
                                <small>한도 전</small>
                              </th>
                              <th>
                                최종 소득공제
                                <br />
                                <small>반영액</small>
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {/* [수정 11/19 TT-124] 서버 계산 결과일 때는 유형별 공제 칸을 줄마다 「계산 연동 필요」로 두지 않고 설명 한 칸으로
                                이유: 카드 공제는 문턱을 공제율 낮은 항목부터 빼고 한도 초과분을 한 줄로 차감해서 소비 유형별로 나눌 수 없음
                                  (API_INTEGRATION.md · details를 소비 유형으로 재분류하지 않음) · 실제 공제액은 「공제·감면 상세 내역」 */}
                            {m.types.map((row, i) => (
                              <tr key={row.category}>
                                <th scope="row">{row.category}</th>
                                <td data-label="실제 지출액">{money(row.spent)}원</td>
                                {i === 0 && (
                                  <td colSpan={2} rowSpan={m.types.length}>
                                    카드 공제는 문턱 · 한도가 결제수단 · 공제율 순서로 적용돼 소비
                                    유형별로 나누지 않아요. 실제 공제액은 아래 「공제·감면 상세
                                    내역」에 계산된 그대로 있어요.
                                  </td>
                                )}
                              </tr>
                            ))}
                          </tbody>
                          <tfoot>
                            <tr>
                              <th>합계</th>
                              <td data-label="실제 지출액">{money(m.total)}원</td>
                              <td colSpan={2}>최종 카드 소득공제 합계: {groupAmount('cards')}</td>
                            </tr>
                          </tfoot>
                        </table>
                      </div>
                      <div className="dash-rule-list">
                        <div>
                          <b>최저사용기준</b>
                          <p>
                            총급여 {money(data.salary)}원 × 25% = {money(m.minimum)}원. 이 금액을
                            넘은 사용분부터 공제되며, 공제율이 낮은 항목부터 차감해 계산합니다.
                          </p>
                        </div>
                        <div>
                          <b>결제수단 확인 필요</b>
                          <p>
                            일반 사용분은 신용카드 15%, 체크·직불·선불카드 및 현금영수증 30%가 안내
                            기준입니다. 업로드 결제수단을 표시하며 누락 값은 확인 필요로 구분합니다.{' '}
                            공제율·한도 적용액은 「공제·감면 상세 내역」에 있습니다.
                          </p>
                        </div>
                        <div>
                          <b>유형·문화체육 자격</b>
                          <p>
                            대중교통·전통시장 40%, 문화체육 30%는 적격 사용분에 대한 안내
                            기준입니다. 문화체육은 총급여 7천만원 이하 조건이며, 현재 상태:{' '}
                            {m.cultureSalary}. 지정 사업자·서비스 종류·사용일 확인이 필요하며,
                            수영장·체력단련장 시설이용료는 2025년 7월 1일 이후 적격 사용분 확인이
                            필요합니다.
                          </p>
                        </div>
                        <div>
                          <b>추가공제·한도</b>
                          <p>
                            최저사용기준 차감 순서와 급여별 기본한도 · 추가한도(전통시장 · 대중교통
                            · 문화체육) · 자녀 수별 한도는 자동으로 계산합니다. ‘공제 대상 아님’도
                            현재 분류 결과이며 증빙 검증 전입니다.
                          </p>
                        </div>
                      </div>
                      <div className="dash-note">
                        <b>지출액 ≠ 소득공제액 ≠ 실제 세금 감소액</b>
                        <br />
                        실제 지출액을 최종 카드 공제액으로 확정하지 않습니다. 최종 카드 공제 합계는
                        위 표 아래와 「공제·감면 상세 내역」에 있습니다.
                      </div>
                      <a
                        className="dash-source"
                        href={TAX_GUIDANCE}
                        target="_blank"
                        rel="noreferrer"
                      >
                        국세청 공제 기준 안내 확인 ↗
                      </a>
                      <TransactionExamples rows={m.allRows} />
                    </>
                  )}
                </div>
              </details>
            ))}
          </section>
          <section className="card expense-summary">
            <div className="card-heading">
              <h3>한눈에 보는 나의 소비</h3>
              <Jump onClick={normalInput}>입력 정보 수정</Jump>
            </div>
            <p className="dash-description">{m.taxYear}년 귀속 거래자료 · 소비 분포</p>
            {chart(m.rows)}
            <p className="dash-description">
              결제수단 미확인·중복 보류 또는 중복 제외 {m.held}건은 차트·지출액 합계·자동 입력
              집계에서 제외합니다. 위 분류 조회에서는 해당 거래도 확인할 수 있습니다.
            </p>
            <div className="dash-source-facts">
              <div>
                <span>업로드된 거래내역 기간</span>
                <b>{m.period}</b>
              </div>
              <div>
                <span>집계 포함 / 다른 연도·날짜 오류 제외</span>
                <b>
                  {m.rows.length}건 / {m.excluded}건
                </b>
              </div>
              <div>
                <span>선택 연도 업로드 집계액</span>
                <b>{money(m.annualInput)}원</b>
              </div>
              <div>
                <span>차트·상세 표의 거래 합계</span>
                <b>{money(m.total)}원</b>
              </div>
            </div>
            <p className="dash-description">
              {m.annualInput !== m.total
                ? '공제 제외 분류·집계 보류 내역에 따라 계산 입력 합계와 소비 합계가 다를 수 있습니다.'
                : '합계가 같아도 연간 내역의 완전성·중복·세법상 적격은 별도 확인이 필요합니다.'}{' '}
              소비 유형은 세법상 자격 판정과 구분합니다.
            </p>
            <div className="dash-provenance">
              <Badge tone="gray">상호명 대조 {m.matched}건</Badge>
              <Badge tone="gray">조회 전용</Badge>
              <Badge tone="amber">미매칭·기타 {m.other}건</Badge>
            </div>
            <p className="dash-description">
              상호명 대조는 공공데이터 상호명 목록을 사용합니다. 분류 조회는 증빙 확인을 대신하지
              않습니다. 세법상 적격 여부는 {m.needsReview}건 모두 본인 확인이 필요합니다.
            </p>
            {m.needsReview > 0 && (
              <p className="dash-description">
                거래 분류는 위 소득공제 상세에서 조회할 수 있습니다. 파일 교체는 정보 입력에서
                진행해주세요.
              </p>
            )}
          </section>
          <section className="card dash-youth">
            <div className="card-heading">
              <h3>
                <Leaf size={18} /> 청년 혜택 자격진단
              </h3>
              <Badge tone={['미적용', '신청 안 함'].includes(m.youth.status) ? 'gray' : 'amber'}>
                {reviewLabel(m.youth.status)}
              </Badge>
            </div>
            <h4>중소기업 취업자 소득세 감면</h4>
            <p>{m.youth.reason}</p>
            <div className="dash-note">
              <b>확인할 증빙</b>
              <br />
              감면 신청서, 취업·근로 증빙, 대상 기업 업종·규모 확인자료, 해당 시 병역 증빙. 현재
              확인 완료된 증빙이 없어 ‘적용 가능’을 확정하지 않습니다.
            </div>
            <Jump onClick={() => go('benefits')}>자격진단 상세 확인</Jump>
          </section>
          <section className="card dash-group">
            <div className="card-heading">
              <h3>
                <ChartNoAxesCombined size={18} /> 그룹 통계 비교
              </h3>
              <Badge tone="gray">{m.statYear}년 귀속 기준</Badge>
            </div>
            <div className="dash-group-fields">
              <div>
                <small>성별</small>
                {/* [수정 12/01 · TT-215] 브라우저 입력값(data.gender) → 서버 그룹 통계의 성별 (빈칸 방지) */}
                <b>{m.gender}</b>
              </div>
              <div>
                <small>연령대</small>
                <b>{m.ageGroup}</b>
                <small>{m.taxYear}년 말 기준</small>
              </div>
              <div>
                <small>연간 총급여</small>
                <b>{m.salaryGroup}</b>
              </div>
            </div>
            <p>
              통계 상세는 성별·연령 집단 평균, 나의 결과, 총급여 집단 평균의 막대 3개를
              결정세액·환급세액 그래프에 각각 표시합니다. 두 집단은 독립적이며 성별·연령·급여를
              동시에 만족하는 평균이 아닙니다.{' '}
              {m.groupFromServer
                ? `집단 평균은 국세청 ${m.statYear}년 귀속 통계를 정리한 값이며, 내가 속한 집단은 회원 정보와 총급여로 찾아요.`
                : `집단 평균은 국세청 ${m.statYear}년 귀속 통계를 정리한 값이며, 지금은 통계를 불러오지 못해 미리 넣어 둔 값으로 보여 드려요.`}
            </p>
            <p className="dash-description">
              나의 결과는 {m.taxYear}년 귀속 계산 결과, 비교 통계는 {m.statYear}년 귀속입니다.
              귀속연도가 달라 직접 비교할 수 없습니다.
            </p>
            <Jump onClick={() => go('stats')}>그룹 통계 상세 보기</Jump>
          </section>
        </div>
        <aside className="dash-ai" aria-label="AI 절세 가이드">
          {chat}
        </aside>
      </div>
      <p className="page-footer">
        작은 준비가 모여, 더 나은 내일이 됩니다. <Leaf size={12} /> 희망환급
      </p>
    </div>
  );
}
