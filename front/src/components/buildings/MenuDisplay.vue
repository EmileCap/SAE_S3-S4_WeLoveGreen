<script setup>
import { computed } from 'vue'
import { allergens, diets, dishCategories } from '@/data/menu.js'

// Menu en lecture seule, regroupé par catégorie. Deux présentations :
// - liste (par défaut) : page d'examen d'une demande, où le titre "Menu" est déjà donné par la page ;
// - cartes (`cards`) : la vue menu de la fenêtre d'infos, plus grande, un plat par carte sur deux colonnes.
const props = defineProps({
  menu: { type: Array, required: true },
  cards: { type: Boolean, default: false },
  hideTitle: { type: Boolean, default: false },
  matchIds: { type: Array, default: () => [] }, // plats qui correspondent aux filtres de la carte : mis en avant
  reserveable: { type: Boolean, default: false },
  cartQuantities: { type: Object, default: () => ({}) }, // { [platId]: quantité déjà dans le panier }
  isSubmitting: { type: [Number, String], default: null },
  reserveLabel: { type: String, default: 'Ajouter au panier' },
})
const emit = defineEmits(['reserve'])

const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

const groups = computed(() =>
  Object.entries(dishCategories)
    .map(([key, label]) => ({ key, label, dishes: props.menu.filter((d) => d.category === key) }))
    .filter((group) => group.dishes.length > 0),
)

const allergenText = (dish) =>
  dish.allergens.length ? dish.allergens.map((a) => allergens[a] ?? a).join(', ') : 'aucun déclaré'
</script>

<template>
  <section class="menu" :class="{ cards }">
    <h3 v-if="!hideTitle">Menu</h3>
    <p v-if="menu.length === 0" class="empty">Le menu n'est pas encore renseigné.</p>

    <div v-for="group in groups" :key="group.key">
      <h4>{{ group.label }}</h4>
      <ul>
        <li v-for="dish in group.dishes" :key="dish.id" :class="{ match: matchIds.includes(dish.id) }">
          <!-- L'emplacement de la photo est toujours là : cadre vide tant que le prestataire n'a rien ajouté -->
          <img v-if="dish.photo" class="photo" :src="dish.photo" :alt="`Photo : ${dish.name}`" />
          <span v-else class="photo empty" aria-hidden="true">Pas de photo</span>
          <p class="head">
            <strong>{{ dish.name }}</strong>
            <span v-if="matchIds.includes(dish.id)" class="tag tag-sm match-badge">Correspond à vos filtres</span>
            <span class="price">{{ euro.format(dish.price) }}</span>
          </p>
          <p v-if="dish.description" class="desc">{{ dish.description }}</p>
          <span v-if="dish.diet" class="tag tag-sm diet">{{ diets[dish.diet] }}</span>
          <p v-if="cards && dish.allergens.length" class="meta">
            Allergènes déclarés :
            <span v-for="a in dish.allergens" :key="a" class="tag tag-sm pill">{{ allergens[a] }}</span>
          </p>
          <p v-else class="meta">Allergènes déclarés : {{ allergenText(dish) }}</p>
          <p v-if="dish.origin" class="meta">Provenance : {{ dish.origin }}</p>
          <button
            v-if="reserveable"
            class="reserve-button"
            type="button"
            :disabled="isSubmitting === dish.id"
            @click="emit('reserve', dish)"
          >
            <template v-if="cartQuantities[dish.id]">Dans le panier ({{ cartQuantities[dish.id] }}) · Ajouter</template>
            <template v-else>{{ isSubmitting === dish.id ? 'Ajout…' : reserveLabel }}</template>
            <span aria-hidden="true">↗</span>
          </button>
        </li>
      </ul>
    </div>
  </section>
</template>

