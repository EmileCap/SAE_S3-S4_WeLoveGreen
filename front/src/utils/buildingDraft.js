import { buildingTypes } from '@/data/buildingTypes.js'
import { copyMenu } from '@/data/menu.js'
import { hoursFrom } from '@/data/festival.js'
import { parseHours } from './hours.js'

// Le "brouillon" d'un bâtiment : ce que remplissent les formulaires (réservation, modification).
// Il contient les champs de tous les types ; changesFrom ne garde que ceux du type choisi.

export const emptyDraft = () => ({ description: '', opens: '', sells: '', style: '', needs: '', menu: [] })

// Brouillon prérempli avec un bâtiment existant (copie : le bâtiment ne change pas avant l'enregistrement)
export const draftFrom = (b) => ({
    description: b.description ?? '',
    opens: parseHours(b.hours).opens, // la fermeture est celle du festival : elle ne se modifie pas
    sells: b.sells ?? '',
    style: b.style ?? '',
    needs: b.needs ?? '',
    menu: copyMenu(b.menu ?? []),
})

// Ce qu'on envoie à addBuilding / updateBuilding : textes rognés, horaires assemblés, seulement les champs du type
export function changesFrom(draft, typeKey) {
    const type = buildingTypes[typeKey]
    const changes = {
        description: draft.description.trim(),
        hours: hoursFrom(draft.opens),
        sells: draft.sells.trim(),
    }
    for (const key of type.fields ?? []) changes[key] = draft[key].trim()
    if (type.hasMenu) {
        changes.menu = draft.menu.map((d) => ({ ...d, name: d.name.trim(), description: d.description.trim(), origin: d.origin.trim() }))
    }
    return changes
}
