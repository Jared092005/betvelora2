import { Outlet, useLocation } from 'react-router-dom'

import Footer from './Footer'
import Header from './Header'
import MobileNavDrawer from './MobileNavDrawer'
import ScrollToTop from './ScrollToTop'

// Páginas que ocupan toda la pantalla bajo el Header (traen su propia navegación):
// sin footer ni barra inferior, para no tener dos menús a la vez.
const FULL_SCREEN_ROUTES = ['/betting']

function Layout() {
  const { pathname } = useLocation()
  const fullScreen = FULL_SCREEN_ROUTES.includes(pathname)

  return (
    <div className={`flex min-h-screen flex-col bg-velora-black ${fullScreen ? '' : 'pb-16 lg:pb-0'}`}>
      <ScrollToTop />
      <Header />
      <div className="flex min-w-0 flex-1">
        <Outlet />
      </div>
      {!fullScreen && <Footer />}
      {!fullScreen && <MobileNavDrawer />}
    </div>
  )
}

export default Layout
