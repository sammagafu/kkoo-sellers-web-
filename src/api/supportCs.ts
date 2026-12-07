import client from './client'
import { resolveApiBaseUrl } from '@/utils/apiBaseUrl'

export type SupportChatCustomer = {
  id: number
  phone_number?: string
  email?: string
  first_name?: string
  last_name?: string
  name?: string
}

export type SupportChatMessage = {
  id: number
  conversation_id?: number
  body?: string
  sender_user_id?: number
  sender_name?: string
  message_type?: string
  created_at?: string
}

export type SupportChatConversationRow = {
  id: number
  context_id: number
  customer?: SupportChatCustomer
  last_message?: SupportChatMessage
  updated_at?: string
}

export interface SupportChatStreamController {
  close: () => void
}

function normalizeSupportChatMessage(raw: unknown): SupportChatMessage | null {
  if (!raw || typeof raw !== 'object') return null
  const obj = raw as Record<string, unknown>
  const inner =
    obj.message && typeof obj.message === 'object'
      ? (obj.message as Record<string, unknown>)
      : obj
  const id = Number(inner.id)
  if (!Number.isFinite(id) || id <= 0) return null
  const body = String(inner.body ?? inner.content ?? '')
  const senderRaw = inner.sender_user_id ?? inner.senderId ?? inner.sender_id
  const senderId = senderRaw != null && Number.isFinite(Number(senderRaw)) ? Number(senderRaw) : undefined
  const convRaw = inner.conversation_id ?? inner.conversationId ?? obj.conversation_id ?? obj.conversationId
  const convId = convRaw != null && Number.isFinite(Number(convRaw)) ? Number(convRaw) : undefined
  const createdAt = (inner.created_at ?? inner.createdAt ?? obj.timestamp) as string | undefined
  const senderName = (inner.sender_name ?? inner.senderName) as string | undefined
  const messageType = (inner.message_type ?? inner.messageType) as string | undefined
  return {
    id,
    conversation_id: convId,
    body,
    sender_user_id: senderId,
    sender_name: senderName,
    message_type: messageType,
    created_at: createdAt,
  }
}

/**
 * Header-authenticated SSE stream for a support chat conversation.
 * Connects to GET /api/v1/chat/conversations/:id/stream/ with Bearer token auth.
 */
export function openSupportChatStream(
  conversationId: number,
  accessToken: string,
  handlers: {
    onMessage: (message: SupportChatMessage) => void
    onOpen?: () => void
    onError?: (error: unknown) => void
  },
): SupportChatStreamController {
  const baseURL = resolveApiBaseUrl()
  const url = `${baseURL}/chat/conversations/${conversationId}/stream/`
  const controller = new AbortController()
  const decoder = new TextDecoder()
  let closed = false

  void (async () => {
    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'text/event-stream',
          Authorization: `Bearer ${accessToken}`,
        },
        cache: 'no-store',
        signal: controller.signal,
      })

      if (!response.ok || !response.body) {
        throw new Error(`Stream request failed (${response.status})`)
      }

      handlers.onOpen?.()

      const reader = response.body.getReader()
      let buffer = ''

      while (!closed) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const events = buffer.split('\n\n')
        buffer = events.pop() ?? ''

        for (const rawEvent of events) {
          const payload = rawEvent
            .split('\n')
            .filter((line) => line.startsWith('data:'))
            .map((line) => line.replace(/^data:\s?/, ''))
            .join('\n')
            .trim()

          if (!payload) continue
          try {
            const parsed = JSON.parse(payload)
            const msg = normalizeSupportChatMessage(parsed)
            if (msg) handlers.onMessage(msg)
          } catch {
            // ignore non-JSON keepalive / malformed chunk
          }
        }
      }

      if (!closed) {
        handlers.onError?.(new Error('Support chat stream closed'))
      }
    } catch (error) {
      if (!closed) {
        handlers.onError?.(error)
      }
    }
  })()

  return {
    close() {
      closed = true
      controller.abort()
    },
  }
}

export type SupportCase = {
  id: number
  case_number: string
  status: string
  priority: string
  channel: string
  category: string
  subject: string
  description?: string
  customer_user_id?: number | null
  customer_phone?: string
  customer_name?: string
  order_id?: number | null
  order_number?: string
  order_uuid?: string
  payment_ref?: string
  dispute_id?: number | null
  follow_up_id?: number | null
  assigned_to_user_id?: number | null
  created_by_user_id?: number | null
  resolved_by_user_id?: number | null
  resolved_at?: string | null
  resolution_note?: string
  created_at?: string
  updated_at?: string
  customer?: { id: number; name?: string; phone_number?: string } | null
  assignee?: { id: number; name?: string; phone_number?: string } | null
  notes?: SupportCaseNote[]
}

