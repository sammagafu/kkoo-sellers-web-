<template>
  <VerticalLayout>
    <!-- Profit-Safe Scratch Cards & Weekly Automation -->
    <b-card class="mb-3" title="Profit-Safe Scratch Cards & Weekly Automation">
      <p class="text-muted mb-3">
        Configure profit-capped scratch card reward tiers, daily XP limits, and automatic Monday Weekly Pass rollover.
      </p>

      <b-alert v-if="configError" variant="danger" show dismissible @dismissed="configError = ''">
        {{ configError }}
      </b-alert>
      <b-alert v-if="configOk" variant="success" show dismissible @dismissed="configOk = ''">
        {{ configOk }}
      </b-alert>

      <div v-if="configLoading" class="text-muted py-3">Loading gamification settings…</div>
      <template v-else>
        <!-- Automation Toggles & Core XP Limits -->
        <div class="gamif-section mb-3">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <h6 class="mb-0">Automation &amp; Daily XP Guardrails</h6>
            <div class="d-flex flex-wrap gap-3">
              <b-form-checkbox v-model="config.post_ride_scratch_enabled" switch>
                <strong>Post-Ride Scratch Cards</strong>
              </b-form-checkbox>
              <b-form-checkbox v-model="config.weekly_pass_auto_rollover" switch>
                <strong>Auto-Rollover Weekly Pass Every Monday</strong>
              </b-form-checkbox>
            </div>
          </div>

          <b-row class="g-3">
            <b-col sm="6" md="3">
              <b-form-group label="Daily XP cap" label-for="cfg-daily-xp-cap" class="mb-0">
                <b-form-input
                  id="cfg-daily-xp-cap"
                  v-model.number="config.daily_xp_cap"
                  type="number"
                  min="0"
                />
              </b-form-group>
            </b-col>
            <b-col sm="6" md="3">
              <b-form-group label="Daily Check-In XP" label-for="cfg-checkin-xp" class="mb-0">
                <b-form-input
                  id="cfg-checkin-xp"
                  v-model.number="config.daily_checkin_xp"
                  type="number"
                  min="0"
                />
              </b-form-group>
            </b-col>
            <b-col sm="6" md="3">
              <b-form-group label="Streak Milestone Days" label-for="cfg-streak-days" class="mb-0">
                <b-form-input
                  id="cfg-streak-days"
                  v-model.number="config.streak_milestone_days"
                  type="number"
                  min="1"
                />
              </b-form-group>
            </b-col>
            <b-col sm="6" md="3">
              <b-form-group label="Weekly Pass Reward XP" label-for="cfg-weekly-xp" class="mb-0">
                <b-form-input
                  id="cfg-weekly-xp"
                  v-model.number="config.weekly_pass_reward_xp"
                  type="number"
                  min="0"
                />
              </b-form-group>
            </b-col>
          </b-row>
        </div>

        <!-- Scratch Card Reward Tiers -->
        <div class="gamif-section mb-3">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
            <div>
              <h6 class="mb-0">Scratch-Card Reward Tiers (TZS Caps &amp; Minimum Baskets)</h6>
              <small class="text-muted">
                Weights are percentages out of 100%. Any remaining weight awards the Consolation prize.
              </small>
            </div>
            <div
              class="gamif-weight-pill"
              :class="weightsInvalid ? 'gamif-weight-pill--danger' : 'gamif-weight-pill--ok'"
            >
              <span>Total reward weight: <strong>{{ totalRewardWeight }}%</strong></span>
              <span class="mx-1">·</span>
              <span v-if="!weightsInvalid">
                Consolation: <strong>{{ consolationWeight }}%</strong> (should be ≤ 100%)
              </span>
              <span v-else>
                Exceeds 100% by {{ totalRewardWeight - 100 }}% — reduce weights to save
              </span>
            </div>
          </div>

          <b-row class="g-3">
            <!-- Tier 1: Top % Off -->
            <b-col lg="6">
              <div class="gamif-tier-box h-100">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <span class="fw-semibold">1. Top % Off Voucher</span>
                  <span class="badge text-bg-light border">{{ config.scratch_top_percent_weight || 0 }}% weight</span>
                </div>
                <b-row class="g-2">
                  <b-col cols="6">
                    <b-form-group label="Weight (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_top_percent_weight"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Discount (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_top_percent"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Max Discount Cap (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_top_max_discount_tzs"
                        type="number"
                        min="0"
                        step="500"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Min Order Basket (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_top_min_order_tzs"
                        type="number"
                        min="0"
                        step="1000"
                      />
                    </b-form-group>
                  </b-col>
                </b-row>
              </div>
            </b-col>

            <!-- Tier 2: Fixed TZS Voucher -->
            <b-col lg="6">
              <div class="gamif-tier-box h-100">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <span class="fw-semibold">2. Fixed TZS Voucher</span>
                  <span class="badge text-bg-light border">{{ config.scratch_fixed_weight || 0 }}% weight</span>
                </div>
                <b-row class="g-2">
                  <b-col cols="12" sm="4">
                    <b-form-group label="Weight (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_fixed_weight"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6" sm="4">
                    <b-form-group label="Voucher Amount (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_fixed_amount_tzs"
                        type="number"
                        min="0"
                        step="500"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6" sm="4">
                    <b-form-group label="Min Order Basket (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_fixed_min_order_tzs"
                        type="number"
                        min="0"
                        step="1000"
                      />
                    </b-form-group>
                  </b-col>
                </b-row>
              </div>
            </b-col>

            <!-- Tier 3: Free Delivery -->
            <b-col lg="6">
              <div class="gamif-tier-box h-100">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <span class="fw-semibold">3. Free Delivery</span>
                  <span class="badge text-bg-light border">{{ config.scratch_free_delivery_weight || 0 }}% weight</span>
                </div>
                <b-row class="g-2">
                  <b-col cols="6">
                    <b-form-group label="Weight (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_free_delivery_weight"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Free Delivery Max Cap (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_free_delivery_max_tzs"
                        type="number"
                        min="0"
                        step="500"
                      />
                    </b-form-group>
                  </b-col>
                </b-row>
              </div>
            </b-col>

            <!-- Tier 4: Small % Off -->
            <b-col lg="6">
              <div class="gamif-tier-box h-100">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <span class="fw-semibold">4. Small % Off Voucher</span>
                  <span class="badge text-bg-light border">{{ config.scratch_small_percent_weight || 0 }}% weight</span>
                </div>
                <b-row class="g-2">
                  <b-col cols="6">
                    <b-form-group label="Weight (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_small_percent_weight"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Discount (%)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_small_percent"
                        type="number"
                        min="0"
                        max="100"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Max Discount Cap (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_small_max_discount_tzs"
                        type="number"
                        min="0"
                        step="500"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col cols="6">
                    <b-form-group label="Min Order Basket (TZS)" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_small_min_order_tzs"
                        type="number"
                        min="0"
                        step="1000"
                      />
                    </b-form-group>
                  </b-col>
                </b-row>
              </div>
            </b-col>

            <!-- Consolation Reward -->
            <b-col cols="12">
              <div class="gamif-tier-box gamif-tier-box--consolation">
                <div class="d-flex align-items-center justify-content-between mb-2">
                  <span class="fw-semibold">Consolation Prize (Remainder Weight)</span>
                  <span class="badge text-bg-secondary">{{ consolationWeight }}% automatic remainder</span>
                </div>
                <b-row class="g-2">
                  <b-col sm="6" md="4">
                    <b-form-group label="Consolation XP" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_consolation_xp"
                        type="number"
                        min="0"
                      />
                    </b-form-group>
                  </b-col>
                  <b-col sm="6" md="4">
                    <b-form-group label="Consolation Points" class="mb-0">
                      <b-form-input
                        v-model.number="config.scratch_consolation_points"
                        type="number"
                        min="0"
                      />
                    </b-form-group>
                  </b-col>
                </b-row>
              </div>
            </b-col>
          </b-row>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <b-button
            variant="primary"
            :disabled="configSaving || weightsInvalid"
            @click="saveConfig"
          >
            {{ configSaving ? 'Saving…' : 'Save Settings' }}
          </b-button>
          <b-button
            variant="outline-success"
            :disabled="rolloverLoading"
            @click="triggerWeeklyRollover"
          >
            {{ rolloverLoading ? 'Rolling over…' : 'Rollover Weekly Pass Now' }}
          </b-button>
          <b-button
            variant="outline-secondary"
            :disabled="configLoading"
            @click="loadConfig"
          >
            Reload Settings
          </b-button>
        </div>
      </template>
    </b-card>

    <!-- Rider Peak-Hour Boost Rules -->
    <b-card class="mb-3" title="Rider Peak-Hour Boost Rules">
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
        <p class="text-muted mb-0">
          Reward riders with fixed TZS or % payout bonuses during peak hours and weekly windows (EAT).
        </p>
        <div class="d-flex flex-wrap gap-2">
          <b-button variant="primary" size="sm" @click="openBoostCreate">
            Create Boost Rule
          </b-button>
          <b-button
            variant="outline-secondary"
            size="sm"
            :disabled="boostLoading"
            @click="loadBoostRules"
          >
            Refresh
          </b-button>
        </div>
      </div>

      <b-alert v-if="boostError" variant="danger" show dismissible @dismissed="boostError = ''">
        {{ boostError }}
      </b-alert>
      <b-alert v-if="boostOk" variant="success" show dismissible @dismissed="boostOk = ''">
        {{ boostOk }}
      </b-alert>

      <div v-if="boostLoading" class="text-muted py-3">Loading rider boost rules…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle mb-0">
          <thead>
            <tr>
              <th>Rule</th>
              <th>Vertical / Zone</th>
              <th>Bonus</th>
              <th>Weekly Schedule (EAT)</th>
              <th>Active Window</th>
              <th>Active</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="rule in boostRules" :key="rule.id">
              <td>
                <div class="fw-semibold">{{ rule.name }}</div>
                <small class="text-muted">
                  {{ rule.max_per_day > 0 ? `Max ${rule.max_per_day}/day per rider` : 'Unlimited/day' }}
                </small>
              </td>
              <td>
                <span class="badge text-bg-light border me-1">
                  {{ verticalLabel(rule.service_vertical) }}
                </span>
                <span v-if="rule.zone" class="small text-muted">{{ rule.zone }}</span>
                <span v-else class="small text-muted">All zones</span>
              </td>
              <td>
                <div class="fw-semibold text-success">{{ formatBoostBonus(rule) }}</div>
              </td>
              <td>
                <span class="small">{{ formatBoostSchedule(rule.schedule_rules) }}</span>
              </td>
              <td class="small text-muted">
                <div>{{ formatShortDate(rule.start_at) }}</div>
                <div>→ {{ formatShortDate(rule.end_at) }}</div>
              </td>
              <td>
                <b-form-checkbox
                  :model-value="rule.is_active"
                  switch
                  :disabled="boostBusyId === rule.id"
                  @update:model-value="toggleBoostRuleActive(rule, Boolean($event))"
                />
              </td>
              <td class="text-end text-nowrap">
                <b-button
                  size="sm"
                  variant="outline-primary"
                  class="me-1"
                  @click="openBoostEdit(rule)"
                >
                  Edit
                </b-button>
                <b-button
                  size="sm"
                  variant="outline-danger"
                  :disabled="boostBusyId === rule.id"
                  @click="deleteBoostRule(rule)"
                >
                  Delete
                </b-button>
              </td>
            </tr>
            <tr v-if="!boostRules.length">
              <td colspan="7" class="text-muted text-center py-4">
                No rider boost rules yet. Click <strong>Create Boost Rule</strong> to schedule peak-hour bonuses.
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <!-- Achievements Table -->
    <b-card title="Achievements">
      <p class="text-muted mb-3">
        Manage achievements and grant them manually for support or campaigns.
      </p>

      <div class="d-flex flex-wrap gap-2 mb-3">
        <b-button variant="primary" size="sm" @click="openCreate">Create achievement</b-button>
        <b-button variant="outline-primary" size="sm" @click="grantOpen = true">Grant to user</b-button>
        <b-button variant="outline-secondary" size="sm" :disabled="loading" @click="load">Refresh</b-button>
      </div>

      <b-alert v-if="error" variant="danger" show dismissible @dismissed="error = ''">{{ error }}</b-alert>
      <b-alert v-if="ok" variant="success" show dismissible @dismissed="ok = ''">{{ ok }}</b-alert>

      <div v-if="loading" class="text-muted py-4">Loading…</div>
      <div v-else class="table-responsive">
        <table class="table table-sm align-middle">
          <thead>
            <tr>
              <th>Achievement</th>
              <th>Category</th>
              <th>XP</th>
              <th>Rarity</th>
              <th>Status</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="a in achievements" :key="a.id">
              <td>
                <div class="fw-semibold">{{ a.title }}</div>
                <code class="small">{{ a.code }}</code>
                <div v-if="a.description" class="small text-muted mt-1">{{ a.description }}</div>
              </td>
              <td>{{ a.category }}</td>
              <td>{{ a.xp_reward }}</td>
              <td>{{ a.rarity }}</td>
              <td>
                <span class="badge" :class="a.is_active ? 'text-bg-success' : 'text-bg-secondary'">
                  {{ a.is_active ? 'Active' : 'Off' }}
                </span>
              </td>
              <td class="text-end">
                <b-button size="sm" variant="outline-primary" @click="openEdit(a)">Edit</b-button>
              </td>
            </tr>
            <tr v-if="!achievements.length">
              <td colspan="6" class="text-muted text-center py-4">No achievements yet.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </b-card>

    <b-modal
      v-model="formOpen"
      :title="editingId ? 'Edit achievement' : 'Create achievement'"
      ok-title="Save"
      @ok.prevent="save"
    >
      <b-form-group label="Code">
        <b-form-input v-model="form.code" :disabled="!!editingId" placeholder="first_order" />
      </b-form-group>
      <b-form-group label="Title">
        <b-form-input v-model="form.title" />
      </b-form-group>
      <b-form-group label="Description">
        <b-form-textarea v-model="form.description" rows="2" />
      </b-form-group>
      <b-form-group label="Category">
        <b-form-select v-model="form.category" :options="categoryOptions" />
      </b-form-group>
      <b-form-group label="Rarity">
        <b-form-select v-model="form.rarity" :options="rarityOptions" />
      </b-form-group>
      <b-form-group label="XP reward">
        <b-form-input v-model.number="form.xp_reward" type="number" min="0" />
      </b-form-group>
      <b-form-group label="Sort order">
        <b-form-input v-model.number="form.sort_order" type="number" />
      </b-form-group>
      <b-form-checkbox v-if="editingId" v-model="form.is_active" switch>Active</b-form-checkbox>
    </b-modal>

    <b-modal v-model="grantOpen" title="Grant achievement" ok-title="Grant" @ok.prevent="grant">
      <b-form-group label="User ID">
        <b-form-input v-model.number="grantForm.user_id" type="number" min="1" />
      </b-form-group>
      <b-form-group label="Achievement code">
        <b-form-select
          v-model="grantForm.achievement_code"
          :options="achievementCodeOptions"
        />
      </b-form-group>
    </b-modal>

    <b-modal
      v-model="boostFormOpen"
      :title="boostEditingId ? 'Edit Rider Boost Rule' : 'Create Rider Boost Rule'"
      size="lg"
      :ok-title="boostSaving ? 'Saving…' : 'Save Rule'"
      :ok-disabled="boostSaving"
      @ok.prevent="saveBoostRule"
    >
      <b-alert v-if="boostModalError" variant="danger" show class="py-2 small">
        {{ boostModalError }}
      </b-alert>

      <b-row class="g-3">
        <b-col md="6">
          <b-form-group label="Rule name *" class="mb-0">
            <b-form-input
              v-model="boostForm.name"
              placeholder="e.g. Friday Dinner Peak Boost"
            />
          </b-form-group>
        </b-col>
        <b-col md="3">
          <b-form-group label="Service vertical" class="mb-0">
            <b-form-select
              v-model="boostForm.service_vertical"
              :options="boostVerticalOptions"
            />
          </b-form-group>
        </b-col>
        <b-col md="3">
          <b-form-group label="Zone (optional)" class="mb-0">
            <b-form-input
              v-model="boostForm.zone"
              placeholder="e.g. Kinondoni"
            />
          </b-form-group>
        </b-col>

        <b-col sm="4">
          <b-form-group label="Fixed boost (TZS)" class="mb-0">
            <b-form-input
              v-model="boostForm.boost_fixed"
              type="number"
              min="0"
              step="100"
              placeholder="e.g. 1000"
            />
          </b-form-group>
        </b-col>
        <b-col sm="4">
          <b-form-group label="Percent boost (%)" class="mb-0">
            <b-form-input
              v-model="boostForm.boost_percent"
              type="number"
              min="0"
              max="200"
              step="1"
              placeholder="e.g. 15"
            />
          </b-form-group>
        </b-col>
        <b-col sm="4">
          <b-form-group label="Max per day (0 = unlimited)" class="mb-0">
            <b-form-input
              v-model.number="boostForm.max_per_day"
              type="number"
              min="0"
            />
          </b-form-group>
        </b-col>

        <b-col sm="6">
          <b-form-group label="Start date &amp; time *" class="mb-0">
            <b-form-input v-model="boostForm.start_local" type="datetime-local" />
          </b-form-group>
        </b-col>
        <b-col sm="6">
          <b-form-group label="End date &amp; time *" class="mb-0">
            <b-form-input v-model="boostForm.end_local" type="datetime-local" />
          </b-form-group>
        </b-col>

        <b-col cols="12">
          <div class="gamif-tier-box">
            <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
              <span class="fw-semibold small">Weekly Recurring Schedule (EAT · optional)</span>
              <b-button
                v-if="hasBoostSchedule"
                size="sm"
                variant="link"
                class="p-0 small"
                @click="clearBoostSchedule"
              >
                Clear schedule
              </b-button>
            </div>
            <div class="boost-pill-row mb-3">
              <button
                v-for="day in weekdayOptions"
                :key="day.value"
                type="button"
                class="boost-pill"
                :class="{ 'boost-pill--on': boostSchedule.recurrence_days.includes(day.value) }"
                @click="toggleBoostScheduleDay(day.value)"
              >
                {{ day.label }}
              </button>
            </div>
            <b-row class="g-2">
              <b-col sm="6">
                <b-form-group label="Start hour (0–23 EAT)" class="mb-0">
                  <b-form-input
                    v-model="boostSchedule.start_hour"
                    type="number"
                    min="0"
                    max="23"
                    placeholder="e.g. 18 (optional)"
                  />
                </b-form-group>
              </b-col>
              <b-col sm="6">
                <b-form-group label="End hour (0–24 EAT)" class="mb-0">
                  <b-form-input
                    v-model="boostSchedule.end_hour"
                    type="number"
                    min="0"
                    max="24"
                    placeholder="e.g. 22 (optional)"
                  />
                </b-form-group>
              </b-col>
            </b-row>
            <small class="text-muted d-block mt-2">
              Timezone: <code>Africa/Dar_es_Salaam</code> (EAT). Leave blank to apply continuously within the Start → End window.
            </small>
          </div>
        </b-col>

        <b-col cols="12">
          <b-form-checkbox v-model="boostForm.is_active" switch>
            <strong>Rule is active</strong>
          </b-form-checkbox>
        </b-col>
      </b-row>
    </b-modal>
  </VerticalLayout>
</template>

<script setup lang="ts">
import { computed, onMounted, reactive, ref } from 'vue'
import VerticalLayout from '@/layouts/VerticalLayout.vue'
import {
  adminCreateAchievement,
  adminCreateRiderBoostRule,
  adminDeleteRiderBoostRule,
  adminGetGamificationConfig,
  adminGrantAchievement,
  adminListAchievements,
  adminListRiderBoostRules,
  adminPatchAchievement,
  adminPatchRiderBoostRule,
  adminTriggerWeeklyPassRollover,
  adminUpdateGamificationConfig,
} from '@/api/gamification'
import type {
  Achievement,
  GamificationConfig,
  RiderBoostRule,
  RiderBoostRulePayload,
  RiderBoostScheduleRules,
} from '@/types/gamification'
import { formatApiError } from '@/utils/formatApiError'
import { toastError, toastSuccess } from '@/utils/toast'

const defaultConfig: GamificationConfig = {
  daily_xp_cap: 500,
  daily_checkin_xp: 20,
  streak_milestone_days: 7,
  post_ride_scratch_enabled: true,
  weekly_pass_auto_rollover: true,
  weekly_pass_reward_xp: 250,
  scratch_top_percent_weight: 5,
  scratch_top_percent: 15,
  scratch_top_max_discount_tzs: 10000,
  scratch_top_min_order_tzs: 40000,
  scratch_fixed_weight: 15,
  scratch_fixed_amount_tzs: 2000,
  scratch_fixed_min_order_tzs: 15000,
  scratch_free_delivery_weight: 20,
  scratch_free_delivery_max_tzs: 3500,
  scratch_small_percent_weight: 25,
  scratch_small_percent: 5,
  scratch_small_max_discount_tzs: 3000,
  scratch_small_min_order_tzs: 15000,
  scratch_consolation_xp: 25,
  scratch_consolation_points: 10,
}

const config = reactive<GamificationConfig>({ ...defaultConfig })
const configLoading = ref(false)
const configSaving = ref(false)
const rolloverLoading = ref(false)
const configError = ref('')
const configOk = ref('')

const totalRewardWeight = computed(() => {
  const w1 = Number(config.scratch_top_percent_weight) || 0
  const w2 = Number(config.scratch_fixed_weight) || 0
  const w3 = Number(config.scratch_free_delivery_weight) || 0
  const w4 = Number(config.scratch_small_percent_weight) || 0
  return w1 + w2 + w3 + w4
})
const consolationWeight = computed(() => Math.max(0, 100 - totalRewardWeight.value))
const weightsInvalid = computed(() => totalRewardWeight.value > 100)

const achievements = ref<Achievement[]>([])
const loading = ref(false)
const error = ref('')
const ok = ref('')
const formOpen = ref(false)
const editingId = ref<number | null>(null)
const form = ref({
  code: '',
  title: '',
  description: '',
  category: 'orders' as Achievement['category'],
  rarity: 'common' as Achievement['rarity'],
  xp_reward: 50,
  sort_order: 0,
  is_active: true,
})
const categoryOptions = [
  { value: 'orders', text: 'Orders' },
  { value: 'social', text: 'Social' },
  { value: 'exploration', text: 'Exploration' },
  { value: 'loyalty', text: 'Loyalty' },
  { value: 'milestone', text: 'Milestone' },
]
const rarityOptions = [
  { value: 'common', text: 'Common' },
  { value: 'rare', text: 'Rare' },
  { value: 'epic', text: 'Epic' },
  { value: 'legendary', text: 'Legendary' },
]
const grantOpen = ref(false)
const grantForm = ref({ user_id: 0, achievement_code: '' })
const achievementCodeOptions = computed(() => [
  { value: '', text: 'Select…' },
  ...achievements.value.map((a) => ({ value: a.code, text: `${a.title} (${a.code})` })),
])

// Rider Peak-Hour Boost Rules state
const weekdayOptions = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed' },
  { value: 4, label: 'Thu' },
  { value: 5, label: 'Fri' },
  { value: 6, label: 'Sat' },
  { value: 0, label: 'Sun' },
] as const

const boostVerticalOptions = [
  { value: '', text: 'Any vertical' },
  { value: 'ride', text: 'Ride' },
  { value: 'food', text: 'Food' },
  { value: 'grocery', text: 'Grocery' },
  { value: 'marketplace', text: 'Marketplace' },
]

const boostRules = ref<RiderBoostRule[]>([])
const boostLoading = ref(false)
const boostSaving = ref(false)
const boostBusyId = ref<number | null>(null)
const boostError = ref('')
const boostOk = ref('')
const boostFormOpen = ref(false)
const boostEditingId = ref<number | null>(null)
const boostModalError = ref('')

const boostForm = reactive({
  name: '',
  is_active: true,
  service_vertical: '',
  zone: '',
  start_local: '',
  end_local: '',
  boost_fixed: '',
  boost_percent: '',
  max_per_day: 0,
})

const boostSchedule = reactive({
  recurrence_days: [] as number[],
  start_hour: '',
  end_hour: '',
  timezone: 'Africa/Dar_es_Salaam',
})

const hasBoostSchedule = computed(
  () =>
    boostSchedule.recurrence_days.length > 0 ||
    String(boostSchedule.start_hour).trim() !== '' ||
    String(boostSchedule.end_hour).trim() !== ''
)

function toLocalDateTimeInput(iso?: string): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseScheduleRules(raw?: string | RiderBoostScheduleRules | null): RiderBoostScheduleRules | null {
  if (!raw) return null
  if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed || trimmed === 'null' || trimmed === '{}') return null
    try {
      return JSON.parse(trimmed) as RiderBoostScheduleRules
    } catch {
      return null
    }
  }
  return raw
}

function clearBoostSchedule() {
  boostSchedule.recurrence_days = []
  boostSchedule.start_hour = ''
  boostSchedule.end_hour = ''
  boostSchedule.timezone = 'Africa/Dar_es_Salaam'
}

function toggleBoostScheduleDay(dayValue: number) {
  const idx = boostSchedule.recurrence_days.indexOf(dayValue)
  if (idx >= 0) {
    boostSchedule.recurrence_days.splice(idx, 1)
  } else {
    boostSchedule.recurrence_days.push(dayValue)
  }
}

function buildBoostSchedulePayload(): RiderBoostScheduleRules | null {
  if (!hasBoostSchedule.value) return null
  const out: RiderBoostScheduleRules = {
    timezone: boostSchedule.timezone || 'Africa/Dar_es_Salaam',
  }
  if (boostSchedule.recurrence_days.length > 0) {
    out.recurrence_days = [...boostSchedule.recurrence_days]
  }
  const shRaw = String(boostSchedule.start_hour).trim()
  if (shRaw !== '') {
    const sh = Number(shRaw)
    if (Number.isFinite(sh)) out.start_hour = Math.max(0, Math.min(23, Math.trunc(sh)))
  }
  const ehRaw = String(boostSchedule.end_hour).trim()
  if (ehRaw !== '') {
    const eh = Number(ehRaw)
    if (Number.isFinite(eh)) out.end_hour = Math.max(0, Math.min(24, Math.trunc(eh)))
  }
  return out
}

function verticalLabel(v?: string): string {
  const s = (v || '').trim().toLowerCase()
  if (!s) return 'Any'
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function formatBoostBonus(rule: RiderBoostRule): string {
  const parts: string[] = []
  if (rule.boost_fixed != null && rule.boost_fixed > 0) {
    parts.push(`+TZS ${Math.round(rule.boost_fixed).toLocaleString('en-US')}`)
  }
  if (rule.boost_percent != null && rule.boost_percent > 0) {
    parts.push(`+${rule.boost_percent}%`)
  }
  return parts.length ? parts.join(' & ') : '—'
}

function formatBoostSchedule(raw?: string | RiderBoostScheduleRules | null): string {
  const parsed = parseScheduleRules(raw)
  if (!parsed) return 'Always active'
  const dayNames: Record<number, string> = {
    0: 'Sun',
    1: 'Mon',
    2: 'Tue',
    3: 'Wed',
    4: 'Thu',
    5: 'Fri',
    6: 'Sat',
  }
  const parts: string[] = []
  if (parsed.recurrence_days?.length) {
    const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => parsed.recurrence_days?.includes(d))
    parts.push(ordered.map((d) => dayNames[d]).join(', '))
  }
  if (parsed.start_hour != null || parsed.end_hour != null) {
    const fmt = (h: number | null | undefined) =>
      h == null ? '?' : `${String(h).padStart(2, '0')}:00`
    parts.push(`${fmt(parsed.start_hour)}–${fmt(parsed.end_hour)} EAT`)
  }
  return parts.length ? parts.join(' · ') : 'Always active'
}

function formatShortDate(iso?: string): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

async function loadBoostRules() {
  boostLoading.value = true
  boostError.value = ''
  try {
    boostRules.value = await adminListRiderBoostRules()
  } catch (e) {
    boostError.value = formatApiError(e, 'Could not load rider boost rules')
  } finally {
    boostLoading.value = false
  }
}

function openBoostCreate() {
  boostEditingId.value = null
  boostModalError.value = ''
  const now = new Date()
  const monthLater = new Date(now.getTime() + 30 * 24 * 3600 * 1000)
  Object.assign(boostForm, {
    name: '',
    is_active: true,
    service_vertical: '',
    zone: '',
    start_local: toLocalDateTimeInput(now.toISOString()),
    end_local: toLocalDateTimeInput(monthLater.toISOString()),
    boost_fixed: '1000',
    boost_percent: '',
    max_per_day: 0,
  })
  clearBoostSchedule()
  boostFormOpen.value = true
}

function openBoostEdit(rule: RiderBoostRule) {
  boostEditingId.value = rule.id
  boostModalError.value = ''
  Object.assign(boostForm, {
    name: rule.name || '',
    is_active: rule.is_active !== false,
    service_vertical: rule.service_vertical || '',
    zone: rule.zone || '',
    start_local: toLocalDateTimeInput(rule.start_at),
    end_local: toLocalDateTimeInput(rule.end_at),
    boost_fixed: rule.boost_fixed != null && rule.boost_fixed > 0 ? String(rule.boost_fixed) : '',
    boost_percent:
      rule.boost_percent != null && rule.boost_percent > 0 ? String(rule.boost_percent) : '',
    max_per_day: rule.max_per_day ?? 0,
  })
  clearBoostSchedule()
  const parsed = parseScheduleRules(rule.schedule_rules)
  if (parsed) {
    boostSchedule.recurrence_days = Array.isArray(parsed.recurrence_days)
      ? [...parsed.recurrence_days]
      : []
    boostSchedule.start_hour = parsed.start_hour != null ? String(parsed.start_hour) : ''
    boostSchedule.end_hour = parsed.end_hour != null ? String(parsed.end_hour) : ''
    boostSchedule.timezone = parsed.timezone || 'Africa/Dar_es_Salaam'
  }
  boostFormOpen.value = true
}

async function saveBoostRule() {
  boostModalError.value = ''
  boostError.value = ''
  boostOk.value = ''

  const name = boostForm.name.trim()
  if (!name) {
    boostModalError.value = 'Rule name is required.'
    return
  }
  const startDate = boostForm.start_local ? new Date(boostForm.start_local) : null
  const endDate = boostForm.end_local ? new Date(boostForm.end_local) : null
  if (!startDate || !endDate || Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime()) || endDate <= startDate) {
    boostModalError.value = 'Valid start and end times are required (end must be after start).'
    return
  }
  const fixedVal = String(boostForm.boost_fixed).trim() !== '' ? Number(boostForm.boost_fixed) : null
  const pctVal = String(boostForm.boost_percent).trim() !== '' ? Number(boostForm.boost_percent) : null
  const hasFixed = fixedVal != null && Number.isFinite(fixedVal) && fixedVal > 0
  const hasPct = pctVal != null && Number.isFinite(pctVal) && pctVal > 0
  if (!hasFixed && !hasPct) {
    boostModalError.value = 'Provide a Fixed boost (TZS) or Percent boost (%) greater than 0.'
    return
  }

  const sched = buildBoostSchedulePayload()
  const payload: RiderBoostRulePayload = {
    name,
    is_active: boostForm.is_active,
    service_vertical: boostForm.service_vertical,
    zone: boostForm.zone.trim(),
    start_at: startDate.toISOString(),
    end_at: endDate.toISOString(),
    boost_fixed: hasFixed ? fixedVal : 0,
    boost_percent: hasPct ? pctVal : 0,
    max_per_day: Math.max(0, Number(boostForm.max_per_day) || 0),
    schedule_rules: sched ?? {},
  }

  boostSaving.value = true
  try {
    if (boostEditingId.value) {
      await adminPatchRiderBoostRule(boostEditingId.value, payload)
      boostOk.value = `Updated boost rule "${name}".`
    } else {
      await adminCreateRiderBoostRule(payload)
      boostOk.value = `Created boost rule "${name}".`
    }
    toastSuccess(boostOk.value)
    boostFormOpen.value = false
    await loadBoostRules()
  } catch (e) {
    boostModalError.value = formatApiError(e, 'Could not save rider boost rule')
    toastError(boostModalError.value)
  } finally {
    boostSaving.value = false
  }
}

