import { setTitle } from './meta'
import { kkooMeta } from './kkoo-meta'

export const kkooSellerCrmRoutes = [
  { path: '/seller/hotel', name: 'seller.hotel', meta: { title: setTitle('Hotel operations'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/verticals/SellerVerticalHotel.vue') },
  { path: '/seller/follow-ups', name: 'seller.follow-ups', meta: { title: setTitle('Follow-ups'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/FollowUps.vue') },
  { path: '/seller/ml-insights', name: 'seller.ml-insights', meta: { title: setTitle('Buyer insights'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/MlInsights.vue') },
  { path: '/seller/crm', name: 'seller.crm.dashboard', meta: { title: setTitle('CRM'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmDashboard.vue') },
  { path: '/seller/crm/whatsapp', name: 'seller.crm.whatsapp', meta: { title: setTitle('WhatsApp'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmWhatsApp.vue') },
  { path: '/seller/crm/customers', name: 'seller.crm.customers', meta: { title: setTitle('Customers'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmCustomers.vue') },
  { path: '/seller/crm/customers/:id', name: 'seller.crm.customers.detail', meta: { title: setTitle('Customer'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmCustomerDetail.vue') },
  { path: '/seller/crm/invoices', name: 'seller.crm.invoices', meta: { title: setTitle('Invoices'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmInvoices.vue') },
  { path: '/seller/crm/invoices/create', name: 'seller.crm.invoices.create', meta: { title: setTitle('Create invoice'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmInvoiceCreate.vue') },
  { path: '/seller/crm/invoices/:id', name: 'seller.crm.invoices.detail', meta: { title: setTitle('Invoice'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmInvoiceDetail.vue') },
  { path: '/seller/crm/products', name: 'seller.crm.products', meta: { title: setTitle('Inventory'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmProducts.vue') },
  { path: '/seller/crm/products/create', name: 'seller.crm.products.create', meta: { title: setTitle('Add product'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmProductCreate.vue') },
  { path: '/seller/crm/products/:id', name: 'seller.crm.products.detail', meta: { title: setTitle('Product'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmProductDetail.vue') },
  { path: '/seller/crm/expenses', name: 'seller.crm.expenses', meta: { title: setTitle('Expenses'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmExpenses.vue') },
  { path: '/seller/crm/suppliers', name: 'seller.crm.suppliers', meta: { title: setTitle('Suppliers'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmSuppliers.vue') },
  { path: '/seller/crm/suppliers/:id', name: 'seller.crm.suppliers.detail', meta: { title: setTitle('Supplier'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmSupplierDetail.vue') },
  { path: '/seller/crm/purchase-orders', name: 'seller.crm.purchase-orders', meta: { title: setTitle('Purchase orders'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmPurchaseOrders.vue') },
  { path: '/seller/crm/purchase-orders/:id', name: 'seller.crm.purchase-orders.detail', meta: { title: setTitle('Purchase order'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmPurchaseOrderDetail.vue') },
  { path: '/seller/crm/employees', name: 'seller.crm.employees', meta: { title: setTitle('Employees'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmEmployees.vue') },
  { path: '/seller/crm/business', name: 'seller.crm.business', meta: { title: setTitle('Company'), ...kkooMeta }, component: () => import('@/views/kkoo/seller/crm/SellerCrmBusiness.vue') },
]
