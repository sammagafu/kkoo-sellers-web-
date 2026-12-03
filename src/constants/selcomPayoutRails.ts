export type SelcomRailOption = {
  id: string
  name: string
  code: string
}

export const SELCOM_BANKS_FALLBACK: SelcomRailOption[] = [
  { id: 'CRDB', code: 'CRDB', name: 'CRDB Bank' },
  { id: 'NMB', code: 'NMB', name: 'NMB Bank' },
  { id: 'NBC', code: 'NBC', name: 'NBC Bank' },
  { id: 'EXIM', code: 'EXIM', name: 'Exim Bank Tanzania' },
  { id: 'ABSA', code: 'ABSA', name: 'Absa Bank Tanzania' },
  { id: 'EQUITY', code: 'EQUITY', name: 'Equity Bank Tanzania' },
  { id: 'STANBIC', code: 'STANBIC', name: 'Stanbic Bank Tanzania' },
  { id: 'DTB', code: 'DTB', name: 'Diamond Trust Bank (DTB)' },
  { id: 'AZANIA', code: 'AZANIA', name: 'Azania Bank' },
  { id: 'PBZ', code: 'PBZ', name: 'Peoples Bank of Zanzibar (PBZ)' },
  { id: 'TCB', code: 'TCB', name: 'Tanzania Commercial Bank (TCB)' },
  { id: 'SCB', code: 'SCB', name: 'Standard Chartered Bank' },
  { id: 'KCB', code: 'KCB', name: 'KCB Bank Tanzania' },
  { id: 'IMBANK', code: 'IMBANK', name: 'I&M Bank Tanzania' },
  { id: 'ACB', code: 'ACB', name: 'Akiba Commercial Bank' },
]

export const SELCOM_MOBILE_NETWORKS_FALLBACK: SelcomRailOption[] = [
  { id: 'MPESA', code: 'MPESA', name: 'M-Pesa (Vodacom)' },
  { id: 'TIGOPESA', code: 'TIGOPESA', name: 'Mixx by Yas' },
  { id: 'AIRTEL', code: 'AIRTEL', name: 'Airtel Money' },
  { id: 'HALOPESA', code: 'HALOPESA', name: 'HaloPesa' },
  { id: 'TPESA', code: 'TPESA', name: 'T-Pesa (TTCL)' },
]
