// [추가 12/03 고은] 시뮬레이션의 「가상 추가 사용액」 영역
// TaxInfoForm 안에 있던 코드를 옮기고, 지출 파일 카드와 같은 모양(카드 · 선택 삭제)으로 바꿨어요.
// 이유: 선택 상태 등 이 영역에서만 쓰는 값이 생겨서, 파일을 나누는 편이 읽기 쉬움
import React, { useState } from 'react';
// [추가 12/08 · 이우진 · TT-247] 이 화면에서만 쓰는 스타일 (globals.css 에서 옮김)
import styles from './SimulationSpend.module.css';

// [서버에 보내는 코드, 화면 이름]
const CATEGORY_OPTIONS = [
  ['GENERAL', '일반'],
  ['TRANSIT', '대중교통'],
  ['MARKET', '전통시장'],
  ['CULTURE', '문화체육'],
];
const PAYMENT_OPTIONS = [
  ['CREDIT', '신용카드'],
  ['CHECK', '체크카드'],
  ['CASH', '현금영수증'],
];

// rows: 가상 항목 목록 · onChange(새 목록): 목록을 바꿀 때 부름 · notify(문구): 화면 아래 알림(토스트)
export function SimulationSpend({ rows, onChange, notify }) {
  // picked: 선택한 카드의 순서 번호 목록 (0부터) · 예: [0, 2]
  const [picked, setPicked] = useState([]);

  /** index번째 항목의 일부 값만 바꾸기 */
  const update = (index, patch) =>
    // {...r, ...patch}: r을 복사한 뒤 patch에 든 값으로 덮어씀
    onChange(rows.map((r, j) => (j === index ? { ...r, ...patch } : r)));

  /** 선택돼 있으면 빼고, 아니면 넣기 */
  const togglePick = (index) =>
    setPicked((prev) =>
      prev.includes(index) ? prev.filter((v) => v !== index) : [...prev, index],
    );

  const add = () => {
    // rows[rows.length - 1]: 마지막 항목 · 항목이 하나도 없으면 undefined라서 바로 추가
    const last = rows[rows.length - 1];
    if (last && !last.amount) {
      notify('0원은 추가할 수 없어요.');
      return;
    }
    onChange([...rows, { category: 'GENERAL', payment: 'CREDIT', amount: 0 }]);
  };

  /** 카드 하나 삭제 */
  const removeOne = (index) => {
    onChange(rows.filter((_, j) => j !== index));
    // 삭제한 카드 뒤의 카드들은 번호가 1씩 당겨지므로 선택 번호도 맞춰 줌
    setPicked((prev) => prev.filter((v) => v !== index).map((v) => (v > index ? v - 1 : v)));
  };

  const removePicked = () => {
    if (!window.confirm(`선택한 가상 항목 ${picked.length}개를 삭제하시겠습니까?`)) return;
    onChange(rows.filter((_, j) => !picked.includes(j)));
    setPicked([]);
  };

  return (
    <div className="inline-note upload-inline full">
      <h3>소비 유형·결제수단별 가상 추가 사용액</h3>
      <p>
        업로드 없이 원본 지출에 가상 금액을 추가합니다. 원본 거래는 변경되지 않습니다. 계산하면 기존
        계산 결과와 나란히 비교해요.
      </p>
      {/* 지출 파일 목록과 같은 규칙: 전체 선택 · 해제는 하나라도 선택하면 보임 · 선택 삭제는 항상 보임 */}
      {rows.length > 0 && (
        <div className="actions">
          {picked.length > 0 && (
            <>
              <button
                type="button"
                className="btn secondary"
                onClick={() => setPicked(rows.map((_, j) => j))}
              >
                전체 선택
              </button>
              <button type="button" className="btn secondary" onClick={() => setPicked([])}>
                전체 해제
              </button>
            </>
          )}
          <button
            type="button"
            className="btn danger"
            disabled={!picked.length}
            onClick={removePicked}
          >
            선택 삭제
          </button>
        </div>
      )}
      <div className="upload-files">
        {rows.map((row, i) => {
          const isPicked = picked.includes(i);
          return (
            <article
              className={'upload-file' + (isPicked ? ' selected' : '')}
              key={i}
              // [수정 12/03 고은] 제목(「가상 항목 1」)을 숨겨서, 키보드 선택은 카드가 대신 받음
              // tabIndex={0}: Tab 키로 카드에 올 수 있음 · aria-label: 화면 읽기 프로그램용 이름
              tabIndex={0}
              aria-label={`가상 항목 ${i + 1}${isPicked ? ' (선택됨)' : ''}`}
              onKeyDown={(e) => {
                // 카드 자체에서 Enter · 스페이스를 누른 경우만 (안쪽 입력칸에서 누른 것은 제외)
                if (e.target !== e.currentTarget || !['Enter', ' '].includes(e.key)) return;
                e.preventDefault(); // 스페이스로 화면이 내려가는 것을 막음
                togglePick(i);
              }}
              onClick={(e) => {
                // 입력칸 · 선택창 · 버튼을 누른 것은 카드 선택으로 치지 않음
                if (e.target.closest('button, input, select, .spend-amount')) return;
                togglePick(i);
              }}
            >
              <div className={styles.spendRow}>
                <select
                  aria-label={`가상 소비 유형 ${i + 1}`}
                  value={row.category}
                  onChange={(e) => update(i, { category: e.target.value })}
                >
                  {CATEGORY_OPTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                <select
                  aria-label={`가상 결제수단 ${i + 1}`}
                  value={row.payment}
                  onChange={(e) => update(i, { payment: e.target.value })}
                >
                  {PAYMENT_OPTIONS.map(([v, l]) => (
                    <option key={v} value={v}>
                      {l}
                    </option>
                  ))}
                </select>
                {/* 「원」 단위를 흐리게 보이려고 감쌈 (다른 금액 칸과 같은 모양) */}
                <div className={`field ${styles.spendAmount}`}>
                  <input
                    aria-label={`가상 추가 금액 ${i + 1}`}
                    // number 칸은 쉼표를 표시할 수 없어서 text · 휴대폰에서는 숫자 키패드
                    type="text"
                    inputMode="numeric"
                    placeholder="0"
                    // 0이면 빈칸(흐린 0이 보임) · 그 밖에는 1,000,000처럼 표시
                    value={row.amount ? row.amount.toLocaleString('ko-KR') : ''}
                    onBlur={(e) => e.target.setCustomValidity('')}
                    onChange={(e) => {
                      e.target.setCustomValidity('');
                      const raw = e.target.value.replace(/,/g, ''); // 쉼표를 모두 지움
                      // /^\d*$/: 처음부터 끝까지 숫자만 · 아니면 값을 바꾸지 않고 말풍선 안내
                      if (!/^\d*$/.test(raw)) {
                        e.target.setCustomValidity('숫자만 입력할 수 있어요.');
                        e.target.reportValidity();
                        return;
                      }
                      update(i, { amount: Number(raw) }); // Number(''): 빈 글자는 0이 됨
                    }}
                  />
                  <span className="input-unit">원</span>
                </div>
                <button
                  type="button"
                  className={`text-btn danger ${styles.spendDelete}`}
                  onClick={() => removeOne(i)}
                >
                  가상 항목 삭제
                </button>
              </div>
            </article>
          );
        })}
      </div>
      <button type="button" className="btn secondary" onClick={add}>
        가상 소비 추가
      </button>
    </div>
  );
}
