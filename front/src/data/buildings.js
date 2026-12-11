// Fausses données, au format qu'on imagine recevoir de l'API.
// status   : 'en_attente' | 'a_modifier' (le gestionnaire demande des corrections) | 'autorise' | 'refuse'
// position : null tant que le gestionnaire n'a pas placé le bâtiment
// rotation : quarts de tour (0 à 3) autour de l'axe vertical ; absent = 0 (le gestionnaire tourne un bâtiment en le plaçant, touche R)
// ownerIds : les prestataires rattachés au bâtiment (ids 'presta-N', voir data/prestataires.js).
//            Un restaurant a UN prestataire et un prestataire n'a qu'un restaurant ; une scène peut avoir PLUSIEURS artistes
//            (musiciens, humoristes…), qui la modifient tous. Un bâtiment sans prestataire n'a pas sa place sur la carte,
//            sauf ceux de l'organisation.
// organisation : true = bâtiment de l'organisation, déjà sur la carte (ownerIds vide : aucun prestataire ne l'a réservé).
//                Il est fixe : le gestionnaire ne peut pas le déplacer.
// hours    : horaires d'ouverture (pour un prestataire, la fermeture est celle du festival, voir data/festival.js) | sells : ce qui est vendu ou proposé
// contact  : visible uniquement par le gestionnaire
// menu     : seulement pour les types qui ont un menu (restaurant), voir data/menu.js
// style, needs : champs des scènes (style proposé ; besoins techniques, jamais montrés au public)
// Le programme d'une scène n'est pas ici : c'est celui du festival (db.json, services/programmeService.js), relié à la scène par
// son emplacement (emplacementOfBuilding dans services/festivalMapService.js).
// feedback : retour du gestionnaire { message, remarks: { rubrique: texte } } ; absent = aucun retour
import { getProviderDishes, getProviderName } from '@/services/providerService.js'
import { dishPhoto } from '@/utils/images.js'

const MENU_CATEGORY_BY_LABEL = {
    'Entrées': 'entree',
    Plats: 'plat',
    'Plats du jour': 'plat',
    'Plats végétariens': 'plat',
    Desserts: 'dessert',
    Boissons: 'boisson',
}

// Les menus des restaurants viennent des plats de db.json, lus par le service prestataire
const menuForProvider = (providerId) => getProviderDishes(providerId)
    .map((dish) => ({
        id: String(dish.id),
        name: dish.nom,
        category: MENU_CATEGORY_BY_LABEL[dish.categorie] ?? 'plat',
        price: dish.prix,
        description: dish.description ?? '',
        diet: dish.regime ?? null,
        allergens: dish.allergenes ?? [],
        origin: '',
        photo: dishPhoto(getProviderName(providerId), dish.nom) ?? '', // data/images/prestataires/<prestataire>/plats/<plat>.jpg
    }))