<style scoped>
h3 { margin: 0 0 4px; font-size: 15px; }
h4 { margin: 10px 0 4px; font-size: 12px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--fw-muted, #666); }
ul { margin: 0; padding: 0; list-style: none; }
li { margin-bottom: 8px; }
li.match { padding-left: 8px; border-left: 3px solid #198754; }
p { margin: 0; }
.empty { font-size: 13px; color: var(--fw-muted, #666); }
.head { display: flex; justify-content: space-between; gap: 8px; }
.price { margin-left: auto; white-space: nowrap; }
.match-badge { --tag: #198754; align-self: center; }
.desc { font-size: 13px; color: var(--fw-text-soft, #444); }
.diet { --tag: #198754; margin-top: 2px; }
.meta { font-size: 12px; color: var(--fw-muted, #555); }
.reserve-button { display: flex; width: 100%; justify-content: space-between; margin-top: 8px; padding: 9px 10px; border: 1px solid var(--accent, #c0fe04); color: var(--accent, #c0fe04); background: transparent; cursor: pointer; font: inherit; font-size: 12px; }
.reserve-button:not(:disabled):hover { color: #000; background: var(--accent, #c0fe04); }
.reserve-button:disabled { border-color: var(--fw-border, #444); color: var(--fw-muted, #777); cursor: not-allowed; }
.photo { float: right; width: 56px; height: 56px; margin: 0 0 4px 8px; border-radius: 0; object-fit: cover; }
.photo.empty { display: flex; align-items: center; justify-content: center; box-sizing: border-box; padding: 2px; border: 1px dashed #adb5bd; background: var(--fw-surface-2, #f1f3f5); color: var(--fw-muted, #868e96); font-size: 10px; line-height: 1.2; text-align: center; }

/* Cartes de menu : surfaces sombres et angles francs, dans la DA du festival. */
.cards h3 {
  margin: 0 0 12px;
  color: #fff;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(22px, 3vw, 32px);
  text-transform: uppercase;
}
.cards h4 {
  display: flex;
  align-items: center;
  gap: 12px;
  margin: 28px 0 12px;
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.12em;
  text-transform: uppercase;
}
.cards h4::after { height: 1px; flex: 1; background: #333; content: ''; }
.cards div:first-of-type h4 { margin-top: 8px; }
.cards ul { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 14px; }
.cards li {
  display: flex;
  min-width: 0;
  flex-direction: column;
  gap: 8px;
  margin: 0;
  padding: 18px;
  border: 1px solid #303030;
  border-radius: 0;
  background: #101010;
  color: #fff;
  transition: border-color 160ms ease, background 160ms ease;
}
.cards li:hover { border-color: #666; background: #141414; }
.cards li.match { border-color: #60e2c2; border-left: 3px solid #60e2c2; padding-left: 16px; background: #101a18; }
.cards .photo { float: none; width: 100%; height: 170px; margin: 0 0 6px; border: 1px solid #292929; border-radius: 0; object-fit: cover; }
.cards .photo.empty { background: #171717; color: #777; border-style: dashed; font-family: 'PP Fraktion Mono', 'Courier New', monospace; font-size: 10px; letter-spacing: 0.08em; text-transform: uppercase; }
.cards .head { flex-wrap: wrap; align-items: baseline; gap: 8px; color: #fff; font-size: 17px; line-height: 1.35; }
.cards .head strong { flex: 1 1 60%; }
.cards .price { padding: 4px 7px; border: 1px solid #424b13; color: #c0fe04; font-family: 'PP Fraktion Mono', 'Courier New', monospace; font-size: 12px; font-weight: 500; }
.cards .desc { color: #aaa; font-size: 13px; line-height: 1.55; }
.cards .diet { align-self: flex-start; margin: 0; --tag: #60e2c2; }
.cards .meta { display: flex; flex-wrap: wrap; align-items: center; gap: 5px; color: #8f8f8f; font-size: 11px; line-height: 1.5; }
.cards .pill { --tag: #ff6947; }
.cards .match-badge { --tag: #60e2c2; }
.cards .reserve-button { margin-top: auto; padding: 12px; border-color: #c0fe04; background: #c0fe04; color: #000; font-family: 'PP Fraktion Mono', 'Courier New', monospace; font-size: 10px; font-weight: 500; letter-spacing: 0.06em; text-transform: uppercase; transition: background 150ms ease, color 150ms ease; }
.cards .reserve-button:not(:disabled):hover { border-color: #d8ff58; background: #d8ff58; }
.cards .reserve-button:disabled { border-color: #383838; background: #1a1a1a; color: #777; }
</style>
