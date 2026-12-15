import { createContext, useContext, useEffect, useMemo, useState } from 'react'

import { fetchSiteTranslations } from '../api/site'
import { useSiteConfig } from '../site/SiteConfigContext'

const dictionary = {
  Home: 'Inicio',
  Casino: 'Casino',
  'Casino Live': 'Casino en Vivo',
  CASINO: 'CASINO',
  'CASINO LIVE': 'CASINO EN VIVO',
  'CRASH GAMES': 'CRASH GAMES',
  POKER: 'PÓKER',
  VIRTUAL: 'VIRTUAL',
  'Crash Games': 'Crash Games',
  Poker: 'Póker',
  Virtual: 'Virtual',
  Promotions: 'Promociones',
  Profile: 'Perfil',
  Messages: 'Mensajes',
  Add: 'Añadir',
  Logout: 'Cerrar sesión',
  Language: 'Idioma',
  Spanish: 'Español',
  English: 'Inglés',
  'Search games, tables...': 'Buscar juegos, mesas...',
  'Search provider...': 'Buscar proveedor...',
  'Search...': 'Buscar...',
  'Search games...': 'Buscar juegos...',
  'Search game...': 'Buscar juego...',
  'Search live table...': 'Buscar mesa en vivo...',
  'Search crash games...': 'Buscar crash games...',
  'Search games': 'Buscar juegos',
  Categories: 'Categorías',
  Providers: 'Proveedores',
  Betting: 'Apuestas',
  Crash: 'Crash',
  Scratch: 'Scratch',
  'Top Winners of the Month': 'Ganadores del Mes',
  'Latest big wins distributed to lucky players': 'Últimas grandes victorias de jugadores afortunados',
  'View all': 'Ver todo',
  'Previous games': 'Juegos anteriores',
  'Next games': 'Juegos siguientes',
  Live: 'En vivo',
  LIVE: 'EN VIVO',
  Fresh: 'Nuevo',
  Slots: 'Tragamonedas',
  'Top performing titles': 'Títulos más populares',
  'New Games': 'Juegos nuevos',
  'All games': 'Todos los juegos',
  Favorites: 'Favoritos',
  Popular: 'Populares',
  New: 'Nuevos',
  'By Type': 'Por tipo',
  'By Provider': 'Por proveedor',
  Roulette: 'Ruleta',
  Blackjack: 'Blackjack',
  Baccarat: 'Baccarat',
  'Game Shows': 'Shows',
  'All providers': 'Todos los proveedores',
  'Play Now': 'Jugar ahora',
  'Load more games': 'Cargar más juegos',
  'Available Bonuses': 'Bonos disponibles',
  'Explore active promotions, deposit match perks, and rewarded spins':
    'Explora promociones activas, bonos de depósito y tiradas gratis',
  Bonuses: 'Bonos',
  'Available bonuses': 'Bonos disponibles',
  'Active bonuses': 'Bonos activos',
  'Bonus history': 'Historial de bonos',
  'Bonus Code': 'Código de bono',
  'Enter bonus code...': 'Ingresa el código de bono...',
  'Apply code': 'Aplicar código',
  'No bonuses available': 'No hay bonos disponibles',
  'No bonuses available at the moment.': 'No hay bonos disponibles por el momento.',
  'No active bonuses': 'No hay bonos activos',
  'Activate a bonus to see it listed here.': 'Activa un bono para verlo aquí.',
  'No bonus history': 'No hay historial de bonos',
  'Your claimed bonuses will appear here.': 'Tus bonos reclamados aparecerán aquí.',
  'Explore games': 'Explorar juegos',
  'Deposit Bonus': 'Bono de depósito',
  'Deposit $50 & Get $10': 'Deposita $50 y recibe $10',
  'Instant compensation on your first deposit': 'Compensación instantánea en tu primer depósito',
  'Claim Bonus': 'Reclamar bono',
  'Free Spins': 'Tiradas gratis',
  '20 Free Spins': '20 tiradas gratis',
  'Spin risk-free on selected titles with boosted multipliers.':
    'Gira sin riesgo en títulos seleccionados con multiplicadores aumentados.',
  'Get Spins': 'Obtener giros',
  'Welcome back.': 'Bienvenido de nuevo.',
  'Enter your credentials to access the high-stakes lobby.':
    'Ingresa tus credenciales para acceder al lobby.',
  'Email or username': 'Email o usuario',
  Password: 'Contraseña',
  'Forgot?': '¿Olvidaste?',
  'Enter the lobby': 'Entrar al lobby',
  'Join the club.': 'Únete al club.',
  'Create your account and unlock the full Velora experience.':
    'Crea tu cuenta y desbloquea la experiencia completa de Velora.',
  'Full name': 'Nombre completo',
  'Confirm password': 'Confirmar contraseña',
  'I confirm I am 18+ and accept the Terms of Service and Privacy Policy.':
    'Confirmo que soy mayor de 18 años y acepto los Términos del Servicio y la Política de Privacidad.',
  'Create account': 'Crear cuenta',
  'Already have an account?': '¿Ya tienes una cuenta?',
  'Log in': 'Iniciar sesión',
  'Reset your password': 'Restablece tu contraseña',
  'Enter your email address and we will send you a link to reset your password.':
    'Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.',
  'Email address': 'Correo electrónico',
  'Send reset link': 'Enviar enlace de restablecimiento',
  'Remembered your password?': '¿Recordaste tu contraseña?',
  'Back to Login': 'Volver al inicio de sesión',
  'Check your email': 'Revisa tu correo',
  'If an account exists for that email, we sent a reset link.':
    'Si existe una cuenta con ese correo, enviamos un enlace de restablecimiento.',
  Login: 'Iniciar sesión',
  Register: 'Registrarse',
  'My Games': 'Mis juegos',
  'My Favorites': 'Mis favoritos',
  'Popular Games': 'Juegos populares',
  '2026 VELORA | All rights reserved.': '2026 VELORA | Todos los derechos reservados.',
  'Notice: This is an advertisement for gambling services. Gambling should not be considered a solution to financial difficulties. Please read the terms and conditions carefully and gamble responsibly.':
    'Aviso: este es un anuncio de servicios de apuestas. El juego no debe considerarse una solución a dificultades financieras. Lee atentamente los términos y condiciones y juega con responsabilidad.',
  'Search Results': 'Resultados de búsqueda',
  'No results found': 'Sin resultados',
  'No messages': 'No hay mensajes',
  'No messages at the moment. Account notifications, exclusive bonuses and casino news will appear here.':
    'No tienes mensajes en este momento. Las notificaciones de cuenta, bonos exclusivos y novedades del casino aparecerán aquí.',
  'Try another name, category or provider.': 'Prueba con otro nombre, categoría o proveedor.',
  'Could not load games': 'No se pudieron cargar los juegos',
  'Check your connection and try again.': 'Revisa tu conexión e inténtalo de nuevo.',
  'Try again': 'Reintentar',
  'Loading...': 'Cargando...',
  'No recently played games yet': 'Aún no has jugado ningún juego',
  'Games you open will appear here.': 'Los juegos que abras aparecerán aquí.',
  'No slot games are available right now.': 'No hay tragamonedas disponibles por el momento.',
  'No crash games are available right now.': 'No hay crash games disponibles por el momento.',
  'No live tables are available right now.': 'No hay mesas en vivo disponibles por el momento.',
  'No new games are available right now.': 'No hay juegos nuevos disponibles por el momento.',
  'No virtual games are available right now.': 'No hay juegos virtuales disponibles por el momento.',
  'No poker games are available right now.': 'No hay juegos de póker disponibles por el momento.',
  'No related games are available right now.': 'No hay juegos relacionados disponibles por el momento.',
  'Table Games': 'Juegos de mesa',
  Lobby: 'Lobby',
  'available games': 'juegos disponibles',
  'available titles': 'títulos disponibles',
  'available live tables': 'mesas en vivo disponibles',
  Dashboard: 'Panel',
  Deposit: 'Depositar',
  Withdrawal: 'Retirar',
  Transactions: 'Transacciones',
  'Verify account': 'Verificar cuenta',
  'Responsible gambling': 'Juego responsable',
  'Personal information': 'Información personal',
  'Hi, user': 'Hola, user',
  Hi: 'Hola',
  'Refresh balance': 'Actualizar saldo',
  'Could not update the balance. Please try again.': 'No se pudo actualizar el saldo. Inténtalo de nuevo.',
  'Locked winnings': 'Ganancias bloqueadas',
  // Cuenta: transacciones, mensajes, límites y verificación
  'Deposit transaction': 'Depósito',
  'Withdrawal transaction': 'Retirada',
  '(No subject)': '(Sin asunto)',
  'All statuses': 'Todos los estados',
  'Bet': 'Apuesta',
  'Conversion': 'Conversión',
  'Could not load your limits.': 'No se pudieron cargar tus límites.',
  'Could not load your messages.': 'No se pudieron cargar tus mensajes.',
  'Could not load your verification status.': 'No se pudo cargar el estado de tu verificación.',
  'Could not open this message.': 'No se pudo abrir este mensaje.',
  'Could not remove the limit': 'No se pudo eliminar el límite',
  'Daily loss limit': 'Límite de pérdidas diario',
  'Weekly loss limit': 'Límite de pérdidas semanal',
  'Monthly loss limit': 'Límite de pérdidas mensual',
  'Date': 'Fecha',
  'Detail': 'Detalle',
  'Document uploaded': 'Documento subido',
  'End of list': 'Fin de la lista',
  'Enter a whole number of minutes.': 'Introduce un número entero de minutos.',
  'Free spin': 'Giro gratis',
  'Gamble': 'Doblar',
  'It will be reviewed shortly.': 'Se revisará en breve.',
  'Limit removed': 'Límite eliminado',
  'Limit saved': 'Límite guardado',
  'Load more': 'Cargar más',
  'Minutes': 'Minutos',
  'Next': 'Siguiente',
  'Previous': 'Anterior',
  'No transactions match these filters': 'Ningún movimiento coincide con estos filtros',
  'One or more of your documents were rejected. Please upload them again.': 'Se rechazaron uno o más de tus documentos. Vuelve a subirlos.',
  'Page': 'Página',
  'Please select a file.': 'Selecciona un archivo.',
  'Refund': 'Reembolso',
  'Remove': 'Eliminar',
  'Remove limit?': '¿Eliminar el límite?',
  'Removing this limit lifts a protection you set for yourself. Are you sure?': 'Eliminar este límite quita una protección que tú mismo te pusiste. ¿Seguro que quieres hacerlo?',
  'Select a message to read it.': 'Selecciona un mensaje para leerlo.',
  'Set on': 'Establecido el',
  'Status': 'Estado',
  'The file is larger than 5 MB.': 'El archivo supera los 5 MB.',
  'The file must be JPG, PNG or PDF.': 'El archivo debe ser JPG, PNG o PDF.',
  'Try another type or status.': 'Prueba con otro tipo o estado.',
  'Type': 'Tipo',
  'Under review': 'En revisión',
  'Unread': 'No leído',
  'unread': 'sin leer',
  'Upload': 'Subir',
  'Uploading...': 'Subiendo...',
  'Verified': 'Verificado',
  'You already have every type of limit. Remove one to set it again.': 'Ya tienes todos los tipos de límite. Elimina uno para volver a establecerlo.',
  'Your account is verified. No further documents are needed.': 'Tu cuenta está verificada. No necesitas subir más documentos.',
  'e.g. 60 min': 'p. ej. 60 min',
  'messages': 'mensajes',
  'min': 'min',
  'of': 'de',
  'Credit': 'Abono',
  'Debit': 'Cargo',
  'Transaction': 'Movimiento',
  'Payment methods': 'Métodos de pago',
  // Datos personales
  'Enter a valid phone number, with the country prefix.': 'Introduce un teléfono válido, con el prefijo del país.',
  'Include the country prefix.': 'Incluye el prefijo del país.',
  'Information updated': 'Datos actualizados',
  'Profile updated': 'Perfil actualizado',
  'The birth date cannot be in the future.': 'La fecha de nacimiento no puede ser futura.',
  'There are no changes to save.': 'No hay cambios que guardar.',
  'You must enter your current password to change it.': 'Introduce tu contraseña actual para cambiarla.',
  // Apuestas deportivas
  'Betting is not available right now': 'Las apuestas no están disponibles ahora mismo',
  'The sports section is under maintenance. Please come back later.':
    'La sección de deportes está en mantenimiento. Vuelve a intentarlo más tarde.',
  'This is taking too long to load': 'Está tardando demasiado en cargar',
  'Loading betting': 'Cargando apuestas',
  'Trouble loading this section?': '¿Problemas para cargar esta sección?',
  'Section menu': 'Menú de la sección',
  'Go back': 'Volver',
  // Verificación de email
  'Invalid or expired verification token': 'El enlace de verificación no es válido o ha caducado.',
  'Email verification': 'Verificación de email',
  'Verifying your email...': 'Verificando tu email...',
  'Email verified': 'Email verificado',
  'Your email has been verified.': 'Tu email ha sido verificado.',
  'Your email has been verified. You can now log in.': 'Tu email ha sido verificado. Ya puedes iniciar sesión.',
  'Go to my account': 'Ir a mi cuenta',
  'Invalid or expired verification link.': 'El enlace de verificación no es válido o ha caducado.',
  'You can request a new verification link below.': 'Puedes pedir un nuevo enlace de verificación aquí abajo.',
  "Didn't receive the verification email? Enter your address to resend it.": '¿No te llegó el email de verificación? Escribe tu dirección para reenviarlo.',
  "Didn't receive the verification email?": '¿No te llegó el email de verificación?',
  'If the email exists and is unverified, a verification email has been sent.': 'Si el email existe y aún no está verificado, te hemos enviado un email de verificación.',
  'Resend verification email': 'Reenviar email de verificación',
  // Bonos y promociones
  bonus: 'bono',
  'A friend invited you to join.': 'Un amigo te ha invitado a unirte.',
  'Active': 'Activo',
  'Active bonus': 'Bono activo',
  'Already active': 'Ya activo',
  'Bonus balance': 'Saldo de bono',
  'Bonus cancelled': 'Bono cancelado',
  'Bonus claimed': 'Bono reclamado',
  'Cancel bonus': 'Cancelar bono',
  'Cancel bonus?': '¿Cancelar el bono?',
  'Cancelled': 'Cancelado',
  'Cancelling...': 'Cancelando...',
  'Cashback': 'Cashback',
  'Claim it before it expires.': 'Reclámalo antes de que caduque.',
  'Claiming...': 'Reclamando...',
  'Could not cancel the bonus': 'No se pudo cancelar el bono',
  'Could not claim the bonus': 'No se pudo reclamar el bono',
  'Could not load the bonuses': 'No se pudieron cargar los bonos',
  'Deposit bonus': 'Bono de depósito',
  'Expired': 'Caducado',
  'Expires': 'Caduca',
  'If you cancel the bonus, its balance and any winnings tied to it will be lost.': 'Si cancelas el bono, perderás su saldo y las ganancias vinculadas a él.',
  'Keep bonus': 'Mantener bono',
  'Log in to see your bonuses': 'Inicia sesión para ver tus bonos',
  'Min. deposit': 'Depósito mín.',
  'No deposit bonus': 'Bono sin depósito',
  'Please try again in a moment.': 'Inténtalo de nuevo en unos momentos.',
  'Promotion': 'Promoción',
  'Sign up and claim': 'Regístrate y reclámalo',
  'This invitation is for new players.': 'Esta invitación es para jugadores nuevos.',
  'Valid for': 'Válido durante',
  'View all promotions': 'Ver todas las promociones',
  'View promotions': 'Ver promociones',
  'Wagering progress': 'Progreso de apuesta',
  'Wagering requirement': 'Requisito de apuesta',
  'Welcome bonus': 'Bono de bienvenida',
  'You already have an active bonus. Finish or cancel it to claim another one.': 'Ya tienes un bono activo. Complétalo o cancélalo para reclamar otro.',
  'Your active bonus and your bonus history will appear here.': 'Aquí aparecerán tu bono activo y tu historial de bonos.',
  'Your invitation': 'Tu invitación',
  'bonus available': 'bono disponible',
  'bonuses available': 'bonos disponibles',
  'days': 'días',
  'Promotion not available': 'Promoción no disponible',
  'This invitation link is no longer valid or does not exist.': 'Este enlace de invitación ya no es válido o no existe.',
  'Could not load this promotion': 'No se pudo cargar esta promoción',
  // Cajero (depósitos y retiradas)
  'A new card has been detected': 'Se ha detectado una tarjeta nueva',
  'Active card': 'Tarjeta activa',
  'An unexpected error occurred.': 'Se ha producido un error inesperado.',
  'Card': 'Tarjeta',
  'Card details are sent securely to the payment processor and are not stored.': 'Los datos de la tarjeta se envían de forma segura al procesador de pagos y no se guardan.',
  'Card registered, pending verification for withdrawals. It will be verified with your next deposit with this card.': 'Tarjeta registrada, pendiente de verificación para retiradas. Se verificará con tu próximo depósito con esta tarjeta.',
  'Completed': 'Completada',
  'Confirm deposit': 'Confirmar depósito',
  'Confirm withdrawal': 'Confirmar retirada',
  'Could not load the payment methods. Please try again.': 'No se pudieron cargar los métodos de pago. Inténtalo de nuevo.',
  'Could not load your cards.': 'No se pudieron cargar tus tarjetas.',
  'Could not load your transactions.': 'No se pudieron cargar tus movimientos.',
  'Could not update your card. Please try again.': 'No se pudo actualizar tu tarjeta. Inténtalo de nuevo.',
  'Country prefix': 'Prefijo del país',
  'Deposit requested': 'Depósito solicitado',
  'Deposits are not available in your currency.': 'Los depósitos no están disponibles en tu moneda.',
  'Do you want to use it as your active card?': '¿Quieres usarla como tu tarjeta activa?',
  'Enter a valid amount.': 'Introduce un importe válido.',
  'Exp.': 'Cad.',
  'Insufficient balance for this withdrawal.': 'Saldo insuficiente para esta retirada.',
  'Invalid card number': 'Número de tarjeta no válido',
  'Invalid email address': 'Correo electrónico no válido',
  'Invalid expiry date (MM/YY)': 'Fecha de caducidad no válida (MM/AA)',
  'Invalid format': 'Formato no válido',
  'Invalid option': 'Opción no válida',
  'It will be credited once the payment is confirmed.': 'Se acreditará cuando se confirme el pago.',
  'It will be paid out in': 'Se pagará en',
  'Keep my current card': 'Mantener mi tarjeta actual',
  'Loading payment methods...': 'Cargando métodos de pago...',
  'Loading your cards...': 'Cargando tus tarjetas...',
  'MM/YY': 'MM/AA',
  'Max': 'Máx.',
  'Maximum': 'Máximo',
  'Min': 'Mín.',
  'Minimum': 'Mínimo',
  'Must be a number': 'Debe ser un número',
  'No payment methods available.': 'No hay métodos de pago disponibles.',
  'No saved card yet: make a card deposit first, then you can withdraw to that card.': 'Aún no tienes ninguna tarjeta guardada: haz primero un depósito con tarjeta y después podrás retirar a esa tarjeta.',
  'No saved card: enter your card details below to withdraw.': 'No tienes tarjeta guardada: introduce los datos de tu tarjeta abajo para retirar.',
  'Not available in your currency': 'No disponible en tu moneda',
  'Payment details': 'Datos de pago',
  'Payout card': 'Tarjeta de cobro',
  'Pending': 'Pendiente',
  'Please review the highlighted fields.': 'Revisa los campos marcados.',
  'Processing...': 'Procesando...',
  'Redirecting to the payment provider...': 'Redirigiendo a la pasarela de pago...',
  'Rejected': 'Rechazada',
  'Security notice': 'Aviso de seguridad',
  'Supported currencies': 'Monedas admitidas',
  'The card details are not valid. Check them and submit again.': 'Los datos de la tarjeta no son válidos. Revísalos y vuelve a enviar.',
  'The card has expired': 'La tarjeta ha caducado',
  'The payment processor denied the withdrawal. Contact support; do not retry.': 'El procesador de pagos denegó la retirada. Contacta con soporte; no lo vuelvas a intentar.',
  'The payment processor did not answer. Your balance stays on hold until the processor confirms the withdrawal; do not submit it again.': 'El procesador de pagos no respondió. Tu saldo queda retenido hasta que el procesador confirme la retirada; no la vuelvas a enviar.',
  'The payment processor rejected the withdrawal. Check your details or use another method.': 'El procesador de pagos rechazó la retirada. Revisa tus datos o usa otro método.',
  'The withdrawal will be paid to this card.': 'La retirada se pagará en esta tarjeta.',
  'This payment method does not accept your currency. Choose another method.': 'Este método de pago no acepta tu moneda. Elige otro método.',
  'This payment method does not pay out in your currency. Choose another method.': 'Este método de pago no paga en tu moneda. Elige otro método.',
  'This same withdrawal was just submitted. Wait a few seconds before retrying.': 'Esta misma retirada se acaba de enviar. Espera unos segundos antes de reintentar.',
  'Too long': 'Demasiado largo',
  'Too short': 'Demasiado corto',
  'Use this card': 'Usar esta tarjeta',
  'We could not confirm that the payment started. If you were charged, it will show up as soon as the provider confirms it.': 'No pudimos confirmar que el pago se iniciara. Si se te cobró, aparecerá en cuanto el proveedor lo confirme.',
  'Withdrawal completed.': 'Retirada completada.',
  'Withdrawal request received. Your balance stays frozen until the payment processor confirms it.': 'Solicitud de retirada recibida. Tu saldo queda congelado hasta que el procesador de pagos la confirme.',
  'Withdrawal requested': 'Retirada solicitada',
  'Withdrawals are not available in your currency.': 'Las retiradas no están disponibles en tu moneda.',
  'You are about to deposit': 'Vas a depositar',
  'You are about to withdraw': 'Vas a retirar',
  'You can withdraw at most': 'Puedes retirar como máximo',
  'via': 'con',
  'This field is required': 'Este campo es obligatorio',
  'Enter the country prefix and the number': 'Indica el prefijo del país y el número',
  'Could not remove the game from your favorites. Please try again.': 'No se pudo quitar el juego de tus favoritos. Inténtalo de nuevo.',
  'Could not add the game to your favorites. Please try again.': 'No se pudo añadir el juego a tus favoritos. Inténtalo de nuevo.',
  'Log in to see your games': 'Inicia sesión para ver tus juegos',
  'The games you play will appear here.': 'Aquí aparecerán los juegos a los que juegues.',
  'favorite game': 'juego favorito',
  'favorite games': 'juegos favoritos',
  'Your favorite games, always one tap away.': 'Tus juegos favoritos, siempre a un toque.',
  'Game not available': 'Juego no disponible',
  'This game is not available right now.': 'Este juego no está disponible en este momento.',
  'This game is not yet available in your currency.': 'Este juego aún no está disponible en tu moneda.',
  'Available in': 'Disponible en',
  'The game could not be started. Please try again later.': 'No se pudo iniciar el juego. Inténtalo más tarde.',
  'This game is taking too long to load': 'El juego está tardando demasiado en cargar',
  'Loading game...': 'Cargando juego...',
  'Trouble loading the game?': '¿Problemas al cargar el juego?',
  'No balance': 'Sin saldo',
  'You have run out of funds. Add money to keep playing.': 'Te has quedado sin saldo. Deposita para seguir jugando.',
  'Available balance': 'Saldo disponible',
  Withdrawable: 'Retirable',
  Bonus: 'Bono',
  'Non withdrawable': 'No retirable',
  'No promotions yet': 'Aún no hay promociones',
  'Offers aimed at your account will show up here.': 'Las ofertas para tu cuenta aparecerán aquí.',
  'No sessions yet': 'Aún no hay sesiones',
  'Your recent game sessions will appear here.': 'Tus sesiones recientes aparecerán aquí.',
  'No favorites yet': 'Aún no hay favoritos',
  'Tap the heart on a game to keep it here.': 'Toca el corazón de un juego para guardarlo aquí.',
  Amount: 'Importe',
  'Payment method': 'Método de pago',
  'Deposit funds': 'Depositar fondos',
  'Secure payments': 'Pagos seguros',
  'Your transactions are protected with 256-bit SSL encryption.':
    'Tus transacciones están protegidas con cifrado SSL de 256 bits.',
  'Withdrawal method': 'Método de retiro',
  'Request withdrawal': 'Solicitar retiro',
  'Available to withdraw': 'Disponible para retirar',
  'Withdrawal requests are reviewed and processed according to the account verification status.':
    'Las solicitudes de retiro se revisan y procesan según el estado de verificación de la cuenta.',
  'No transactions yet': 'Aún no hay transacciones',
  'Your deposits, withdrawals and game activity will appear here.':
    'Tus depósitos, retiros y actividad de juego aparecerán aquí.',
  'Verify your identity': 'Verifica tu identidad',
  'Upload a valid ID and proof of address to unlock withdrawals and keep your account secure.':
    'Sube un documento de identidad válido y un comprobante de domicilio para desbloquear retiros y mantener tu cuenta segura.',
  'Upload documents': 'Subir documentos',
  'Deposit limit': 'Límite de depósito',
  'Set a daily, weekly or monthly limit for your deposits.':
    'Establece un límite diario, semanal o mensual para tus depósitos.',
  'Set limit': 'Establecer límite',
  'Session limit': 'Límite de sesión',
  'Receive a reminder after a chosen amount of play time.':
    'Recibe un recordatorio después de un tiempo de juego determinado.',
  'Self-exclusion': 'Autoexclusión',
  'Temporarily block access to your account and receive information about professional support services.':
    'Bloquea temporalmente el acceso a tu cuenta y recibe información sobre servicios de apoyo profesional.',
  'Request self-exclusion': 'Solicitar autoexclusión',
  Email: 'Email',
  Phone: 'Teléfono',
  'Date of birth': 'Fecha de nacimiento',
  'Save changes': 'Guardar cambios',
  Balance: 'Saldo',
  'Payment Method': 'Método de pago',
  'Your Details': 'Tus datos',
  'Payment confirmation will be sent to this email.': 'La confirmación del pago se enviará a este email.',
  'Optional. Country prefix + number.': 'Opcional. Prefijo de país + número.',
  Address: 'Dirección',
  'Street, avenue or number...': 'Calle, avenida o número...',
  City: 'Ciudad',
  'City...': 'Ciudad...',
  'Postal code': 'Código postal',
  Country: 'País',
  'Select country': 'Selecciona país',
  Other: 'Otro',
  Fee: 'Comisión',
  'Not applied by this method': 'No aplica con este método',
  Total: 'Total',
  'Processing time': 'Tiempo de procesamiento',
  Method: 'Método',
  'Confirmed by the operator': 'Confirmado por el operador',
  'Need help with your deposit? Contact support and we will get back to you.':
    '¿Necesitas ayuda con tu depósito? Contacta con soporte y te responderemos.',
  'Contact support': 'Contactar soporte',
  'Deposits are credited once the payment is confirmed. Amounts and limits are set by the operator.':
    'Los depósitos se acreditan cuando se confirma el pago. Los importes y límites los establece el operador.',
  'Last deposits': 'Últimos depósitos',
  'See all': 'Ver todo',
  'Withdrawable balance': 'Saldo retirable',
  'Withdrawal Method': 'Método de retiro',
  'First name': 'Nombre',
  'Last name': 'Apellidos',
  'Document type': 'Tipo de documento',
  Passport: 'Pasaporte',
  'Identity card': 'Documento de identidad',
  'Document number': 'Número de documento',
  Bank: 'Banco',
  'Type the bank name or code': 'Escribe el nombre o código del banco',
  'Choose your bank or type the code': 'Elige tu banco o escribe su código',
  'Account number': 'Número de cuenta',
  'CBU/CVU or IBAN': 'CBU/CVU o IBAN',
  'Enter the account number for your bank.': 'Ingresa el número de cuenta de tu banco.',
  'Type of account': 'Tipo de cuenta',
  Savings: 'Ahorros',
  Checking: 'Corriente',
  'You receive': 'Recibes',
  'Last withdrawals': 'Últimos retiros',
  'Withdrawals are reviewed before they are paid out. Contact support if you need help.':
    'Los retiros se revisan antes de pagarse. Contacta con soporte si necesitas ayuda.',
  'Account verification may be required before a withdrawal is approved. Limits are set by the operator.':
    'Puede ser necesaria la verificación de la cuenta antes de aprobar un retiro. Los límites los establece el operador.',
  'Transaction history': 'Historial de transacciones',
  All: 'Todos',
  Deposits: 'Depósitos',
  Withdrawals: 'Retiros',
  'Bets / Casino': 'Apuestas / Casino',
  Period: 'Período',
  'Last 30 days': 'Últimos 30 días',
  'Last 7 days': 'Últimos 7 días',
  'Last 90 days': 'Últimos 90 días',
  'All time': 'Todo el tiempo',
  Showing: 'Mostrando',
  transactions: 'transacciones',
  'Your deposits, withdrawals and bets will show up here once you start playing.':
    'Tus depósitos, retiros y apuestas aparecerán aquí cuando empieces a jugar.',
  'Make a deposit': 'Hacer un depósito',
  'Account verification (KYC)': 'Verificación de cuenta (KYC)',
  Unverified: 'No verificado',
  'To comply with regulations, we need to verify your identity. Please upload the following documents.':
    'Para cumplir con la normativa, necesitamos verificar tu identidad. Sube los siguientes documentos.',
  'Required documents': 'Documentos requeridos',
  'Identity document (ID / Passport)': 'Documento de identidad (DNI / Pasaporte)',
  'Proof of address (utility bill / bank statement)': 'Comprobante de domicilio (factura / extracto bancario)',
  'Selfie with ID': 'Selfie con documento',
  'Front and back, all four corners visible.': 'Frente y reverso, con las cuatro esquinas visibles.',
  'Issued within the last 3 months.': 'Emitido en los últimos 3 meses.',
  'Your face and the document in the same photo.': 'Tu rostro y el documento en la misma foto.',
  'Not uploaded': 'No subido',
  'Upload a document': 'Subir un documento',
  File: 'Archivo',
  'Choose file': 'Seleccionar archivo',
  'No file selected': 'Ningún archivo seleccionado',
  'JPG, PNG or PDF, up to 5 MB.': 'JPG, PNG o PDF, hasta 5 MB.',
  'Upload document': 'Subir documento',
  'Documents are reviewed manually and may take up to 72 hours.':
    'Los documentos se revisan manualmente y pueden tardar hasta 72 horas.',
  'Responsible Gambling Limits': 'Límites de juego responsable',
  'Set limits to control your spending and playing time. Decreasing a limit takes effect immediately; increases require a 24-hour waiting period.':
    'Establece límites para controlar tu gasto y tiempo de juego. Bajar un límite se aplica de inmediato; subirlo requiere una espera de 24 horas.',
  'Your active limits': 'Tus límites activos',
  'You have no limits set yet.': 'Aún no tienes límites establecidos.',
  'Add a new limit': 'Agregar un nuevo límite',
  'Limit type': 'Tipo de límite',
  'Daily deposit limit': 'Límite de depósito diario',
  'Weekly deposit limit': 'Límite de depósito semanal',
  'Monthly deposit limit': 'Límite de depósito mensual',
  'Session time limit': 'Límite de tiempo de sesión',
  'Loss limit': 'Límite de pérdidas',
  'e.g. 50 €': 'ej. 50 €',
  'Lowering a limit applies right away. Raising it only applies after 24 hours.':
    'Bajar un límite se aplica de inmediato. Subirlo solo se aplica después de 24 horas.',
  'Save limit': 'Guardar límite',
  'Keep your account details up to date.': 'Mantén actualizados los datos de tu cuenta.',
  'User profile': 'Perfil de usuario',
  Username: 'Nombre de usuario',
  'Current password': 'Contraseña actual',
  'Only needed if you are changing your password.': 'Solo es necesario si vas a cambiar tu contraseña.',
  'New password': 'Nueva contraseña',
  'Confirm new password': 'Confirmar nueva contraseña',
  'Personal data': 'Datos personales',
  'Birth date': 'Fecha de nacimiento',
  Save: 'Guardar',
  'View game': 'Ver juego',
  'More from': 'Más de',
  'Game preview': 'Vista previa del juego',
  'Launch game': 'Jugar ahora',
  'Game not found': 'Juego no encontrado',
  'Back to casino': 'Volver al casino',
  Back: 'Volver',
  Favorite: 'Favorito',
  Help: 'Ayuda',
  Share: 'Compartir',
  Fullscreen: 'Pantalla completa',
  'Exit fullscreen': 'Salir de pantalla completa',
  'View all winners': 'Ver todos los ganadores',
  // Sesión (login, registro, recuperación de contraseña)
  '8-20 characters, with at least one letter and one number.': 'Entre 8 y 20 caracteres, con al menos una letra y un número.',
  'Account created. You can now log in.': 'Cuenta creada. Ya puedes iniciar sesión.',
  'All fields are required.': 'Todos los campos son obligatorios.',
  'Choose a new password for your account.': 'Elige una nueva contraseña para tu cuenta.',
  'Complete the security check.': 'Completa la verificación de seguridad.',
  'Could not create the account. Please try again.': 'No se pudo crear la cuenta. Inténtalo de nuevo.',
  'Could not log in. Please try again.': 'No se pudo iniciar sesión. Inténtalo de nuevo.',
  'Could not send the link. Please try again.': 'No se pudo enviar el enlace. Inténtalo de nuevo.',
  'Could not update the password. The link may have expired.': 'No se pudo actualizar la contraseña. Puede que el enlace haya caducado.',
  'Creating account...': 'Creando cuenta...',
  'Enter your email address.': 'Introduce tu correo electrónico.',
  'Enter your username or email and your password.': 'Introduce tu usuario o email y tu contraseña.',
  'Logging in...': 'Iniciando sesión...',
  'Password must be 8-20 characters and contain at least one letter and one number.': 'La contraseña debe tener entre 8 y 20 caracteres y contener al menos una letra y un número.',
  'Password updated': 'Contraseña actualizada',
  'Passwords do not match.': 'Las contraseñas no coinciden.',
  'Please enter a valid email address.': 'Introduce un correo electrónico válido.',
  'Saving...': 'Guardando...',
  'Sending...': 'Enviando...',
  'Update password': 'Actualizar contraseña',
  'You can now log in with your new password.': 'Ya puedes iniciar sesión con tu nueva contraseña.',
  'You must confirm you are 18+ and accept the terms.': 'Debes confirmar que eres mayor de 18 años y aceptar las condiciones.',
  'Your session has ended. Please log in again.': 'Tu sesión ha terminado. Vuelve a iniciar sesión.',
  'Your username': 'Tu nombre de usuario',
  'Log out?': '¿Cerrar sesión?',
  'You are about to log out of your account.': 'Estás a punto de cerrar la sesión de tu cuenta.',
  'Logged out': 'Sesión cerrada',
  'You have logged out successfully.': 'Has cerrado sesión correctamente.',
  'Cancel': 'Cancelar',
  'Close': 'Cerrar',
}

