<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import PublicNavbar from '../components/PublicNavbar.vue'
import {
  addMealToCart,
  cancelMealOrder,
  clearMealCart,
  getClientMealOrders,
  getMealCart,
  getMealOrderStatusLabel,
  getRestaurantMenu,
  getRestaurantMenus,
  removeMealCartItem,
  submitMealCart,
  updateMealCartItem,
} from '../services/mealOrderService'
import { clearSession } from '../services/sessionService'
import { useAuth } from '@/composables/useAuth.js'
import MenuDisplay from '@/components/buildings/MenuDisplay.vue'
import { useFilters } from '@/composables/useFilters.js'

const euro = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

const router = useRouter()
const { session } = useAuth()
const user = computed(() => session.value)
const providerId = computed(() => Number(router.currentRoute.value.query.restaurant) || null)
const restaurants = ref(getRestaurantMenus())
const selectedRestaurant = computed(() => providerId.value ? getRestaurantMenu(providerId.value) : null)
const invalidRestaurant = computed(() => !!providerId.value && !selectedRestaurant.value)
const { foodFiltersActive, matchingDishes } = useFilters()
const mapMenu = computed(() => selectedRestaurant.value?.categories.flatMap((category) => category.plats).map((meal) => ({
  id: String(meal.id),
  name: meal.nom,
  category: meal.category,
  price: meal.prix,
  description: meal.description,
  diet: meal.diet,
  allergens: meal.allergens,
})) ?? [])
const matchingMealIds = computed(() => foodFiltersActive.value ? matchingDishes({ type: 'restaurant', menu: mapMenu.value }).map((dish) => Number(dish.id)) : [])
const showAllMenu = ref(false)
const shownCategories = computed(() => selectedRestaurant.value?.categories.map((category) => ({
  ...category,
  plats: foodFiltersActive.value && !showAllMenu.value
    ? category.plats.filter((meal) => matchingMealIds.value.includes(meal.id))
    : category.plats,
})).filter((category) => category.plats.length) ?? [])
const displayedRestaurants = computed(() => invalidRestaurant.value ? [] : selectedRestaurant.value ? [{ ...selectedRestaurant.value, categories: shownCategories.value }] : restaurants.value)
const meals = computed(() => displayedRestaurants.value.flatMap((restaurant) => restaurant.categories.flatMap((category) => category.plats)))
const orders = ref([])
const cart = ref(getMealCart(user.value))
const cartQuantities = computed(() => Object.fromEntries(cart.value.items.map((item) => [item.platId, item.quantite])))
const pendingReplacement = ref(null)
const errorMessage = ref('')
const successMessage = ref('')
const refreshInterval = ref(null)
const isSubmitting = ref(null)
const isSendingCart = ref(false)

function refreshOrders() {
  if (user.value?.role === 'visiteur') orders.value = getClientMealOrders(user.value.id)
  else orders.value = []
}

function refreshCart() {
  cart.value = getMealCart(user.value)
}

function refreshAll() {
  refreshOrders()
  refreshCart()
}

function redirectToLogin(meal) {
  if (user.value) clearSession()
  const redirectTo = router.resolve({ name: 'client-meals', query: { restaurant: String(meal.prestataireId) } }).fullPath
  router.push({ name: 'login', query: { redirectTo } })
}

function addMeal(meal) {
  errorMessage.value = ''
  successMessage.value = ''
  pendingReplacement.value = null

  if (user.value?.role !== 'visiteur') {
    redirectToLogin(meal)
    return
  }

  // Un seul panier à la fois : changer de restaurant demande une confirmation.
  if (cart.value.prestataireId && cart.value.prestataireId !== meal.prestataireId) {
    pendingReplacement.value = meal
    return
  }

  isSubmitting.value = meal.id
  try {
    cart.value = addMealToCart(meal.id, user.value)
    successMessage.value = `${meal.nom} ajouté au panier.`
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSubmitting.value = null
  }
}

