<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { clearSession } from '@/services/sessionService.js'

const props = defineProps({
  items: { type: Array, required: true },
  activePage: { type: String, required: true },
  roleLabel: { type: String, required: true },
})

const emit = defineEmits(['select'])
const router = useRouter()
const logoDestination = computed(() => {
  if (props.roleLabel === 'Prestataire') return { name: 'ma-programmation' }
  if (props.roleLabel === 'Admin') return { name: 'administration' }
  return { name: 'home' }
})

function navigate(item) {
  if (item.to) {
    router.push(item.to)
    return
  }
  emit('select', item.label)
}

function signOut() {
  clearSession()
  router.push({ name: 'login' })
}
</script>

<template>
  <header class="navbar" :class="{ 'navbar-prestataire': props.roleLabel === 'Prestataire' }">
    <RouterLink class="wordmark" :to="logoDestination" aria-label="We Love Green - accueil">
      <span class="logo-mark">W</span>
      <span>WE LOVE GREEN</span>
    </RouterLink>

    <nav class="navigation" :aria-label="`Navigation ${props.roleLabel}`">
      <button
        v-for="item in props.items"
        :key="item.label"
        class="nav-link"
        :class="{ active: props.activePage === item.label }"
        type="button"
        @click="navigate(item)"
      >
        {{ item.label }}
        <span v-if="item.badge > 0" class="badge" :aria-label="item.badgeLabel">{{ item.badge }}</span>
      </button>
    </nav>

    <button class="logout-button" type="button" @click="signOut">Déconnexion <span>↗</span></button>
  </header>
</template>

<style scoped>
/* Même navbar que celle du site (PublicNavbar.vue) : mêmes proportions, mêmes liens, même bouton ; seule la couleur d'accent
   change selon le rôle (vert pour l'organisateur, turquoise pour le prestataire). */
.navbar {
  display: flex;
  min-height: 84px;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
  border-bottom: 1px solid #333;
}

.wordmark {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 10px;
  color: #fff;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 12px;
  letter-spacing: 0.06em;
  text-decoration: none;
}

.navbar-prestataire {
  --accent: #60e2c2;
}

.logo-mark {
  display: grid;
  width: 34px;
  height: 34px;
  place-items: center;
  border: 1px solid var(--accent, #c0fe04);
  color: var(--accent, #c0fe04);
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: 19px;
}

.navigation {
  display: flex;
  align-items: center;
  align-self: stretch;
  gap: clamp(12px, 2vw, 28px);
}

.nav-link {
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 6px;
  border: 0;
  padding: 0;
  color: #aaa;
  background: transparent;
  cursor: pointer;
  font-family: inherit;
  font-size: 12px;
  text-decoration: none;
  white-space: nowrap;
}

.nav-link:hover,
.nav-link.active {
  color: var(--accent, #c0fe04);
}

.nav-link.active::after {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  height: 2px;
  background: var(--accent, #c0fe04);
  content: '';
}

/* Pastille (demandes à traiter, messages non lus, corrections demandées) : aux couleurs de la charte */
.badge {
  min-width: 18px;
  padding: 0 5px;
  color: #000;
  background: var(--accent, #c0fe04);
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  font-weight: 500;
  line-height: 18px;
  text-align: center;
}

.logout-button {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: 8px;
  border: 1px solid var(--accent, #c0fe04);
  padding: 11px 13px;
  color: var(--accent, #c0fe04);
  background: transparent;
  cursor: pointer;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  white-space: nowrap;
}

.logout-button:hover {
  color: #000;
  background: var(--accent, #c0fe04);
}

@media (max-width: 900px) {
  .navbar {
    flex-wrap: wrap;
    gap: 0 20px;
    padding: 16px 0 0;
  }

  .navigation {
    order: 3;
    flex: 1 0 100%;
    min-height: 48px;
    gap: clamp(18px, 5vw, 36px);
    overflow-x: auto;
  }

  .logout-button {
    margin-left: auto;
  }
}

@media (max-width: 520px) {
  .wordmark {
    gap: 7px;
    font-size: 10px;
  }

  .logo-mark {
    width: 30px;
    height: 30px;
  }

  .logout-button {
    padding: 9px 8px;
    font-size: 8px;
  }

  .nav-link {
    font-size: 11px;
  }
}
</style>
