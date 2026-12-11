// Les photos du site, rangées dans front/data/images/ (voir le LISEZ-MOI de ce dossier) :
//   prestataires/<nom-du-prestataire>/profil.jpg               la photo du prestataire (page Contact)
//   prestataires/<nom-du-prestataire>/plats/<nom-du-plat>.jpg  la photo d'un plat (menus)
//   evenements/<nom>.jpg                                       l'image d'un événement du programme
// Le site les retrouve d'après le nom des fichiers : db.json ne change pas. Une photo absente donne null,
// le site garde alors l'emplacement vide qu'il avait (« Pas de photo », silhouette, aplat de couleur).

const files = import.meta.glob('/data/images/**/*.{jpg,jpeg,png,webp,JPG,JPEG,PNG,WEBP}', { eager: true, query: '?url', import: 'default' })

// « Le Jardin Roulant » -> « le-jardin-roulant », « Pâtes complètes » -> « pates-completes »
export const slugify = (text) => String(text ?? '')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')

// Chaque fichier est rangé sous son chemin « nettoyé » (sans extension, accents ni majuscules) : un fichier nommé
// « Croc jambon végétal.JPG » est retrouvé comme « croc-jambon-vegetal ».
const root = '/data/images/'
const urls = new Map(Object.entries(files).map(([path, url]) => [
    path.slice(root.length).replace(/\.[^./]+$/, '').split('/').map(slugify).join('/'),
    url,
]))
const find = (path) => urls.get(path) ?? null

// La photo d'un prestataire (nom de db.json), ou null
export const prestataireProfilePhoto = (name) => find(`prestataires/${slugify(name)}/profil`)

// La photo d'un plat d'un prestataire (noms de db.json), ou null
export const dishPhoto = (prestataireName, dishName) => find(`prestataires/${slugify(prestataireName)}/plats/${slugify(dishName)}`)

// L'image d'un événement d'après son champ image_evenement de db.json (« /images/evenements/astronault.jpg »), ou null.
// Seul le nom du fichier compte : l'extension et le dossier d'origine importent peu.
export const eventImage = (path) => {
    const name = /([^/]+?)(?:\.[^./]+)?$/.exec(path ?? '')?.[1]
    return name ? find(`evenements/${slugify(name)}`) : null
}
