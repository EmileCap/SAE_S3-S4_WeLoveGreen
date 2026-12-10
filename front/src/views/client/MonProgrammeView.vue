<script setup>
import { useRouter } from 'vue-router'
import { useBuildings } from '@/composables/useBuildings.js'
import { useFavorites } from '@/composables/useFavorites.js'
import { useSelection } from '@/composables/useSelection.js'
import { buildingOfEmplacement } from '@/services/festivalMapService.js'
import { formatProgrammeTime } from '@/services/programmeService.js'

// Page « Mon programme » du client : les événements du programme qu'il a mis en favori (cœur dans le détail d'un événement
// de la page Programme), jour par jour.
const router = useRouter()
const { visibleBuildings } = useBuildings()
const { favoriteDays, favoriteCount, toggleFavorite } = useFavorites()
const { highlight } = useSelection()

// La scène de la carte où se déroule l'événement, si elle est sur la carte
const buildingOf = (event) => {
  const id = buildingOfEmplacement(event.emplacementId)
  return id ? (visibleBuildings.value.find((building) => building.id === id) ?? null) : null
}

// « Voir sur la carte » : la scène est mise en évidence sur la carte, sans ouvrir sa fenêtre d'infos
function showOnMap(buildingId) {
  highlight(buildingId)
  router.push({ name: 'carte' })
}
</script>

<template>
  <main class="page">
    <div class="content">
      <h1>Mon programme</h1>

      <p v-if="favoriteCount === 0" class="notice">
        Aucun favori pour l'instant. Ouvrez un événement du
        <RouterLink :to="{ name: 'programme' }">programme</RouterLink> : le cœur ♡ l'ajoute ici.
      </p>

      <section v-for="day in favoriteDays" :key="day.date" class="panel">
        <h2>{{ day.label }}</h2>
        <ul class="slots">
          <li v-for="event in day.events" :key="event.id" class="slot">
            <div class="info">
              <strong>{{ event.title }}</strong>
              <span class="where">
                {{ event.location }} · {{ formatProgrammeTime(event.start) }} – {{ formatProgrammeTime(event.end) }}
              </span>
            </div>
            <div class="buttons">
              <RouterLink
                class="btn btn-sm"
                :to="{ name: 'programme', query: event.emplacementId ? { lieu: String(event.emplacementId) } : {} }"
              >
                Voir dans le programme
              </RouterLink>
              <button v-if="buildingOf(event)" class="btn btn-sm" @click="showOnMap(buildingOf(event).id)">
                Voir sur la carte
              </button>
              <button class="btn btn-outline-danger btn-sm" aria-label="Retirer des favoris" @click="toggleFavorite(event.id)">
                ♥ Retirer
              </button>
            </div>
          </li>
        </ul>
      </section>
    </div>
  </main>
</template>

<style scoped>
.page {
  position: absolute; /* dans le shell festival (App.vue), sous la navbar principale */
  inset: 0;
  overflow-y: auto;
  background: var(--fw-bg, #f4f5f7);
  color: var(--fw-text, #222);
  font-family: var(--fw-font, system-ui, sans-serif);
}
.content { box-sizing: border-box; width: 100%; max-width: 920px; margin: 0 auto; padding: 32px 24px 56px; } /* bloc centré dans la page */
h1 { margin: 0 0 20px; font-size: clamp(26px, 3.4vw, 38px); line-height: 1.05; text-transform: uppercase; }
h2 { margin: 0 0 8px; font-size: 16px; }
.notice a { color: var(--accent, inherit); }
.notice { padding: 16px 20px; background: var(--fw-surface, #fff); border-radius: 0; box-shadow: var(--fw-shadow, 0 1px 4px rgba(0, 0, 0, 0.1)); color: var(--fw-muted, #555); text-align: center; }
.panel { margin-bottom: 20px; padding: 16px 20px; background: var(--fw-surface, #fff); border-radius: 0; box-shadow: var(--fw-shadow, 0 1px 4px rgba(0, 0, 0, 0.1)); }
.slots { margin: 0; padding: 0; list-style: none; }
.slot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 0; border-bottom: 1px solid var(--fw-border, #eee); }
.slot:last-child { border-bottom: none; }
.info { display: flex; flex-direction: column; gap: 2px; }
.where { font-size: 13px; color: var(--fw-muted, #666); }
.buttons { display: flex; flex-wrap: wrap; justify-content: flex-end; gap: 8px; }
</style>
