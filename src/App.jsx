import { Navigate, Route, Routes, useLocation } from 'react-router-dom'

import RequireAuth from './components/auth/RequireAuth'
import Layout from './components/layout/Layout'
import Game from './pages/Game'
import AccountLayout from './pages/account/AccountLayout'
import AccountMessages from './pages/account/Messages'
import Dashboard from './pages/account/Dashboard'
import Deposit from './pages/account/Deposit'
import PersonalInformation from './pages/account/PersonalInformation'
import AccountPromotions from './pages/account/Promotions'
import ResponsibleGambling from './pages/account/ResponsibleGambling'
import Transactions from './pages/account/Transactions'
import VerifyAccount from './pages/account/VerifyAccount'
import Withdrawal from './pages/account/Withdrawal'
import Casino from './pages/Casino'
import CasinoLive from './pages/CasinoLive'
import CrashGames from './pages/CrashGames'
import Home from './pages/Home'
import NotFound from './pages/NotFound'
import Poker from './pages/Poker'
import Promotions from './pages/Promotions'
import Login from './pages/auth/Login'
import Register from './pages/auth/Register'
import ResetPassword from './pages/auth/ResetPassword'
import Virtual from './pages/Virtual'

// Conserva la query (?next=, ?ref=, ?invite=…) al pasar de /auth/x a /x.
function LegacyAuthRedirect({ to }) {
  const { search } = useLocation()
  return <Navigate to={`${to}${search}`} replace />
}

function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Home />} />
        <Route path="casino" element={<Casino />} />
        <Route path="casino-live" element={<CasinoLive />} />
        <Route path="crash-games" element={<CrashGames />} />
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
          <Route path="personal-information" element={<PersonalInformation />} />
        </Route>
        <Route path="poker" element={<Poker />} />
        <Route path="virtual" element={<Virtual />} />
        <Route path="promotions" element={<Promotions />} />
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
      <Route path="auth/reset-password" element={<ResetPassword />} />
      <Route path="auth/forgot-password" element={<LegacyAuthRedirect to="/reset-password" />} />
      <Route path="auth/login" element={<LegacyAuthRedirect to="/login" />} />
      <Route path="auth/register" element={<LegacyAuthRedirect to="/register" />} />
    </Routes>
  )
}

export default App
