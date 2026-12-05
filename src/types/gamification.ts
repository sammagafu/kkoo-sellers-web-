export interface UserXP {
  id: number
  user_id: number
  total_xp: number
  level: number
  level_name: string
  created_at: string
  updated_at: string
}

export interface XPEvent {
  id: number
  user_id: number
  event_type: string
  xp_awarded: number
  reference_id?: number
  note?: string
  created_at: string
}

export interface UserStreak {
  id: number
  user_id: number
  current_streak: number
  longest_streak: number
  total_active_days: number
  last_activity_date: string // YYYY-MM-DD
  streak_freeze_available_at?: string
  streak_freeze_used: boolean
  created_at: string
  updated_at: string
}

export interface Achievement {
  id: number
  code: string
  title: string
  description?: string
  icon_url?: string
  category: 'orders' | 'social' | 'exploration' | 'loyalty' | 'milestone'
  xp_reward: number
  rarity: 'common' | 'rare' | 'epic' | 'legendary'
  is_active: boolean
  sort_order: number
  created_at: string
}

export interface UserAchievement {
  id: number
  user_id: number
  achievement_id: number
  achievement_code: string
  earned_at: string
}

export interface ScratchCard {
  id: number
  user_id: number
  order_id?: number
  reward_type:
    | 'discount_percent'
    | 'fixed_discount'
    | 'free_delivery'
    | 'wallet_credit'
    | 'xp'
    | 'nothing'
  reward_value: number
  max_discount_amount?: number
  min_order_amount?: number
  source?: string
  code?: string
  is_scratched: boolean
  scratched_at?: string
  expires_at: string
  is_used: boolean
  used_at?: string
  created_at: string
}

export interface GameLeaderboardEntry {
  rank: number
  user_id: number
  display_name: string
  total_xp: number
  level_name: string
}

// Response wrappers
export interface Streak extends UserStreak {}

export interface GamificationConfig {
  daily_xp_cap: number
  daily_checkin_xp: number
  streak_milestone_days: number
  post_ride_scratch_enabled: boolean
  weekly_pass_auto_rollover: boolean
  weekly_pass_reward_xp: number
  scratch_top_percent_weight: number
  scratch_top_percent: number
  scratch_top_max_discount_tzs: number
  scratch_top_min_order_tzs: number
  scratch_fixed_weight: number
  scratch_fixed_amount_tzs: number
  scratch_fixed_min_order_tzs: number
  scratch_free_delivery_weight: number
  scratch_free_delivery_max_tzs: number
  scratch_small_percent_weight: number
  scratch_small_percent: number
  scratch_small_max_discount_tzs: number
  scratch_small_min_order_tzs: number
  scratch_consolation_xp: number
  scratch_consolation_points: number
}

export interface WeeklyPassRolloverResult {
  created: boolean
  pass: {
    id: number
    title: string
    start_at: string
    end_at: string
  }
}

export interface RiderBoostScheduleRules {
  /** 0 = Sunday .. 6 = Saturday */
  recurrence_days?: number[]
  start_hour?: number | null
  end_hour?: number | null
  timezone?: string
}

export type RiderBoostVertical = '' | 'ride' | 'food' | 'grocery' | 'marketplace'

export interface RiderBoostRule {
  id: number
  name: string
  is_active: boolean
  service_vertical: RiderBoostVertical | string
  zone: string
  start_at: string
  end_at: string
  boost_percent?: number | null
  boost_fixed?: number | null
  max_per_day: number
  schedule_rules?: string | RiderBoostScheduleRules | null
  created_at?: string
  updated_at?: string
}

export interface RiderBoostRulePayload {
  name: string
  is_active?: boolean
  service_vertical?: string
  zone?: string
  start_at: string
  end_at: string
  boost_percent?: number | null
  boost_fixed?: number | null
  max_per_day?: number
  schedule_rules?: RiderBoostScheduleRules | string | null
}
