import { request } from './client'

// Endpoints de autenticación (API.md §2 "Autenticación"). Ninguno necesita
// Bearer salvo /my-profile, por eso se envían con `auth: false`.

/** POST /auth — `username` acepta usuario o email. Devuelve `Token`, `Id`, `Sitefk`. */
export function loginRequest({ username, password, token }) {
  return request('/auth', {
    method: 'POST',
    auth: false,
    json: { username, password, token: token || undefined },
  })
}

/** POST /auth/register — si la respuesta trae `Token`, el registro deja la sesión iniciada. */
export function registerRequest({ username, email, password, token, ref, invite }) {
  return request('/auth/register', {
    method: 'POST',
    auth: false,
    json: {
      username,
      email: email || undefined,
      password,
      token: token || undefined,
      ref: ref || undefined,
      invite: invite || undefined,
    },
  })
}

/** POST /auth/forgot-password — la respuesta es genérica exista o no la cuenta. */
export function forgotPasswordRequest(email) {
  return request('/auth/forgot-password', { method: 'POST', auth: false, json: { email } })
}

/** POST /auth/reset-password — con el token que llega en el enlace del email. */
export function resetPasswordRequest({ token, password, passwordConfirmation }) {
  return request('/auth/reset-password', {
    method: 'POST',
    auth: false,
    json: { token, password, password_confirmation: passwordConfirmation },
  })
}

/** GET /my-profile — perfil y saldo del jugador autenticado. */
export function fetchProfile({ signal } = {}) {
  return request('/my-profile', { signal })
}

/** POST /auth/verify-email — con el token del enlace que llega por email. */
export function verifyEmailRequest(token) {
  return request('/auth/verify-email', { method: 'POST', auth: false, json: { token } })
}

/** POST /auth/resend-verification — la respuesta es genérica exista o no la cuenta. */
export function resendVerificationRequest(email) {
  return request('/auth/resend-verification', { method: 'POST', auth: false, json: { email } })
}

/**
 * PUT /my-profile — datos personales y/o cambio de contraseña. Campos que entiende
 * el backend (como el frontend oficial): first_name, last_name, birth_date, phone,
 * country, city, address y, para la contraseña, password (actual), new_pwd, conf_new_pwd.
 */
export function updateProfileRequest(payload) {
  return request('/my-profile', { method: 'PUT', json: payload })
}
