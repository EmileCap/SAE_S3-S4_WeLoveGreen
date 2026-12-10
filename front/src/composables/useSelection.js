import { ref } from 'vue'

// Déclaré EN DEHORS de la fonction : tous les composants qui appellent
// useSelection() partagent les mêmes variables (c'est un "état global" minimal).
const selectedId = ref(null) // le bâtiment mis en évidence (en gris) sur la carte
const infoOpen = ref(false) // ses infos sont-elles dépliées dans la barre de filtres ?

export function useSelection()
{
    // Un clic sur un bâtiment de la carte ou de la liste, « Voir les informations » : met en évidence ET déplie ses infos
    // dans la barre de filtres (qui s'ouvre si elle était fermée)
    const select = (id) => { selectedId.value = id; infoOpen.value = true }
    // Met en évidence sans déplier les infos : après un placement, ou « Voir sur la carte »
    const highlight = (id) => { selectedId.value = id; infoOpen.value = false }
    // Replie seulement les infos (changement de page) : le bâtiment reste en évidence
    const closeInfo = () => { infoOpen.value = false }
    // Replie les infos et retire la mise en évidence
    const clear = () => { selectedId.value = null; infoOpen.value = false }
    return { selectedId, infoOpen, select, highlight, closeInfo, clear }
}