async function toggleBoostRuleActive(rule: RiderBoostRule, active: boolean) {
  boostBusyId.value = rule.id
  boostError.value = ''
  boostOk.value = ''
  try {
    await adminPatchRiderBoostRule(rule.id, { is_active: active })
    rule.is_active = active
    boostOk.value = `"${rule.name}" ${active ? 'enabled' : 'paused'}.`
    toastSuccess(boostOk.value)
  } catch (e) {
    boostError.value = formatApiError(e, 'Could not toggle rule')
    toastError(boostError.value)
  } finally {
    boostBusyId.value = null
  }
}

async function deleteBoostRule(rule: RiderBoostRule) {
  if (!window.confirm(`Delete rider boost rule "${rule.name}"?`)) return
  boostBusyId.value = rule.id
  boostError.value = ''
  boostOk.value = ''
  try {
    await adminDeleteRiderBoostRule(rule.id)
    boostRules.value = boostRules.value.filter((r) => r.id !== rule.id)
    boostOk.value = `Deleted boost rule "${rule.name}".`
    toastSuccess(boostOk.value)
  } catch (e) {
    boostError.value = formatApiError(e, 'Could not delete rule')
    toastError(boostError.value)
  } finally {
    boostBusyId.value = null
  }
}

function applyConfig(data: Partial<GamificationConfig>) {
  Object.assign(config, {
    ...defaultConfig,
    ...data,
  })
}

