<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import AppFooter from './components/AppFooter.vue'
import MainNavbar from './components/layout/MainNavbar.vue'
import { useAuth } from './composables/useAuth.js'
import { useBuildings } from './composables/useBuildings.js'

const route = useRoute()
const { role } = useAuth()
// Les pages de la carte du festival (route.meta.festival) occupent tout l'écran sous la navbar principale, sans pied de page
const isFestivalRoute = computed(() => route.meta.festival === true)
// Les bâtiments de la carte sont chargés une fois pour toute l'application (navbar, carte, pages prestataire et organisateur)
useBuildings().loadBuildings()
</script>

<template>
  <div class="app-layout">
    <div v-if="isFestivalRoute" class="festival-shell" :class="role ? `festival-shell-${role}` : null">
      <div class="festival-header">
        <MainNavbar />
      </div>
      <div class="festival-body">
        <RouterView />
      </div>
    </div>
    <template v-else>
      <RouterView />
      <AppFooter />
    </template>
  </div>
</template>

<style>
@font-face {
  font-family: 'Marathon Shapiro';
  src: url('https://marathonthegame.com/_next/static/media/MarathonShapiro_Wide65.p.0uo6g-jbcaayv.woff2') format('woff2');
  font-style: normal;
  font-display: swap;
  font-weight: 600 800;
}

@font-face {
  font-family: Shapiro;
  src: url('https://marathonthegame.com/_next/static/media/Shapiro_55Middle.p.08xlx1kbeyxx-.woff2') format('woff2');
  font-display: swap;
  font-style: normal;
  font-weight: 600;
}

@font-face {
  font-family: 'PP Fraktion Mono';
  src: url('https://marathonthegame.com/_next/static/media/PPFraktionMono_Regular.p.0gi45hm-j.zo2.woff2') format('woff2');
  font-display: swap;
  font-weight: 400;
}

@font-face {
  font-family: 'PP Fraktion Mono';
  src: url('https://marathonthegame.com/_next/static/media/PPFraktionMono_Medium.p.15.nuyyv33u13.woff2') format('woff2');
  font-display: swap;
  font-weight: 500;
}

:root {
  font-family: Shapiro, Arial, sans-serif;
  font-synthesis: none;
  text-rendering: optimizeLegibility;
  -webkit-font-smoothing: antialiased;
}

/* La largeur utile ne change plus selon qu'une page défile ou non : la carte (qui occupe tout l'écran, sans barre de
   défilement) garde la navbar exactement au même endroit que les autres pages. Le fond noir évite une bande claire
   dans la zone réservée. */
html {
  scrollbar-gutter: stable;
  background: #000;
}

body {
  margin: 0;
  min-width: 320px;
}

button,
input {
  font: inherit;
}

/* Shell des pages de la carte : la navbar principale en haut, le reste de l'écran pour la page (carte 3D, Ma programmation, Contact…).
   Il porte aussi le thème sombre du site, que les pages et les panneaux de la carte reprennent (variables --fw-*) :
   couleur d'accent par rôle comme dans le reste de l'application (client : vert, prestataire : corail, organisateur : rouge). */
.festival-shell {
  --accent: #c0fe04;
  --fw-font: Shapiro, Arial, sans-serif;
  --fw-bg: #000;
  --fw-surface: #0d0d0d;
  --fw-surface-2: #1a1a1a;
  --fw-border: #333;
  --fw-border-strong: #555;
  --fw-text: #fff;
  --fw-text-soft: #d4d4d4;
  --fw-muted: #a8a8a8;
  --fw-dim: #8a8a8a;
  --fw-shadow: none;
  --fw-overlay: rgba(13, 13, 13, 0.96);
  --fw-field-bg: #1c1c1c;
  --fw-warn-bg: #2b2100;
  --fw-warn-text: #ffd978;
  --fw-error-bg: #2d1114;
  --fw-error-text: #ff9aa2;
  --fw-info-bg: #0f1d2d;
  --fw-info-text: #8fc2ff;
  --fw-ok-bg: #0f2418;
  --fw-success: #6be39a;
  --fw-danger: #ff7b86;
  display: flex;
  height: 100vh;
  height: 100dvh;
  flex-direction: column;
  color: #fff;
  color-scheme: dark;
  background: #000;
}

.festival-shell-prestataire {
  --accent: #ff6947;
}

.festival-shell-client {
  --accent: #c0fe04;
}

.festival-shell-gestionnaire {
  --accent: #dc143c;
}

/* Typographie du site : Marathon Shapiro pour les titres, PP Fraktion Mono pour les petits libellés, Shapiro pour le reste.
   (les sélecteurs doublés l'emportent sur les styles propres à chaque composant) */
.festival-shell.festival-shell :is(h1, h2) {
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.festival-shell.festival-shell h1 {
  letter-spacing: -0.02em;
}

.festival-shell.festival-shell :is(h3, .type, .eyebrow) {
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  font-weight: 400;
  letter-spacing: 0.08em;
  text-transform: uppercase;
}

/* Panneaux : un contour fin, des angles droits, pas d'ombre */
.festival-shell :is(.panel, .notice, .detail) {
  border: 1px solid var(--fw-border);
  border-radius: 0;
  background: var(--fw-surface);
}

/* Champs : ceux de la connexion (fond #1c1c1c, contour #555, angles droits, liseré d'accent au focus) */
.festival-shell :is(input:not([type='checkbox'], [type='radio'], [type='file'], [type='range']), select, textarea) {
  border: 1px solid var(--fw-border-strong);
  border-radius: 0;
  outline: none;
  color: var(--fw-text);
  background: var(--fw-field-bg, #000);
  font-family: inherit;
  font-weight: 400;
  transition: border-color 160ms ease, box-shadow 160ms ease;
}

.festival-shell :is(input, select, textarea):focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 14%, transparent);
}

.festival-shell ::placeholder {
  color: #717171;
}

.festival-shell :is(input[type='checkbox'], input[type='radio']) {
  accent-color: var(--accent);
}

.festival-header {
  flex: 0 0 auto;
  padding: 0 clamp(20px, 5vw, 76px);
}

.festival-body {
  position: relative;
  flex: 1 1 auto;
  min-height: 0;
}
</style>....