function replaceCart(meal) {
  errorMessage.value = ''
  successMessage.value = ''
  isSubmitting.value = meal.id
  try {
    cart.value = addMealToCart(meal.id, user.value, { replace: true })
    successMessage.value = `Panier remplacé : ${meal.nom} ajouté.`
    pendingReplacement.value = null
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSubmitting.value = null
  }
}

function changeQuantity(item, delta) {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    cart.value = updateMealCartItem(item.platId, item.quantite + delta, user.value)
  } catch (error) {
    errorMessage.value = error.message
  }
}

function removeItem(item) {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    cart.value = removeMealCartItem(item.platId, user.value)
  } catch (error) {
    errorMessage.value = error.message
  }
}

function emptyCart() {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    cart.value = clearMealCart(user.value)
  } catch (error) {
    errorMessage.value = error.message
  }
}

function sendOrder() {
  errorMessage.value = ''
  successMessage.value = ''
  if (user.value?.role !== 'visiteur') {
    const redirectTo = router.resolve({ name: 'client-meals' }).fullPath
    router.push({ name: 'login', query: { redirectTo } })
    return
  }
  isSendingCart.value = true
  try {
    const order = submitMealCart(user.value)
    refreshAll()
    successMessage.value = `Commande envoyée à ${order.prestataire?.nom ?? 'au restaurant'}. Le paiement se fait sur place.`
  } catch (error) {
    errorMessage.value = error.message
  } finally {
    isSendingCart.value = false
  }
}

function cancelOrder(order) {
  errorMessage.value = ''
  successMessage.value = ''
  try {
    cancelMealOrder(order.id, user.value)
    refreshOrders()
  } catch (error) {
    errorMessage.value = error.message
  }
}

function signOut() {
  clearSession()
  router.push({ name: 'home' })
}

function onSessionChanged() {
  refreshAll()
}

function onStorageChanged() {
  refreshAll()
}

onMounted(() => {
  refreshAll()
  refreshInterval.value = window.setInterval(refreshOrders, 1000)
  window.addEventListener('storage', onStorageChanged)
  window.addEventListener('welovegreen-session-changed', onSessionChanged)
})

onUnmounted(() => {
  window.clearInterval(refreshInterval.value)
  window.removeEventListener('storage', onStorageChanged)
  window.removeEventListener('welovegreen-session-changed', onSessionChanged)
})
</script>

