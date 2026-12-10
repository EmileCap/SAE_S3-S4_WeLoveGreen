import { computed, ref } from 'vue'
import { getProviderCategory } from '../services/providerService.js'
import { festivalRoleOf, getSession } from '../services/sessionService.js'

const session = ref(getSession())
// null = non connecté ; sinon 'client' | 'prestataire' | 'gestionnaire' (voir festivalRoleOf)
const role = computed(() => (session.value ? festivalRoleOf(session.value) : null))
const currentRole = computed(() => role.value ?? 'visiteur')
const isLoggedIn = computed(() => session.value !== null)
const userId = computed(() => {
  if (role.value !== 'prestataire') return null
  const providerId = session.value?.prestataire?.id
  return providerId ? `presta-${providerId}` : null
})

// La catégorie du prestataire connecté selon db.json (« musiciens », « restorateur »…), null pour les autres rôles.
// Exposée pour distinguer les types de prestataires ; elle ne restreint aucun droit pour l'instant.
const providerType = computed(() =>
  role.value === 'prestataire' ? getProviderCategory(session.value?.prestataire?.id) : null,
)

function refreshSession() {
  session.value = getSession()
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', refreshSession)
  window.addEventListener('welovegreen-session-changed', refreshSession)
}

export function useAuth() {
  return { session, role, currentRole, isLoggedIn, userId, providerType, refreshSession }
}
