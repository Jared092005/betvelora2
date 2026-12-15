import { useState } from 'react'
import { Link } from 'react-router-dom'

import { DEFAULT_LOGO, useBranding } from '../../site/branding'

/**
 * Logo del sitio (config.branding.logo del backoffice). Si la imagen no carga
 * (ruta de otro dominio, archivo borrado…), se usa el logo por defecto.
 */
function Logo({ className = 'h-9', src, link = true }) {
  const { logo, siteName } = useBranding()
  const wanted = src || logo
  // Se recuerda qué URL falló: si el backoffice cambia el logo, se vuelve a intentar.
  const [failedSrc, setFailedSrc] = useState(null)
  const shown = failedSrc === wanted ? DEFAULT_LOGO : wanted

  const image = (
    <img
      src={shown}
      alt={siteName}
      onError={() => {
        if (shown !== DEFAULT_LOGO) setFailedSrc(wanted)
      }}
      className={`w-auto shrink-0 object-contain transition-transform duration-300 group-hover:scale-105 ${className}`}
    />
  )

  if (!link) return image

  return (
    <Link to="/" className="group flex shrink-0 items-center" aria-label={`${siteName} — Inicio`}>
      {image}
    </Link>
  )
}

export default Logo
