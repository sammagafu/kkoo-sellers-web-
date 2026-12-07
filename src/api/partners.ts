import client from './client'

export type PartnerRecord = {
  id: number
  uuid?: string
  company_name: string
  status?: string
}

export type PartnerApplication = {
  id: number
  uuid?: string
  company_name: string
  contact_name: string
  contact_email: string
  contact_phone?: string
  website?: string
  country?: string
  use_case?: string
  status?: string
  review_notes?: string
  partner_id?: number | null
}

export type PartnerApiCredentials = {
  client_id: string
  client_secret: string
  environment: 'sandbox' | 'production' | string
  scopes: string[]
  warning?: string
}

export type PartnerReviewApplicationResponse = {
  application?: PartnerApplication
  partner?: {
    uuid: string
    company_name: string
    status: string
    scopes?: string[]
  }
  api_credentials?: PartnerApiCredentials
}

export type CreatePartnerApiKeyPayload = {
  label?: string
  environment?: 'sandbox' | 'production'
  scopes?: string[]
  rate_limit_per_min?: number
}

export type PartnerOAuthClientResponse = {
  client_id: string
  client_secret: string
  name: string
  redirect_uris: string[]
  scopes: string[]
  warning?: string
}

export const partnersAdminApi = {
  listPartners() {
    return client.get<{ results: PartnerRecord[] }>('/partners/admin/partners/')
  },
  listApplications(status?: string) {
    return client.get<{ results: PartnerApplication[] }>('/partners/admin/applications/', {
      params: status ? { status } : undefined,
    })
  },
  reviewApplication(
    ref: string,
    payload: { status: 'approved' | 'rejected'; review_notes?: string; scopes?: string[] },
  ) {
    return client.patch<PartnerReviewApplicationResponse>(
      `/partners/admin/applications/${encodeURIComponent(ref)}/`,
      payload,
    )
  },
  createApiKey(partnerRef: string | number, payload: CreatePartnerApiKeyPayload = {}) {
    return client.post<PartnerApiCredentials>(
      `/partners/admin/partners/${encodeURIComponent(String(partnerRef))}/keys/`,
      payload,
    )
  },
  createOAuthClient(payload: {
    partner_id: number
    name?: string
    redirect_uris: string[]
    scopes?: string[]
  }) {
    return client.post<PartnerOAuthClientResponse>('/partners/admin/oauth-clients/', payload)
  },
}
