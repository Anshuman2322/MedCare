import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import './styles/effects.css'
import { initReveal } from './utils/reveal.js'
import App from './App.jsx'
import ErrorBoundary from './components/ErrorBoundary.jsx'

// index.html carries default title/description/canonical/share tags for
// crawlers that don't run JavaScript. Each page sets its own through
// components/SEO.jsx, so drop the defaults first: otherwise every page would
// have two descriptions and a second canonical pointing at the home page.
document.querySelectorAll('head [data-static-seo]').forEach((el) => el.remove())

createRoot(document.getElementById('root')).render(
  <HelmetProvider>
    <BrowserRouter>
      <ErrorBoundary>
        <App />
      </ErrorBoundary>
    </BrowserRouter>
  </HelmetProvider>
)

initReveal()