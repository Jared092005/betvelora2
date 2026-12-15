// `key`: entrada del menú del backoffice (ver site/navigation.js).
// `section`: sección de config.structure que debe estar activa para mostrar el enlace.
// `gameType`: además, tipo de juego que esa sección debe incluir (structure[section].types).

export const mainNav = [
  { key: 'home', label: 'Home', to: '/', end: true, icon: 'fa-solid fa-house' },
  { key: 'casino', label: 'Casino', to: '/casino', icon: 'fa-solid fa-dice' },
  { key: 'live', label: 'Casino Live', to: '/casino-live', icon: 'fa-solid fa-video' },
  { key: 'crash', label: 'Crash Games', to: '/crash-games', icon: 'fa-solid fa-rocket' },
  { key: 'poker', label: 'Poker', to: '/poker', icon: 'fa-solid fa-diamond' },
  { key: 'virtual', label: 'Virtual', to: '/virtual', icon: 'fa-solid fa-gamepad' },
  { key: 'betting', label: 'Betting', to: '/betting', icon: 'fa-solid fa-futbol' },
  { key: 'bonus', label: 'Promotions', to: '/promotions', icon: 'fa-solid fa-gift' },
]

export const sidebarNav = [
  { label: 'Lobby', to: '/', end: true, icon: 'fa-solid fa-gamepad', section: 'casino' },
  { label: 'Popular Games', to: '/casino?filter=popular', icon: 'fa-solid fa-fire-flame-curved', tag: 'HOT', section: 'casino' },
  { label: 'New Games', to: '/casino?filter=new', icon: 'fa-solid fa-wand-magic-sparkles', section: 'casino' },
  { label: 'Slots', to: '/casino?filter=slots', icon: 'fa-solid fa-gem', section: 'casino', gameType: 'SLOT' },
  { label: 'Crash Games', to: '/crash-games', icon: 'fa-solid fa-rocket', section: 'crash' },
  { label: 'Scratch', to: '/casino?filter=scratch', icon: 'fa-solid fa-ticket', section: 'scratch' },
  { label: 'Table Games', to: '/casino?filter=table', icon: 'fa-solid fa-table-cells-large', section: 'casino', gameType: 'TABLE_GAMES' },
  { label: 'My Games', to: '/casino?filter=my', icon: 'fa-solid fa-clock-rotate-left', section: 'casino' },
  { label: 'My Favorites', to: '/casino?filter=favorites', icon: 'fa-solid fa-heart', section: 'casino' },
]

export const homeCategories = [
  { label: 'Betting', to: '/betting', section: 'betting' },
  { label: 'Casino', to: '/casino', section: 'casino' },
  { label: 'Casino Live', to: '/casino-live', section: 'casino_live' },
  { label: 'Crash Games', to: '/crash-games', section: 'crash' },
  { label: 'Poker', to: '/poker', section: 'poker' },
  { label: 'Scratch', to: '/casino?filter=scratch', section: 'scratch' },
  { label: 'Virtual', to: '/virtual', section: 'virtual' },
]

export const footerLinks = [
  { label: 'My Games', to: '/casino?filter=my', section: 'casino' },
  { label: 'My Favorites', to: '/casino?filter=favorites', section: 'casino' },
  { label: 'New Games', to: '/casino?filter=new', section: 'casino' },
  { label: 'Popular Games', to: '/casino?filter=popular', section: 'casino' },
]
