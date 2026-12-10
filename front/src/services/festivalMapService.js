import { buildingsData } from '@/data/buildings.js'
import { discussionsData } from '@/data/discussions.js'

// Les données de la carte du festival (bâtiments, discussions, favoris), simulées côté front :
// les données de départ viennent de src/data/*.js, ce que les utilisateurs modifient est gardé dans localStorage.
// Les composables de la carte passent TOUS par ce service : quand l'API sera prête, c'est ici (et seulement ici)
// qu'on remplace le stockage local par des appels à l'API.
// Les prestataires et leurs plats, eux, viennent de db.json (voir providerService.js).

const BUILDINGS_STORAGE_KEY = 'welovegreen-festival-buildings'
const DISCUSSIONS_STORAGE_KEY = 'welovegreen-festival-discussions'
const FAVORITES_STORAGE_KEY = 'welovegreen-festival-favorites'

const hasStorage = () => typeof localStorage !== 'undefined'

function write(key, value) {
  if (!hasStorage()) return
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Le stockage local peut être indisponible : l'état reste disponible en mémoire.
  }
}

function read(key) {
  if (!hasStorage()) return null
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    // Une entrée locale invalide est ignorée, les données de démonstration sont utilisées.
    return null
  }
}

// ---- Lien entre la carte et le programme ----
// Le programme du festival est celui de db.json (programmeService) : chaque événement a un emplacement (table Emplacement).
// Une scène de la carte correspond à un de ces emplacements, ce qui relie « Voir le programme » d'une scène aux événements
// qui s'y déroulent. Donnée de référence de la carte (comme `organisation`) : elle ne dépend pas de ce que les utilisateurs
// enregistrent, d'où sa place ici et pas dans les bâtiments sauvegardés. Plus tard, l'API fournira ce lien.
const EMPLACEMENT_BY_BUILDING = {
  'scene-principale': 1, // La Grande Clairière : Ygdrasil (concerts)
  'scene-think-talk': 2, // L'Agora Verte : Allée du chêne (talks)
}

export const emplacementOfBuilding = (buildingId) => EMPLACEMENT_BY_BUILDING[buildingId] ?? null

export function buildingOfEmplacement(emplacementId) {
  const entry = Object.entries(EMPLACEMENT_BY_BUILDING).find(([, id]) => id === emplacementId)
  return entry ? entry[0] : null
}

// ---- Bâtiments ----

// Les bâtiments de départ qui ont été retirés de la carte (sans artiste rattaché) : un navigateur qui les avait déjà
// enregistrés ne les garde pas
const RETIRED_BUILDING_IDS = ['scene-art', 'scene-humour']

export async function fetchBuildings() {
  await new Promise((resolve) => setTimeout(resolve, 100)) // simule le réseau
  const demoBuildings = structuredClone(buildingsData) // copie profonde : modifier un bâtiment ne touche pas au fichier de données
  const storedBuildings = read(BUILDINGS_STORAGE_KEY)
  if (!Array.isArray(storedBuildings)) return demoBuildings

  for (const saved of storedBuildings) {
    if (RETIRED_BUILDING_IDS.includes(saved.id)) continue
    // Anciennes données : un seul prestataire (ownerId) ; maintenant une liste (ownerIds)
    if (!saved.ownerIds) saved.ownerIds = saved.ownerId ? [saved.ownerId] : []
    delete saved.ownerId
    const index = demoBuildings.findIndex((building) => building.id === saved.id)
    // Les prestataires rattachés à un bâtiment de départ viennent des données de référence, pas du navigateur.
    // Les bâtiments fixes de l'organisation (ni modifiables ni déplaçables) sont repris tels quels des données de départ :
    // un changement d'horaires y est pris en compte même si le navigateur avait déjà enregistré l'ancien.
    if (index >= 0) demoBuildings[index] = demoBuildings[index].organisation
      ? demoBuildings[index]
      : { ...saved, menu: demoBuildings[index].menu ?? saved.menu, ownerIds: demoBuildings[index].ownerIds }
    else demoBuildings.push(saved)
  }
  return demoBuildings
}

export function saveBuildings(buildings) {
  write(BUILDINGS_STORAGE_KEY, buildings)
}

// ---- Discussions (page Contact) ----

export function readDiscussions() {
  const stored = read(DISCUSSIONS_STORAGE_KEY)
  if (!Array.isArray(stored)) return structuredClone(discussionsData)
  // Une discussion sur un bâtiment retiré de la carte reste, mais ne le désigne plus
  return stored.map((d) => (RETIRED_BUILDING_IDS.includes(d.buildingId) ? { ...d, buildingId: null } : d))
}

export function saveDiscussions(discussions) {
  write(DISCUSSIONS_STORAGE_KEY, discussions)
}

// ---- Favoris du client : les événements du programme (ids de db.json), une liste par utilisateur
//      (deux clients sur le même navigateur ne partagent pas leurs favoris) ----

const favoritesKey = (userId) => `${FAVORITES_STORAGE_KEY}:${userId}`

export function readFavorites(userId) {
  if (userId === null || userId === undefined) return []
  const stored = read(favoritesKey(userId))
  return Array.isArray(stored) ? stored : []
}

export function saveFavorites(userId, favorites) {
  if (userId === null || userId === undefined) return
  write(favoritesKey(userId), favorites)
}
