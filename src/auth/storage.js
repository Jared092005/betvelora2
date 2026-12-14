// Sesión persistida en localStorage, con la misma forma que usa el frontend
// oficial (ver API.md): { token, userId, siteId, timestamp }.
const AUTH_KEY = 'auth'
const USER_KEY = 'auth-user'

function readJson(key) {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

function writeJson(key, value) {
  try {
    if (value) window.localStorage.setItem(key, JSON.stringify(value))
    else window.localStorage.removeItem(key)
  } catch {
    // Almacenamiento no disponible (modo privado): la sesión vive solo en memoria.
  }
}

export function getStoredAuth() {
  const auth = readJson(AUTH_KEY)
  return auth?.token ? auth : null
}

export function setStoredAuth(auth) {
  writeJson(AUTH_KEY, auth)
}

/** Último perfil conocido: permite pintar la cabecera al recargar sin esperar a /my-profile. */
export function getStoredUser() {
  return readJson(USER_KEY)
}

export function setStoredUser(user) {
  writeJson(USER_KEY, user)
}

export function clearStoredAuth() {
  writeJson(AUTH_KEY, null)
  writeJson(USER_KEY, null)
}