async function loadConfig() {
  configLoading.value = true
  configError.value = ''
  try {
    const data = await adminGetGamificationConfig()
    applyConfig(data)
  } catch (e) {
    configError.value = formatApiError(e, 'Could not load gamification settings')
  } finally {
    configLoading.value = false
  }
}

async function saveConfig() {
  configError.value = ''
  configOk.value = ''
  if (weightsInvalid.value) {
    configError.value = `Total scratch-card reward weight is ${totalRewardWeight.value}% — it must be 100% or less.`
    toastError(configError.value)
    return
  }
  configSaving.value = true
  try {
    const updated = await adminUpdateGamificationConfig({ ...config })
    applyConfig(updated)
    configOk.value = 'Gamification & scratch-card settings saved.'
    toastSuccess(configOk.value)
  } catch (e) {
    configError.value = formatApiError(e, 'Could not save gamification settings')
    toastError(configError.value)
  } finally {
    configSaving.value = false
  }
}

async function triggerWeeklyRollover() {
  configError.value = ''
  configOk.value = ''
  rolloverLoading.value = true
  try {
    const res = await adminTriggerWeeklyPassRollover()
    const passTitle = res.pass?.title || `Pass #${res.pass?.id ?? ''}`
    if (res.created) {
      configOk.value = `Weekly Pass rolled over and created: "${passTitle}" (${res.pass?.start_at ?? ''} → ${res.pass?.end_at ?? ''}).`
    } else {
      configOk.value = `Weekly Pass already active for this week: "${passTitle}" (${res.pass?.start_at ?? ''} → ${res.pass?.end_at ?? ''}).`
    }
    toastSuccess(configOk.value)
  } catch (e) {
    configError.value = formatApiError(e, 'Weekly pass rollover failed')
    toastError(configError.value)
  } finally {
    rolloverLoading.value = false
  }
}

