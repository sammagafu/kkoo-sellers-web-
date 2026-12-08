import type { MenuItemType, SellerMenuVertical } from '@/types/menu'
import type { User } from '@/types/auth'
import { ROLES } from '@/acl'
import type { CrmRolePermissions } from '@/config/crmRoles'
import { bizSellerAccountUrl, bizSellerDashboardUrl } from '@/config/app-portal-links'

const KNOWN_SELLER_TYPES = new Set<SellerMenuVertical>([
  'marketplace',
  'grocery',
  'restaurant',
  'hotel',
  'events',
])

export function normalizeSellerMenuVertical(raw?: string | null): SellerMenuVertical | null {
  const t = String(raw ?? '')
    .trim()
    .toLowerCase()
  if (!t) return null
  if (t === 'shop' || t === 'seller' || t === 'pharmacy') return 'marketplace'
  if (t === 'event' || t === 'organizer') return 'events'
  if (KNOWN_SELLER_TYPES.has(t as SellerMenuVertical)) return t as SellerMenuVertical
  return null
}

const base: MenuItemType[] = [
  { key: 'kkoo-menu', label: 'PLATFORM', isTitle: true },
  {
    key: 'dashboard',
    icon: 'solar:home-2-broken',
    label: 'Home',
    route: { name: 'dashboards.index' },
  },
]

/**
 * Platform ops IA — nested groups so staff/superusers can scan ~7 hubs instead of ~47 leaves.
 * Seller Management stays superuser-only (filtered in adminMenuForUser).
 */