<template>
  <main class="meals-page">
    <PublicNavbar :active-page="'Restauration'" />
    <header class="meals-header" :class="{ 'restaurant-header': selectedRestaurant }">
      <div>
        <p class="eyebrow">RESTAURATION · MENU PUBLIC</p>
        <h1 v-if="selectedRestaurant">{{ selectedRestaurant.nom }}<span>.</span></h1>
        <h1 v-else-if="invalidRestaurant">Menu introuvable<span>.</span></h1>
        <h1 v-else>Nos restaurants<span>.</span></h1>
        <p class="intro">{{ invalidRestaurant ? 'Ce restaurant est introuvable ou ne possède pas de menu public.' : selectedRestaurant ? 'Découvrez les plats, leurs prix et les informations alimentaires. Composez votre panier avec un compte client, puis réglez sur place.' : 'Parcourez les restaurants du festival, consultez leurs menus et composez votre panier avec un compte client.' }}</p>
      </div>
      <button v-if="user?.role === 'visiteur' && !selectedRestaurant" class="logout-button" type="button" @click="signOut">Déconnexion ↗</button>
      <RouterLink v-if="selectedRestaurant || invalidRestaurant" class="back-link" :to="{ name: 'client-meals' }">Tous les restaurants</RouterLink>
      <RouterLink v-else-if="user?.role === 'visiteur'" class="back-link" :to="{ name: 'client-dashboard' }">Mon espace client</RouterLink>
    </header>

    <p v-if="errorMessage" class="error-message" role="alert">{{ errorMessage }}</p>
    <p v-else-if="successMessage" class="success-message" role="status">{{ successMessage }}</p>

    <section v-if="pendingReplacement" class="replacement-notice" aria-live="polite">
      <p>
        Votre panier contient déjà des plats de <strong>{{ cart.prestataire?.nom }}</strong>.
        Le remplacer par une commande chez <strong>{{ pendingReplacement.prestataire }}</strong> ?
      </p>
      <div class="replacement-actions">
        <button class="replace-button" type="button" :disabled="isSubmitting === pendingReplacement.id" @click="replaceCart(pendingReplacement)">
          Remplacer le panier
        </button>
        <button type="button" @click="pendingReplacement = null">Conserver mon panier</button>
      </div>
    </section>

    <section v-if="user?.role === 'visiteur' && cart.items.length" class="cart-section" aria-labelledby="cart-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">VOTRE PANIER</p>
          <h2 id="cart-title">{{ cart.prestataire?.nom ?? 'Panier' }}</h2>
        </div>
        <span class="queue-count">{{ cart.nombreArticles }} article{{ cart.nombreArticles === 1 ? '' : 's' }}</span>
      </div>
      <p class="cart-payment-note">Paiement sur place auprès du restaurant. Aucun paiement en ligne.</p>

      <div class="cart-list">
        <article v-for="item in cart.items" :key="item.platId" class="cart-line" :class="{ 'is-unavailable': !item.disponible }">
          <div class="cart-line-info">
            <h3>{{ item.nom }}</h3>
            <p>{{ euro.format(item.prixUnitaire) }} l’unité<span v-if="!item.disponible"> · Plat indisponible</span></p>
          </div>
          <div class="quantity-controls" aria-label="Quantité">
            <button type="button" :aria-label="`Retirer un ${item.nom}`" @click="changeQuantity(item, -1)">−</button>
            <span>{{ item.quantite }}</span>
            <button type="button" :aria-label="`Ajouter un ${item.nom}`" :disabled="item.quantite >= 99" @click="changeQuantity(item, 1)">+</button>
          </div>
          <strong class="cart-line-total">{{ euro.format(item.total) }}</strong>
          <button class="remove-button" type="button" @click="removeItem(item)">Retirer</button>
        </article>
      </div>

      <footer class="cart-footer">
        <p class="cart-total">Total <strong>{{ euro.format(cart.total) }}</strong></p>
        <div class="cart-actions">
          <button class="clear-button" type="button" @click="emptyCart">Vider le panier</button>
          <button
            class="send-button"
            type="button"
            :disabled="isSendingCart || cart.items.some((item) => !item.disponible)"
            @click="sendOrder"
          >
            {{ isSendingCart ? 'Envoi…' : 'Envoyer la commande au restaurant' }} <span aria-hidden="true">↗</span>
          </button>
        </div>
      </footer>
    </section>

    <section v-if="user?.role === 'visiteur' && !selectedRestaurant" class="queue-section" aria-labelledby="queue-title" aria-live="polite">
      <div class="section-heading">
        <div>
          <p class="eyebrow">SUIVI DE COMMANDE</p>
          <h2 id="queue-title">Vos commandes</h2>
        </div>
        <span class="queue-count">{{ orders.length }} en cours</span>
      </div>

      <p v-if="!orders.length" class="queue-empty">Aucune commande active. Ajoutez des plats à votre panier pour passer commande.</p>
      <div v-else class="order-list">
        <article v-for="order in orders" :key="order.id" class="order-card" :class="`status-${order.statut}`">
          <div class="order-head">
            <div class="order-position">
              <template v-if="order.statut === 'prete'">✓</template>
              <template v-else>#{{ order.position }}</template>
            </div>
            <div class="order-info">
              <p class="order-meta">{{ order.prestataire?.nom }} · {{ getMealOrderStatusLabel(order.statut) }}</p>
              <h3>Commande de {{ order.nombreArticles }} article{{ order.nombreArticles === 1 ? '' : 's' }}</h3>
              <p v-if="order.statut !== 'prete'" class="wait-info">
                {{ order.statut === 'en_preparation' ? 'Votre commande est en préparation.' : `${order.enAttente} commande${order.enAttente === 1 ? '' : 's'} avant vous.` }}
              </p>
              <p v-else class="wait-info">Présentez-vous au stand pour payer et récupérer votre commande.</p>
            </div>
            <button
              v-if="order.statut === 'en_attente'"
              class="cancel-button"
              type="button"
              @click="cancelOrder(order)"
            >Annuler</button>
          </div>
          <ul class="order-items">
            <li v-for="item in order.items" :key="item.platId">
              <span class="item-quantity">{{ item.quantite }} ×</span>
              <span>{{ item.nom }}</span>
              <span class="item-price">{{ euro.format(item.total) }}</span>
            </li>
          </ul>
          <footer class="order-total">
            <span>Total · paiement sur place</span>
            <strong>{{ euro.format(order.total) }}</strong>
          </footer>
        </article>
      </div>
    </section>

    <section class="menu-section" aria-labelledby="menu-title">
      <div class="section-heading">
        <div>
          <p class="eyebrow">AU MENU</p>
          <h2 id="menu-title">{{ selectedRestaurant ? 'La carte' : 'Nos restaurants' }}</h2>
        </div>
        <span class="queue-count">{{ meals.length }} plats disponibles</span>
      </div>
      <p v-if="selectedRestaurant" class="allergen-disclaimer">Allergènes déclarés à titre indicatif d’après les informations disponibles. Des traces ou contaminations croisées sont possibles : en cas d’allergie, vérifiez auprès du restaurant avant de commander.</p>

      <p v-if="invalidRestaurant" class="queue-empty">
        Menu introuvable. <RouterLink :to="{ name: 'client-meals' }">Voir tous les restaurants</RouterLink>
      </p>
      <nav v-else-if="!selectedRestaurant" class="restaurant-directory" aria-label="Choisir un restaurant">
        <RouterLink v-for="restaurant in restaurants" :key="restaurant.id" class="restaurant-link" :to="{ name: 'client-meals', query: { restaurant: restaurant.id } }">
          <span class="meal-provider">MENU DU RESTAURANT</span>
          <strong>{{ restaurant.nom }}</strong>
          <span>{{ restaurant.categories.reduce((count, category) => count + category.plats.length, 0) }} plats · Voir la carte ↗</span>
        </RouterLink>
      </nav>

      <p v-if="selectedRestaurant && foodFiltersActive" class="filter-notice">
        {{ showAllMenu ? 'Tous les plats du restaurant sont affichés.' : 'Les plats qui correspondent aux filtres de la carte sont affichés.' }}
        <button type="button" @click="showAllMenu = !showAllMenu">{{ showAllMenu ? 'Afficher uniquement les plats compatibles' : 'Afficher tout le menu' }}</button>
      </p>
      <p v-if="selectedRestaurant && foodFiltersActive && matchingMealIds.length === 0" class="queue-empty">Aucun plat de ce restaurant ne correspond aux filtres alimentaires de la carte.</p>

      <section v-if="!invalidRestaurant" v-for="restaurant in displayedRestaurants" :key="restaurant.id" class="restaurant-menu">
        <header v-if="!selectedRestaurant" class="restaurant-heading">
          <p class="meal-provider">MENU DU RESTAURANT</p>
          <h3>{{ restaurant.nom }}</h3>
          <RouterLink class="restaurant-menu-link" :to="{ name: 'client-meals', query: { restaurant: restaurant.id } }">Voir le menu et réserver ↗</RouterLink>
        </header>

        <MenuDisplay
          :menu="restaurant.categories.flatMap((category) => category.plats)"
          cards
          :reserveable="true"
          :match-ids="selectedRestaurant ? matchingMealIds : []"
          :cart-quantities="cartQuantities"
          :reserve-label="user?.role === 'visiteur' ? 'Ajouter au panier' : 'Connexion client requise pour ajouter au panier'"
          :is-submitting="isSubmitting"
          @reserve="addMeal"
        />
      </section>
      <p v-if="!meals.length && !invalidRestaurant" class="queue-empty">Aucun plat n’est disponible pour le moment.</p>
    </section>

    <p class="prototype-note">Menus publics · Panier et commande réservés aux comptes client · Paiement sur place.</p>
  </main>