export type SupportCaseNote = {
  id: number
  case_id: number
  author_id: number
  body: string
  is_internal?: boolean
  created_at?: string
  author?: { id: number; name?: string; phone_number?: string } | null
}

export type SupportTeamMember = {
  id: number
  user_id: number
  role: 'agent' | 'lead' | string
  active: boolean
  note?: string
  added_by_id?: number | null
  created_at?: string
  removed_at?: string | null
  user?: { id: number; name?: string; phone_number?: string; is_staff?: boolean } | null
  reactivated?: boolean
}

export type CsUserFailure = {
  id?: number
  created_at?: string
  kind?: string
  user_id?: number | null
  phone_number?: string
  error_code?: string
  message?: string
  http_status?: number
  method?: string
  path?: string
  request_id?: string
  order_id?: number | null
  payment_ref?: string
}

export type CsLookupResult = {
  query: string
  user?: Record<string, unknown> | null
  users?: Array<Record<string, unknown>>
  orders?: Array<Record<string, unknown>>
  payments?: Array<Record<string, unknown>>
  receipts?: Array<Record<string, unknown>>
  open_disputes?: Array<Record<string, unknown>>
  open_cases?: SupportCase[]
  recent_failures?: CsUserFailure[]
  needs_disambiguation?: boolean
}

export type CsSummary = {
  open_cases: number
  in_progress_cases: number
  waiting_customer_cases: number
  urgent_cases: number
  unassigned_cases: number
  my_cases: number
  resolved_today: number
  open_disputes: number
  pending_returns: number
  active_chats: number
}

export const supportCsApi = {
  summary() {
    return client.get<CsSummary>('/admin/cs/summary/')
  },
  lookup(q: string) {
    return client.get<CsLookupResult>('/admin/cs/lookup/', { params: { q } })
  },
  listCases(params?: {
    status?: string
    priority?: string
    category?: string
    assigned_to?: number | string
    mine?: boolean
    q?: string
  }) {
    const query: Record<string, string | number | boolean> = {}
    if (params?.status) query.status = params.status
    if (params?.priority) query.priority = params.priority
    if (params?.category) query.category = params.category
    if (params?.assigned_to != null) query.assigned_to = params.assigned_to
    if (params?.mine) query.mine = true
    if (params?.q) query.q = params.q
    return client.get<{ results?: SupportCase[]; count?: number }>('/admin/cs/cases/', { params: query })
  },
  getCase(id: number) {
    return client.get<SupportCase>(`/admin/cs/cases/${id}/`)
  },
  createCase(data: Partial<SupportCase> & { subject: string; lookup_q?: string; assign_to_me?: boolean }) {
    return client.post<SupportCase>('/admin/cs/cases/', data)
  },
  patchCase(
    id: number,
    data: Partial<{
      status: string
      priority: string
      channel: string
      category: string
      subject: string
      description: string
      assigned_to_user_id: number | null
      clear_assignee: boolean
      resolution_note: string
      assign_to_me: boolean
    }>,
  ) {
    return client.patch<SupportCase>(`/admin/cs/cases/${id}/`, data)
  },
  addNote(id: number, data: { body: string; is_internal?: boolean }) {
    return client.post<SupportCaseNote>(`/admin/cs/cases/${id}/notes/`, data)
  },
  listTeam(params?: { include_inactive?: boolean }) {
    return client.get<{ results?: SupportTeamMember[]; count?: number }>('/admin/cs/team/', {
      params: params?.include_inactive ? { include_inactive: true } : undefined,
    })
  },
  addTeamMember(data: {
    user_id?: number
    phone_number?: string
    role?: string
    note?: string
    grant_staff?: boolean
  }) {
    return client.post<SupportTeamMember>('/admin/cs/team/', data)
  },
  patchTeamMember(id: number, data: { role?: string; active?: boolean; note?: string }) {
    return client.patch<SupportTeamMember>(`/admin/cs/team/${id}/`, data)
  },
  listSupportChats(params?: { mine?: boolean; page_size?: number }) {
    return client.get<{
      results?: SupportChatConversationRow[]
      count?: number
    }>('/admin/cs/chat/conversations/', {
      params: {
        ...(params?.mine ? { mine: true } : {}),
        ...(params?.page_size ? { page_size: params.page_size } : {}),
      },
    })
  },
  openSupportChat(customerUserId: number) {
    return client.post<{ id: number; context_type: string; context_id: number }>(
      '/admin/cs/chat/conversations/',
      { customer_user_id: customerUserId },
    )
  },
  joinSupportChat(conversationId: number) {
    return client.post<{ message: string; conversation_id: number }>(
      `/admin/cs/chat/conversations/${conversationId}/join/`,
      {},
    )
  },
}
