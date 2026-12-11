<script setup>
import { openingHour } from '@/data/festival.js'
import { useTimeOfDay } from '@/composables/useTimeOfDay.js'

const { hour } = useTimeOfDay()

const presets = [
  { hour: openingHour, label: `${openingHour}h` }, // l'ouverture du festival
  { hour: 19, label: '19h' },
  { hour: 22, label: '22h' },
]

function setHour(h) {
  hour.value = h
}
</script>

<template>
  <div class="time">
    <button
        v-for="p in presets"
        :key="p.hour"
        class="btn btn-outline-dark btn-sm rounded-pill"
        :class="{ active: hour === p.hour }"
        @click="setHour(p.hour)"
    >
      {{ p.label }}
    </button>
  </div>
</template>

<style scoped>
/* Client : survol et heure sélectionnée en vert citron, comme les filtres de la carte. */
.festival-shell-client .time
{
  --accent: #c0fe04;
}

.time
{
  position: absolute; /* dans la scène (MapView) : centré sur la carte, pas sur la fenêtre */
  bottom: 16px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
  display: flex;
  gap: 8px;
  padding: 8px;
  background: var(--fw-overlay, rgba(255, 255, 255, 0.95));
  border: 1px solid var(--fw-border, #333);
  border-radius: 0;
  box-shadow: none;
  font-family: var(--fw-font, system-ui, sans-serif);
}

.btn
{
  min-width: 56px;
}
</style>