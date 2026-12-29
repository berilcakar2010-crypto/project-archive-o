import { createRoot } from 'react-dom/client'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import '@fontsource/courier-prime/400.css'
import '@fontsource/special-elite/400.css'
import '@fontsource/vt323/400.css'
import '@fontsource/libre-baskerville/400.css'
import './styles/archive.css'
import App from './App'

createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator && import.meta.env.PROD) navigator.serviceWorker.register('/sw.js')
