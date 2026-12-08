// 열림 상태, 대화 내용, 요청 처리 관리
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { askFaq, getFaqById, FAQ_FALLBACK } from '../../api/support/faq-service.js';
const Context = createContext({
  openFaq: () => {},
  open: false,
  messages: [],
  busy: false,
  remainingSeconds: 0,
});
export const useFaq = () => useContext(Context);
export function FaqProvider({ children, sessionId }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [busy, setBusy] = useState(false);
  const [blockedUntil, setBlockedUntil] = useState(0);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const blockedUntilRef = useRef(0);
  const pending = useRef(false);
  const generation = useRef(0);
  useEffect(() => {
    generation.current += 1;
    pending.current = false;
    blockedUntilRef.current = 0;
    setOpen(false);
    setMessages([]);
    setBusy(false);
    setBlockedUntil(0);
    setRemainingSeconds(0);
  }, [sessionId]);
  useEffect(() => {
    if (!blockedUntil) return;
    function updateRemaining() {
      const seconds = Math.max(0, Math.ceil((blockedUntil - Date.now()) / 1000));
      setRemainingSeconds(seconds);
      if (seconds === 0) {
        blockedUntilRef.current = 0;
        setBlockedUntil(0);
      }
    }
    updateRemaining();
    const timer = setInterval(updateRemaining, 250);
    return () => clearInterval(timer);
  }, [blockedUntil]);
  async function submit({ id, question, term }) {
    if (pending.current || Date.now() < blockedUntilRef.current || (!id && !question?.trim()))
      return false;
    pending.current = true;
    setBusy(true);
    const current = generation.current;
    // 1. API 응답을 기다리지 않고 사용자 질문부터 표시
    setMessages((previous) => [
      ...previous,
      {
        role: 'user',
        text: question?.trim() || term || '선택한 용어',
      },
    ]);
    try {
      // 2. FAQ API 응답 대기
      const faq = id ? await getFaqById(id) : await askFaq(question.trim());
      if (current !== generation.current) return false;
      // 3. 응답이 도착하면 답변만 추가
      setMessages((previous) => [
        ...previous,
        {
          role: 'assistant',
          text: faq?.answer || FAQ_FALLBACK,
          source: faq?.source,
        },
      ]);
      return true;
    } catch (error) {
      if (current !== generation.current) return false;
      const isPrivacyError = error?.code === 'PERSONAL_INFO_DETECTED';
      const isRateLimitError = error?.code === 'RATE_LIMIT_EXCEEDED';
      const isBlocked = isPrivacyError || isRateLimitError;
      if (isRateLimitError) {
        const until = Date.now() + 30_000;
        blockedUntilRef.current = until;
        setBlockedUntil(until);
        setRemainingSeconds(30);
      }
      // 4. 차단된 질문은 채팅 목록에서 제거
      setMessages((previous) => [
        ...(isBlocked ? previous.slice(0, -1) : previous),
        {
          role: 'assistant',
          text: isBlocked ? error.message : '답변을 불러오지 못했어요. 잠시 후 다시 시도해 주세요.',
        },
      ]);
      return false;
    } finally {
      if (current === generation.current) {
        pending.current = false;
        setBusy(false);
      }
    }
  }
  function openFaq(id) {
    setOpen(true);
    if (id) void submit({ id });
  }
  return (
    <Context.Provider value={{ open, setOpen, messages, busy, submit, openFaq, remainingSeconds }}>
      {children}
    </Context.Provider>
  );
}