async function load() {
  loading.value = true
  error.value = ''
  try {
    achievements.value = await adminListAchievements()
  } catch (e) {
    error.value = formatApiError(e, 'Could not load achievements')
  } finally {
    loading.value = false
  }
}

function openCreate() {
  editingId.value = null
  form.value = {
    code: '',
    title: '',
    description: '',
    category: 'orders',
    rarity: 'common',
    xp_reward: 50,
    sort_order: 0,
    is_active: true,
  }
  formOpen.value = true
}

function openEdit(a: Achievement) {
  editingId.value = a.id
  form.value = {
    code: a.code,
    title: a.title,
    description: a.description || '',
    category: a.category,
    rarity: a.rarity,
    xp_reward: a.xp_reward,
    sort_order: a.sort_order,
    is_active: a.is_active,
  }
  formOpen.value = true
}

async function save() {
  error.value = ''
  ok.value = ''
  try {
    if (editingId.value) {
      await adminPatchAchievement(editingId.value, {
        title: form.value.title,
        description: form.value.description,
        category: form.value.category,
        rarity: form.value.rarity,
        xp_reward: form.value.xp_reward,
        sort_order: form.value.sort_order,
        is_active: form.value.is_active,
      })
      ok.value = 'Achievement updated'
    } else {
      await adminCreateAchievement({
        code: form.value.code.trim(),
        title: form.value.title.trim(),
        description: form.value.description,
        category: form.value.category,
        rarity: form.value.rarity,
        xp_reward: form.value.xp_reward,
        sort_order: form.value.sort_order,
      })
      ok.value = 'Achievement created'
    }
    formOpen.value = false
    await load()
  } catch (e) {
    error.value = formatApiError(e, 'Save failed')
  }
}

