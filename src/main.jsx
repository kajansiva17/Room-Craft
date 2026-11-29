import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { ErrorBoundary } from './components/ui.jsx'
import './styles.css'

function supportsEditor() {
  try {
    return !!document.createElement('canvas').getContext('2d') && typeof ResizeObserver !== 'undefined'
      && typeof HTMLDialogElement !== 'undefined' && typeof HTMLDialogElement.prototype.showModal === 'function'
  } catch { return false }
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode><ErrorBoundary>
    {supportsEditor() ? <App /> : <main className="recovery"><h1>This browser can’t run RoomCraft</h1><p>Open the planner in a current browser with Canvas 2D support.</p></main>}
  </ErrorBoundary></React.StrictMode>
)
