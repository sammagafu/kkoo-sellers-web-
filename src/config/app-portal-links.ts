/**
 * Cross-portal URLs — buyer marketing, biz seller tools, admin panel.
 * Resolves via cross-app-links (localhost ports or production subdomains).
 */
import { adminWebPath, bizWebPath, buyerWebPath } from '@/config/cross-app-links'

export const buyerShopUrl = buyerWebPath('/')
export const buyerAccountUrl = buyerWebPath('/account')
export const buyerBusinessUrl = buyerWebPath('/business')
export const buyerMerchantUrl = buyerWebPath('/merchant')
export const buyerMarketplaceUrl = buyerWebPath('/marketplace')

export const bizSellerDashboardUrl = bizWebPath('/seller')
export const bizCrmUrl = bizWebPath('/seller/crm')
export const bizSellerRegisterUrl = bizWebPath('/join')
export const bizSignInUrl = bizWebPath('/auth/sign-in')
export const bizSellerAccountUrl = bizWebPath('/account')

export const adminDashboardUrl = adminWebPath('/dashboard?role=admin')
export const adminCsWorkbenchUrl = adminWebPath('/admin/cs?role=cs')
export const adminCsInboxUrl = adminWebPath('/admin/cs/inbox?role=cs')

export type AppSwitcherItem = {
  key: string
  label: string
  icon: string
  href: string
}

/** Switch between KKOO web apps from biz, admin, or buyer. */
export const kkooAppSwitcherItems: AppSwitcherItem[] = [
  { key: 'buyer', label: 'KKOO Shop', icon: 'solar:cart-large-2-bold', href: buyerShopUrl },
  { key: 'seller', label: 'Seller portal', icon: 'solar:widget-5-bold', href: bizSellerDashboardUrl },
  { key: 'crm', label: 'Business CRM', icon: 'solar:buildings-3-bold', href: bizCrmUrl },
  { key: 'admin', label: 'Admin panel', icon: 'solar:shield-user-bold', href: adminDashboardUrl },
  { key: 'cs', label: 'Customer Care (CS)', icon: 'solar:headphones-round-sound-bold', href: adminCsWorkbenchUrl },
  { key: 'cs-inbox', label: 'Support Inbox', icon: 'solar:chat-round-line-bold', href: adminCsInboxUrl },
  { key: 'seller-account', label: 'My account & roles', icon: 'solar:user-circle-bold', href: bizSellerAccountUrl },
]

export const kkooWebFooterLinks: AppSwitcherItem[] = [
  { key: 'shop', label: 'Shop', icon: 'solar:cart-large-2-bold', href: buyerMarketplaceUrl },
  { key: 'business', label: 'Business', icon: 'solar:shop-2-bold', href: buyerBusinessUrl },
  { key: 'merchant', label: 'Merchants', icon: 'solar:bag-5-bold', href: buyerMerchantUrl },
  { key: 'seller', label: 'Seller tools', icon: 'solar:widget-5-bold', href: bizSellerDashboardUrl },
  { key: 'seller-account', label: 'Seller account', icon: 'solar:user-circle-bold', href: bizSellerAccountUrl },
  { key: 'admin', label: 'Admin', icon: 'solar:shield-user-bold', href: adminDashboardUrl },
]
