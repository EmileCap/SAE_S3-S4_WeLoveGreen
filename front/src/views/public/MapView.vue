<script setup>
import CityScene from '@/components/map/CityScene.vue'
import FilterSidebar from '@/components/map/FilterSidebar.vue'
import HoverCard from '@/components/map/HoverCard.vue'
import TimeButtons from '@/components/map/TimeButtons.vue'
import PlacementBar from '@/components/map/PlacementBar.vue'
import ProgrammationPanel from '@/components/map/ProgrammationPanel.vue'
import { usePlacement } from '@/composables/usePlacement.js'

const { placingId } = usePlacement()
</script>

<template>
  <!-- La page "Carte" : la scène 3D sur tout l'écran ; les filtres (à gauche) et la programmation du gestionnaire (à droite) s'ouvrent par-dessus, depuis leur bouton burger -->
  <FilterSidebar />
  <!-- Le gestionnaire a aussi un menu burger à droite : la programmation (demandes, bâtiments à placer) sans quitter la carte -->
  <ProgrammationPanel />
  <div class="stage">
    <CityScene />
    <TimeButtons />
    <!-- Barre du mode placement (le gestionnaire pose ou déplace un bâtiment) -->
    <PlacementBar v-if="placingId" />
  </div>
  <HoverCard />
  <!-- Les infos d'un bâtiment se dépliaient dans une fenêtre : elles sont maintenant dans la barre de filtres (BuildingDetails) -->
</template>

<style scoped>
/* La scène occupe tout le shell festival, sous la navbar principale (App.vue) ; la barre de filtres s'ouvre par-dessus */
.stage
{
  position: absolute;
  inset: 0;
}
</style>
