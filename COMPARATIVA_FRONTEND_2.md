# Comparativa 2: `frontend/` (legacy) vs. proyecto actual (`src/`)

> Estado tras conectar los 8 puntos de la primera comparativa (`COMPARATIVA_FRONTEND.md`).
> Análisis de solo lectura del código a fecha de hoy.
> **Probado** = comprobado en Chrome (con la API real o simulando sus respuestas).
> Nada se ha probado aún con una **cuenta real**: las formas de las respuestas privadas
> están deducidas del código de `frontend/`.

---

## 1. Resumen

| | Primera comparativa | Ahora |
|---|---|---|
| Catálogo de juegos | ✅ API real | ✅ API real (sin cambios) |
| Login / registro / sesión | ❌ Solo UI | ✅ Conectado |
| Lanzar un juego (iframe) | ❌ Portada estática | ✅ Conectado |
| Saldo y perfil | ❌ `0.00 €` fijo | ✅ Real y refrescado |
| Favoritos / "Mis juegos" | ⚠️ Solo `localStorage` | ✅ En la cuenta |
| Cajero (depósito / retirada) | ❌ Solo UI | ✅ Conectado |
| Transacciones, mensajes, límites, KYC | ❌ Solo UI | ✅ Conectado |
| Bonos y promociones | ❌ Banners inventados | ✅ Reales (hoy no hay ofertas activas) |
| Configuración del sitio (menú, idiomas, SEO…) | ❌ Todo fijo | ✅ Desde el backoffice |
| **Datos personales** | ❌ Solo UI | ❌ **Sigue sin conectar** |

**En una frase:** todo lo que en `frontend/` es imprescindible para jugar y mover dinero ya está conectado. Lo que falta son extras (login social, conversión de moneda, notificaciones…) y **una pantalla básica: Datos personales**.

| Métrica | Antes | Ahora |
|---|---|---|
| Código en `src/` | ~5.600 líneas | ~11.500 líneas |
| Dependencias de producción | 6 | 6 (ninguna añadida) |
| Endpoints de la API usados | 4 (solo juegos) | ~35 |
| Variables de entorno | 2 | 4 (`VITE_INTEGRATION_URL`, `VITE_WINNERS_PATH`) |

---

## 2. Estado por área

Leyenda: ✅ igual o mejor que `frontend/` · ⚠️ parcial · ❌ no hecho

### 2.1 Sesión

| Funcionalidad | Estado | Notas |
|---|---|---|
| Login (`POST /auth`) con `?next=` | ✅ | Probado el error de credenciales contra la API real |
| Registro (`POST /auth/register`) | ✅ | Respeta `access.global` (sin email); envía `ref` e `invite` de la URL |
| Recuperar / restablecer contraseña | ✅ | Acepta los enlaces antiguos `/auth/reset-password?token=` |
| Turnstile | ✅ | Solo si el backoffice lo activa (hoy desactivado) |
| Token en cada petición + 401 → cierre de sesión | ✅ | Probado: token inválido → 401 → sesión cerrada |
| Comprobación periódica de sesión | ✅ | Cada 30 s y al volver a la pestaña; sincronizado entre pestañas |
| Rutas protegidas | ✅ | `/account/*` y `/games/:id` |
| Logout con confirmación y aviso | ✅ | Extra que `frontend/` no tiene |
| Verificar email / reenviar verificación | ✅ | `/verify-email?token=` (también `/auth/verify-email`); reenvío desde la misma pantalla y enlace en el login |
| Login con Google / Facebook | ❌ | Hoy desactivado en el backoffice |
| Código de afiliado persistente (30 días) | ⚠️ | Se envía si viene en la URL del registro, pero no se guarda si el visitante navega antes |
| Redirección de usuarios del backoffice (`admin_redirect`) | ✅ | |

### 2.2 Juego

| Funcionalidad | Estado | Notas |
|---|---|---|
| Lanzar en iframe (`{INTEGRATION_URL}/launch/{token}/{id}`) | ✅ | Probado que el servidor de integración responde |
| Sin sesión → login y vuelta al juego | ✅ | Probado |
| Juego no disponible en tu moneda | ✅ | Muestra monedas compatibles (sin conversión) |
| Tiempo de carga agotado → reintentar | ✅ | 15 s, como `frontend/` |
| Ayuda "¿Problemas al cargar?" | ✅ | |
| Saldo en vivo (cada 20 s) y aviso de saldo 0 | ✅ | |
| Pantalla completa | ✅ | Sin bloqueo de orientación en móvil |
| Juegos recomendados (`/games/{id}/recommended`) | ⚠️ | Se muestran "Más de este proveedor" |
| Tus últimas ganancias en el juego (`/player-games/wins`) | ❌ | |
| Modal previo al juego / "Jugar gratis" | ❌ | En `frontend/` está oculto (no hay demo) |
| Botón Compartir | ❌ | Existe en el diseño pero no hace nada |