</template>

<style scoped>
.meals-page {
  min-height: 100vh;
  padding: 0 clamp(20px, 5vw, 76px) 75px;
  color: #fff;
  background: #000;
}

.meals-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 24px;
  padding: 56px 0 45px;
  border-bottom: 1px solid #333;
}

.eyebrow,
.meal-provider,
.order-meta,
.meal-art > span:first-child,
.prototype-note {
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  text-transform: uppercase;
  letter-spacing: 0.1em;
}

.eyebrow {
  margin: 0 0 14px;
  color: #c0fe04;
  font-size: 10px;
}

h1 {
  margin: 0 0 16px;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(48px, 9vw, 100px);
  letter-spacing: -0.06em;
  line-height: 0.88;
  text-transform: uppercase;
}

h1 span {
  color: #c0fe04;
}

.intro {
  max-width: 430px;
  margin: 0;
  color: #999;
  font-size: 13px;
  line-height: 1.7;
}

.logout-button,
.back-link,
.restaurant-menu-link {
  display: inline-flex;
  align-items: center;
  border: 1px solid #555;
  padding: 12px 16px;
  color: #fff;
  background: transparent;
  cursor: pointer;
  font-size: 11px;
  text-decoration: none;
}

.logout-button { white-space: nowrap; }
.back-link { white-space: nowrap; }
.restaurant-menu-link { margin-top: 12px; border-color: #c0fe04; color: #c0fe04; }

.section-heading {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 22px;
}

.queue-section,
.menu-section {
  max-width: 1400px;
  margin: 0 auto;
  padding-top: 36px;
}

.section-heading .eyebrow {
  margin-bottom: 8px;
  color: #888;
  font-size: 9px;
}

.section-heading h2 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(28px, 4vw, 42px);
  text-transform: uppercase;
}

