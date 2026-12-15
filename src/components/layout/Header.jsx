import { useEffect, useRef, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'

import { useAuth } from '../../auth/AuthContext'
import { useLogoutConfirm } from '../../auth/LogoutConfirm'
import { mainNav } from '../../config/navigation'
import { useBalance } from '../../hooks/useBalance'
import { useChangeLanguage } from '../../hooks/useChangeLanguage'
import { useUnreadMessages } from '../../hooks/useUnreadMessages'
import { useSiteNavigation } from '../../site/navigation'
import { useLanguage } from '../../i18n/LanguageContext'
import Logo from '../ui/Logo'

const desktopLinkClass = ({ isActive }) =>
  [
    'flex items-center space-x-1.5 whitespace-nowrap rounded-full px-2 py-1.5 text-[11px] tracking-wider transition-all duration-150 xl:space-x-2 xl:px-3.5 xl:text-xs',
    isActive
      ? 'bg-velora-red font-semibold text-velora-text shadow-md shadow-velora-ruby/20'
      : 'font-medium text-zinc-300 hover:bg-white/[0.05] hover:text-velora-text',
  ].join(' ')

const mobileLinkClass = ({ isActive }) =>
  [
    'flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-widest transition-all',
    isActive
      ? 'border border-velora-ruby/30 bg-velora-ruby/15 text-velora-ruby'
      : 'text-zinc-300 hover:bg-white/5 hover:text-velora-text',
  ].join(' ')

function Header() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [languageOpen, setLanguageOpen] = useState(false)
  const [languageMenuOpen, setLanguageMenuOpen] = useState(false)
  const { language, t } = useLanguage()
  // Con sesión, cambiar de idioma también lo guarda en la cuenta.
  const { options: languages, changeLanguage } = useChangeLanguage()
  const { visibleKeys, homeRoute } = useSiteNavigation()
  const { isAuthenticated } = useAuth()
  // Menú principal en el orden y con las secciones que marca el backoffice.
  // Promociones solo aparece con sesión, como en frontend/ (la página /promotions
  // sigue abierta para que funcionen los enlaces de invitación).
  const navItems = visibleKeys
    .filter((key) => key !== 'bonus' || isAuthenticated)
    .map((key) => mainNav.find((item) => item.key === key))
    .filter(Boolean)
    .map((item) => (item.key === 'home' ? { ...item, to: homeRoute } : item))
  const balance = useBalance()
  const unreadMessages = useUnreadMessages()
  const unreadLabel = unreadMessages > 99 ? '99+' : String(unreadMessages)
  const messagesLabel =
    unreadMessages > 0 ? `${t('Messages')} (${unreadMessages} ${t('unread')})` : t('Messages')
  const { requestLogout } = useLogoutConfirm()
  const navRef = useRef(null)
  const dragRef = useRef({ dragging: false, startX: 0, scrollLeft: 0, moved: false })

  const closeMenu = () => {
    setMenuOpen(false)
    setLanguageMenuOpen(false)
  }

  useEffect(() => {
    if (!menuOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key !== 'Escape') return
      setMenuOpen(false)
      setLanguageMenuOpen(false)
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [menuOpen])

  const handleLogout = () => {
    closeMenu()
    requestLogout()
  }

  const handleDragStart = (event) => {
    dragRef.current = {
      dragging: true,
      startX: event.clientX,
      scrollLeft: navRef.current?.scrollLeft ?? 0,
      moved: false,
    }
  }

  const handleDragMove = (event) => {
    if (!dragRef.current.dragging || !navRef.current) return

    const distance = event.clientX - dragRef.current.startX
    if (Math.abs(distance) > 4) dragRef.current.moved = true
    navRef.current.scrollLeft = dragRef.current.scrollLeft - distance
  }

  const handleDragEnd = () => {
    dragRef.current.dragging = false
  }

  const handleNavClick = (event) => {
    if (!dragRef.current.moved) return
    event.preventDefault()
    event.stopPropagation()
    dragRef.current.moved = false
  }

  return (
    <>
      <header
        className="subtle-glass sticky top-0 z-50 flex h-16 items-center justify-between border-b border-white/[0.08] px-3 shadow-2xl backdrop-blur-md sm:px-4 lg:px-6"
        data-purpose="main-header"
      >
        <div className="flex min-w-0 flex-1 items-center gap-3 xl:gap-4">
          <div className="shrink-0">
            <Logo className="h-7 sm:h-9" />
          </div>

          <div className="hidden min-w-0 flex-1 items-center lg:flex">
            <nav
              ref={navRef}
              onMouseDown={handleDragStart}
              onMouseMove={handleDragMove}
              onMouseUp={handleDragEnd}
              onMouseLeave={handleDragEnd}
              onDragStart={(event) => event.preventDefault()}
              onClickCapture={handleNavClick}
              className="no-scrollbar flex min-w-0 flex-1 cursor-grab select-none items-center space-x-0.5 overflow-x-auto active:cursor-grabbing"
              data-purpose="main-nav"
            >
              {navItems.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.end} className={desktopLinkClass} draggable={false}>
                  {({ isActive }) => (
                    <>
                      <span className={isActive ? 'text-velora-text' : 'text-velora-muted'} aria-hidden="true">
                        <i className={`${item.icon} text-[13px]`} />
                      </span>
                      <span>{t(item.label).toUpperCase()}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        <div className="flex shrink-0 items-center space-x-1.5 sm:space-x-3" data-purpose="user-actions">
          {isAuthenticated && (
            <Link
              to="/account/messages"
              aria-label={messagesLabel}
              title={messagesLabel}
              className="relative hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition duration-150 hover:bg-white/[0.08] hover:text-velora-text lg:flex"
            >
              <i className="fa-regular fa-envelope text-sm" aria-hidden="true" />
              {unreadMessages > 0 && (
                <span
                  className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-velora-red px-1 text-[9px] font-bold leading-none text-velora-text ring-2 ring-velora-black"
                  aria-hidden="true"
                >
                  {unreadLabel}
                </span>
              )}
            </Link>
          )}

          {isAuthenticated ? (
            <Link
              to="/account/deposit"
              aria-label={`${t('Balance')}: ${balance.format(balance.total)}. ${t('Deposit')}`}
              className="flex items-center rounded-full border border-white/10 bg-velora-card py-1 pl-2.5 pr-1 shadow-inner transition hover:border-white/20 sm:pl-3.5"
              data-purpose="balance"
            >
              <span className="mr-2 flex items-center gap-1.5 sm:mr-3 sm:gap-2">
                <i className="fa-solid fa-wallet text-xs text-zinc-300" aria-hidden="true" />
                <span className="whitespace-nowrap text-[11px] font-bold tracking-wide text-velora-text sm:text-xs">
                  {balance.format(balance.total)}
                </span>
              </span>
              <span className="flex items-center gap-1 rounded-full bg-gradient-to-r from-velora-red to-velora-ruby px-2 py-1 text-[11px] font-bold text-velora-text shadow-md shadow-velora-ruby/30 sm:px-3 sm:text-xs">
                <i className="fa-solid fa-plus text-[10px]" aria-hidden="true" />
                <span className="hidden sm:inline">{t('Deposit')}</span>
              </span>
            </Link>
          ) : (
            <div className="flex items-center gap-1 sm:gap-2" data-purpose="auth-actions">
              <Link
                to="/login"
                className="whitespace-nowrap rounded-full border border-white/15 bg-white/[0.04] px-2 py-1.5 text-[9px] font-bold uppercase tracking-wide text-zinc-200 transition duration-200 hover:border-white/30 hover:bg-white/[0.08] hover:text-velora-text sm:px-3.5 sm:text-[11px] sm:tracking-wider"
              >
                {t('Login')}
              </Link>
              <Link
                to="/register"
                className="whitespace-nowrap rounded-full bg-gradient-to-r from-velora-red to-velora-ruby px-2 py-1.5 text-[9px] font-bold uppercase tracking-wide text-velora-text shadow-md shadow-velora-ruby/30 transition duration-200 hover:brightness-110 sm:px-3.5 sm:text-[11px] sm:tracking-wider"
              >
                {t('Register')}
              </Link>
            </div>
          )}

          <div className="relative hidden lg:flex">
            <button
              type="button"
              onClick={() => setLanguageOpen((open) => !open)}
              aria-label="Seleccionar idioma"
              aria-haspopup="listbox"
              aria-expanded={languageOpen}
              className="flex h-9 items-center gap-1 rounded-full cursor-pointer border border-white/10 bg-white/[0.04] px-2.5 text-zinc-300 transition hover:bg-white/[0.08] hover:text-velora-text sm:gap-1.5 sm:px-3"
            >
              <i className="fa-solid fa-globe text-sm" aria-hidden="true" />
              <span className="text-[10px] font-bold uppercase tracking-wider">{language}</span>
            </button>

            {languageOpen && (
              <div
                role="listbox"
                aria-label="Idioma"
                className="absolute right-0 top-full z-50 mt-2 w-40 overflow-hidden rounded-xl border border-white/10 bg-velora-card p-1 shadow-2xl"
              >
                {languages.map((option) => (
                  <button
                    key={option.code}
                    type="button"
                    role="option"
                    aria-selected={language === option.code}
                    onClick={() => {
                      changeLanguage(option.code)
                      setLanguageOpen(false)
                    }}
                    className={
                      language === option.code
                        ? 'flex w-full items-center justify-between rounded-lg bg-velora-red px-3 py-2 text-xs font-semibold text-velora-text'
                        : 'flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium text-zinc-300 transition hover:bg-white/5 hover:text-velora-text'
                    }
                  >
                    <span className="flex items-center gap-2">
                      <i className="fa-solid fa-globe" aria-hidden="true" />
                      {option.label}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-wider">{option.code}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {isAuthenticated && (
            <Link
              to="/account"
              aria-label="Cuenta de usuario"
              className="hidden h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-[#181820] text-zinc-300 transition-all duration-150 hover:border-white/30 hover:text-velora-text lg:flex"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </Link>
          )}

          {isAuthenticated && (
            <button
              type="button"
              onClick={handleLogout}
              aria-label={t('Logout')}
              title={t('Logout')}
              className="hidden h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition duration-150 hover:border-velora-red/50 hover:bg-velora-red/10 hover:text-velora-red-light lg:flex"
            >
              <i className="fa-solid fa-arrow-right-from-bracket text-sm" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Abrir menú"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] text-zinc-300 transition hover:bg-white/[0.08] hover:text-velora-text lg:hidden"
          >
            <i className="fa-solid fa-bars" aria-hidden="true" />
          </button>
        </div>
      </header>

      <div
        className={`fixed inset-0 z-[60] lg:hidden ${menuOpen ? 'pointer-events-auto' : 'pointer-events-none'}`}
        aria-hidden={!menuOpen}
      >
        <div
          onClick={closeMenu}
          aria-hidden="true"
          className={`absolute inset-0 bg-black/80 backdrop-blur-md transition-opacity duration-300 ease-out ${
            menuOpen ? 'opacity-100' : 'opacity-0'
          }`}
        />

        <div
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Menú de navegación"
          className={`absolute inset-y-0 right-0 flex w-[86%] max-w-sm flex-col overflow-y-auto overscroll-contain border-l border-white/10 bg-velora-black p-6 shadow-2xl transition-transform duration-300 ease-out ${
            menuOpen ? 'translate-x-0' : 'translate-x-full'
          }`}
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-6">
            <Logo className="h-7" />
            <button
              type="button"
              onClick={closeMenu}
              aria-label="Cerrar menú"
              className="flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-white/5 text-zinc-300 transition-colors hover:text-velora-text"
            >
              <i className="fa-solid fa-xmark text-lg" aria-hidden="true" />
            </button>
          </div>

          <nav className="flex flex-col space-y-2 py-6">
            {navItems.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className={mobileLinkClass} onClick={closeMenu}>
                <i className={`${item.icon} w-4 text-center`} aria-hidden="true" />
                <span>{t(item.label)}</span>
              </NavLink>
            ))}
            {isAuthenticated && (
              <Link
                to="/account"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-widest text-zinc-300 transition-all hover:bg-white/5 hover:text-velora-text"
              >
                <i className="fa-regular fa-user w-4 text-center" aria-hidden="true" />
                <span>{t('Profile')}</span>
              </Link>
            )}
            {isAuthenticated && (
              <Link
                to="/account/messages"
                onClick={closeMenu}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-widest text-zinc-300 transition-all hover:bg-white/5 hover:text-velora-text"
              >
                <i className="fa-regular fa-envelope w-4 text-center" aria-hidden="true" />
                <span>{t('Messages')}</span>
                {unreadMessages > 0 && (
                  <span className="ml-auto rounded-full bg-velora-red px-2 py-0.5 text-[10px] font-bold tracking-normal text-velora-text">
                    {unreadLabel}
                  </span>
                )}
              </Link>
            )}
            {isAuthenticated && (
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-semibold uppercase tracking-widest text-zinc-300 transition-all hover:bg-white/5 hover:text-velora-text"
              >
                <i className="fa-solid fa-arrow-right-from-bracket w-4 text-center" aria-hidden="true" />
                <span>{t('Logout')}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setLanguageMenuOpen((open) => !open)}
              aria-expanded={languageMenuOpen}
              className="flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-widest text-zinc-300 transition-all hover:bg-white/5 hover:text-velora-text"
            >
              <span className="flex items-center gap-3">
                <i className="fa-solid fa-globe w-4 text-center" aria-hidden="true" />
                <span>{t('Language')}</span>
              </span>
              <span className="flex items-center gap-2 text-[11px] font-bold text-velora-muted">
                {language}
                <i className={`fa-solid fa-chevron-${languageMenuOpen ? 'up' : 'down'} text-[10px]`} aria-hidden="true" />
              </span>
            </button>

            {languageMenuOpen && (
              <div className="ml-7 grid grid-cols-2 gap-2 pb-2">
                {languages.map((option) => (
                  <button
                    key={option.code}
                    type="button"
                    onClick={() => {
                      changeLanguage(option.code)
                      setLanguageMenuOpen(false)
                    }}
                    aria-pressed={language === option.code}
                    className={
                      language === option.code
                        ? 'flex items-center justify-center gap-2 rounded-lg bg-velora-red px-3 py-2 text-xs font-semibold text-velora-text'
                        : 'flex items-center justify-center gap-2 rounded-lg border border-white/10 px-3 py-2 text-xs font-semibold text-zinc-300 transition hover:bg-white/5 hover:text-velora-text'
                    }
                  >
                    <i className="fa-solid fa-globe" aria-hidden="true" />
                    {option.label}
                  </button>
                ))}
              </div>
            )}
          </nav>
        </div>
      </div>
    </>
  )
}

export default Header
