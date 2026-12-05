/**
 * Gamification API — XP, streaks, achievements, scratch cards
 * Docs: https://kkooapp-backend-fiber/docs/INTEGRATION.md#9-gamification
 */
import client from './client'
import type {
  UserXP,
  Streak,
  Achievement,
  ScratchCard,
  XPEvent,
  GameLeaderboardEntry,
  GamificationConfig,
  WeeklyPassRolloverResult,
  RiderBoostRule,
  RiderBoostRulePayload,
  RiderBoostScheduleRules,
} from '../types/gamification'

export type {
  GamificationConfig,
  WeeklyPassRolloverResult,
  RiderBoostRule,
  RiderBoostRulePayload,
  RiderBoostScheduleRules,
}

// Public endpoints (no auth required)
export async function listAchievements(params?: {
  page?: number
  page_size?: number
  category?: string
}): Promise<{ results: Achievement[]; total: number }> {
  return client.get('/gamification/achievements/', { params }).then((r) => r.data)
}

export async function getLeaderboard(params?: {
  limit?: number
  offset?: number
}): Promise<GameLeaderboardEntry[]> {
  return client.get('/gamification/leaderboard/', { params }).then((r) => r.data)
}

// Authenticated user endpoints
export async function getMyXP(): Promise<UserXP> {
  return client.get('/gamification/xp/').then((r) => r.data)
}

export async function getXPHistory(params?: {
  page?: number
  page_size?: number
}): Promise<{ results: XPEvent[]; total: number; page: number }> {
  return client.get('/gamification/xp/history/', { params }).then((r) => r.data)
}

export async function getMyStreak(): Promise<Streak> {
  return client.get('/gamification/streak/').then((r) => r.data)
}

export async function useStreakFreeze(): Promise<{ message: string }> {
  return client.post('/gamification/streak/freeze/', {}).then((r) => r.data)
}

export async function getMyAchievements(): Promise<Achievement[]> {
  return client.get('/gamification/achievements/me/').then((r) => r.data)
}

export async function listMyScratchCards(): Promise<ScratchCard[]> {
  return client.get('/gamification/scratch-cards/').then((r) => r.data)
}

export async function scratchCard(cardId: number): Promise<ScratchCard> {
  return client
    .post(`/gamification/scratch-cards/${cardId}/scratch/`, {})
    .then((r) => r.data)
}

// Admin endpoints — list returns a bare array from Fiber.
export async function adminListAchievements(params?: {
  page?: number
  is_active?: boolean
}): Promise<Achievement[]> {
  return client.get('/admin/gamification/achievements/', { params }).then((r) => {
    const data = r.data
    if (Array.isArray(data)) return data as Achievement[]
    return (data?.results ?? []) as Achievement[]
  })
}

export async function adminCreateAchievement(
  data: Partial<Achievement>
): Promise<Achievement> {
  return client.post('/admin/gamification/achievements/', data).then((r) => r.data)
}

export async function adminPatchAchievement(
  id: number,
  data: Partial<Achievement>
): Promise<Achievement> {
  return client
    .patch(`/admin/gamification/achievements/${id}/`, data)
    .then((r) => r.data)
}

export async function adminGrantAchievement(data: {
  user_id: number
  achievement_code: string
}): Promise<{ message: string }> {
  return client
    .post('/admin/gamification/achievements/grant/', data)
    .then((r) => r.data)
}

export async function adminGetGamificationConfig(): Promise<GamificationConfig> {
  return client.get('/admin/gamification/config/').then((r) => r.data)
}

export async function adminUpdateGamificationConfig(
  data: Partial<GamificationConfig>
): Promise<GamificationConfig> {
  return client.put('/admin/gamification/config/', data).then((r) => r.data)
}

export async function adminTriggerWeeklyPassRollover(): Promise<WeeklyPassRolloverResult> {
  return client.post('/admin/gamification/weekly-rollover/', {}).then((r) => r.data)
}

// Admin Rider Peak-Hour Boost Rules (/admin/incentives/rider-boost-rules/)
export async function adminListRiderBoostRules(params?: {
  active?: boolean
}): Promise<RiderBoostRule[]> {
  return client.get('/admin/incentives/rider-boost-rules/', { params }).then((r) => {
    const data = r.data
    if (Array.isArray(data)) return data as RiderBoostRule[]
    return (data?.results ?? []) as RiderBoostRule[]
  })
}

export async function adminCreateRiderBoostRule(
  data: RiderBoostRulePayload
): Promise<RiderBoostRule> {
  return client.post('/admin/incentives/rider-boost-rules/', data).then((r) => r.data)
}

export async function adminPatchRiderBoostRule(
  id: number,
  data: Partial<RiderBoostRulePayload>
): Promise<RiderBoostRule> {
  return client.patch(`/admin/incentives/rider-boost-rules/${id}/`, data).then((r) => r.data)
}

export async function adminDeleteRiderBoostRule(id: number): Promise<{ ok?: boolean }> {
  return client.delete(`/admin/incentives/rider-boost-rules/${id}/`).then((r) => r.data)
}
