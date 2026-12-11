<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import MainNavbar from '../components/layout/MainNavbar.vue'
import { useBuildings } from '@/composables/useBuildings.js'
import { useFavorites } from '@/composables/useFavorites.js'
import { useSelection } from '@/composables/useSelection.js'
import { buildingOfEmplacement } from '@/services/festivalMapService.js'
import {
  formatProgrammeDate,
  formatProgrammeTime,
  getProgramme,
  getProgrammeLocations,
} from '../services/programmeService'

const route = useRoute()
const router = useRouter()
const { visibleBuildings } = useBuildings()
const { canFavorite, isFavorite, toggleFavorite } = useFavorites()
const { highlight } = useSelection()

const events = ref(getProgramme())
// L'image d'un événement (data/images/evenements) remplace l'aplat de couleur ; sans image, la couleur reste
const imageStyle = (image) => (image ? { backgroundImage: `url("${image}")` } : null)
const places = getProgrammeLocations()
const selectedDate = ref('all')
const selectedEvent = ref(null)

// Le lieu choisi est gardé dans l'adresse (/programme?lieu=2) : « Voir le programme » d'une scène de la carte arrive ici
// déjà filtré sur la scène, et le filtre se partage et survit au retour en arrière du navigateur.
const selectedPlace = computed(() => {
  const place = String(route.query.lieu ?? '')
  return places.some((p) => String(p.id) === place) ? place : 'all'
})
function selectPlace(place) {
  router.replace({ query: place === 'all' ? {} : { lieu: place } })
}

const dates = computed(() => [...new Set(events.value.map((event) => event.date))])
const filteredEvents = computed(() =>
  events.value.filter(
    (event) =>
      (selectedDate.value === 'all' || event.date === selectedDate.value) &&
      (selectedPlace.value === 'all' || String(event.emplacementId) === selectedPlace.value),
  ),
)
const groupedEvents = computed(() =>
  dates.value
    .map((date) => ({
      date,
      label: formatProgrammeDate(date),
      events: filteredEvents.value.filter((event) => event.date === date),
    }))
    .filter((group) => group.events.length > 0),
)

// La scène de la carte où se déroule l'événement ouvert, si elle est sur la carte
const mapBuilding = computed(() => {
  const id = buildingOfEmplacement(selectedEvent.value?.emplacementId)
  return id ? (visibleBuildings.value.find((building) => building.id === id) ?? null) : null
})

function showOnMap() {
  highlight(mapBuilding.value.id)
  closeEvent()
  router.push({ name: 'carte' })
}

function openEvent(event) {
  selectedEvent.value = event
}

function closeEvent() {
  selectedEvent.value = null
}

// « Voir dans le programme » depuis Mon programme : /programme?event=<id> ouvre directement la fiche.
watch(
  () => route.query.event,
  (eventId) => {
    if (eventId == null) return
    const event = events.value.find((item) => String(item.id) === String(eventId))
    if (event) selectedEvent.value = event
  },
  { immediate: true },
)
</script>

