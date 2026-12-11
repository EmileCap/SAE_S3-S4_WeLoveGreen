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

// Panneau de recherche et de filtres de la carte. La sélection d'un lieu ouvre ses détails ici.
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

// Seuls les types présents sur la carte sont proposés.
const typesOnMap = computed(() => Object.entries(buildingTypes).filter(([key]) => visibleBuildings.value.some((b) => b.type === key)))
const mineIds = computed(() => new Set(myBuildings.value.map((b) => b.id)))
const unfolded = (id) => id === selectedId.value && infoOpen.value
const toggle = (id) => (unfolded(id) ? highlight(id) : select(id))

// Si le bâtiment sélectionné est masqué par les filtres, ses détails restent accessibles.
const hiddenSelected = computed(() => {
  if (!infoOpen.value || !selectedId.value) return null
  if (filteredBuildings.value.some((b) => b.id === selectedId.value)) return null
  return visibleBuildings.value.find((b) => b.id === selectedId.value) ?? null
})

watch([selectedId, infoOpen], async ([id, info]) => {
  if (!id || !info) return
  open.value = true
  await nextTick()
  document.getElementById(`building-${id}`)?.scrollIntoView?.({ block: 'nearest' })
}, { immediate: true })
watch(placingId, (id) => { if (id) open.value = false })
onBeforeUnmount(closeInfo)
</script>

<template>
  <button v-if="!open" class="btn btn-outline-dark btn-sm burger" aria-controls="filter-panel" @click="open = true">
    <span aria-hidden="true">☰</span> Filtrer la carte
    <span v-if="filtersActive" class="count-badge">{{ filteredBuildings.length }}/{{ visibleBuildings.length }}</span>
  </button>

  <Transition name="slide">
    <aside v-if="open" id="filter-panel" class="sidebar" aria-label="Filtres et liste des bâtiments">
      <header class="head">
        <div>
          <h2>Explorer la carte</h2>
          <p class="head-hint">Affinez les lieux affichés</p>
        </div>
        <button class="btn-close" aria-label="Fermer les filtres" @click="open = false"></button>
      </header>

      <div class="body">
        <section class="filter-section" aria-labelledby="search-heading">
          <h3 id="search-heading">Recherche</h3>
          <label class="sr-only" for="map-search">Nom ou type de lieu</label>
          <input id="map-search" v-model="search" type="search" placeholder="Ex. scène, restaurant…" />
          <p class="hint">Cherche dans le nom et le type des lieux.</p>
        </section>

        <section class="filter-section" aria-labelledby="type-heading">
          <h3 id="type-heading">Types de lieux</h3>
          <p class="hint">Aucun type choisi = tous les types. Plusieurs choix s’ajoutent entre eux.</p>
          <div class="chips" role="group" aria-labelledby="type-heading">
            <button
                v-for="[key, type] in typesOnMap"
                :key="key"
                class="btn btn-outline-dark btn-sm chip"
                :class="{ active: activeTypes.includes(key) }"
                :aria-pressed="activeTypes.includes(key)"
                @click="toggleType(key)"
            >
              <span class="dot" :style="{ background: type.color }"></span>{{ type.label }}
            </button>
          </div>
        </section>

        <section class="filter-section" aria-labelledby="hours-heading">
          <h3 id="hours-heading">Horaires</h3>
          <label class="check">
            <input v-model="openAtHour" type="checkbox" />
            <span>Afficher uniquement les lieux ouverts à <strong>{{ hour }} h</strong></span>
          </label>
          <p class="hint">Changez l’heure avec les boutons en bas de la carte : 11 h, 19 h ou 22 h.</p>
        </section>

        <section v-if="foodFiltersShown" class="filter-section food" aria-labelledby="food-heading">
          <h3 id="food-heading">Options de restauration</h3>
          <p class="hint">Ces critères filtrent les restaurants selon leurs plats. Un restaurant reste affiché s’il a au moins un plat correspondant à tous vos choix.</p>

          <fieldset>
            <legend>Régime</legend>
            <div class="chips" role="group" aria-label="Régime alimentaire">
              <button
                  v-for="(label, key) in diets"
                  :key="key"
                  class="btn btn-outline-success btn-sm chip"
                  :class="{ active: diet === key }"
                  :aria-pressed="diet === key"
                  @click="toggleDiet(key)"
              >
                {{ label }}
              </button>
            </div>
            <p class="hint">Choisissez au plus un régime. Cliquez de nouveau pour l’enlever.</p>
          </fieldset>

          <fieldset>
            <legend>Allergènes à éviter</legend>
            <div class="chips" role="group" aria-label="Allergènes à éviter">
              <button
                  v-for="(label, key) in allergens"
                  :key="key"
                  class="btn btn-outline-success btn-sm chip allergen"
                  :class="{ active: avoided.includes(key) }"
                  :aria-pressed="avoided.includes(key)"
                  @click="toggleAllergen(key)"
              >
                {{ label }}
              </button>
            </div>
            <p class="hint">Plusieurs allergènes peuvent être choisis. Les plats qui en contiennent sont exclus.</p>
          </fieldset>
        </section>

        <section class="results" aria-live="polite" aria-atomic="true">
          <div class="results-heading">
            <div>
              <h3>Résultats</h3>
              <p class="count"><strong>{{ filteredBuildings.length }}</strong> sur {{ visibleBuildings.length }} lieux affichés</p>
            </div>
            <button v-if="filtersActive" class="reset-button" type="button" @click="resetFilters">Tout effacer</button>
          </div>
          <p v-if="filtersActive" class="hint">Les critères sélectionnés se combinent : un lieu doit correspondre à chacun des filtres applicables.</p>
        </section>

        <p v-if="loading" class="status">Chargement des lieux…</p>
        <p v-else-if="error" class="status error">Impossible de charger les lieux : {{ error }}</p>
        <p v-else-if="filteredBuildings.length === 0" class="empty-state">
          Aucun lieu ne correspond à ces critères.
          <button v-if="filtersActive" type="button" class="text-button" @click="resetFilters">Effacer les filtres et tout afficher</button>
        </p>

        <section v-if="hiddenSelected" class="hidden-selected" aria-label="Bâtiment choisi sur la carte">
          <p class="status">Ce lieu est masqué par les filtres, mais reste sélectionné.</p>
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
/* Client : les filtres de la carte gardent l'accent vert citron du site, pas le corail de l'espace client. */
.festival-shell-client .burger,
.festival-shell-client .sidebar {
  --accent: #c0fe04;
}

