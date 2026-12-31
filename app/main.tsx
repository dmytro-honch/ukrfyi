import '@fontsource-variable/inter'
import 'maplibre-gl/dist/maplibre-gl.css'
import './styles.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'
import { startI18n } from './i18n.ts'
import { openView } from './view.ts'

const view = openView()
// The page for unknown addresses is the same in every language.
document.documentElement.lang = view.language
await startI18n(view.language)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