<template>
  <main class="programme-page">
    <MainNavbar />

    <section class="programme-hero">
      <p class="eyebrow">10 — 12 JUILLET 2026 · PARIS</p>
      <h1>LE PROGRAMME<span>.</span></h1>
      <p class="hero-copy">Trois jours de musique, de rencontres et d’idées pour demain.</p>
    </section>

    <section class="schedule" aria-label="Programmation du festival">
      <div class="schedule-toolbar">
        <p>{{ filteredEvents.length }} RENDEZ-VOUS</p>
        <div class="date-filters" aria-label="Filtrer par jour">
          <button
            class="filter-button"
            :class="{ selected: selectedDate === 'all' }"
            type="button"
            @click="selectedDate = 'all'"
          >
            Tout
          </button>
          <button
            v-for="date in dates"
            :key="date"
            class="filter-button"
            :class="{ selected: selectedDate === date }"
            type="button"
            @click="selectedDate = date"
          >
            {{ new Date(`${date}T12:00:00`).toLocaleDateString('fr-FR', { day: '2-digit', month: '2-digit' }) }}
          </button>
        </div>
      </div>

      <div class="place-filters" role="group" aria-label="Filtrer par lieu">
        <span>LIEU</span>
        <button
          class="filter-button"
          :class="{ selected: selectedPlace === 'all' }"
          type="button"
          @click="selectPlace('all')"
        >
          Tous
        </button>
        <button
          v-for="place in places"
          :key="place.id"
          class="filter-button"
          :class="{ selected: selectedPlace === String(place.id) }"
          type="button"
          @click="selectPlace(String(place.id))"
        >
          {{ place.name }}
        </button>
      </div>

      <section v-for="group in groupedEvents" :key="group.date" class="day-group">
        <div class="day-heading">
          <h2>{{ group.label }}</h2>
          <span>{{ group.events.length }} ÉVÉNEMENTS</span>
        </div>

        <div class="event-grid">
          <button
            v-for="(event, index) in group.events"
            :key="event.id"
            class="event-card"
            :class="`event-card-${(index % 4) + 1}`"
            type="button"
            :aria-label="`Détails : ${event.title}`"
            @click="openEvent(event)"
          >
            <div class="card-art" :class="[`event-color-${(event.id % 5) + 1}`, { 'has-image': event.image }]" :style="imageStyle(event.image)">
              <span class="art-index">{{ String(event.id).padStart(2, '0') }}</span>
              <span class="art-type">{{ event.type }}</span>
              <span class="card-arrow" aria-hidden="true">↗</span>
            </div>
            <div class="card-info">
              <p class="card-time">{{ formatProgrammeTime(event.start) }} — {{ formatProgrammeTime(event.end) }}</p>
              <h3>{{ event.title }}</h3>
              <p class="card-location">{{ event.location }}</p>
            </div>
          </button>
        </div>
      </section>

      <p v-if="!filteredEvents.length" class="empty-state">
        {{ selectedPlace === 'all' ? 'Aucun événement prévu pour cette date.' : 'Aucun événement ne correspond à ces filtres.' }}
      </p>
    </section>

    <div v-if="selectedEvent" class="modal-backdrop" @click.self="closeEvent" @keydown.esc="closeEvent">
        <section
          class="event-modal"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="`event-title-${selectedEvent.id}`"
        >
          <button class="modal-close" type="button" aria-label="Fermer les détails" @click="closeEvent">×</button>
          <div class="modal-image" :class="[`event-color-${(selectedEvent.id % 5) + 1}`, { 'has-image': selectedEvent.image }]" :style="imageStyle(selectedEvent.image)">
            <span class="art-type">{{ selectedEvent.type }}</span>
          </div>
          <div class="modal-content">
            <p class="eyebrow">
              {{ formatProgrammeDate(selectedEvent.date) }} · {{ formatProgrammeTime(selectedEvent.start) }} —
              {{ formatProgrammeTime(selectedEvent.end) }}
            </p>
            <h2 :id="`event-title-${selectedEvent.id}`">{{ selectedEvent.title }}</h2>
            <dl class="event-details">
              <div>
                <dt>LIEU</dt>
                <dd>
                  {{ selectedEvent.location }}<span v-if="selectedEvent.zone"> · {{ selectedEvent.zone }}</span>
                </dd>
              </div>
              <div v-if="selectedEvent.capacity">
                <dt>CAPACITÉ</dt>
                <dd>{{ selectedEvent.capacity }} personnes</dd>
              </div>
            </dl>
            <p class="modal-description">{{ selectedEvent.description }}</p>
            <div v-if="canFavorite || mapBuilding" class="modal-actions">
              <button
                v-if="canFavorite"
                class="filter-button"
                :class="{ selected: isFavorite(selectedEvent.id) }"
                type="button"
                :aria-pressed="isFavorite(selectedEvent.id)"
                @click="toggleFavorite(selectedEvent.id)"
              >
                {{ isFavorite(selectedEvent.id) ? '♥ Dans mon programme' : '♡ Ajouter à mon programme' }}
              </button>
              <button v-if="mapBuilding" class="filter-button" type="button" @click="showOnMap">
                Voir sur la carte
              </button>
            </div>
          </div>
      </section>
    </div>
  </main>
</template>

<style scoped>
.programme-page {
  min-height: 100vh;
  padding: 0 clamp(20px, 5vw, 76px) 90px;
  color: #fff;
  background: #000;
}

.programme-hero {
  display: flex;
  min-height: 330px;
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
  border-bottom: 1px solid #333;
}

.eyebrow,
.schedule-toolbar,
.day-heading span,
.card-time,
.art-index,
.art-type,
.event-details dt {
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  text-transform: uppercase;
}

.eyebrow {
  margin: 0;
  color: #c0fe04;
  font-size: 11px;
  letter-spacing: 0.13em;
}

.programme-hero h1 {
  margin: 20px 0 12px;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(48px, 10vw, 126px);
  font-weight: 600;
  letter-spacing: -0.055em;
  line-height: 0.9;
}

.programme-hero h1 span {
  color: #c0fe04;
}

.hero-copy {
  margin: 0;
  color: #aaa;
  font-size: 14px;
}

.schedule {
  max-width: 1500px;
  margin: 0 auto;
}

.schedule-toolbar {
  display: flex;
  min-height: 78px;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #333;
  color: #999;
  font-size: 10px;
  letter-spacing: 0.08em;
}

.schedule-toolbar > p {
  margin: 0;
}

.date-filters {
  display: flex;
  gap: 8px;
}

.filter-button {
  min-width: 48px;
  border: 1px solid #444;
  padding: 9px 12px;
  color: #aaa;
  background: transparent;
  cursor: pointer;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
}

.filter-button.selected,
.filter-button:hover {
  border-color: #c0fe04;
  color: #c0fe04;
}

.place-filters {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  border-bottom: 1px solid #333;
  padding: 16px 0;
}

.place-filters > span {
  margin-right: 8px;
  color: #999;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.08em;
}