export const buildingsData = [
    {
        id: 'scene-principale', name: 'La Grande Clairière', type: 'scene-musique',
        status: 'autorise', organisation: false, ownerIds: ['presta-1'], position: [0, 0, -16], size: [16, 8, 8],
        description: "Têtes d'affiche, concerts de 18h à 2h.",
        hours: '18h00 – 02h00', sells: 'Concerts, merchandising des artistes',
        style: 'Pop, rock, électro', needs: 'Son et lumière, 3 prises 32 A, loge pour 12 personnes',
        contact: { email: 'scene-principale@example.com', phone: '06 00 00 00 01' },
    },
    {
        id: 'scene-think-talk', name: "L'Agora Verte", type: 'scene-thinktalk',
        status: 'autorise', organisation: false, ownerIds: ['presta-2'], position: [-20, 0, -6], size: [9, 4, 7],
        description: 'Conférences et débats sur la transition écologique.',
        hours: '11h00 – 02h00', sells: 'Entrée libre, livres des intervenants',
        style: 'Conférences et débats', needs: 'Micros sans fil, vidéoprojecteur',
        contact: { email: 'think-talk@example.com', phone: '06 00 00 00 02' },
    },
    {
        id: 'restaurant-central', name: 'CrocHouse', type: 'restaurant',
        status: 'autorise', organisation: false, ownerIds: ['presta-3'], position: [8, 0, 10], size: [12, 3, 7],
        description: 'Restaurant de cuisine végétale et locale.',
        hours: '11h30 – 02h00', sells: 'Burgers végétaux, plats du marché, desserts et boissons',
        contact: { email: 'crochouse@example.com', phone: '06 00 00 00 05' },
        menu: menuForProvider(3),
    },
    {
        id: 'restaurant-crous-belfort', name: 'Crous Belfort', type: 'restaurant',
        status: 'autorise', organisation: false, ownerIds: ['presta-4'], position: [35, 0, -15], size: [8, 3, 6],
        description: 'Restaurant universitaire proposant des repas à prix accessibles.',
        hours: '11h30 – 14h00', sells: 'Menus étudiants, plats chauds, desserts et boissons',
        contact: { email: 'crous-belfort@example.com', phone: '03 84 00 00 00' },
        menu: menuForProvider(4),
    },
    // Bâtiments de l'organisation : déjà sur la carte, fixes, sans prestataire
    {
        id: 'grande-roue', name: 'La Roue des Cimes', type: 'grande-roue',
        status: 'autorise', organisation: true, ownerIds: [], position: [24, 0, 12], size: [8, 16, 3],
        description: "Vue sur tout le festival, ouverte jusqu'à minuit.",
        hours: '12h00 – 00h00', sells: 'Tours de grande roue', contact: null,
    },
    {
        id: 'toilettes-1', name: 'Sanitaires du Bosquet', type: 'toilettes',
        status: 'autorise', organisation: true, ownerIds: [], position: [-4, 0, 10], size: [5, 3, 3],
        description: 'Sanitaires accessibles PMR.',
        hours: '11h00 – 02h00', sells: null, contact: null,
    },
    // Ces deux-là ne doivent PAS s'afficher sur la carte :
    {
        id: 'restaurant-2', name: 'Crêperie du Lac', type: 'restaurant',
        status: 'en_attente', organisation: false, ownerIds: ['presta-1'], position: null, size: [6, 3, 5],
        description: 'Galettes et crêpes bretonnes.',
        hours: '12h00 – 02h00', sells: 'Crêpes sucrées et salées, cidre',
        contact: { email: 'creperie@example.com', phone: '06 00 00 00 08' },
        menu: [
            {
                id: 'galette-complete', name: 'Galette complète', category: 'plat', price: 9.5,
                description: 'Jambon, œuf, fromage.', diet: null,
                allergens: ['gluten', 'oeufs', 'lait'], origin: 'Sarrasin de Bretagne',
            },
            {
                id: 'crepe-sucre', name: 'Crêpe au sucre', category: 'dessert', price: 3.5,
                description: '', diet: 'vegetarien',
                allergens: ['gluten', 'oeufs', 'lait'], origin: 'Œufs et lait de Bretagne',
            },
            {
                id: 'cidre', name: 'Cidre brut', category: 'boisson', price: 3.5,
                description: '', diet: 'vegan',
                allergens: ['sulfites'], origin: 'Pommes de Bretagne',
            },
        ],
    },
    {
        id: 'restaurant-3', name: 'Le Comptoir Vert', type: 'restaurant',
        status: 'refuse', organisation: false, ownerIds: ['presta-2'], position: [10, 0, -2], size: [6, 3, 5],
        description: 'Burgers maison et frites.',
        hours: '12h00 – 02h00', sells: 'Burgers, frites',
        feedback: { message: "L'emplacement prévu pour la restauration rapide est complet cette année.", remarks: {} },
        contact: { email: 'burgers@example.com', phone: '06 00 00 00 09' },
        menu: [],
    },
]