const adminMenu: MenuItemType[] = [
  { key: 'admin-section', label: 'OPERATIONS', isTitle: true },
  {
    key: 'admin-hub-workbench',
    icon: 'solar:clipboard-list-broken',
    label: 'Workbench',
    children: [
      { key: 'admin-cs', label: 'Customer care', route: { name: 'admin.cs.workbench' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-cs-inbox', label: 'Support inbox', route: { name: 'admin.cs.inbox' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-cs-team', label: 'Customer Care team', route: { name: 'admin.cs.team' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-orders', label: 'Orders', route: { name: 'admin.orders' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-follow-ups', label: 'Follow-ups', route: { name: 'admin.follow-ups' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-automations', label: 'Automations', route: { name: 'admin.automations' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-returns', label: 'Returns', route: { name: 'admin.returns' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-disputes', label: 'Disputes', route: { name: 'admin.disputes' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-logistics', label: 'Drivers', route: { name: 'admin.logistics' }, parentKey: 'admin-hub-workbench' },
      { key: 'admin-group-orders', label: 'Group orders', route: { name: 'admin.group-orders' }, parentKey: 'admin-hub-workbench' },
    ],
  },
  {
    key: 'admin-hub-catalog',
    icon: 'solar:box-broken',
    label: 'Catalog',
    children: [
      { key: 'admin-products', label: 'Products', route: { name: 'admin.catalog.products' }, parentKey: 'admin-hub-catalog' },
      { key: 'admin-categories', label: 'Categories', route: { name: 'admin.catalog.categories' }, parentKey: 'admin-hub-catalog' },
      { key: 'admin-brands', label: 'Brands', route: { name: 'admin.catalog.brands' }, parentKey: 'admin-hub-catalog' },
      { key: 'admin-catalog-import', label: 'Import & templates', route: { name: 'admin.catalog.import' }, parentKey: 'admin-hub-catalog' },
      { key: 'admin-media', label: 'Media', route: { name: 'admin.catalog.media' }, parentKey: 'admin-hub-catalog' },
      { key: 'admin-stock', label: 'Stock', route: { name: 'admin.stock' }, parentKey: 'admin-hub-catalog' },
      {
        key: 'admin-missing-product-reports',
        label: 'Missing product reports',
        route: { name: 'admin.catalog.missing-product-reports' },
        parentKey: 'admin-hub-catalog',
      },
    ],
  },
  {
    key: 'admin-hub-people',
    icon: 'solar:users-group-two-rounded-broken',
    label: 'People & merchants',
    children: [
      { key: 'admin-users', label: 'Users', route: { name: 'admin.users' }, parentKey: 'admin-hub-people' },
      { key: 'admin-sellers', label: 'Sellers', route: { name: 'admin.sellers' }, parentKey: 'admin-hub-people' },
      { key: 'admin-kyc', label: 'Verify documents', route: { name: 'admin.kyc-documents' }, parentKey: 'admin-hub-people' },
      { key: 'admin-document-types', label: 'Document types', route: { name: 'admin.document-types' }, parentKey: 'admin-hub-people' },
      {
        key: 'admin-document-requirements',
        label: 'Document requirements',
        route: { name: 'admin.document-requirements' },
        parentKey: 'admin-hub-people',
      },
      { key: 'admin-referral-stats', label: 'Referral stats', route: { name: 'admin.referral-stats' }, parentKey: 'admin-hub-people' },
    ],
  },
  {
    key: 'admin-hub-growth',
    icon: 'solar:chart-2-broken',
    label: 'Growth',
    children: [
      {
        key: 'admin-growth-home',
        label: 'Start here',
        route: { name: 'admin.growth' },
        parentKey: 'admin-hub-growth',
      },
      {
        key: 'admin-hub-growth-marketing',
        label: 'Marketing',
        parentKey: 'admin-hub-growth',
        children: [
          { key: 'admin-promotions', label: 'Discount promos', route: { name: 'admin.promotions' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-flash-sales', label: 'Flash sales', route: { name: 'admin.flash-sales' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-platform-campaigns', label: 'Push campaigns', route: { name: 'admin.platform-campaigns' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-whatsapp-broadcasts', label: 'WhatsApp offers', route: { name: 'admin.whatsapp-broadcasts' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-ml-insights', label: 'Machine Learning Insights', route: { name: 'admin.ml-insights' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-seller-help-tour', label: 'Seller help tour', route: { name: 'admin.seller-help-tour' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-ride-promotions', label: 'Delivery fee discounts', route: { name: 'admin.ride-promotions' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-promotion-bundles', label: 'Bundle deals', route: { name: 'admin.promotions.bundles' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-discover-events', label: 'Dar events', route: { name: 'admin.discover-events' }, parentKey: 'admin-hub-growth-marketing' },
          { key: 'admin-careers', label: 'Temp jobs', route: { name: 'admin.careers' }, parentKey: 'admin-hub-growth-marketing' },
        ],
      },
      {
        key: 'admin-hub-growth-loyalty',
        label: 'Loyalty & rewards',
        parentKey: 'admin-hub-growth',
        children: [
          { key: 'admin-vouchers', label: 'Vouchers', route: { name: 'admin.vouchers' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-redemptions', label: 'Loyalty redemptions', route: { name: 'admin.redemptions' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-reward-settings', label: 'Reward settings', route: { name: 'admin.reward-settings' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-weekly-pass', label: 'Weekly pass', route: { name: 'admin.weekly-pass' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-premium', label: 'Premium programs', route: { name: 'admin.premium' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-invite-challenges', label: 'Invite challenges', route: { name: 'admin.invite-challenges' }, parentKey: 'admin-hub-growth-loyalty' },
          { key: 'admin-gamification', label: 'Gamification', route: { name: 'admin.gamification' }, parentKey: 'admin-hub-growth-loyalty' },
        ],
      },
    ],
  },
  {
    key: 'admin-hub-network',
    icon: 'solar:delivery-broken',
    label: 'Network & payouts',
    children: [
      { key: 'admin-logistics-zones', label: 'Delivery zones', route: { name: 'admin.logistics.zones' }, parentKey: 'admin-hub-network' },
      { key: 'admin-logistics-map-places', label: 'Kkoo Maps', route: { name: 'admin.logistics.map-places' }, parentKey: 'admin-hub-network' },
      { key: 'admin-logistics-settings', label: 'Logistics settings', route: { name: 'admin.logistics.settings' }, parentKey: 'admin-hub-network' },
      { key: 'admin-payouts', label: 'Payouts', route: { name: 'admin.payouts' }, parentKey: 'admin-hub-network' },
      { key: 'admin-payout-methods', label: 'Payment methods', route: { name: 'admin.payout-methods' }, parentKey: 'admin-hub-network' },
      { key: 'admin-regional-settings', label: 'Currencies & phone', route: { name: 'admin.regional-settings' }, parentKey: 'admin-hub-network' },
    ],
  },
  {
    key: 'admin-hub-crm',
    icon: 'solar:buildings-2-broken',
    label: 'Platform CRM',
    children: [
      {
        key: 'admin-hub-crm-ops',
        label: 'CRM ops',
        parentKey: 'admin-hub-crm',
        children: [
          { key: 'admin-crm-dashboard', label: 'CRM dashboard', route: { name: 'admin.crm.dashboard' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-onboarding', label: 'Company onboarding', route: { name: 'admin.crm.onboarding' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-businesses', label: 'Businesses', route: { name: 'admin.crm.businesses' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-customers', label: 'Customers', route: { name: 'admin.crm.customers' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-invoices', label: 'Invoices', route: { name: 'admin.crm.invoices' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-debts', label: 'Debts (Deni)', route: { name: 'admin.crm.debts' }, parentKey: 'admin-hub-crm-ops' },
          { key: 'admin-crm-recurring', label: 'Repeat billing', route: { name: 'admin.crm.recurring' }, parentKey: 'admin-hub-crm-ops' },
        ],
      },
      {
        key: 'admin-hub-crm-config',
        label: 'CRM config',
        parentKey: 'admin-hub-crm',
        children: [
          { key: 'admin-crm-products', label: 'Inventory', route: { name: 'admin.crm.products' }, parentKey: 'admin-hub-crm-config' },
          { key: 'admin-crm-expenses', label: 'Expenses', route: { name: 'admin.crm.expenses' }, parentKey: 'admin-hub-crm-config' },
          { key: 'admin-crm-suppliers', label: 'Suppliers', route: { name: 'admin.crm.suppliers' }, parentKey: 'admin-hub-crm-config' },
          { key: 'admin-crm-purchase-orders', label: 'Purchase orders', route: { name: 'admin.crm.purchase-orders' }, parentKey: 'admin-hub-crm-config' },
          { key: 'admin-crm-employees', label: 'Employees', route: { name: 'admin.crm.employees' }, parentKey: 'admin-hub-crm-config' },
        ],
      },
    ],
  },
  {
    key: 'admin-hub-insights',
    icon: 'solar:chart-square-broken',
    label: 'Insights & config',
    children: [
      { key: 'admin-analytics', label: 'Analytics', route: { name: 'admin.analytics' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-search-log', label: 'Search log', route: { name: 'admin.search-log' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-verticals', label: 'Verticals overview', route: { name: 'admin.verticals.shop' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-v-restaurants', label: 'Restaurants & menu', route: { name: 'admin.restaurants-menu' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-v-hotels', label: 'Hotels', route: { name: 'admin.hotel' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-v-groceries', label: 'Groceries', route: { name: 'admin.verticals.groceries' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-partner-applications', label: 'Partner applications', route: { name: 'admin.partner-applications' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-partner-oauth', label: 'Partner OAuth', route: { name: 'admin.partner-oauth' }, parentKey: 'admin-hub-insights' },
      { key: 'admin-site-experience', label: 'Site experience', route: { name: 'admin.site-experience' }, parentKey: 'admin-hub-insights' },
    ],
  },
]

/**
 * Sellers operate primarily on biz.kkooapp.co.tz — admin-web offers portal handoff
 * plus live seller ops that still run here (follow-ups).
 */
const sellerPortalMenu: MenuItemType[] = [
  { key: 'seller-section', label: 'SELLER', isTitle: true },
  {
    key: 'seller-portal',
    icon: 'solar:shop-2-broken',
    label: 'Open seller portal',
    url: bizSellerDashboardUrl,
    target: '_self',
    badge: { variant: 'primary', text: 'Biz' },
  },
  {
    key: 'seller-pos',
    icon: 'solar:calculator-broken',
    label: 'Point of Sale',
    route: { name: 'seller.pos' },
  },
  {
    key: 'seller-follow-ups',
    icon: 'solar:clipboard-list-broken',
    label: 'Follow-ups',
    route: { name: 'seller.follow-ups' },
  },
  {
    key: 'seller-ml-insights',
    icon: 'solar:chart-2-broken',
    label: 'Buyer insights',
    route: { name: 'seller.ml-insights' },
  },
  {
    key: 'seller-automations',
    icon: 'solar:bolt-broken',
    label: 'Automations',
    route: { name: 'seller.automations' },
  },
  {
    key: 'seller-promotions',
    icon: 'solar:tag-price-broken',
    label: 'Shop offers',
    route: { name: 'seller.promotions' },
  },
  {
    key: 'seller-referral-rewards',
    icon: 'solar:gift-broken',
    label: 'Referrals',
    route: { name: 'seller.referral-rewards' },
  },
  {
    key: 'seller-gift-vouchers',
    icon: 'solar:card-broken',
    label: 'Gift vouchers',
    route: { name: 'seller.gift-vouchers' },
  },
  {
    key: 'seller-account',
    icon: 'solar:user-circle-broken',
    label: 'Seller account',
    url: bizSellerAccountUrl,
    target: '_self',
  },
]

/** Seller approve/reject requires superuser on the API; staff must not see Seller Management. */
export function canAccessSellerManagement(user?: User | null): boolean {
  return user?.is_superuser === true || user?.isSuperuser === true
}

function omitSellerManagementFromTree(items: MenuItemType[]): MenuItemType[] {
  return items
    .map((item) => {
      if (!item.children?.length) return item
      return {
        ...item,
        children: omitSellerManagementFromTree(item.children.filter((c) => c.key !== 'admin-sellers')),
      }
    })
    .filter((item) => item.key !== 'admin-sellers')
}

function adminMenuForUser(user?: User | null): MenuItemType[] {
  if (canAccessSellerManagement(user)) return adminMenu
  return omitSellerManagementFromTree(adminMenu)
}

function isPlatformOperator(user?: User | null): boolean {
  return (
    user?.is_superuser === true ||
    user?.isSuperuser === true ||
    user?.is_staff === true ||
    user?.isStaff === true ||
    (user as (User & { is_admin?: boolean }) | null)?.is_admin === true
  )
}

function resolveEffectivePanelRole(
  role: string | null,
  panelRole: string | null | undefined,
  user?: User | null,
  activeAccountRole?: string | null,
): string | null {
  if (activeAccountRole === 'buyer') return null
  // Strictly follow the active switched role so menus are never mixed across profiles.
  if (
    panelRole === ROLES.ADMIN ||
    panelRole === ROLES.STAFF ||
    panelRole === ROLES.CS ||
    panelRole === ROLES.SELLER ||
    panelRole === ROLES.CRM_MEMBER ||
    panelRole === ROLES.CONTENT_CREATOR
  ) {
    return panelRole
  }
  if (
    user?.is_superuser === true ||
    user?.isSuperuser === true ||
    (user as (User & { is_admin?: boolean }) | null)?.is_admin === true ||
    role === ROLES.ADMIN
  ) {
    return ROLES.ADMIN
  }
  if (user?.is_staff === true || user?.isStaff === true || role === ROLES.STAFF) {
    return ROLES.STAFF
  }
  if (role) return role
  return null
}

/** CRM / seller tools live on biz — admin only exposes handoff links. */
function crmMemberPortalMenu(crmPermissions?: CrmRolePermissions | null): MenuItemType[] {
  const items: MenuItemType[] = [
    { key: 'kkoo-menu', label: 'PLATFORM', isTitle: true },
    {
      key: 'crm-portal',
      icon: 'solar:chart-2-broken',
      label: 'Open business CRM',
      url: bizSellerDashboardUrl,
      target: '_self',
      badge: { variant: 'primary', text: 'Biz' },
    },
    {
      key: 'crm-account',
      icon: 'solar:user-circle-broken',
      label: 'Business account',
      url: bizSellerAccountUrl,
      target: '_self',
    },
  ]
  return filterCrmMenuByPermissions(items, crmPermissions)
}

/**
 * Menu resolver for admin-web.
 * - Admin/staff → platform ops tree (Seller management = superuser only)
 * - Seller (including unverified) → seller portal links only
 * - CRM member → biz CRM handoff
 */
function csOnlyMenu(): MenuItemType[] {
  return [
    { key: 'kkoo-menu', label: 'CUSTOMER CARE', isTitle: true },
    {
      key: 'admin-cs',
      icon: 'solar:headphones-round-sound-broken',
      label: 'CS Workbench',
      route: { name: 'admin.cs.workbench' },
    },
    {
      key: 'admin-cs-inbox',
      icon: 'solar:chat-round-line-broken',
      label: 'Support Inbox',
      route: { name: 'admin.cs.inbox' },
    },
    {
      key: 'cs-orders',
      icon: 'solar:cart-large-2-broken',
      label: 'Orders',
      route: { name: 'admin.orders' },
    },
    {
      key: 'cs-returns',
      icon: 'solar:refresh-broken',
      label: 'Returns',
      route: { name: 'admin.returns' },
    },
    {
      key: 'cs-disputes',
      icon: 'solar:shield-warning-broken',
      label: 'Disputes',
      route: { name: 'admin.disputes' },
    },
  ]
}

export function getKkooMenuItems(
  role: string | null,
  sellerVerified: boolean = true,
  user?: User | null,
  panelRole?: string | null,
  crmPermissions?: CrmRolePermissions | null,
  activeAccountRole?: string | null,
): MenuItemType[] {
  void sellerVerified
  const effectiveRole = resolveEffectivePanelRole(role, panelRole, user, activeAccountRole)
  const hasCs =
    user?.has_cs_access === true || Boolean(user?.cs_role)
  if (!effectiveRole) {
    if (hasCs && !isPlatformOperator(user)) return csOnlyMenu()
    return base
  }

  if (effectiveRole === ROLES.CS) {
    return csOnlyMenu()
  }
  if (hasCs && !isPlatformOperator(user) && effectiveRole !== ROLES.ADMIN && effectiveRole !== ROLES.STAFF) {
    return csOnlyMenu()
  }

  if (effectiveRole === ROLES.CRM_MEMBER) {
    return crmMemberPortalMenu(crmPermissions)
  }
  if (effectiveRole === ROLES.CONTENT_CREATOR) {
    const creatorBase = bizSellerDashboardUrl.replace(/\/seller\/?$/, '')
    return [
      { key: 'creator-section', label: 'CREATOR', isTitle: true },
      {
        key: 'creator-home',
        icon: 'solar:home-2-broken',
        label: 'Home',
        url: `${creatorBase}/creator`,
        target: '_self',
      },
      {
        key: 'creator-shares',
        icon: 'solar:share-broken',
        label: 'My shares',
        url: `${creatorBase}/creator/shares`,
        target: '_self',
      },
      {
        key: 'creator-campaigns',
        icon: 'solar:megaphone-broken',
        label: 'Campaigns',
        url: `${creatorBase}/creator/campaigns`,
        target: '_self',
      },
      {
        key: 'creator-earnings',
        icon: 'solar:wallet-money-broken',
        label: 'Earnings',
        url: `${creatorBase}/creator/earnings`,
        target: '_self',
      },
    ]
  }

  if (effectiveRole === ROLES.SELLER) {
    // Pure seller workspace menu — never mix admin/ops links when switched to Seller.
    return [
      {
        key: 'kkoo-menu',
        label: 'SELLER WORKSPACE',
        isTitle: true,
      },
      ...sellerPortalMenu.filter((i) => !i.isTitle),
    ]
  }

  if (effectiveRole === ROLES.ADMIN || effectiveRole === ROLES.STAFF) {
    return [...base, ...adminMenuForUser(user)]
  }

  return base
}

function filterCrmMenuByPermissions(items: MenuItemType[], perms?: CrmRolePermissions | null): MenuItemType[] {
  if (!perms) return items
  return items
}
