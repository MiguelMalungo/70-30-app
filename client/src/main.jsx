import React from 'react'
import ReactDOM from 'react-dom/client'
// tokens and shared pieces first, so every page stylesheet builds on them
import './index.css'
import './styles/ui.css'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
