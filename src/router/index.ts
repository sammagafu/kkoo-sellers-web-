import { createRouter, createWebHistory } from 'vue-router';
import { allRoutes } from './routes/index';
import { useAuthStore, BUYER_ACCOUNT_ROLE } from '@/stores/auth'
import { ROLES } from '@/acl'
import { buyerWebPath } from '@/config/cross-app-links'
import { bizSellerDashboardUrl } from '@/config/app-portal-links'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: allRoutes,
  scrollBehavior(to, _from, savedPosition) {
    if (savedPosition) return savedPosition;
    if (to.hash) {
      return { el: to.hash, behavior: 'smooth', top: 72 };
    }
    return { top: 0 };
  },
});

router.beforeEach((to, from, next) => {
  const title = to.meta.title;
  if (title) {
    document.title = title.toString();
  }
  const description = to.meta.description;
  const descEl = document.querySelector('meta[name="description"]');
  if (descEl && typeof description === 'string') {
    descEl.setAttribute('content', description);
  } else if (descEl && !description) {
    descEl.setAttribute(
      'content',
      'KKOO Admin — platform operations, catalog, orders, logistics, and payouts.',
    );
  }
  next();
});

/** Admin panel: public auth pages; protected admin/staff areas require the right role. */
router.beforeEach(async (routeTo, _routeFrom, next) => {
  const auth = useAuthStore();
  await auth.initialize();

  if (auth.isAuthenticated) {
    const requestedRole = String(routeTo.query.role ?? '').trim().toLowerCase();
    if (requestedRole === ROLES.CS && auth.hasCsAccess) {
      auth.setActiveAccountRole(ROLES.CS);
    } else if (requestedRole === ROLES.ADMIN && auth.hasRole(ROLES.ADMIN)) {
      auth.setActiveAccountRole(ROLES.ADMIN);
    } else if (requestedRole === ROLES.STAFF && auth.hasRole(ROLES.STAFF)) {
      auth.setActiveAccountRole(ROLES.STAFF);
    }

    const hasAdminAccess =
      auth.hasRole(ROLES.ADMIN) ||
      auth.hasRole(ROLES.STAFF) ||
      auth.isAdminOrStaff;
    const hitsAdminHome =
      routeTo.path === '/' ||
      routeTo.name === 'dashboards.index' ||
      routeTo.path === '/dashboard';
    const isCsAreaPath =
      routeTo.path === '/admin/cs' ||
      routeTo.path.startsWith('/admin/cs/') ||
      routeTo.path === '/admin/orders' ||
      routeTo.path.startsWith('/admin/orders/') ||
      routeTo.path === '/admin/returns' ||
      routeTo.path.startsWith('/admin/returns/') ||
      routeTo.path === '/admin/disputes' ||
      routeTo.path.startsWith('/admin/disputes/');

    // Keep Customer Care profile pure when user explicitly switched to CS and is browsing CS routes.
    const stayInCsMode = auth.activeAccountRole === ROLES.CS && isCsAreaPath;

    // Always prioritize Admin / Staff on the Admin portal when a user holds both Admin and Seller.
    if (hasAdminAccess && !stayInCsMode && (hitsAdminHome || routeTo.path.startsWith('/admin'))) {
      auth.setActiveAccountRole(auth.hasRole(ROLES.ADMIN) ? ROLES.ADMIN : ROLES.STAFF);
    }

    const isBuyerWorkspace =
      !hasAdminAccess &&
      (auth.activeAccountRole === BUYER_ACCOUNT_ROLE ||
        (!auth.hasCsAccess && !auth.isSeller && !auth.hasRole(ROLES.CRM_MEMBER)));
    if (auth.isCsOnly && hitsAdminHome) {
      return next({ name: 'admin.cs.workbench' });
    }
    if (isBuyerWorkspace && hitsAdminHome) {
      window.location.href = buyerWebPath('/marketplace');
      return;
    }
    // Pure sellers (no staff/superuser/CS): send to biz seller portal — admin is platform ops only.
    const isSellerOnly =
      !hasAdminAccess &&
      auth.isSeller &&
      !auth.hasCsAccess;
    if (isSellerOnly && (hitsAdminHome || routeTo.path.startsWith('/admin'))) {
      window.location.href = bizSellerDashboardUrl;
      return;
    }
  }

  const authRequired = routeTo.matched.some((route) => route.meta.authRequired);
  if (!authRequired) return next();
  if (!auth.isAuthenticated) {
    return next({ name: 'auth.sign-in', query: { redirectedFrom: routeTo.fullPath } });
  }

  const path = routeTo.path;
  if (path === '/account' || path.startsWith('/account/')) {
    return next();
  }

  const needsAdminStaff =
    path === '/dashboard' || path.startsWith('/admin') || path.startsWith('/preview/');

  if (needsAdminStaff) {
    if (
      auth.activeAccountRole === BUYER_ACCOUNT_ROLE &&
      (auth.hasRole(ROLES.ADMIN) || auth.hasRole(ROLES.STAFF))
    ) {
      auth.setActiveAccountRole(auth.hasRole(ROLES.ADMIN) ? ROLES.ADMIN : ROLES.STAFF)
    }
    const isCsRoute =
      path === '/admin/cs' ||
      path.startsWith('/admin/cs/') ||
      path === '/admin/orders' ||
      path.startsWith('/admin/orders/') ||
      path === '/admin/returns' ||
      path.startsWith('/admin/returns/') ||
      path === '/admin/disputes' ||
      path.startsWith('/admin/disputes/');
    if (auth.isCsOnly && (path === '/dashboard' || path === '/' || path.startsWith('/preview/'))) {
      return next({ name: 'admin.cs.workbench' });
    }
    const canAccessAdmin =
      auth.isAdminOrStaff ||
      auth.hasRole(ROLES.ADMIN) ||
      auth.hasRole(ROLES.STAFF);
    const canAccessCs = canAccessAdmin || auth.hasCsAccess;
    if (!canAccessAdmin && !(isCsRoute && canAccessCs)) {
      if (auth.isSeller || auth.hasRole(ROLES.SELLER)) {
        window.location.href = bizSellerDashboardUrl;
        return;
      }
      return next({ name: 'account.home', query: { restricted: 'admin' } });
    }
    if (auth.isCsOnly && !isCsRoute && path.startsWith('/admin')) {
      return next({ name: 'admin.cs.workbench', query: { restricted: 'cs-only' } });
    }
    if (isCsRoute && path.startsWith('/admin/cs/team') && !canAccessAdmin) {
      return next({ name: 'admin.cs.workbench', query: { restricted: 'cs-team-admin' } });
    }
    const isSellerManagementRoute =
      path === '/admin/sellers' || path.startsWith('/admin/sellers/');
    if (isSellerManagementRoute && !auth.isSuperuser) {
      return next({ name: 'dashboards.index', query: { restricted: 'seller-management' } });
    }
    if (canAccessAdmin && !(auth.activeAccountRole === ROLES.CS && isCsRoute)) {
      auth.setActiveAccountRole(auth.hasRole(ROLES.ADMIN) ? ROLES.ADMIN : ROLES.STAFF);
    }
  }

  next();
});

export default router;
