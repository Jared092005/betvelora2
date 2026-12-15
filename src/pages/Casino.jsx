import CasinoSidebar from '../components/catalog/CasinoSidebar'
import CatalogPage from '../components/catalog/CatalogPage'

// `section` / `gameType`: el filtro solo existe si el sitio tiene esa sección y ese tipo de juego.
const filters = [
  { key: 'all', label: 'All games', source: { category: 'casino' } },
  { key: 'popular', label: 'Popular', source: { category: 'casino', mode: 'best' } },
  { key: 'slots', label: 'Slots', source: { type: 'slot' }, section: 'casino', gameType: 'SLOT' },
  { key: 'new', label: 'New', source: { category: 'casino', mode: 'new' } },
  { key: 'scratch', label: 'Scratch', source: { type: 'scratch' }, hidden: true, section: 'scratch' },
  { key: 'table', label: 'Table Games', source: { type: 'table_games' }, hidden: true, section: 'casino', gameType: 'TABLE_GAMES' },
  { key: 'favorites', label: 'Favorites', local: 'favorites', hidden: true },
  { key: 'my', label: 'My Games', local: 'recent', hidden: true },
]

function Casino() {
  return (
    <CatalogPage
      title="CASINO"
      icon="fa-solid fa-dice"
      searchPlaceholder="Search games..."
      filters={filters}
      source={{ category: 'casino' }}
      sidebar={{ brandCategory: 'casino' }}
      sidebarElement={(brands) => <CasinoSidebar brands={brands} />}
    />
  )
}

export default Casino
