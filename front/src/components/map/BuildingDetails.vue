<script setup>
import { computed, ref } from 'vue'
import { buildingTypes } from '@/data/buildingTypes.js'
import { extraFields } from '@/data/buildingFields.js'
import { isOwnedBy, ownersLabel, ownersTitle } from '@/data/prestataires.js'
import { useAuth } from '@/composables/useAuth.js'
import { useFilters } from '@/composables/useFilters.js'
import { usePlacement } from '@/composables/usePlacement.js'
import { emplacementOfBuilding } from '@/services/festivalMapService.js'
import MenuDisplay from '@/components/buildings/MenuDisplay.vue'

// Les infos d'un bâtiment, dépliées sous son nom dans la barre de filtres (FilterSidebar) quand on le choisit
// dans la liste ou qu'on clique dessus sur la carte. C'est le seul endroit où elles s'affichent : plus de fenêtre au centre.
// Le composant est créé à chaque choix d'un bâtiment : le menu est donc replié d'office.
const props = defineProps({
  building: { type: Object, required: true },
})

const { currentRole, userId } = useAuth()
const { canMove, startPlacing } = usePlacement()
const { foodFiltersActive, matchingDishes } = useFilters()

const typeInfo = computed(() => buildingTypes[props.building.type])
const showMenu = ref(false) // « Voir le menu » déplie le menu du restaurant sous les boutons

// « Voir le programme » : la page Programme de l'application, filtrée sur le lieu de la scène (son emplacement dans db.json).
// Une scène sans emplacement (demande d'un prestataire pas encore rattachée au programme) n'a pas ce bouton.
const programmeLink = computed(() => {
  const emplacementId = typeInfo.value?.hasProgramme ? emplacementOfBuilding(props.building.id) : null
  return emplacementId ? { name: 'programme', query: { lieu: String(emplacementId) } } : null
})

// Le contact n'est visible que par le gestionnaire
const contact = computed(() => (currentRole.value === 'gestionnaire' ? props.building.contact : null))

// Champs propres au type (style, besoins techniques…) : ceux qui ne sont pas publics
// ne sont vus que par le gestionnaire et par le prestataire propriétaire du bâtiment
const isMine = computed(() => isOwnedBy(props.building, userId.value))
const canSeePrivate = computed(() => currentRole.value === 'gestionnaire' || isMine.value)
const extraRows = computed(() =>
  (typeInfo.value?.fields ?? [])
    .filter((key) => props.building[key] && (extraFields[key].public || canSeePrivate.value))
    .map((key) => ({ key, label: extraFields[key].label, value: props.building[key] })),
)

// « Modifier » : la page de modification de son bâtiment (menu, description, horaires…), dans « Ma programmation »
const canEdit = computed(() => currentRole.value === 'prestataire' && isMine.value && props.building.status !== 'refuse')

// Filtres de nourriture actifs sur la carte : on indique les plats qui y correspondent
const matches = computed(() => matchingDishes(props.building))
const matchNote = computed(() => {
  if (!foodFiltersActive.value || !typeInfo.value?.hasMenu) return ''
  if (matches.value.length === 0) return 'Aucun plat ne correspond à vos filtres.'
  return `Plats qui correspondent à vos filtres : ${matches.value.map((d) => d.name).join(', ')}.`
})

const hasActions = computed(() => typeInfo.value?.hasMenu || programmeLink.value || canEdit.value || canMove(props.building))
</script>

<template>
  <section class="building-details" :aria-label="`Informations : ${building.name}`">
    <p v-if="building.description" class="description">{{ building.description }}</p>
    <ul class="rows">
      <li v-if="building.hours">Horaires : {{ building.hours }}</li>
      <li v-if="building.sells">On y trouve : {{ building.sells }}</li>
      <li v-if="typeInfo?.hasProgramme && building.ownerIds?.length">{{ ownersTitle(building) }} : {{ ownersLabel(building) }}</li>
      <li v-for="row in extraRows" :key="row.key">{{ row.label }} : {{ row.value }}</li>
      <li v-if="contact">Contact : {{ contact.email }} · {{ contact.phone }}</li>
    </ul>

    <p v-if="matchNote" class="match-note">{{ matchNote }}</p>

    <!-- Les boutons sont centrés -->
    <div v-if="hasActions" class="actions">
      <button v-if="typeInfo?.hasMenu" class="btn btn-success btn-sm" :aria-expanded="showMenu" @click="showMenu = !showMenu">
        {{ showMenu ? 'Masquer le menu' : 'Voir le menu' }}
      </button>
      <RouterLink v-if="programmeLink" class="btn btn-primary btn-sm" :to="programmeLink">Voir le programme</RouterLink>
      <RouterLink v-if="canEdit" class="btn btn-sm" :to="{ name: 'modifier-batiment', params: { id: building.id } }">Modifier</RouterLink>
      <button v-if="canMove(building)" class="btn btn-sm" @click="startPlacing(building.id)">Déplacer</button>
    </div>

    <div v-if="showMenu" class="menu">
      <MenuDisplay hide-title :menu="building.menu ?? []" :match-ids="matches.map((d) => d.id)" />
    </div>
  </section>
</template>

<style scoped>
.building-details
{
  margin: -1px 0 6px; /* collé sous l'élément de la liste, dont il reprend le contour */
  padding: 12px;
  border: 1px solid var(--accent, #c0fe04);
  border-top-color: var(--fw-border, #333);
  background: var(--fw-surface-2, #1a1a1a);
  font-size: 13px;
  line-height: 1.5;
}

.description { margin: 0 0 8px; }
.rows { margin: 0; padding-left: 16px; }
.match-note { margin: 10px 0 0; padding: 6px 10px; border-left: 3px solid #198754; background: var(--fw-ok-bg, #f2faf6); font-size: 12px; color: var(--fw-success, #146c43); }
.actions { display: flex; flex-wrap: wrap; justify-content: center; gap: 8px; margin-top: 12px; }
.menu { margin-top: 4px; }
</style>
