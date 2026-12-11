import { computed } from 'vue'
import { isRestaurantProvider } from '@/services/mealOrderService.js'
import { useAuth } from './useAuth.js'
import { useBuildings } from './useBuildings.js'
import { useDiscussions } from './useDiscussions.js'

// Les entrées de la navbar principale (AccountNavbar) pour un prestataire ou l'organisateur : UNE seule définition,
// utilisée par la carte et ses pages (MainNavbar), par la page d'accueil et par la page Commandes.
// Chaque entrée : { label, to, badge?, badgeLabel? } ; sans `to`, l'entrée n'a pas encore de page (« Statistiques »).
//
// Les pastilles (un chiffre rouge) :
//   Programmation (organisateur)   : demandes de programmation à examiner
//   Ma programmation (prestataire) : demandes où l'organisateur a demandé des corrections
//   Contact                        : discussions avec un message non lu
const plural = (n, word) => `${n} ${word}${n > 1 ? 's' : ''}`

export function useStaffNavItems() {
  const { session, role } = useAuth()
  const { pendingCount, toCorrectCount } = useBuildings()
  const { unreadCount } = useDiscussions()

  return computed(() => {
    const contact = {
      label: 'Contact',
      to: { name: 'contact' },
      badge: unreadCount.value,
      badgeLabel: `${plural(unreadCount.value, 'discussion')} non lue${unreadCount.value > 1 ? 's' : ''}`,
    }

    if (role.value === 'prestataire') {
      return [
        { label: 'Accueil', to: { name: 'home' } },
        ...(isRestaurantProvider(session.value) ? [{ label: 'Commandes', to: { name: 'provider-meals' } }] : []),
        {
          label: 'Ma programmation',
          to: { name: 'ma-programmation' },
          badge: toCorrectCount.value,
          badgeLabel: `${plural(toCorrectCount.value, 'demande')} à corriger`,
        },
        { label: 'Carte du festival', to: { name: 'carte' } },
        contact,
        { label: 'Statistiques' },
      ]
    }

    if (role.value === 'gestionnaire') {
      return [
        { label: 'Accueil', to: { name: 'home' } },
        {
          label: 'Programmation',
          to: { name: 'administration' },
          badge: pendingCount.value,
          badgeLabel: `${plural(pendingCount.value, 'demande')} de programmation à examiner`,
        },
        { label: 'Carte du festival', to: { name: 'carte' } },
        contact,
        { label: 'Statistiques' },
      ]
    }

    return []
  })
}
