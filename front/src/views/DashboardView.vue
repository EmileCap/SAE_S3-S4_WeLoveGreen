<script setup>
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import MainNavbar from '../components/layout/MainNavbar.vue'
import { festivalRoleOf, getSession } from '../services/sessionService'

const router = useRouter()
const user = getSession()

if (!user) router.replace({ name: 'login' })

const role = computed(() => festivalRoleOf(user))
const roleLabel = computed(
  () => ({ client: 'Client', prestataire: 'Prestataire', gestionnaire: 'Admin' })[role.value] ?? 'Utilisateur',
)
const displayName = computed(() => {
  if (role.value === 'prestataire') return user?.prestataire?.nom || user?.login || ''
  return user?.login || ''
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
  <main class="dashboard" :class="`dashboard-${user?.role ?? 'unknown'}`">
    <MainNavbar />

    <section class="content" aria-live="polite">
      <p class="eyebrow">ESPACE PERSONNEL · {{ roleLabel }}</p>
      <h1>Bonjour {{ displayName }}<span>.</span></h1>
      <RouterLink class="primary-link" :to="destination.route">
        {{ destination.label }} <span aria-hidden="true">↗</span>
      </RouterLink>
      <button class="reset-button" type="button" @click="resetSiteData">
        Réinitialiser les données de démonstration <span aria-hidden="true">↻</span>
      </button>
      <p v-if="resetError" class="reset-error" role="alert">{{ resetError }}</p>
    </section>
  </main>
</template>

<style scoped>
.dashboard {
  --accent: #c0fe04;
  display: flex;
  min-height: 100vh;
  flex-direction: column;
  padding: 0 clamp(20px, 5vw, 76px);
  color: #fff;
  background: #000;
}

.dashboard-prestataire {
  --accent: #60e2c2;
}

.dashboard-visiteur {
  --accent: #ff6947;
}

.content {
  display: grid;
  flex: 1;
  align-content: center;
  justify-items: center;
  padding: 80px 0;
  text-align: center;
}

.eyebrow {
  margin: 0 0 25px;
  color: #999;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  letter-spacing: 0.12em;
}

.content h1 {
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

.content h1 span {
  color: #fff;
}

.primary-link {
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

.primary-link:hover {
  color: #000;
  background: var(--accent);
}

.reset-button {
  margin-top: 42px;
  padding: 8px 0;
  border: 0;
  color: #777;
  background: transparent;
  cursor: pointer;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  letter-spacing: 0.04em;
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

@media (max-width: 800px) {
  .dashboard {
    padding: 0 20px;
  }

  .content {
    padding: 56px 0;
  }
}
</style>