.burger {
  position: absolute;
  top: 12px;
  left: 12px;
  z-index: 15;
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--fw-surface, #fff);
  box-shadow: none;
  font-family: var(--fw-font, system-ui, sans-serif);
}
.count-badge { padding: 0 6px; background: var(--accent, #c0fe04); color: #000; font-size: 10px; line-height: 16px; }
.sidebar {
  position: absolute;
  inset: 0 auto 0 0;
  z-index: 15;
  display: flex;
  flex-direction: column;
  width: 350px;
  max-width: min(100%, 400px);
  box-sizing: border-box;
  background: var(--fw-surface, #0d0d0d);
  border-right: 1px solid var(--fw-border, #333);
  color: var(--fw-text, #fff);
  font-family: var(--fw-font, system-ui, sans-serif);
}
.head { display: flex; align-items: center; justify-content: space-between; flex: none; padding: 12px 16px; border-bottom: 1px solid var(--fw-border, #333); }
.head h2 { margin: 0; font-size: 17px; }
.head-hint { margin: 3px 0 0; color: var(--fw-muted, #a8a8a8); font-size: 12px; }
.body { flex: 1; min-height: 0; padding: 16px; overflow-y: auto; }
.slide-enter-active, .slide-leave-active { transition: transform 0.18s ease; }
.slide-enter-from, .slide-leave-to { transform: translateX(-100%); }
.filter-section { padding-bottom: 15px; margin-bottom: 14px; border-bottom: 1px solid var(--fw-border, #333); }
h3 { margin: 0 0 7px; font-size: 12px; font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase; color: var(--fw-text-soft, #d4d4d4); }
input[type='search'] { width: 100%; padding: 9px 10px; box-sizing: border-box; border: 1px solid var(--fw-border-strong, #555); border-radius: 0; font: inherit; font-size: 14px; }
.hint { margin: 6px 0 0; color: var(--fw-muted, #a8a8a8); font-size: 12px; line-height: 1.45; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chip { display: inline-flex; align-items: center; gap: 6px; min-height: 30px; }
.chip.active { border-color: var(--accent, #c0fe04); background: var(--accent, #c0fe04); color: #000; }
.allergen { font-size: 12px; padding: 4px 7px; }
.dot { display: inline-block; width: 9px; height: 9px; border-radius: 50%; flex: none; }
.check { display: flex; align-items: flex-start; gap: 8px; font-size: 14px; line-height: 1.5; }
.check input { flex: none; margin-top: 4px; }
fieldset { min-width: 0; padding: 0; margin: 12px 0 0; border: 0; }
legend { margin-bottom: 6px; font-size: 13px; font-weight: 600; }
.results { padding-bottom: 12px; }
.results-heading { display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.results-heading h3 { margin-bottom: 3px; }
.count { margin: 0; color: var(--fw-text-soft, #d4d4d4); font-size: 13px; }
.reset-button, .text-button { padding: 0; border: 0; background: none; color: var(--accent, #c0fe04); text-decoration: underline; cursor: pointer; font: inherit; font-size: 12px; }
.status, .empty-state { margin: 4px 0 10px; font-size: 13px; line-height: 1.5; }
.error { color: var(--fw-error-text, #ff9aa2); }
.empty-state { padding: 12px; border: 1px solid var(--fw-border, #333); color: var(--fw-text-soft, #d4d4d4); }
.empty-state .text-button { display: block; margin-top: 7px; }
ul { margin: 0; padding: 0; list-style: none; }
.item {
  display: flex; align-items: center; gap: 8px; width: 100%;
  padding: 8px; margin-bottom: 4px; border: 1px solid var(--fw-border-strong, #555);
  border-radius: 0; background: var(--fw-surface, #0d0d0d); text-align: left; cursor: pointer; font: inherit; font-size: 14px; color: inherit;
}
.item:hover { background: var(--fw-surface-2, #1a1a1a); }
.item.selected { border-color: var(--accent, #c0fe04); background: var(--fw-surface-2, #1a1a1a); }
.item.unfolded { margin-bottom: 0; }
.item.mine { border-color: #ffc800; background: #ffc800; color: #000; }
.item.mine .type { color: rgba(0, 0, 0, 0.7); }
.item.mine:hover { background: #ffd633; border-color: #ffd633; }
.item.mine.selected { border-color: #fff; box-shadow: inset 0 0 0 1px #fff; background: #ffc800; }
.hidden-selected { margin-bottom: 12px; }
.hidden-selected .item { margin-bottom: 0; }
.name { flex: 1; font-weight: 600; }
.type { color: var(--fw-muted, #a8a8a8); font-size: 12px; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 480px) { .sidebar { width: min(100%, 380px); } }
</style>
