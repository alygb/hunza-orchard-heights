import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.jsx'
import { initAnalytics } from './site/analytics'
import { applyCachedContent, refreshContent } from './site/content'

initAnalytics()

// Content stored in Supabase (site_content): use the last copy right away,
// then re-render once the latest copy arrives (only if it changed).
applyCachedContent()

const root = createRoot(document.getElementById('root'))
const renderApp = () =>
  root.render(
    <StrictMode>
      <App />
    </StrictMode>,
  )

renderApp()
refreshContent().then((changed) => changed && renderApp())
