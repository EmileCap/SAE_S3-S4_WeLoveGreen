import database from '../../data/db.json'

// Les prestataires de db.json (table Prestataire) et leur catégorie (table Type_Prestataire).
// C'est la seule porte d'entrée de l'application vers ces deux tables, côté carte comme côté navbar.

function findProvider(providerId) {
  return database.Prestataire.find((provider) => provider.Id_Prestataire === providerId) ?? null
}

export function getProviderName(providerId) {
  return findProvider(providerId)?.Nom_Prestataire ?? null
}

// La catégorie d'un prestataire : « musiciens », « restorateur », « artiste »… (libellé de db.json), ou null
export function getProviderCategory(providerId) {
  const provider = findProvider(providerId)
  if (!provider) return null
  return (
    database.Type_Prestataire.find((type) => type.Id_type_prestataire === provider.Id_type_prestataire)
      ?.libelle_Type_Prestataire ?? null
  )
}

// Les plats disponibles d'un prestataire (table plats), tels que db.json les décrit
export function getProviderDishes(providerId) {
  return database.plats.filter((dish) => dish.prestataireId === providerId && dish.disponible)
}
