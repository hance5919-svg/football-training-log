import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, MemoryRouter } from 'react-router-dom'
import './index.css'
import App from './App'

// 미리보기 빌드는 주소창을 바꿀 수 없는 곳(샌드박스)에서도 돌도록 메모리 라우터를 쓴다
const Router = import.meta.env.MODE === 'preview' ? MemoryRouter : BrowserRouter

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Router>
      <App />
    </Router>
  </StrictMode>,
)

// 오프라인 지원: 배포(빌드) 버전에서만 서비스 워커를 등록한다.
if (import.meta.env.PROD && import.meta.env.MODE !== 'preview' && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    void navigator.serviceWorker.register('/sw.js')
  })
}
