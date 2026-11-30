import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
// UC-002: colores y medidas de la app móvil.
import './features/presentation/shared/themes/theme.css'
// Perfil: paletas de la app y tema elegido.
import './features/presentation/shared/themes/palettes.css'
import { theme } from './features/services/theme-services'
import App from './App.tsx'
// Adaptación a pantallas: después de App para que tenga prioridad.
import './features/presentation/shared/themes/responsive.css'

// Antes de pintar, para que no se vea el tema equivocado.
theme.start()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
