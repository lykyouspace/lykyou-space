import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  ;(window as any).__lykyouInstallPrompt = event
  window.dispatchEvent(new Event('lykyou-install-available'))
})
window.addEventListener('appinstalled', () => {
  ;(window as any).__lykyouInstallPrompt = null
  window.dispatchEvent(new Event('lykyou-installed'))
})

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => undefined)
  })
}
import { AuthProvider } from './lib/auth'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </AuthProvider>
  </React.StrictMode>,
)