.queue-count {
  color: #999;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
  text-transform: uppercase;
}

.order-list {
  display: grid;
  gap: 8px;
}

.order-card {
  display: flex;
  flex-direction: column;
  gap: 14px;
  border: 1px solid #333;
  padding: 16px;
  background: #101010;
}

.order-head {
  display: flex;
  align-items: center;
  gap: 18px;
}

.order-items {
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 12px 0 0;
  border-top: 1px solid #262626;
  list-style: none;
}

.order-items li {
  display: grid;
  grid-template-columns: 42px 1fr auto;
  gap: 12px;
  color: #ccc;
  font-size: 12px;
}

.item-quantity {
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
}

.item-price {
  color: #999;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  white-space: nowrap;
}

.order-total {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  padding-top: 10px;
  border-top: 1px solid #262626;
  color: #999;
  font-size: 11px;
}

.order-total strong {
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 15px;
}

.cart-section {
  max-width: 1400px;
  margin: 0 auto;
  padding-top: 36px;
}

.cart-payment-note {
  margin: -6px 0 18px;
  color: #c0fe04;
  font-size: 11px;
}

.cart-list {
  display: grid;
  gap: 8px;
}

.cart-line {
  display: flex;
  align-items: center;
  gap: 18px;
  border: 1px solid #333;
  padding: 14px 16px;
  background: #101010;
}

.cart-line.is-unavailable {
  border-color: #5a3030;
  background: #171010;
}

.cart-line-info {
  min-width: 0;
  flex: 1;
}

.cart-line-info h3 {
  margin: 0;
  font-size: 14px;
}

.cart-line-info p {
  margin: 4px 0 0;
  color: #999;
  font-size: 11px;
}

.quantity-controls {
  display: flex;
  align-items: center;
  gap: 2px;
  border: 1px solid #444;
}

.quantity-controls button {
  width: 32px;
  height: 32px;
  border: 0;
  color: #c0fe04;
  background: transparent;
  cursor: pointer;
  font-size: 16px;
}

