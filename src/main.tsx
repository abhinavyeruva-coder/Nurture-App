import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { setUpOffline } from './lib/offline'
import { listenForTaps } from './lib/taps'

setUpOffline()
listenForTaps()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
