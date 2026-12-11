<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicNavbar from '../components/PublicNavbar.vue'

const router = useRouter()
const resetError = ref('')

function resetSiteData() {
  resetError.value = ''
  const confirmed = window.confirm(
    'Effacer toutes les données enregistrées pour ce site et vous déconnecter ? Cette action est irréversible.',
  )
  if (!confirmed) return

  try {
    localStorage.clear()
    sessionStorage.clear()
    router.go(0)
  } catch {
    resetError.value = 'Le stockage du navigateur est inaccessible. Impossible de réinitialiser les données.'
  }
}
</script>

<template>
  <main class="home">
    <PublicNavbar active-page="Accueil" />

    <section class="home-hero">
      <p class="eyebrow">10 — 12 JUILLET 2026 · PARIS</p>
      <h1>WE LOVE<br /><span>GREEN.</span></h1>
      <RouterLink class="programme-link" :to="{ name: 'programme' }">
        Découvrir le programme <span>↗</span>
      </RouterLink>
      <button class="reset-button" type="button" @click="resetSiteData">
        Réinitialiser les données de démonstration <span aria-hidden="true">↻</span>
      </button>
      <p v-if="resetError" class="reset-error" role="alert">{{ resetError }}</p>
    </section>
  </main>
</template>

<style scoped>
.home {
  min-height: 100vh;
  padding: 0 clamp(20px, 5vw, 76px);
  color: #fff;
  background: #000;
}

.home-hero {
  display: flex;
  min-height: min(720px, calc(100vh - 85px));
  flex-direction: column;
  align-items: flex-start;
  justify-content: center;
}

.eyebrow {
  margin: 0 0 24px;
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  letter-spacing: 0.12em;
}

.home-hero h1 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(76px, 16vw, 210px);
  font-weight: 600;
  letter-spacing: -0.07em;
  line-height: 0.78;
}

.home-hero h1 span {
  color: #c0fe04;
}

.programme-link {
  display: flex;
  min-width: 260px;
  align-items: center;
  justify-content: space-between;
  margin-top: 44px;
  border-bottom: 1px solid #c0fe04;
  padding: 0 0 14px;
  color: #fff;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 12px;
  text-decoration: none;
}

.programme-link span {
  color: #c0fe04;
  font-size: 18px;
}

.reset-button {
  margin-top: 24px;
  padding: 8px 0;
  border: 0;
  color: #777;
  background: transparent;
  cursor: pointer;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.04em;
  text-align: left;
  transition: color 150ms ease;
}

.reset-button:hover,
.reset-button:focus-visible {
  color: #c0fe04;
}

.reset-button span {
  margin-left: 5px;
  color: #c0fe04;
  font-size: 14px;
}

.reset-error {
  max-width: 360px;
  margin: 6px 0 0;
  color: #ff9aa2;
  font-size: 12px;
}

@media (max-width: 480px) {
  .home {
    padding: 0 18px;
  }
}
</style>
