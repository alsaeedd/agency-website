import { shaderWarmup } from './lib/shaderWarmup'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { gsap } from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
// Self-hosted Inter (latin subset) - no Google Fonts round-trip. Weights 300–700.
import '@fontsource/inter/latin-300.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/inter/latin-700.css'
// Newsreader italic - the editorial serif accent ("the founder's voice
// leaning in"). Italic only, two weights; latin subset, self-hosted.
import '@fontsource/newsreader/latin-400-italic.css'
import '@fontsource/newsreader/latin-500-italic.css'
import './index.css'
import './i18n/rtl.css'
import { LangContext, detectLang } from './i18n'
import App from './App.tsx'
import { applyDeviceTierToDocument } from './lib/deviceProfile'

// Stamp <html data-tier> before first paint so CSS can scale effect intensity.
applyDeviceTierToDocument()

gsap.registerPlugin(ScrollTrigger)

const boot = () =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <LangContext.Provider value={detectLang()}>
        <App />
      </LangContext.Provider>
    </StrictMode>,
  )

// The prerendered HTML is already complete. When the JS is cached or arrives
// fast, Chrome runs this module before its first paint, so the hero text (the
// LCP) would wait for the whole client render. Let the browser paint the
// prerendered markup first, then take over on the next task.
if (document.querySelector('#root > *')) requestAnimationFrame(() => setTimeout(boot, 0))
else boot()
shaderWarmup()
