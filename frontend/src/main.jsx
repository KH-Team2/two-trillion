import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './styles/globals.css';
import './styles/chatbot.css';

// 원본과 같은 클라이언트 앱을 실행합니다. 개발 모드의 추가 effect 재실행은 켜지 않습니다.
// [수정 12/08 · 이우진 · TT-248] react-router-dom · 주소(/dashboard 등)로 화면을 고름 (예전: #dashboard 해시)
createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <App />
  </BrowserRouter>,
);
