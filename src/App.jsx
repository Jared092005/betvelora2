import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes, useLocation, useParams } from 'react-router-dom'

import { useAuth } from './auth/AuthContext'
import { loginPathFor } from './auth/redirect'
import RequireAuth from './components/auth/RequireAuth'
import LoadingSpinner from './components/spinners/LoadingSpinner'
import Layout from './components/layout/Layout'
import Game from './pages/Game'
import AccountLayout from './pages/account/AccountLayout'
import AccountMessages from './pages/account/Messages'
import Dashboard from './pages/account/Dashboard'
import Deposit from './pages/account/Deposit'
import Others from './pages/account/Others'
import AccountPromotions from './pages/account/Promotions'
import ResponsibleGambling from './pages/account/ResponsibleGambling'
import Transactions from './pages/account/Transactions'
import VerifyAccount from './pages/account/VerifyAccount'
import Withdrawal from './pages/account/Withdrawal'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import Promotions from './pages/Promotions'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ResetPassword from './pages/auth/ResetPassword'
import VerifyEmail from './pages/auth/VerifyEmail'
import { useSiteFeatures } from './hooks/useSiteFeatures'
import { HOME_ALT_ROUTE, useSiteNavigation } from './site/navigation'
import { useSiteConfig } from './site/SiteConfigContext'

// Páginas de cada sección del sitio: se descargan solo al abrirlas, así un sitio que no
// tiene una sección (p. ej. póker) nunca descarga su código.
const Betting = lazy(() => import('./pages/Betting'))
const Casino = lazy(() => import('./pages/Casino'))
const CasinoLive = lazy(() => import('./pages/CasinoLive'))
const CrashGames = lazy(() => import('./pages/CrashGames'))
const Poker = lazy(() => import('./pages/Poker'))
const Virtual = lazy(() => import('./pages/Virtual'))

// Conserva la query (?next=, ?ref=, ?invite=…) al pasar de /auth/x a /x.
function LegacyAuthRedirect({ to }) {
  const { search } = useLocation()
  return <Navigate to={`${to}${search}`} replace />
}

// /others/conversions?from=EUR → /account/others/conversions?from=EUR
function LegacyOthersRedirect() {
  const { section } = useParams()
  return <LegacyAuthRedirect to={`/account/others/${section}`} />
}

// "/" abre la página de inicio que marca el backoffice (config.menu.home): el lobby,
// o una sección como /betting o /casino. Con otra página de inicio, el lobby sigue en /home.
// Hasta conocer la configuración no se pinta nada: así nunca se ve el lobby un instante
// antes de saltar a la página de inicio.
function HomeEntry() {
  const { openingRoute, ready } = useSiteNavigation()

  if (!ready) return <LoadingSpinner className="min-h-[60vh] flex-1" />
  return openingRoute ? <Navigate to={openingRoute} replace /> : <Home />
}

// Sitio privado (config.features.access.private_site): sin sesión solo se ve el
// login. Promociones queda abierta para que funcionen los enlaces de invitación.
const PUBLIC_WHEN_PRIVATE = ['/promotions']

function PrivateSiteGuard({ children }) {
  const { features } = useSiteFeatures()
  const { status, user } = useAuth()
  const location = useLocation()

  if (!features.access.private_site || PUBLIC_WHEN_PRIVATE.includes(location.pathname)) return children
  if (status === 'checking' && !user) return <LoadingSpinner className="min-h-screen" />
  if (status === 'guest') return <Navigate to={loginPathFor(location)} replace />
  return children
}

// Cada sección existe solo si el sitio la tiene activa (config.structure del backoffice;
// apuestas, el servicio sportsbook_iframe): si no, la ruta da 404 aunque se escriba la
// URL a mano, y su página ni se descarga ni pide nada a la API.
function SectionRoute({ section, children }) {
  const { config, status } = useSiteConfig()
  const { isSectionActive } = useSiteNavigation()
  const spinner = <LoadingSpinner className="min-h-[60vh] flex-1" />

  if (!config && status === 'loading') return spinner
  if (!isSectionActive(section)) return <NotFound />
  return <Suspense fallback={spinner}>{children}</Suspense>
}

function App() {
  return (
    <Routes>
      <Route
        element={
          <PrivateSiteGuard>
            <Layout />
          </PrivateSiteGuard>
        }
      >
        <Route index element={<HomeEntry />} />
        <Route path={HOME_ALT_ROUTE.slice(1)} element={<Home />} />
        <Route
          path="casino"
          element={
            <SectionRoute section="casino">
              <Casino />
            </SectionRoute>
          }
        />
        <Route
          path="casino-live"
          element={
            <SectionRoute section="casino_live">
              <CasinoLive />
            </SectionRoute>
          }
        />
        <Route
          path="crash-games"
          element={
            <SectionRoute section="crash">
              <CrashGames />
            </SectionRoute>
          }
        />
        <Route
          path="account"
          element={
            <RequireAuth>
              <AccountLayout />
            </RequireAuth>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="deposit" element={<Deposit />} />
          <Route path="withdrawal" element={<Withdrawal />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="promotions" element={<AccountPromotions />} />
          <Route path="verify" element={<VerifyAccount />} />
          <Route path="responsible-gambling" element={<ResponsibleGambling />} />
          <Route path="messages" element={<AccountMessages />} />
          <Route path="others" element={<Navigate to="/account/others/personal" replace />} />
          <Route path="others/:section" element={<Others />} />
          {/* La información personal vive ahora en Otros (como en frontend/). */}
          <Route path="personal-information" element={<Navigate to="/account/others/personal" replace />} />
        </Route>
        <Route
          path="poker"
          element={
            <SectionRoute section="poker">
              <Poker />
            </SectionRoute>
          }
        />
        <Route
          path="virtual"
          element={
            <SectionRoute section="virtual">
              <Virtual />
            </SectionRoute>
          }
        />
        <Route path="promotions" element={<Promotions />} />
        <Route
          path="betting"
          element={
            <SectionRoute section="betting">
              <Betting />
            </SectionRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Route>
      {/* Jugar requiere sesión: sin ella, al abrir un juego se va al login y se vuelve aquí. */}
      <Route
        path="games/:id"
        element={
          <RequireAuth>
            <Game />
          </RequireAuth>
        }
      />
      <Route path="login" element={<Login />} />
      <Route path="register" element={<Register />} />
      <Route path="reset-password" element={<ResetPassword />} />
      {/* Rutas del frontend anterior: los emails del backend pueden enlazar aquí. */}
      <Route path="verify-email" element={<VerifyEmail />} />
      <Route path="auth/reset-password" element={<ResetPassword />} />
      <Route path="auth/verify-email" element={<VerifyEmail />} />
      <Route path="auth/forgot-password" element={<LegacyAuthRedirect to="/reset-password" />} />
      <Route path="auth/login" element={<LegacyAuthRedirect to="/login" />} />
      {/* Direcciones de cuenta del frontend anterior (enlaces guardados o del backend). */}
      <Route path="others" element={<LegacyAuthRedirect to="/account/others/personal" />} />
      <Route path="others/:section" element={<LegacyOthersRedirect />} />
      <Route path="personal-information" element={<LegacyAuthRedirect to="/account/others/personal" />} />
      <Route path="auth/register" element={<LegacyAuthRedirect to="/register" />} />
    </Routes>
  )
}

export default App
