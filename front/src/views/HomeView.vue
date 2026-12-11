<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MainNavbar from '../components/layout/MainNavbar.vue'
import { useAuth } from '@/composables/useAuth.js'
import { festivalRoleOf } from '../services/sessionService'

const router = useRouter()
const { session } = useAuth()

const isLoggedIn = computed(() => Boolean(session.value))
const role = computed(() => festivalRoleOf(session.value))
const roleLabel = computed(
  () => ({ client: 'Client', prestataire: 'Prestataire', gestionnaire: 'Admin' })[role.value] ?? 'Utilisateur',
)
const displayName = computed(() => {
  if (role.value === 'prestataire') return session.value?.prestataire?.nom || session.value?.login || ''
  return session.value?.login || ''
})
const destination = computed(() => {
  if (role.value === 'prestataire') {
    return { route: { name: 'ma-programmation' }, label: 'Voir ma programmation' }
  }
  if (role.value === 'gestionnaire') {
    return { route: { name: 'administration' }, label: 'Voir la programmation' }
  }
  return { route: { name: 'programme' }, label: 'Découvrir le programme' }
})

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
  <main class="home" :class="isLoggedIn ? `account-${session?.role}` : null">
    <MainNavbar />

    <section v-if="isLoggedIn" class="account-hero" aria-live="polite">
      <div class="account-brand">
        <span class="account-logo">W</span>
        <span>WE LOVE GREEN</span>
      </div>
      <p class="account-eyebrow">ESPACE PERSONNEL · {{ roleLabel }}</p>
      <h1 class="account-title">Bonjour {{ displayName }}<span>.</span></h1>
      <RouterLink class="account-link" :to="destination.route">
        {{ destination.label }} <span aria-hidden="true">↗</span>
      </RouterLink>
      <button class="reset-button" type="button" @click="resetSiteData">
        Réinitialiser les données de démonstration <span aria-hidden="true">↻</span>
      </button>
      <p v-if="resetError" class="reset-error" role="alert">{{ resetError }}</p>
    </section>

    <section v-else class="home-hero">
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
  --accent: #c0fe04;
  min-height: 100vh;
  padding: 0 clamp(20px, 5vw, 76px);
  color: #fff;
  background: #000;
}

.account-visiteur {
  --accent: #c0fe04;
}

.account-prestataire {
  --accent: #ff6947;
}

.account-organisateur {
  --accent: #dc143c;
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

.account-hero {
  display: flex;
  min-height: min(720px, calc(100vh - 85px));
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
}

.account-brand {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 30px;
  color: #fff;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 12px;
  letter-spacing: 0.08em;
}

.account-logo {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid var(--accent);
  color: var(--accent);
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: 19px;
}

.account-eyebrow {
  margin: 0 0 20px;
  color: #999;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}

.account-title {
  max-width: 100%;
  margin: 0;
  color: var(--accent);
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(32px, 7vw, 84px);
  font-weight: 600;
  letter-spacing: -0.04em;
  line-height: 0.95;
  text-transform: uppercase;
}

.account-title span {
  color: #fff;
}

.account-link {
  display: inline-flex;
  align-items: center;
  gap: 18px;
  margin-top: 34px;
  border: 1px solid var(--accent);
  padding: 14px 18px;
  color: var(--accent);
  background: transparent;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  text-decoration: none;
  text-transform: uppercase;
}

.account-link:hover {
  color: #000;
  background: var(--accent);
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

.account-hero .reset-button {
  margin-top: 42px;
}

.reset-button:hover,
.reset-button:focus-visible {
  color: var(--accent);
}

.reset-button span {
  margin-left: 5px;
  color: var(--accent);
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