const LanguageContext = createContext(null)

// Idiomas que esta app tiene traducidos. El sitio puede permitir más (fr, pt, it…),
// pero solo se ofrecen los que existen aquí.
const SUPPORTED_LANGUAGES = [
  { code: 'es', label: 'Español' },
  { code: 'en', label: 'English' },
]
const SUPPORTED_CODES = SUPPORTED_LANGUAGES.map((item) => item.code)
const STORAGE_KEY = 'velora-language'

/** "es_ES", "pt-BR", "fr" → "es", "pt", "fr". */
const baseLanguage = (code) => String(code ?? '').trim().toLowerCase().split(/[_-]/)[0]

function translate(value, language, overrides) {
  if (!value) return value

  // Textos editados en el backoffice: mandan sobre el diccionario (también en inglés).
  if (overrides && typeof overrides[value] === 'string' && overrides[value]) return overrides[value]

  if (language !== 'es') return value

  if (dictionary[value]) return dictionary[value]

  if (value.startsWith('Showing ')) {
    return value
      .replace('Showing', 'Mostrando')
      .replace(' of ', ' de ')
      .replace('available games', 'juegos disponibles')
      .replace('available titles', 'títulos disponibles')
      .replace('available live tables', 'mesas en vivo disponibles')
  }

  return value
}

