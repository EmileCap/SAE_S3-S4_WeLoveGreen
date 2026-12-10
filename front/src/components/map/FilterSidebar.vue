<script setup>
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { buildingTypes } from '@/data/buildingTypes.js'
import { allergens, diets } from '@/data/menu.js'
import { useBuildings } from '@/composables/useBuildings.js'
import { useFilters } from '@/composables/useFilters.js'
import { usePlacement } from '@/composables/usePlacement.js'
import { useSelection } from '@/composables/useSelection.js'
import { useTimeOfDay } from '@/composables/useTimeOfDay.js'
import BuildingDetails from './BuildingDetails.vue'

// Les filtres de la carte : un bouton burger (☰ Filtres) ouvre une barre latérale sur toute la hauteur à gauche,
// par-dessus la carte : recherche, filtres et liste des bâtiments. Elle est fermée au chargement de la carte.
// C'est aussi ici que s'affichent les infos d'un bâtiment (BuildingDetails), dépliées sous son nom : on le choisit dans la liste
// ou on clique dessus sur la carte (la barre s'ouvre alors toute seule). Il s'allume en gris sur la carte.
const open = ref(false)
const { visibleBuildings, myBuildings, loading, error } = useBuildings()
const {
  search, activeTypes, openAtHour, diet, avoided,
  foodFiltersShown, filtersActive, filteredBuildings,
  toggleType, toggleDiet, toggleAllergen, resetFilters,
} = useFilters()
const { selectedId, infoOpen, select, highlight, closeInfo } = useSelection()
const { placingId } = usePlacement()
const { hour } = useTimeOfDay()

// Seuls les types présents sur la carte sont proposés : un filtre sans aucun bâtiment ne servirait à rien
const typesOnMap = computed(() => Object.entries(buildingTypes).filter(([key]) => visibleBuildings.value.some((b) => b.type === key)))

// Les bâtiments du prestataire connecté sont dorés dans la liste, comme la dalle posée sous eux sur la carte (vide pour les autres rôles)
const mineIds = computed(() => new Set(myBuildings.value.map((b) => b.id)))

// Un clic sur un bâtiment de la liste : il s'allume et ses infos se déplient ; un second clic les replie (il reste allumé)
const unfolded = (id) => id === selectedId.value && infoOpen.value
const toggle = (id) => (unfolded(id) ? highlight(id) : select(id))

// Le bâtiment dont les infos sont dépliées, s'il ne correspond pas aux filtres (cliqué sur la carte) : il n'est pas dans la liste,
// ses infos s'affichent alors en tête de la barre
const hiddenSelected = computed(() => {
  if (!infoOpen.value || !selectedId.value) return null
  if (filteredBuildings.value.some((b) => b.id === selectedId.value)) return null
  return visibleBuildings.value.find((b) => b.id === selectedId.value) ?? null
})

// Un clic sur un bâtiment de la carte (ou « Voir les informations » ailleurs) ouvre la barre sur ses infos
watch([selectedId, infoOpen], async ([id, info]) => {
  if (!id || !info) return
  open.value = true
  await nextTick()
  document.getElementById(`building-${id}`)?.scrollIntoView?.({ block: 'nearest' })
}, { immediate: true })

// Poser ou déplacer un bâtiment : la barre se ferme pour laisser toute la carte
watch(placingId, (id) => { if (id) open.value = false })

// En quittant la carte (« Voir le programme », « Modifier »…), les infos se replient ; le bâtiment reste allumé
onBeforeUnmount(closeInfo)
</script>

<template>
  <button v-if="!open" class="btn btn-outline-dark btn-sm burger" aria-controls="filter-panel" @click="open = true">
    <span aria-hidden="true">☰</span> Filtres
    <span v-if="filtersActive" class="count-badge">{{ filteredBuildings.length }}/{{ visibleBuildings.length }}</span>
  </button>

  <Transition name="slide">
    <aside v-if="open" id="filter-panel" class="sidebar" aria-label="Filtres et liste des bâtiments">
      <header class="head">
        <h2>Filtres</h2>
        <button class="btn-close" aria-label="Fermer les filtres" @click="open = false"></button>
      </header>

      <div class="body">
        <input v-model="search" type="search" placeholder="Rechercher (nom, type…)" aria-label="Rechercher" />

        <h3>Type</h3>
        <div class="chips">
          <button
              v-for="[key, type] in typesOnMap"
              :key="key"
              class="btn btn-outline-dark btn-sm rounded-pill chip"
              :class="{ active: activeTypes.includes(key) }"
              :aria-pressed="activeTypes.includes(key)"
              @click="toggleType(key)"
          >
            <span class="dot" :style="{ background: type.color }"></span>{{ type.label }}
          </button>
        </div>

        <label class="check">
          <input v-model="openAtHour" type="checkbox" />
          Ouverts à {{ hour }}h
          <span class="hint">l'heure choisie en bas de la carte</span>
        </label>

        <section v-if="foodFiltersShown" class="food" aria-label="Filtres de restauration">
          <h3>Régime</h3>
          <div class="chips">
            <button
                v-for="(label, key) in diets"
                :key="key"
                class="btn btn-outline-success btn-sm rounded-pill"
                :class="{ active: diet === key }"
                :aria-pressed="diet === key"
                @click="toggleDiet(key)"
            >
              {{ label }}
            </button>
          </div>

          <h3>Sans allergène</h3>
          <div class="chips">
            <button
                v-for="(label, key) in allergens"
                :key="key"
                class="btn btn-outline-success btn-sm rounded-pill allergen"
                :class="{ active: avoided.includes(key) }"
                :aria-pressed="avoided.includes(key)"
                @click="toggleAllergen(key)"
            >
              {{ label }}
            </button>
          </div>
          <p class="hint">Restaurants qui ont au moins un plat sans les allergènes choisis.</p>
        </section>

        <p class="count">
          {{ filteredBuildings.length }} / {{ visibleBuildings.length }} bâtiments
          <button v-if="filtersActive" class="btn btn-sm" @click="resetFilters">Réinitialiser</button>
        </p>

        <p v-if="loading" class="status">Chargement…</p>
        <p v-else-if="error" class="status">Erreur : {{ error }}</p>
        <p v-else-if="filteredBuildings.length === 0" class="status">Aucun bâtiment ne correspond.</p>

        <section v-if="hiddenSelected" class="hidden-selected" aria-label="Bâtiment choisi sur la carte">
          <p class="status">Ce bâtiment ne correspond pas aux filtres.</p>
          <button :id="`building-${hiddenSelected.id}`" class="item selected unfolded" :class="{ mine: mineIds.has(hiddenSelected.id) }" aria-expanded="true" @click="toggle(hiddenSelected.id)">
            <span class="dot" :style="{ background: buildingTypes[hiddenSelected.type]?.color }"></span>
            <span class="name">{{ hiddenSelected.name }}</span>
            <span class="type">{{ buildingTypes[hiddenSelected.type]?.label }}</span>
          </button>
          <BuildingDetails :building="hiddenSelected" />
        </section>

        <ul>
          <li v-for="b in filteredBuildings" :key="b.id">
            <button
                :id="`building-${b.id}`"
                class="item"
                :class="{ selected: b.id === selectedId, unfolded: unfolded(b.id), mine: mineIds.has(b.id) }"
                :aria-expanded="unfolded(b.id)"
                @click="toggle(b.id)"
            >
              <span class="dot" :style="{ background: buildingTypes[b.type]?.color }"></span>
              <span class="name">{{ b.name }}</span>
              <span class="type">{{ buildingTypes[b.type]?.label }}</span>
            </button>
            <BuildingDetails v-if="unfolded(b.id)" :building="b" />
          </li>
        </ul>
      </div>
    </aside>
  </Transition>
