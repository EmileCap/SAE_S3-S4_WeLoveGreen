import database from '../../data/db.json'
import { dishPhoto } from '../utils/images.js'

const STORAGE_KEY = 'welovegreen-meal-orders'
const CART_KEY_PREFIX = 'welovegreen-meal-cart-'
const MAX_QUANTITY = 99
const ORDER_STATUSES = ['en_attente', 'en_preparation', 'prete', 'recuperee', 'annulee']

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100
const createId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`

function readOrders() {
  try {
    const orders = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(orders) ? orders : []
  } catch {
    return []
  }
}

function writeOrders(orders) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(orders))
}

function getRestaurantProviderIds() {
  const restaurantTypeIds = new Set(
    database.Type_Prestataire.filter((type) => /rest(?:aur|or)/i.test(type.libelle_Type_Prestataire))
      .map((type) => type.Id_type_prestataire),
  )

  return new Set(
    database.Prestataire.filter((provider) => restaurantTypeIds.has(provider.Id_type_prestataire))
      .map((provider) => provider.Id_Prestataire),
  )
}

function getProviderIdForUser(userId) {
  return database.prestatairesUtilisateurs.find((link) => link.Id_Utilisateur === userId)?.Id_Prestataire ?? null
}

function getProviderName(providerId) {
  return database.Prestataire.find((provider) => provider.Id_Prestataire === Number(providerId))?.Nom_Prestataire ?? null
}

export function isRestaurantProvider(user) {
  if (user?.role !== 'prestataire') return false
  const providerId = getProviderIdForUser(user.id)
  return providerId !== null && getRestaurantProviderIds().has(providerId)
}

function assertClient(client) {
  if (!client || client.role !== 'visiteur') {
    throw new Error('Connectez-vous avec un compte client pour réserver.')
  }
}

function findRestaurantMeal(mealId) {
  const meal = database.plats.find((item) => item.id === Number(mealId) && item.disponible)
  if (!meal || !getRestaurantProviderIds().has(meal.prestataireId)) {
    throw new Error('Ce plat n’est pas disponible à la réservation.')
  }
  return meal
}

// --- Panier -----------------------------------------------------------------
// Un seul panier à la fois, stocké dans localStorage et propre au compte client.
// Les lignes ne contiennent que { platId, quantite } ; les noms et prix sont
// recalculés depuis la carte tant que la commande n'est pas envoyée.

function cartKey(clientId) {
  return `${CART_KEY_PREFIX}${clientId}`
}

function emptyCart(client = null) {
  return {
    clientId: client?.id ?? null,
    prestataireId: null,
    prestataire: null,
    items: [],
    nombreArticles: 0,
    total: 0,
  }
}

function readCart(client) {
  if (!client?.id || client.role !== 'visiteur') return emptyCart(client)

  try {
    const cart = JSON.parse(localStorage.getItem(cartKey(client.id)) ?? 'null')
    if (!cart || cart.clientId !== client.id || !Array.isArray(cart.items)) return emptyCart(client)

    const items = cart.items
      .filter(
        (item) =>
          Number.isInteger(item.platId) && Number.isInteger(item.quantite) && item.quantite > 0,
      )
      .map((item) => ({ platId: item.platId, quantite: Math.min(item.quantite, MAX_QUANTITY) }))

    return {
      clientId: client.id,
      prestataireId: items.length ? Number(cart.prestataireId) || null : null,
      items,
    }
  } catch {
    return emptyCart(client)
  }
}

function writeCart(cart, client) {
  const key = cartKey(client.id)
  if (!cart.items.length) {
    localStorage.removeItem(key)
    return
  }

  localStorage.setItem(
    key,
    JSON.stringify({
      clientId: client.id,
      prestataireId: cart.prestataireId,
      items: cart.items.map(({ platId, quantite }) => ({ platId, quantite })),
    }),
  )
}

function enrichCart(cart) {
  if (!cart.items.length) return emptyCart({ id: cart.clientId })

  const prestataire = cart.prestataireId ? getProviderName(cart.prestataireId) : null
  const items = cart.items.map((item) => {
    const meal = database.plats.find((entry) => entry.id === item.platId)
    const prixUnitaire = Number(meal?.prix ?? 0)
    return {
      platId: item.platId,
      nom: meal?.nom ?? 'Plat indisponible',
      prixUnitaire,
      quantite: item.quantite,
      total: roundMoney(prixUnitaire * item.quantite),
      disponible: Boolean(meal?.disponible) && meal.prestataireId === cart.prestataireId,
    }
  })

  return {
    clientId: cart.clientId,
    prestataireId: cart.prestataireId,
    prestataire: prestataire ? { id: cart.prestataireId, nom: prestataire } : null,
    items,
    nombreArticles: items.reduce((count, item) => count + item.quantite, 0),
    total: roundMoney(items.reduce((sum, item) => sum + item.total, 0)),
  }
}

export function getMealCart(client) {
  return enrichCart(readCart(client))
}

export function addMealToCart(mealId, client, { replace = false } = {}) {
  assertClient(client)
  const meal = findRestaurantMeal(mealId)
  let cart = readCart(client)

  if (cart.prestataireId && cart.prestataireId !== meal.prestataireId) {
    if (!replace) {
      const error = new Error(
        `Votre panier contient déjà des plats de ${getProviderName(cart.prestataireId) ?? 'un autre restaurant'}.`,
      )
      error.code = 'CART_OTHER_RESTAURANT'
      error.prestataireId = cart.prestataireId
      throw error
    }
    cart = { clientId: client.id, prestataireId: meal.prestataireId, items: [] }
  }

  cart.prestataireId = meal.prestataireId
  const existing = cart.items.find((item) => item.platId === meal.id)
  if (existing) existing.quantite = Math.min(existing.quantite + 1, MAX_QUANTITY)
  else cart.items.push({ platId: meal.id, quantite: 1 })

  writeCart(cart, client)
  return enrichCart(cart)
}

export function updateMealCartItem(mealId, quantite, client) {
  assertClient(client)
  const cart = readCart(client)
  const item = cart.items.find((entry) => entry.platId === Number(mealId))
  if (!item) throw new Error('Ce plat n’est pas dans votre panier.')

  const nextQuantity = Math.trunc(Number(quantite))
  if (!Number.isFinite(nextQuantity) || nextQuantity < 0 || nextQuantity > MAX_QUANTITY) {
    throw new Error('Quantité invalide.')
  }

  if (nextQuantity === 0) cart.items = cart.items.filter((entry) => entry !== item)
  else item.quantite = nextQuantity
  if (!cart.items.length) cart.prestataireId = null

  writeCart(cart, client)
  return enrichCart(cart)
}

export function removeMealCartItem(mealId, client) {
  assertClient(client)
  const cart = readCart(client)
  cart.items = cart.items.filter((entry) => entry.platId !== Number(mealId))
  if (!cart.items.length) cart.prestataireId = null
  writeCart(cart, client)
  return enrichCart(cart)
}

export function clearMealCart(client) {
  assertClient(client)
  localStorage.removeItem(cartKey(client.id))
  return emptyCart(client)
}

export function submitMealCart(client) {
  assertClient(client)
  const cart = readCart(client)
  if (!cart.items.length) throw new Error('Votre panier est vide.')

  const providerId = cart.prestataireId
  if (!providerId || !getRestaurantProviderIds().has(providerId)) {
    throw new Error('Le restaurant de ce panier n’est plus disponible.')
  }

  const items = cart.items.map((item) => {
    const meal = database.plats.find((entry) => entry.id === item.platId)
    if (!meal || !meal.disponible || meal.prestataireId !== providerId) {
      throw new Error(`« ${meal?.nom ?? 'Un plat'} » n’est plus disponible. Retirez-le de votre panier.`)
    }
    return {
      platId: meal.id,
      nom: meal.nom,
      prixUnitaire: meal.prix,
      quantite: item.quantite,
    }
  })

  const now = new Date().toISOString()
  const order = {
    id: createId(),
    prestataireId: providerId,
    clientId: client.id,
    items,
    total: roundMoney(
      items.reduce((sum, item) => sum + item.prixUnitaire * item.quantite, 0),
    ),
    statut: 'en_attente',
    paiement: 'sur_place',
    creeLe: now,
    modifieLe: now,
  }

  const orders = readOrders()
  orders.push(order)
  writeOrders(orders)
  localStorage.removeItem(cartKey(client.id))
  return enrichOrder(order)
}

// --- Commandes --------------------------------------------------------------

function normalizeOrderItems(order) {
  if (Array.isArray(order.items) && order.items.length) return order.items
  // Anciennes commandes : une seule ligne « platId ».
  if (order.platId != null) {
    const meal = database.plats.find((item) => item.id === order.platId)
    return [
      {
        platId: order.platId,
        nom: order.plat?.nom ?? meal?.nom ?? 'Plat',
        prixUnitaire: order.plat?.prix ?? meal?.prix ?? 0,
        quantite: 1,
      },
    ]
  }
  return []
}

function enrichOrder(order) {
  const provider = database.Prestataire.find((item) => item.Id_Prestataire === order.prestataireId)
  const customer = database.Utilisateur.find((item) => item.Id_Utilisateur === order.clientId)
  const items = normalizeOrderItems(order).map((item) => {
    const meal = database.plats.find((entry) => entry.id === item.platId)
    const quantite = Math.max(1, Number(item.quantite) || 1)
    const prixUnitaire = Number(item.prixUnitaire ?? meal?.prix ?? 0)
    return {
      platId: item.platId,
      nom: item.nom ?? meal?.nom ?? 'Plat',
      prixUnitaire,
      quantite,
      total: roundMoney(prixUnitaire * quantite),
    }
  })

  return {
    ...order,
    items,
    nombreArticles: items.reduce((count, item) => count + item.quantite, 0),
    total: roundMoney(items.reduce((sum, item) => sum + item.total, 0)),
    prestataire: provider ? { id: provider.Id_Prestataire, nom: provider.Nom_Prestataire } : null,
    client: customer ? { id: customer.Id_Utilisateur, login: customer.Login_Utilisateur } : null,
  }
}

export function getRestaurantMenu(providerId) {
  const provider = database.Prestataire.find(
    (entry) => entry.Id_Prestataire === Number(providerId) && getRestaurantProviderIds().has(entry.Id_Prestataire),
  )
  if (!provider) return null

  const meals = database.plats.filter(
    (meal) => meal.prestataireId === provider.Id_Prestataire && meal.disponible,
  )
  const categoryNames = [...new Set(meals.map((meal) => meal.categorie || 'Autres'))]

  const categoryKey = (label) => ({
    'Entrées': 'entree',
    Plats: 'plat',
    'Accompagnements': 'plat',
    Desserts: 'dessert',
    Boissons: 'boisson',
  })[label] ?? 'plat'

  return {
    id: provider.Id_Prestataire,
    nom: provider.Nom_Prestataire,
    categories: categoryNames.map((categorie) => ({
      nom: categorie,
      plats: meals
        .filter((meal) => (meal.categorie || 'Autres') === categorie)
        .map((meal) => ({
          ...meal,
          name: meal.nom,
          price: meal.prix,
          category: categoryKey(categorie),
          allergens: meal.allergenes ?? [],
          diet: meal.regime ?? null,
          origin: meal.provenance ?? '',
          photo: meal.photo || dishPhoto(provider.Nom_Prestataire, meal.nom) || '', // data/images/prestataires/<prestataire>/plats/<plat>.jpg
          prestataire: provider.Nom_Prestataire,
        })),
    })),
  }
}

export function getRestaurantMenus() {
  return database.Prestataire.filter((provider) => getRestaurantProviderIds().has(provider.Id_Prestataire))
    .map((provider) => getRestaurantMenu(provider.Id_Prestataire))
    .filter((restaurant) => restaurant?.categories.length)
}

export function getRestaurantMeals() {
  return getRestaurantMenus().flatMap((restaurant) =>
    restaurant.categories.flatMap((category) => category.plats),
  )
}

export function getClientMealOrders(clientId) {
  const activeStatuses = new Set(['en_attente', 'en_preparation', 'prete'])
  const allOrders = readOrders()
  const orders = allOrders
    .filter((order) => order.clientId === clientId && activeStatuses.has(order.statut))
    .sort((first, second) => first.creeLe.localeCompare(second.creeLe))

  return orders.map((order) => {
    if (order.statut === 'prete') return { ...enrichOrder(order), position: null, enAttente: 0 }

    const queueBeforeOrder = allOrders.filter(
      (candidate) =>
        candidate.prestataireId === order.prestataireId &&
        ['en_attente', 'en_preparation'].includes(candidate.statut) &&
        candidate.creeLe.localeCompare(order.creeLe) < 0,
    ).length

    return {
      ...enrichOrder(order),
      position: queueBeforeOrder + 1,
      enAttente: queueBeforeOrder,
    }
  })
}

export function getProviderMealOrders(user) {
  if (user?.role !== 'prestataire') return []

  const providerId = getProviderIdForUser(user.id)
  if (!providerId || !getRestaurantProviderIds().has(providerId)) return []

  const orders = readOrders()
    .filter((order) => order.prestataireId === providerId && !['recuperee', 'annulee'].includes(order.statut))
    .sort((first, second) => first.creeLe.localeCompare(second.creeLe))

  return orders.map((order) => ({
    ...enrichOrder(order),
    position: orders
      .filter(
        (candidate) =>
          ['en_attente', 'en_preparation'].includes(candidate.statut) &&
          candidate.creeLe.localeCompare(order.creeLe) <= 0,
      )
      .length,
    peutAvancer: order.statut === 'en_attente' || order.statut === 'en_preparation',
    peutValiderRecuperation: order.statut === 'prete',
  }))
}

export function advanceMealOrder(orderId, user) {
  if (user?.role !== 'prestataire') throw new Error('Action réservée au prestataire.')

  const providerId = getProviderIdForUser(user.id)
  if (!providerId || !getRestaurantProviderIds().has(providerId)) throw new Error('Aucun restaurant associé à ce compte.')

  const orders = readOrders()
  const order = orders.find((item) => item.id === orderId && item.prestataireId === providerId)
  if (!order || !ORDER_STATUSES.includes(order.statut)) throw new Error('Commande introuvable pour votre restaurant.')

  if (order.statut === 'en_attente') order.statut = 'en_preparation'
  else if (order.statut === 'en_preparation') order.statut = 'prete'
  else throw new Error('Cette commande ne peut plus avancer.')

  order.modifieLe = new Date().toISOString()
  writeOrders(orders)
  return enrichOrder(order)
}

export function cancelMealOrder(orderId, client) {
  if (!client || client.role !== 'visiteur') throw new Error('Action réservée au client.')

  const orders = readOrders()
  const order = orders.find((item) => item.id === orderId && item.clientId === client.id)
  if (!order || !['en_attente', 'en_preparation'].includes(order.statut)) {
    throw new Error('Cette commande ne peut plus être annulée.')
  }

  order.statut = 'annulee'
  order.modifieLe = new Date().toISOString()
  writeOrders(orders)
  return enrichOrder(order)
}

export function validateMealOrderCollection(orderId, user) {
  if (user?.role !== 'prestataire') throw new Error('Action réservée au prestataire.')

  const providerId = getProviderIdForUser(user.id)
  if (!providerId || !getRestaurantProviderIds().has(providerId)) {
    throw new Error('Aucun restaurant associé à ce compte.')
  }

  const orders = readOrders()
  const order = orders.find((item) => item.id === orderId && item.prestataireId === providerId)
  if (!order || order.statut !== 'prete') {
    throw new Error('Cette commande n’est pas prête pour la validation de récupération.')
  }

  order.statut = 'recuperee'
  order.modifieLe = new Date().toISOString()
  writeOrders(orders)
  return enrichOrder(order)
}

export function getMealOrderStatusLabel(status) {
  return {
    en_attente: 'En attente',
    en_preparation: 'En préparation',
    prete: 'Prête à récupérer',
    recuperee: 'Récupérée',
    annulee: 'Annulée',
  }[status] ?? 'Statut inconnu'
}