.day-group {
  padding-top: 31px;
}

.day-heading {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 18px;
}

.day-heading h2 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(21px, 3vw, 30px);
  font-weight: 600;
  text-transform: capitalize;
}

.day-heading span {
  color: #777;
  font-size: 9px;
  letter-spacing: 0.08em;
}

.event-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.event-card {
  min-width: 0;
  border: 0;
  padding: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
  text-align: left;
}

.card-art,
.modal-image {
  position: relative;
  display: flex;
  min-height: 250px;
  align-items: flex-end;
  overflow: hidden;
  padding: 16px;
  background: #587338;
}

/* Avec une image : elle remplit la zone, un dégradé sombre garde lisibles le numéro, le type et la flèche */
.card-art.has-image,
.modal-image.has-image {
  background-position: center;
  background-size: cover;
}

.card-art.has-image::before,
.modal-image.has-image::before {
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, rgb(0 0 0 / 70%), rgb(0 0 0 / 5%) 65%);
  content: '';
}

.event-color-1 {
  background: #c0fe04;
}

.event-color-2 {
  background: #60e2c2;
}

.event-color-3 {
  background: #ff6947;
}

.event-color-4 {
  background: #7775e8;
}

.event-color-5 {
  background: #e6bd54;
}

.art-index,
.art-type,
.card-arrow {
  position: relative;
  z-index: 1;
}

.art-index {
  align-self: flex-start;
  margin-right: auto;
  color: rgb(255 255 255 / 75%);
  font-size: 10px;
}

.art-type {
  border: 1px solid rgb(255 255 255 / 58%);
  padding: 6px 8px;
  color: #fff;
  font-size: 9px;
}

.card-arrow {
  display: grid;
  width: 30px;
  height: 30px;
  place-items: center;
  margin-left: 8px;
  color: #000;
  background: #c0fe04;
}

.card-info {
  border-bottom: 1px solid #333;
  padding: 14px 2px 17px;
}

.card-time {
  margin: 0 0 9px;
  color: #c0fe04;
  font-size: 9px;
}

.card-info h3 {
  min-height: 44px;
  margin: 0 0 8px;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.4;
}

.card-location {
  margin: 0;
  color: #888;
  font-size: 11px;
}

.empty-state {
  padding: 60px 0;
  color: #aaa;
  text-align: center;
}

.modal-backdrop {
  position: fixed;
  z-index: 10;
  inset: 0;
  display: grid;
  place-items: center;
  overflow-y: auto;
  padding: 24px;
  background: rgb(0 0 0 / 82%);
}

.event-modal {
  position: relative;
  display: grid;
  width: min(100%, 900px);
  max-height: calc(100vh - 48px);
  grid-template-columns: 0.9fr 1.1fr;
  overflow: auto;
  border: 1px solid #444;
  background: #111;
}

.modal-close {
  position: absolute;
  z-index: 2;
  top: 12px;
  right: 12px;
  display: grid;
  width: 36px;
  height: 36px;
  place-items: center;
  border: 1px solid rgb(255 255 255 / 55%);
  color: #fff;
  background: #000;
  cursor: pointer;
  font-size: 24px;
}

.modal-image {
  min-height: 430px;
}

.modal-content {
  align-self: center;
  padding: clamp(24px, 5vw, 54px);
}

.modal-content h2 {
  margin: 17px 0 30px;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(28px, 4vw, 48px);
  font-weight: 600;
  line-height: 1;
}

.event-details {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  border-top: 1px solid #444;
  border-bottom: 1px solid #444;
  padding: 19px 0;
}

.event-details div {
  min-width: 0;
}

.event-details dt {
  margin-bottom: 9px;
  color: #888;
  font-size: 9px;
}

.event-details dd {
  margin: 0;
  font-size: 13px;
}

.modal-description {
  margin: 22px 0 0;
  color: #aaa;
  font-size: 13px;
  line-height: 1.7;
}

.modal-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 24px;
}

@media (max-width: 900px) {
  .event-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 22px 12px;
  }

  .card-art {
    min-height: 280px;
  }
}

@media (max-width: 560px) {
  .programme-page {
    padding: 0 18px 60px;
  }

  .programme-page :deep(.site-header),
  .programme-page :deep(.navbar) {
    min-height: 70px;
  }

  .programme-hero {
    min-height: 260px;
  }

  .hero-copy {
    max-width: 300px;
    font-size: 12px;
    line-height: 1.6;
  }

  .schedule-toolbar {
    min-height: 68px;
  }

  .date-filters,
  .place-filters {
    gap: 5px;
  }

  .filter-button {
    min-width: auto;
    padding: 8px;
    font-size: 9px;
  }

  .card-art {
    min-height: 190px;
    padding: 10px;
  }

  .card-info h3 {
    font-size: 13px;
  }

  .card-time {
    font-size: 8px;
  }

  .event-modal {
    grid-template-columns: 1fr;
  }

  .modal-image {
    min-height: 220px;
  }

  .modal-content {
    padding: 25px 20px;
  }
}
</style>
