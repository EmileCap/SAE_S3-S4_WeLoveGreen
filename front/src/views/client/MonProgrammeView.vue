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

const eventProgrammeLink = (event) => ({ name: 'programme', query: { event: String(event.id) } })

// Visuel de remplacement quand l'événement n'a pas encore d'image : une couleur de la charte par événement.
const imageStyle = (event) => (event.image ? { backgroundImage: `url("${event.image}")` } : null)

// « Voir sur la carte » : la scène est mise en évidence sur la carte, sans ouvrir sa fenêtre d'infos
function showOnMap(buildingId) {
  highlight(buildingId)
  router.push({ name: 'carte' })
}
</script>

<template>
  <main class="page">
    <div class="content">
      <header class="page-heading">
        <p class="eyebrow">VOTRE SÉLECTION</p>
        <h1>Mon programme</h1>
      </header>

      <p v-if="favoriteCount === 0" class="notice">
        Aucun favori pour l'instant. Ouvrez un événement du
        <RouterLink :to="{ name: 'programme' }">programme</RouterLink> : le cœur ♡ l'ajoute ici.
      </p>

      <section v-for="day in favoriteDays" :key="day.date" class="day-group">
        <div class="day-heading">
          <h2>{{ day.label }}</h2>
          <span>{{ day.events.length }} événement{{ day.events.length === 1 ? '' : 's' }}</span>
        </div>

        <div class="event-grid">
          <article v-for="event in day.events" :key="event.id" class="event-card">
            <div
              class="event-media"
              :class="[`media-${(event.id % 5) + 1}`, { 'has-image': event.image }]"
              :style="imageStyle(event)"
              role="img"
              :aria-label="`Visuel : ${event.title}`"
            >
              <span class="media-type">{{ event.type }}</span>
            </div>

            <div class="event-body">
              <p class="event-time">
                {{ formatProgrammeTime(event.start) }} — {{ formatProgrammeTime(event.end) }}
              </p>
              <h3>{{ event.title }}</h3>
              <p class="event-location">
                {{ event.location }}<span v-if="event.zone"> · {{ event.zone }}</span>
              </p>
              <p class="event-description">{{ event.description }}</p>

              <div class="event-actions">
                <RouterLink class="btn btn-sm" :to="eventProgrammeLink(event)">
                  Voir dans le programme
                </RouterLink>
                <button
                  v-if="buildingOf(event)"
                  class="btn btn-sm"
                  type="button"
                  @click="showOnMap(buildingOf(event).id)"
                >
                  Voir sur la carte
                </button>
                <button
                  class="btn btn-outline-danger btn-sm"
                  type="button"
                  aria-label="Retirer des favoris"
                  @click="toggleFavorite(event.id)"
                >
                  ♥ Retirer
                </button>
              </div>
            </div>
          </article>
        </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.page {
  position: absolute;
  inset: 0;
  overflow-y: auto;
  background: var(--fw-bg, #000);
  color: var(--fw-text, #fff);
  font-family: var(--fw-font, system-ui, sans-serif);
}

.content {
  box-sizing: border-box;
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  padding: 32px 24px 56px;
}

.page-heading {
  margin-bottom: 26px;
}

.eyebrow {
  margin: 0 0 10px;
  color: var(--accent, #c0fe04);
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

h1 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(30px, 4vw, 48px);
  line-height: 1.05;
  text-transform: uppercase;
}

.notice {
  margin: 0 0 24px;
  padding: 16px 20px;
  border: 1px solid var(--fw-border, #333);
  background: var(--fw-surface, #0d0d0d);
  color: var(--fw-muted, #a8a8a8);
  text-align: center;
}

.notice a {
  color: var(--accent, #c0fe04);
}

.day-group {
  margin-bottom: 32px;
}

.day-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 14px;
  border-bottom: 1px solid var(--fw-border, #333);
  padding-bottom: 10px;
}

.day-heading h2 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(20px, 2.6vw, 30px);
  font-weight: 600;
  text-transform: capitalize;
}

.day-heading span {
  color: var(--fw-muted, #a8a8a8);
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 9px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

.event-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr));
  gap: 14px;
}

.event-card {
  display: flex;
  min-width: 0;
  flex-direction: column;
  border: 1px solid var(--fw-border, #333);
  background: var(--fw-surface, #0d0d0d);
}

.event-media {
  position: relative;
  min-height: 170px;
  background-position: center;
  background-size: cover;
}

.event-media::after {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, transparent 45%, rgb(0 0 0 / 55%));
  content: '';
}

.event-media.has-image::before {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 18%);
  content: '';
}

.media-type {
  position: absolute;
  bottom: 12px;
  left: 12px;
  z-index: 1;
  border: 1px solid rgb(0 0 0 / 45%);
  padding: 4px 7px;
  color: #000;
  background: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 9px;
  letter-spacing: 0.06em;
  text-transform: uppercase;
}

.media-1 { background-color: #c0fe04; }
.media-2 { background-color: #60e2c2; }
.media-3 { background-color: #ff6947; }
.media-4 { background-color: #7775e8; }
.media-5 { background-color: #e6bd54; }

.event-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  padding: 16px;
}

.event-time {
  margin: 0 0 8px;
  color: var(--accent, #c0fe04);
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.06em;
}

.event-body h3 {
  margin: 0;
  font-size: 18px;
  line-height: 1.3;
}

.event-location {
  margin: 7px 0 0;
  color: var(--fw-muted, #a8a8a8);
  font-size: 12px;
}

.event-description {
  margin: 12px 0 18px;
  color: var(--fw-text-soft, #d4d4d4);
  font-size: 13px;
  line-height: 1.6;
}

.event-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
}

.event-actions .btn {
  white-space: nowrap;
}

@media (max-width: 640px) {
  .content {
    padding: 24px 16px 40px;
  }

  .event-actions {
    flex-direction: column;
  }

  .event-actions .btn {
    width: 100%;
  }
}
</style>
