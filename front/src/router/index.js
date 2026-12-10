import { createRouter, createWebHistory } from 'vue-router'
import ClientDashboardView from '../views/ClientDashboardView.vue'
import DashboardView from '../views/DashboardView.vue'
import HomeView from '../views/HomeView.vue'
import LoginView from '../views/LoginView.vue'
import MealOrderClientView from '../views/MealOrderClientView.vue'
import MealOrdersView from '../views/MealOrdersView.vue'
import MyReservationsView from '../views/MyReservationsView.vue'
import PassPaymentView from '../views/PassPaymentView.vue'
import PassPurchaseView from '../views/PassPurchaseView.vue'
import ProgrammeView from '../views/ProgrammeView.vue'
import PurchaseSuccessView from '../views/PurchaseSuccessView.vue'
import { isRestaurantProvider } from '../services/mealOrderService'
import { getPassPurchase } from '../services/passService'
import { festivalRoleOf, getSession, homeRouteFor } from '../services/sessionService'

// Les pages de la carte du festival, intégrées à l'application principale.
// meta.festival : page affichée dans le shell de la carte (App.vue : navbar principale + plein écran, sans pied de page)
// meta.roles    : rôles autorisés ('visiteur' = non connecté, 'client', 'prestataire', 'gestionnaire' = organisateur),
//                 contrôlés par router.beforeEach plus bas
// meta.parent   : sur une sous-page, la page « mère » dont l'entrée de la navbar reste soulignée
const festivalRoutes = [
  {
    path: '/carte',
    name: 'carte',
    component: () => import('../views/public/MapView.vue'),
    meta: { title: 'Carte', roles: ['visiteur', 'client', 'prestataire', 'gestionnaire'], festival: true },
  },
  {
    path: '/festival/ma-programmation',
    name: 'ma-programmation',
    component: () => import('../views/prestataire/MaProgrammationView.vue'),
    meta: { title: 'Ma programmation', roles: ['prestataire'], festival: true },
  },
  {
    path: '/festival/ma-programmation/:id',
    name: 'modifier-batiment',
    component: () => import('../views/prestataire/BuildingEditView.vue'),
    props: true,
    meta: { title: 'Modifier mon bâtiment', roles: ['prestataire'], parent: 'ma-programmation', festival: true },
  },
  {
    path: '/festival/organisateur/programmation',
    name: 'administration',
    component: () => import('../views/admin/AdministrationView.vue'),
    meta: { title: 'Programmation', roles: ['gestionnaire'], festival: true },
  },
  {
    path: '/festival/organisateur/programmation/:id',
    name: 'examiner-demande',
    component: () => import('../views/admin/RequestReviewView.vue'),
    props: true,
    meta: { title: 'Examiner une demande', roles: ['gestionnaire'], parent: 'administration', festival: true },
  },
  {
    path: '/festival/contact',
    name: 'contact',
    component: () => import('../views/shared/ContactView.vue'),
    meta: { title: 'Contact festival', roles: ['prestataire', 'gestionnaire'], festival: true },
  },
  {
    path: '/festival/mon-programme',
    name: 'mon-programme',
    component: () => import('../views/client/MonProgrammeView.vue'),
    meta: { title: 'Mon programme du festival', roles: ['client'], festival: true },
  },
  // Anciennes adresses de l'espace carte : leurs pages « en construction » sont remplacées par les vraies pages de l'application
  // Le programme d'une scène est maintenant la page Programme de l'application (filtrée sur le lieu de la scène)
  {
    path: '/festival/plan/programmation',
    redirect: { name: 'programme' },
  },
  {
    path: '/festival/programmation/:id',
    redirect: { name: 'programme' },
  },
  {
    path: '/carte/programmation/:id',
    redirect: { name: 'programme' },
  },
  {
    path: '/programme-scene/:id',
    redirect: { name: 'programme' },
  },
  {
    path: '/festival/placeholders/billetterie',
    redirect: { name: 'pass-purchase' },
  },
  {
    path: '/festival/placeholders/mon-billet',
    redirect: { name: 'my-reservations' },
  },
  {
    path: '/festival/carte/:pathMatch(.*)*',
    redirect: { name: 'carte' },
  },
  {
    path: '/carte/:pathMatch(.*)*',
    redirect: { name: 'carte' },
  },
]


export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...festivalRoutes,
    {
      path: '/',
      name: 'home',
      component: HomeView,
    },
    {
      path: '/login',
      name: 'login',
      component: LoginView,
    },
    {
      path: '/programme',
      name: 'programme',
      component: ProgrammeView,
    },
    {
      path: '/client/programme',
      name: 'client-dashboard',
      component: ClientDashboardView,
      beforeEnter: () => {
        const role = getSession()?.role
        return role === 'visiteur' || role === 'client'
          ? true
          : { name: 'login', query: { redirect: 'mon-programme' } }
      },
    },
    {
      path: '/pass',
      name: 'pass-purchase',
      component: PassPurchaseView,
      beforeEnter: (to) => {
        const session = getSession()
        if (session?.role === 'visiteur' || session?.role === 'client') return true
        return { name: 'login', query: { redirect: 'achat-pass', redirectTo: to.fullPath } }
      },
    },
    {
      path: '/achat/paiement',
      name: 'pass-payment',
      component: PassPaymentView,
      beforeEnter: () => {
        const role = getSession()?.role
        return role === 'visiteur' || role === 'client' ? true : { name: 'login' }
      },
    },
    {
      path: '/achat/confirmation/:id',
      name: 'purchase-success',
      component: PurchaseSuccessView,
      beforeEnter: (to) =>
        getSession()?.role === 'visiteur' && getPassPurchase(to.params.id)
          ? true
          : { name: 'my-reservations' },
    },
    {
      path: '/mes-reservations',
      name: 'my-reservations',
      component: MyReservationsView,
      beforeEnter: () => {
        const role = getSession()?.role
        return role === 'visiteur' || role === 'client' ? true : { name: 'login' }
      },
    },
    {
      path: '/client/commandes',
      name: 'client-meals',
      component: MealOrderClientView,
      beforeEnter: () =>
        getSession()?.role === 'visiteur' ? true : { name: 'login', query: { redirect: 'commandes' } },
    },
    {
      path: '/prestataire/commandes',
      name: 'provider-meals',
      component: MealOrdersView,
      beforeEnter: () => {
        const user = getSession()
        if (!user) return { name: 'login' }
        return user.role === 'prestataire' && isRestaurantProvider(user) ? true : homeRouteFor(user)
      },
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView,
      beforeEnter: () => (getSession() ? true : { name: 'login' }),
    },
  ],
})

// Contrôle d'accès des pages de la carte : le rôle vient de la session (jamais d'un sélecteur).
// Un utilisateur qui demande une page d'un autre rôle (en tapant l'adresse, par exemple) est renvoyé :
//   - non connecté : vers la connexion, puis il revient sur la page demandée ;
//   - connecté : vers l'accueil de son propre rôle.
// Sans serveur, la session peut être modifiée dans le navigateur : ce contrôle garde l'interface cohérente,
// il ne remplace pas une vérification côté serveur (voir festivalRoleOf).
router.beforeEach((to) => {
  if (!to.meta.roles) return true
  const user = getSession()
  if (to.meta.roles.includes(festivalRoleOf(user))) return true
  return user ? homeRouteFor(user) : { name: 'login', query: { redirectTo: to.fullPath } }
})

export default router