.quantity-controls button:disabled {
  color: #555;
  cursor: not-allowed;
}

.quantity-controls span {
  min-width: 28px;
  color: #fff;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 12px;
  text-align: center;
}

.cart-line-total {
  min-width: 78px;
  color: #fff;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 13px;
  text-align: right;
}

.remove-button {
  border: 0;
  padding: 6px 0;
  color: #888;
  background: transparent;
  cursor: pointer;
  font-size: 10px;
  text-decoration: underline;
}

.remove-button:hover {
  color: #ff6b5f;
}

.cart-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 20px;
  margin-top: 12px;
  border: 1px solid #333;
  padding: 18px;
  background: #0c0c0c;
}

.cart-total {
  margin: 0;
  color: #999;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: 0.06em;
}

.cart-total strong {
  margin-left: 10px;
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 22px;
}

.cart-actions {
  display: flex;
  gap: 10px;
}

.clear-button,
.send-button,
.replace-button,
.replacement-actions button {
  border: 1px solid #555;
  padding: 11px 14px;
  color: #aaa;
  background: transparent;
  cursor: pointer;
  font-size: 10px;
  text-transform: uppercase;
  letter-spacing: 0.04em;
}

.send-button,
.replace-button {
  border-color: #c0fe04;
  color: #000;
  background: #c0fe04;
}

.send-button:disabled,
.replace-button:disabled {
  border-color: #444;
  color: #777;
  background: transparent;
  cursor: not-allowed;
}

.replacement-notice {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  margin-top: 20px;
  border: 1px solid #ffbd59;
  padding: 14px 16px;
  background: #17130c;
  color: #d8c9ae;
  font-size: 12px;
  line-height: 1.6;
}

.replacement-notice p {
  margin: 0;
}

.replacement-notice strong {
  color: #fff;
}

.replacement-actions {
  display: flex;
  flex: 0 0 auto;
  gap: 8px;
}

.order-position {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 auto;
  place-items: center;
  border: 1px solid #555;
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 14px;
}

.status-en_preparation .order-position {
  border-color: #79baff;
  color: #79baff;
}

.status-prete .order-position {
  border-color: #60e2c2;
  color: #60e2c2;
}

.order-info {
  min-width: 0;
  flex: 1;
}

.order-meta {
  margin: 0 0 6px;
  color: #999;
  font-size: 9px;
}

.order-info h3 {
  margin: 0;
  font-size: 14px;
}

.wait-info {
  margin: 5px 0 0;
  color: #999;
  font-size: 11px;
}

.cancel-button,
.collect-button {
  border: 1px solid #555;
  padding: 9px 12px;
  color: #aaa;
  background: transparent;
  cursor: pointer;
  font-size: 10px;
}

.collect-button {
  border-color: #60e2c2;
  color: #60e2c2;
}

.menu-section {
  margin-top: 28px;
  border-top: 1px solid #333;
}

.restaurant-directory {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
  gap: 12px;
}

.restaurant-link {
  display: grid;
  gap: 10px;
  min-height: 135px;
  padding: 20px;
  border: 1px solid #333;
  color: #fff;
  background: #101010;
  text-decoration: none;
  transition: border-color 160ms ease, background 160ms ease;
}

