const SESSION_KEY = 'welovegreen-user'

const LOCAL_ROLE_BY_API_ROLE = {
  client: 'visiteur',
  prestataire: 'prestataire',
  organisateur: 'organisateur',
}

export function saveSession(authentication) {
  const { token, utilisateur } = authentication
  const user = {
    ...utilisateur,
    role: LOCAL_ROLE_BY_API_ROLE[utilisateur.role] ?? utilisateur.role,
    token,
  }

  sessionStorage.setItem(SESSION_KEY, JSON.stringify(user))
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('welovegreen-session-changed'))
  return user
}

export function getSession() {
  const user = typeof sessionStorage === 'undefined' ? null : sessionStorage.getItem(SESSION_KEY)

  if (!user) return null

  try {
    return JSON.parse(user)
  } catch {
    clearSession()
    return null
  }
}

export function clearSession() {
  if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(SESSION_KEY)
  if (typeof window !== 'undefined') window.dispatchEvent(new Event('welovegreen-session-changed'))
}

// Le rôle de l'utilisateur connecté tel que le comprend toute l'application (carte, navbar, routeur).
// UNE seule traduction des rôles de session (db.json) :
//   pas de session -> 'visiteur' (non connecté) | 'visiteur' (session) -> 'client'
//   'organisateur' -> 'gestionnaire' | 'prestataire' -> 'prestataire'
// Rappel : sans serveur, la session vit dans le navigateur et peut y être modifiée ; ces contrôles
// gardent l'interface cohérente mais ne remplacent pas une vraie vérification côté serveur.
export function festivalRoleOf(user) {
  if (!user) return 'visiteur'
  if (user.role === 'organisateur') return 'gestionnaire'
  if (user.role === 'visiteur' || user.role === 'client') return 'client'
  return user.role
}

// La page d'accueil de l'utilisateur connecté (où l'on l'envoie après connexion ou quand il demande une page qui n'est pas pour son rôle)
export function homeRouteFor(user) {
  const role = festivalRoleOf(user)
  if (role === 'gestionnaire') return { name: 'administration' }
  if (role === 'prestataire') return { name: 'ma-programmation' }
  if (role === 'client') return { name: 'client-dashboard' }
  return { name: 'home' }
}

export function subscribeToSession(callback) {
  const handleStorage = (event) => {
    if (event.key === SESSION_KEY || event.key === null) callback()
  }
  const handleSessionChanged = () => callback()

  window.addEventListener('storage', handleStorage)
  window.addEventListener('welovegreen-session-changed', handleSessionChanged)
  return () => {
    window.removeEventListener('storage', handleStorage)
    window.removeEventListener('welovegreen-session-changed', handleSessionChanged)
  }
}
