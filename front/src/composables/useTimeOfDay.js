import { computed, ref } from 'vue'
import { openingHour } from '@/data/festival.js'
import { getSession, subscribeToSession } from '@/services/sessionService.js'

// Heure affichée : l'ouverture du festival (11h), 19h ou 22h (les trois boutons de TimeButtons.vue).
// Elle est partagée sur la carte, mais revient à l'heure d'ouverture à chaque changement de compte.
const hour = ref(openingHour)
let activeAccountId = getSession()?.id ?? null

subscribeToSession(() => {
    const accountId = getSession()?.id ?? null
    if (accountId !== activeAccountId) {
        activeAccountId = accountId
        hour.value = openingHour
    }
})

// Ciel et lumières de chaque heure.
// background = ciel | ambient = lumière douce partout | sun = soleil (ou lune la nuit)
// sunPosition = [x, y, z] : x négatif = est (matin), x positif = ouest (soir)
const skies = {
    [openingHour]: {
        background: '#96d0ef',
        ambientColor: '#ffffff', ambientIntensity: 0.725,
        sunColor: '#fff5e1', sunIntensity: 1.775,
        sunPosition: [-26.77, 29.01, 12],
    },
    19: {
        background: '#e29b8c',
        ambientColor: '#ffd5b8', ambientIntensity: 0.54,
        sunColor: '#ffa980', sunIntensity: 1.14,
        sunPosition: [36.54, 17.24, 12],
    },
    22: {
        background: '#19193d',
        ambientColor: '#6e74b0', ambientIntensity: 0.27,
        sunColor: '#8fa6ff', sunIntensity: 0.43,
        sunPosition: [-37.59, 14.97, 12],
    },
}

const sky = computed(() => skies[hour.value])

export function useTimeOfDay() {
    return { hour, sky }
}
