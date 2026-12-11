<script setup>
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useAuth } from '@/composables/useAuth.js'
import { useStaffNavItems } from '@/composables/useStaffNavItems.js'
import PublicNavbar from '../PublicNavbar.vue'
import AccountNavbar from './AccountNavbar.vue'

// La navbar principale sur la carte et ses pages (Ma programmation, Contact…) et sur la page Programme : celle de l'application principale,
// choisie d'après le rôle de l'utilisateur connecté. Il n'y a plus de barre propre à la carte.
//   non connecté, client   -> PublicNavbar (Accueil, Programme, Carte du festival, Acheter un pass…)
//   prestataire, organisateur -> AccountNavbar (leurs entrées : voir useStaffNavItems)
const route = useRoute()
const { role } = useAuth()
const staffItems = useStaffNavItems()

const isStaff = computed(() => role.value === 'prestataire' || role.value === 'gestionnaire')
const roleLabel = computed(() => (role.value === 'gestionnaire' ? 'Admin' : 'Prestataire'))

// L'entrée de la page courante est soulignée, ainsi que celle de la page « mère » quand on est sur une sous-page
const staffActive = computed(
  () => staffItems.value.find((item) => item.to && (item.to.name === route.name || item.to.name === route.meta.parent))?.label ?? '',
)
const publicActive = computed(() => {
  if (route.name === 'home') return 'Accueil'
  if (route.name === 'mon-programme') return 'Mon programme'
  if (route.name === 'programme') return 'Programme'
  return route.name === 'carte' || route.meta.parent === 'carte' ? 'Carte du festival' : ''
})
</script>

<template>
  <AccountNavbar v-if="isStaff" :items="staffItems" :active-page="staffActive" :role-label="roleLabel" />
  <PublicNavbar v-else :active-page="publicActive" />
</template>