async function grant() {
  error.value = ''
  ok.value = ''
  try {
    await adminGrantAchievement({
      user_id: grantForm.value.user_id,
      achievement_code: grantForm.value.achievement_code,
    })
    grantOpen.value = false
    ok.value = 'Achievement granted'
  } catch (e) {
    error.value = formatApiError(e, 'Grant failed')
  }
}

onMounted(async () => {
  await Promise.all([loadConfig(), loadBoostRules(), load()])
})
</script>

<style scoped>
.gamif-section {
  border: 1px solid var(--bs-border-color, #e6e8ec);
  border-radius: 0.6rem;
  padding: 1rem;
  background: var(--bs-body-bg, #fff);
}
.gamif-tier-box {
  border: 1px solid var(--bs-border-color, #e6e8ec);
  border-radius: 0.5rem;
  padding: 0.85rem;
  background: var(--bs-tertiary-bg, #f8f9fa);
}
.gamif-tier-box--consolation {
  background: rgba(13, 110, 253, 0.03);
}
.gamif-weight-pill {
  font-size: 0.82rem;
  padding: 0.35rem 0.75rem;
  border-radius: 999px;
  border: 1px solid transparent;
}
.gamif-weight-pill--ok {
  background: #e8f5ee;
  border-color: #b7e0c2;
  color: #146c43;
}
.gamif-weight-pill--danger {
  background: #fbeaea;
  border-color: #f1aeb5;
  color: #b02a37;
}
.boost-pill-row {
  display: flex;
  flex-wrap: wrap;
  gap: 0.4rem;
}
.boost-pill {
  padding: 0.3rem 0.7rem;
  border-radius: 999px;
  border: 1px solid var(--bs-border-color, #d0d5dd);
  background: var(--bs-body-bg, #fff);
  color: var(--bs-body-color, #212529);
  font-size: 0.8rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.15s ease;
}
.boost-pill--on {
  background: #5c308f;
  border-color: #5c308f;
  color: #fff;
}
</style>