### 2.3 Perfil, saldo y cuenta

| Funcionalidad | Estado | Notas |
|---|---|---|
| Saldo en Header, Dashboard, cajero y juego | ✅ | Moneda y decimales del perfil; "—" mientras carga |
| Desglose (retirable / bono / no retirable / bloqueado) | ✅ | |
| Dashboard: favoritos y promociones | ✅ | |
| Dashboard: sesiones de juego (`/player-sessions`) | ❌ | Tarjeta vacía fija |
| **Datos personales (`PUT /my-profile`)** | ❌ | **Los dos formularios hacen `preventDefault` y no envían nada; tampoco se rellenan con el perfil** |
| Idioma y moneda de la cuenta (`/my-profile/locale`) | ❌ | |
| Monederos y conversión (`/my-profile/wallets/convert`) | ❌ | |

### 2.4 Favoritos y "Mis juegos"

| Funcionalidad | Estado | Notas |
|---|---|---|
| Corazones desde `/player-games/favorite-ids` | ✅ | Estado "indeterminado" mientras cargan, como `frontend/` |
| Marcar / desmarcar con deshacer si falla | ✅ | |
| Favoritos de invitado → se suben al iniciar sesión | ✅ | |
| Listas "Mis favoritos" y "Mis juegos" paginadas | ✅ | `/player-games/favorites` y `/player-games/played` |

### 2.5 Cajero

| Funcionalidad | Estado | Notas |
|---|---|---|
| Métodos, mínimos y máximos reales | ✅ | |
| Campos dinámicos por método | ✅ | Mismas reglas que el backend (Luhn, caducidad, teléfono…) |
| Confirmación antes de enviar | ✅ | |
| Redirección a pasarela (`redirect_url`) | ✅ | |
| Errores por código y reintento solo si el servidor lo permite | ✅ | |
| Límite por saldo retirable | ✅ | |
| Retirada a tarjeta (tarjeta activa o escrita) | ✅ | |
| Aviso de tarjeta nueva (activar / descartar) | ✅ | |
| Gestionar varias tarjetas guardadas | ❌ | |
| Propuesta de cambio / conversión de moneda | ❌ | Solo se avisa y se listan las monedas admitidas |
| Últimos depósitos / retiradas | ✅ | |
| Campos numéricos sin flechas ni negativos | ✅ | Extra |

### 2.6 Transacciones, mensajes, límites y KYC

| Funcionalidad | Estado | Notas |
|---|---|---|
| Transacciones con filtros de tipo y estado | ✅ | El filtro de periodo se cambió por estado (la API no filtra por fecha) |
| Detalle de una transacción (`/transactions/{id}`) | ❌ | La fila ya muestra lo esencial |
| Bandeja de mensajes + lector | ✅ | Texto plano (sin HTML) |
| Contador de no leídos en el Header | ✅ | Cada 30 s y al abrir un mensaje |
| Notificaciones (`/notifications`) | ❌ | Canal distinto de los mensajes |
| Límites: listar, crear, eliminar con confirmación | ✅ | Uno por tipo, como `frontend/` |
| KYC: estado, documentos y subida multipart | ✅ | Comprobación de tipo y tamaño antes de subir |

### 2.7 Bonos y promociones

| Funcionalidad | Estado | Notas |
|---|---|---|
| Ofertas públicas (`/site/offers`) | ✅ | Hoy la API devuelve `[]`: la sección no aparece |
| Reclamar / cancelar bono | ✅ | Cancelar pide confirmación |
| Bono activo con progreso de apuesta | ✅ | |
| Historial de bonos | ✅ | |
| Enlaces de invitación (`/?invite=`) | ✅ | |
| Promociones de ejemplo inventadas | ✅ eliminadas | |
| Campo "Código de bono" | ✅ eliminado | No hay endpoint para canjearlo |

### 2.8 Configuración del sitio

