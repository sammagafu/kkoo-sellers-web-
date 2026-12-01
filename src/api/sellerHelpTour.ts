import client from './client'

export type SellerHelpTourSection = {
  key: string
  title: string
  body: string
  video_url?: string
  cta_label?: string
  enabled?: boolean
  sort_order?: number
}

export type SiteExperienceAdmin = {
  online_testing?: boolean
  landing_banner_text?: string
  vertical_overrides?: Record<string, boolean>
  module_overrides?: Record<string, boolean>
  modules?: Record<string, boolean> | unknown
  seller_help_tour?: { sections?: SellerHelpTourSection[] }
  verticals?: {
    results?: Array<Record<string, unknown>>
    all?: Array<Record<string, unknown>>
  }
}

export async function getAdminSiteExperience(): Promise<SiteExperienceAdmin> {
  const { data } = await client.get('/admin/site-experience/')
  return data
}

export async function patchSellerHelpTour(sections: SellerHelpTourSection[]) {
  const { data } = await client.patch('/admin/site-experience/', {
    seller_help_tour: { sections },
  })
  return data
}

export async function patchAdminSiteExperience(payload: {
  online_testing?: boolean
  landing_banner_text?: string
  verticals?: Record<string, boolean>
  modules?: Record<string, boolean>
}) {
  const { data } = await client.patch('/admin/site-experience/', payload)
  return data as SiteExperienceAdmin
}
