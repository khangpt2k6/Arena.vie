import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { listenForClicks } from './lib/sound'
import { initTheme } from './lib/theme'
import './index.css'

// Before React, so the store and the `hl-` custom properties agree with the
// `data-theme` the inline script in index.html already stamped. That script
// handles the first paint; this handles everything that reads the value.
initTheme()

// One capture phase listener for every button in the app. It outlives the
// React tree, so there is nothing to tear down.
listenForClicks()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <App />
    </BrowserRouter>
  </StrictMode>,
)