| Funcionalidad | Estado | Notas |
|---|---|---|
| Menú: orden, ocultos, secciones activas, página de inicio | ✅ | Con la config actual **Póker no aparece** (no está en `structure`) |
| Revalidación cada 5 min y al volver a la pestaña | ✅ | |
| Sitio desactivado / no encontrado (403 / 404) | ✅ | Probado con 403 simulado |
| Sitio privado | ✅ | |
| Idiomas permitidos, idioma por defecto, `<html lang>` | ✅ | |
| Traducciones del backoffice | ✅ | Hoy vacías |
| SEO y manifiesto PWA | ✅ | Hoy vacíos / desactivado |
| Métodos de pago del footer | ✅ | |
| Colores y modo claro / oscuro del backoffice | ❌ a propósito | `AGENTS.md` fija los tokens de `index.css` |
| Logo, sliders, banners, redes del backoffice | ❌ | Vienen vacíos salvo el logo |
| Idiomas fr / pt / it | ❌ | El sitio los permite; la app no tiene esas traducciones |
| Apuestas deportivas (sportsbook) | ❌ | Activo en la config; no hay página `/betting` |
| Selección de marca por dominio, tema múltiple, modo Tótem | ❌ a propósito | No aplican a una sola marca |

### 2.9 Ganadores del mes

| Funcionalidad | Estado | Notas |
|---|---|---|
| Ganadores reales del sitio | ⚠️ Preparado | **Depende del backend**: no existe endpoint público. Se activa con `VITE_WINNERS_PATH` |
| ID del jugador enmascarado (`ID #8***0`) | ✅ | Probado que el ID completo no llega al HTML |
| Ganadores inventados | ✅ eliminados | |

> `frontend/` tampoco tiene ganadores del sitio: solo las ganancias del propio jugador.

---

## 3. Lo que tu proyecto hace mejor que `frontend/`

- **Una sola configuración del sitio** compartida por toda la app, con caché; `frontend/` la pide varias veces.
- **Caché de API con deduplicación** en catálogo, perfil, favoritos y configuración.
- **Sin dependencias nuevas**: todo con React, React Router y Tailwind (`frontend/` usa ~25 librerías).
- **Confirmaciones y avisos consistentes** (`ConfirmDialog` y toasts reutilizables) en logout, cajero, límites y bonos.
- **Moneda del sitio para invitados**: las ofertas públicas muestran importes con moneda aunque no haya sesión.
- **Banner de ganadores sin datos falsos** y con el ID siempre enmascarado.

---

## 4. Lo que queda, por prioridad

| # | Pendiente | Por qué importa | Endpoint |
|---|---|---|---|
| 1 | **Datos personales** | Pantalla visible en la cuenta que no guarda nada | `PUT /my-profile` |
| 2 | Sesiones de juego en el Dashboard | Tarjeta vacía fija | `/player-sessions` |
| 3 | Código de afiliado persistente | Se pierde si el visitante navega antes de registrarse | — (solo frontend) |
| 4 | Conversión de moneda / monederos | Solo si el sitio pasa a ser multimoneda | `/my-profile/wallets/convert`, `/{kind}/proposal` |
| 5 | Gestión de varias tarjetas | Cambiar la tarjeta de cobro | `/cards/activate` |
| 6 | Notificaciones | Canal adicional del operador | `/notifications` |
| 7 | Recomendados y últimas ganancias en el juego | Mejora de la pantalla de juego | `/games/{id}/recommended`, `/player-games/wins` |
| 8 | Página de apuestas deportivas | Solo si se quiere ofrecer el sportsbook | integración `/launch` |
| 9 | Botón Compartir del juego | Hoy no hace nada | — |
| 10 | Textos legales del login sin traducir ("By entering…") | Detalle de idioma | — |

---

## 5. Pendiente fuera de este proyecto

| Qué | Quién | Efecto en la web |
|---|---|---|
| Endpoint público de ganadores recientes | Backend | Al existir, se pone su ruta en `VITE_WINNERS_PATH` y el banner aparece |
| Crear promociones en el backoffice | Operador | Aparecen solas en la portada y en `/promotions` |
| Variables de entorno en el despliegue | Quien despliegue | `VITE_INTEGRATION_URL` es obligatoria para lanzar juegos |
| Prueba con una cuenta real | Tú | Confirmar las formas de las respuestas privadas (cajero, KYC, bonos…) |

---

## 6. Diferencias con `API.md` a revisar

| Tema | `API.md` dice | El código usa (como `frontend/`) |
|---|---|---|
| Lanzar juegos | "No existe endpoint de lanzamiento" | `{INTEGRATION_URL}/launch/{token}/{gameId}` (fuera de `/service`) |
| Filtro de depósitos en `/transactions` | `type=deposit` | `type=recharge` |
| Endpoints no documentados en uso | — | `/cards`, `/{deposit\|withdrawal}/availability`, `/site/translations`, `/site` (moneda) |
