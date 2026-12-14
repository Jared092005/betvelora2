// Ganadores para el banner "Ganadores del mes".
//
// Nada de datos de ejemplo: los datos salen de api/winners.js (endpoint configurable
// con VITE_WINNERS_PATH). Aquí solo se da formato, y el jugador SIEMPRE se enmascara.

/**
 * ID de jugador enmascarado: solo el primer y el último carácter ("ID #8***0").
 * Con 2 caracteres o menos no se muestra nada del ID.
 */
export function maskPlayerId(id) {
  const value = String(id ?? '').trim()
  if (value.length <= 2) return 'ID #***'
  return `ID #${value[0]}***${value[value.length - 1]}`
}

/** "hace 12 min", "hace 3 h"… en el idioma activo. */
export function timeAgo(value, language = 'es') {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''

  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  const units = [
    ['day', 86400],
    ['hour', 3600],
    ['minute', 60],
  ]
  const format = new Intl.RelativeTimeFormat(language, { numeric: 'auto', style: 'short' })

  for (const [unit, size] of units) {
    if (Math.abs(seconds) >= size) return format.format(Math.round(seconds / size), unit)
  }

  return format.format(0, 'minute')
}

/**
 * Ganancia de la API → tarjeta del banner. Campos como los de /player-games/wins
 * (Name, Logo, Amount, Currency, Date, GameId) más el jugador (PlayerId / UserId /
 * Player), que siempre se enmascara. Nunca se usa el nombre de usuario ni el Id de
 * la propia ganancia como si fuera el del jugador.
 */
export function toWinnerCard(win, { language, formatAmount }) {
  return {
    key: `${win.Id ?? win.GameId}-${win.Date}`,
    player: maskPlayerId(win.PlayerId ?? win.UserId ?? win.Player ?? null),
    time: timeAgo(win.Date, language),
    amount: formatAmount(win.Amount, win.Currency),
    game: win.Name ?? win.Game?.Name ?? '',
    provider: win.Provider ?? win.GameBrand?.Name ?? '',
    image: win.Logo ?? win.Game?.Logo ?? '',
    gameId: win.GameId ?? win.Game?.Id ?? null,
  }
}
