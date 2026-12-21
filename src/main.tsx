import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './styles.css'
import { App } from './App'
import { OfficeAccess } from './OfficeAccess'

const localHost = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)
const office = !localHost || location.pathname === '/oficina'

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('/sw.js'))
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {office ? <OfficeAccess /> : <App />}
  </StrictMode>,
)
