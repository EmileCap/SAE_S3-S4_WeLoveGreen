import { buildingTypes } from '@/data/buildingTypes.js'
import { getProviderName } from '@/services/providerService.js'
import { prestataireProfilePhoto } from '@/utils/images.js'

// Les prestataires de la carte : 'presta-N' est le prestataire N de db.json (table Prestataire),
// c'est ce qui relie un compte prestataire à ses bâtiments (voir useAuth.userId).
// Leur nom vient de db.json ; ici ne restent que ce que db.json ne donne pas :
// leur photo de profil (« data:image/... » ou adresse ; null = pas de photo, la page Contact montre une silhouette).
// Sans photo ici, celle du dossier data/images/prestataires/<nom-du-prestataire>/profil.jpg est utilisée : { 'presta-3': { photo: 'data:image/...' } }
const prestataires = {}

const providerIdOf = (id) => {
    const match = /^presta-(\d+)$/.exec(id ?? '')
    return match ? Number(match[1]) : null
}

// Le nom d'un prestataire, ou son identifiant si on ne le connaît pas
export const prestataireName = (id) => getProviderName(providerIdOf(id)) ?? id

// Les prestataires d'un bâtiment (ids 'presta-N') : un pour un restaurant, plusieurs artistes pour une scène
export const ownersOf = (building) => building?.ownerIds ?? []

// Ce prestataire est-il rattaché à ce bâtiment ? (faux si personne n'est connecté)
export const isOwnedBy = (building, ownerId) => !!ownerId && ownersOf(building).includes(ownerId)

// « karen » ou « karen, Tibo huinshape » : les noms des prestataires du bâtiment
export const ownersLabel = (building) => ownersOf(building).map(prestataireName).join(', ')

// « Artistes » pour une scène (il peut y en avoir plusieurs), « Prestataire » pour le reste
export const ownersTitle = (building) => (buildingTypes[building?.type]?.hasProgramme ? 'Artistes' : 'Prestataire')

// La photo d'un prestataire, ou null s'il n'en a pas
export const prestatairePhoto = (id) => prestataires[id]?.photo ?? prestataireProfilePhoto(prestataireName(id))