.restaurant-link:hover { border-color: #c0fe04; background: #171a0c; }
.restaurant-link strong { font-family: 'Marathon Shapiro', Impact, sans-serif; font-size: 22px; text-transform: uppercase; }
.restaurant-link > span:last-child { color: #c0fe04; font-size: 11px; }
.filter-notice { margin: 0 0 20px; padding: 14px; border: 1px solid #60e2c2; color: #ddd; font-size: 13px; }
.allergen-disclaimer { margin: 0 0 20px; padding: 12px 14px; border-left: 3px solid #ffbd59; background: #17130c; color: #c7b99f; font-size: 12px; line-height: 1.55; }
.filter-notice button { display: block; margin-top: 8px; padding: 0; border: 0; color: #60e2c2; background: none; cursor: pointer; text-decoration: underline; font: inherit; }

.restaurant-menu {
  margin-top: 28px;
  border-top: 1px solid #333;
  padding-top: 20px;
}

.restaurant-heading {
  margin-bottom: 20px;
}

.restaurant-heading .meal-provider {
  margin-bottom: 8px;
}

.restaurant-heading h3 {
  margin: 0;
  font-family: 'Marathon Shapiro', Impact, sans-serif;
  font-size: clamp(22px, 4vw, 32px);
  text-transform: uppercase;
}

.restaurant-heading h3 span {
  color: #999;
  font-family: Shapiro, Arial, sans-serif;
  font-size: 13px;
  font-weight: 400;
  text-transform: none;
}

.menu-category {
  margin: 18px 0 28px;
}

.menu-category h4 {
  margin: 0 0 12px;
  color: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 11px;
  font-weight: 400;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.meal-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 14px;
}

.meal-card {
  min-width: 0;
  border: 1px solid #303030;
  background: #101010;
}

.meal-art {
  display: flex;
  min-height: 180px;
  align-items: flex-start;
  justify-content: space-between;
  padding: 14px;
  color: #000;
  background: #c0fe04;
  font-family: 'PP Fraktion Mono', 'Courier New', monospace;
  font-size: 10px;
}

.meal-art-2 {
  background: #60e2c2;
}

.meal-art-3 {
  background: #ff6947;
}

.meal-price {
  border: 1px solid rgb(0 0 0 / 45%);
  padding: 7px;
}

.meal-content {
  padding: 18px;
}

.meal-provider {
  margin: 0 0 8px;
  color: #888;
  font-size: 9px;
}

.meal-content h3 {
  margin: 0;
  font-size: 18px;
}

.meal-description {
  min-height: 36px;
  margin: 9px 0 18px;
  color: #999;
  font-size: 11px;
  line-height: 1.6;
}

.reserve-button {
  display: flex;
  width: 100%;
  justify-content: space-between;
  border: 1px solid #c0fe04;
  padding: 12px;
  color: #c0fe04;
  background: transparent;
  cursor: pointer;
  font-size: 10px;
}

.reserve-button:not(:disabled):hover {
  color: #000;
  background: #c0fe04;
}

.reserve-button:disabled {
  border-color: #444;
  color: #777;
  cursor: not-allowed;
}

.queue-empty {
  border: 1px dashed #333;
  padding: 22px;
  color: #999;
  font-size: 12px;
}

.error-message {
  margin-top: 20px;
  color: #ff6b5f;
  font-size: 13px;
}

.success-message {
  margin-top: 20px;
  border-left: 3px solid #60e2c2;
  padding: 10px 14px;
  color: #60e2c2;
  background: #0d1714;
  font-size: 13px;
}

.prototype-note {
  margin-top: 42px;
  color: #666;
  font-size: 9px;
  text-align: center;
}

@media (max-width: 850px) {
  .meal-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .meals-header {
    align-items: flex-start;
    flex-direction: column;
    padding-top: 40px;
  }

  .logout-button {
    align-self: flex-end;
  }

  .meal-grid {
    grid-template-columns: 1fr;
  }

  .meal-art {
    min-height: 150px;
  }

  .order-card {
    align-items: flex-start;
    flex-wrap: wrap;
  }

  .order-info {
    width: calc(100% - 70px);
    flex: unset;
  }

  .cancel-button,
  .collect-button {
    margin-left: 64px;
  }

  .cart-line {
    flex-wrap: wrap;
  }

  .cart-line-info {
    width: calc(100% - 80px);
    flex: unset;
  }

  .cart-line-total {
    margin-left: auto;
  }

  .cart-footer,
  .replacement-notice {
    align-items: flex-start;
    flex-direction: column;
  }

  .cart-actions {
    width: 100%;
    flex-direction: column;
  }

  .send-button {
    width: 100%;
  }
}
</style>
