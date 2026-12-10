import { computed, ref, watch } from 'vue'
import { readFavorites, saveFavorites } from '@/services/festivalMapService.js'
import { formatProgrammeDate, getProgramme } from '@/services/programmeService.js'
import { useAuth } from './useAuth.js'

// Les favoris du client : des événements du programme (le cœur dans le détail d'un événement de la page Programme).
// Un favori = l'id de l'événement dans db.json. Chaque client connecté a sa propre liste (voir festivalMapService.js).
const { currentRole, session } = useAuth()

const events = getProgramme()
const knownIds = new Set(events.map((event) => event.id))

const favorites = ref([])
// La liste change avec l'utilisateur connecté (connexion, déconnexion, autre compte).
// Un favori qui ne correspond à aucun événement du programme (ancien format) est ignoré.
watch(
    () => session.value?.id ?? null,
    (id) => { favorites.value = readFavorites(id).filter((favorite) => knownIds.has(favorite)) },
    { immediate: true },
)

// Seul le client a des favoris (le visiteur n'est pas connecté)
const canFavorite = computed(() => currentRole.value === 'client')

const isFavorite = (eventId) => favorites.value.includes(eventId)

function toggleFavorite(eventId) {
    if (!canFavorite.value) throw new Error('Connectez-vous en client pour ajouter des favoris.')
    const i = favorites.value.indexOf(eventId)
    if (i === -1) favorites.value.push(eventId)
    else favorites.value.splice(i, 1)
    saveFavorites(session.value?.id, favorites.value)
}

// Les événements favoris regroupés par jour, dans l'ordre du programme : [{ date, label, events }]
const favoriteDays = computed(() => {
    const days = []
    for (const event of events) {
        if (!isFavorite(event.id)) continue
        let day = days.at(-1)
        if (day?.date !== event.date) {
            day = { date: event.date, label: formatProgrammeDate(event.date), events: [] }
            days.push(day)
        }
        day.events.push(event)
    }
    return days
})
const favoriteCount = computed(() => favorites.value.length)

export function useFavorites() {
    return { canFavorite, isFavorite, toggleFavorite, favoriteDays, favoriteCount }
}