export function LanguageProvider({ children }) {
  const { config } = useSiteConfig()
  // Idioma elegido por el jugador (null = aún no ha elegido: manda el del sitio).
  const [chosen, setChosen] = useState(() => {
    if (typeof window === 'undefined') return null
    return window.localStorage.getItem(STORAGE_KEY)
  })
  const [overrides, setOverrides] = useState({ language: null, map: {} })

  // Idiomas permitidos por el sitio (config.localization.languages) que esta app tiene.
  const languages = useMemo(() => {
    const allowed = config?.localization?.languages
    if (!Array.isArray(allowed) || allowed.length === 0) return SUPPORTED_LANGUAGES
    const bases = allowed.map(baseLanguage)
    const list = SUPPORTED_LANGUAGES.filter((item) => bases.includes(item.code))
    return list.length > 0 ? list : SUPPORTED_LANGUAGES
  }, [config?.localization?.languages])

  const codes = languages.map((item) => item.code)
  const siteDefault = baseLanguage(config?.localization?.default_lang)
  const defaultLanguage = codes.includes(siteDefault) ? siteDefault : codes.includes('es') ? 'es' : codes[0]
  // Un idioma guardado que el sitio ya no ofrece deja de valer: se vuelve al del sitio.
  const language = chosen && codes.includes(chosen) && SUPPORTED_CODES.includes(chosen) ? chosen : defaultLanguage

  const setLanguage = (nextLanguage) => {
    setChosen(nextLanguage)
    window.localStorage.setItem(STORAGE_KEY, nextLanguage)
  }

  // <html lang> = idioma en el que se pinta la página (lectores de pantalla, mayúsculas…).
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  // Textos editados en el backoffice para el idioma activo.
  useEffect(() => {
    let active = true

    fetchSiteTranslations(language)
      .then((map) => {
        if (active) setOverrides({ language, map })
      })
      .catch(() => {
        // Sin textos del backoffice: se usa el diccionario de la app.
      })

    return () => {
      active = false
    }
  }, [language])

  const activeOverrides = overrides.language === language ? overrides.map : null

  const value = useMemo(
    () => ({
      language,
      languages,
      setLanguage,
      t: (text) => translate(text, language, activeOverrides),
    }),
    [language, languages, activeOverrides],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useLanguage() {
  const context = useContext(LanguageContext)

  if (!context) {
    throw new Error('useLanguage must be used within LanguageProvider')
  }

  return context
}