</template>

<style scoped>
.burger
{
  position: absolute;
  top: 12px; /* dans le coin de la carte */
  left: 12px;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--fw-surface, #fff);
  box-shadow: none;
  font-family: var(--fw-font, system-ui, sans-serif);
}
.count-badge { padding: 0 6px; border-radius: 0; background: var(--accent, #c0fe04); color: #000; font-size: 10px; line-height: 16px; }

.sidebar
{
  position: absolute;
  top: 0; /* le shell festival commence sous la navbar principale */
  left: 0;
  bottom: 0;
  z-index: 15;
  display: flex;
  flex-direction: column;
  width: 300px;
  max-width: 100%;
  box-sizing: border-box;
  background: var(--fw-surface, #fff);
  border-right: 1px solid var(--fw-border, #e5e7eb);
  box-shadow: none;
  color: var(--fw-text, #222);
  font-family: var(--fw-font, system-ui, sans-serif);
}
.head { display: flex; align-items: center; justify-content: space-between; flex: none; padding: 10px 14px; border-bottom: 1px solid var(--fw-border, #e5e7eb); }
.head h2 { margin: 0; font-size: 16px; }
.body { flex: 1; min-height: 0; padding: 14px; overflow-y: auto; }

.slide-enter-active, .slide-leave-active { transition: transform 0.18s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(-100%); }
input[type='search'] { width: 100%; padding: 7px 9px; box-sizing: border-box; border: 1px solid var(--fw-border, #d5d9de); border-radius: 0; font: inherit; font-size: 14px; }
h3 { margin: 14px 0 6px; font-size: 11px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fw-muted, #6b7280); }
.chips { display: flex; flex-wrap: wrap; gap: 5px; }
.chip { display: flex; align-items: center; gap: 4px; }
.allergen { font-size: 0.75rem; padding: 0.1rem 0.45rem; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex: none; }
.check { display: flex; flex-wrap: wrap; align-items: center; gap: 6px; margin-top: 14px; font-size: 14px; }
.hint { font-size: 12px; color: var(--fw-muted, #6b7280); }
.food .hint { margin: 8px 0 0; }
.count { display: flex; align-items: center; gap: 8px; margin: 16px 0 6px; font-size: 13px; color: var(--fw-muted, #6b7280); }
.status { margin: 0 0 8px; font-size: 13px; }
ul { margin: 0; padding: 0; list-style: none; }
.item
{
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 7px 8px; margin-bottom: 4px; border: 1px solid var(--fw-border-strong, #c9ced4);
  border-radius: 0; background: var(--fw-surface, #fff); text-align: left; cursor: pointer; font: inherit; font-size: 14px; color: inherit;
}
.item:hover { background: var(--fw-surface-2, #f3f4f6); }
.item.selected { border-color: var(--accent, #c0fe04); background: var(--fw-surface-2, #f3f4f6); }
.item.unfolded { margin-bottom: 0; }
/* Un bâtiment du prestataire : le même doré que sa surbrillance sur la carte (voir Building.vue), texte noir ; sélectionné, il garde son doré avec un contour blanc */
.item.mine { border-color: #ffc800; background: #ffc800; color: #000; }
.item.mine .type { color: rgba(0, 0, 0, 0.7); }
.item.mine:hover { background: #ffd633; border-color: #ffd633; }
.item.mine.selected { border-color: #fff; box-shadow: inset 0 0 0 1px #fff; background: #ffc800; }
.hidden-selected { margin-bottom: 12px; }
.hidden-selected .item { margin-bottom: 0; }
.name { flex: 1; font-weight: 600; }
.type { font-size: 12px; color: var(--fw-muted, #6b7280); }
</style>
