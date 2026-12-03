import './polyfills'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { applyTheme, getStoredThemeId } from './lib/theme'
import './index.css'
import App from './App'

applyTheme(getStoredThemeId())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HashRouter>
      <App />
    </HashRouter>
  </StrictMode>,
)
