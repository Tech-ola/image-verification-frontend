<script setup>
import { ref, computed, nextTick } from 'vue'
import { api } from '../lib/api'
import gsap from 'gsap'

const visible = ref(false)
const email = ref('')
const allTx = ref([])
const range = ref(30)
const filter = ref('all')
const page = ref(1)
const PS = 8

// Subscription information
const subscription = ref({
  plan: 'Free',
  quota: 200,
  payg_enabled: false,
})

// Filter requests by selected date range
const filteredTx = computed(() => {
  const cutoff = Date.now() - range.value * 864e5
  return allTx.value.filter(t => t.t >= cutoff)
})

// Current billing month
const monthlyTx = computed(() => {
  const now = new Date()
  const monthStart = new Date(
    now.getFullYear(),
    now.getMonth(),
    1
  ).getTime()
  return allTx.value.filter(t => t.t >= monthStart)
})

// Monthly credit consumption
const monthlyUsed = computed(() => monthlyTx.value.length)

// Remaining credits
const remainingCredits = computed(() => {
  return Math.max(
    0,
    subscription.value.quota - monthlyUsed.value
  )
})

// Monthly usage percentage
const usagePercentage = computed(() => {
  const quota = subscription.value.quota || 0
  if (!quota) return 0
  return Math.min(
    100,
    Math.round((monthlyUsed.value / quota) * 100)
  )
})

// Request statistics for selected date range
const stats = computed(() => {
  const d = filteredTx.value
  const n = d.length
  const m = d.filter(t => t.match).length
  return {
    total: n,
    rate: n ? Math.round((m / n) * 100) + '%' : '0%',
    avg: n
      ? (d.reduce((a, t) => a + t.sim, 0) / n).toFixed(1) + '%'
      : '0%',
  }
})

// Daily request chart
const chartBars = computed(() => {
  const days = range.value
  const b = Array(days).fill(0)
  const now = new Date().setHours(23, 59, 59, 999)
  filteredTx.value.forEach(t => {
    const i = days - 1 - Math.floor((now - t.t) / 864e5)
    if (i >= 0 && i < days) {
      b[i]++
    }
  })
  return b
})

const chartMax = computed(() => Math.max(...chartBars.value, 1))

const peak = computed(() => 'Peak: ' + chartMax.value + ' / day')

// Request pagination and filtering
const pageData = computed(() => {
  const d = filteredTx.value.filter(t =>
    filter.value === 'all' ||
    (filter.value === 'm') === t.match
  )
  const pc = Math.max(1, Math.ceil(d.length / PS))
  const p = Math.min(page.value, pc)
  return {
    rows: d.slice((p - 1) * PS, p * PS),
    total: d.length,
    pageCount: pc,
    page: p,
  }
})

// Open usage dashboard
async function open(e) {
  email.value = e

  const r = await api('/usage', {
    json: { email: e }
  })

  allTx.value = r.tx || []

  // Update subscription information if returned by backend
  if (r.subscription) {
    subscription.value = {
      ...subscription.value,
      ...r.subscription,
    }
  }

  visible.value = true
  document.body.style.overflow = 'hidden'
  page.value = 1

  await nextTick()

  gsap.from('.sheet .kp div, .sheet .ch', {
    y: 20,
    opacity: 0,
    stagger: 0.08,
    duration: 0.5,
  })
}

// Close dashboard
function closeSheet() {
  visible.value = false
  document.body.style.overflow = ''
  allTx.value = []
}

// Filters
function changeRange() {
  page.value = 1
}

function changeFilter() {
  page.value = 1
}

// Pagination
function prevPage() {
  if (pageData.value.page > 1) {
    page.value--
  }
}

function nextPage() {
  if (pageData.value.page < pageData.value.pageCount) {
    page.value++
  }
}

// Date formatting
const fmtDate = t => new Date(t).toLocaleString([], {
  month: 'short',
  day: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

defineExpose({ open })
</script>

<template>
  <div class="sheet" :class="{ on: visible }">
    <div class="w">

      <!-- Header -->
      <div class="sh sheet-header">
        <div class="sheet-header-info">
          <h2 style="margin:0;font-size:1.6rem">API Usage</h2>
          <p style="margin:0">{{ email }} · {{ subscription.plan }} plan</p>
        </div>

        <div class="sheet-header-controls">
          <select v-model.number="range" @change="changeRange">
            <option :value="30">Last 30 days</option>
            <option :value="14">Last 14 days</option>
            <option :value="7">Last 7 days</option>
          </select>

          <button class="btn gh sm" @click="closeSheet">Sign out</button>
        </div>
      </div>

      <!-- Statistics -->
      <div class="kp sheet-kp">
        <div>
          <span>Total requests</span>
          <b>{{ stats.total.toLocaleString() }}</b>
        </div>
        <div>
          <span>Match rate</span>
          <b>{{ stats.rate }}</b>
        </div>
        <div>
          <span>Monthly quota</span>
          <b>{{ subscription.quota.toLocaleString() }}</b>
        </div>
        <div>
          <span>Remaining credits</span>
          <b>{{ remainingCredits.toLocaleString() }}</b>
        </div>
      </div>

      <!-- Monthly Credit Usage -->
      <div class="ch">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px">
          <b>Monthly credit usage</b>
          <span style="font-size:.85rem;color:var(--mu)">
            {{ usagePercentage }}% used
          </span>
        </div>

        <div style="height:10px;background:var(--bd,var(--s2));border-radius:20px;overflow:hidden">
          <div
            :style="{
              width: usagePercentage + '%',
              height: '100%',
              background: 'var(--ac)',
              borderRadius: '20px',
              transition: 'width .3s ease'
            }"
          ></div>
        </div>

        <div style="display:flex;justify-content:space-between;margin-top:8px;font-size:.82rem;color:var(--mu)">
          <span>{{ monthlyUsed.toLocaleString() }} used</span>
          <span>{{ subscription.quota.toLocaleString() }} credits</span>
        </div>

        <p style="font-size:.85rem;color:var(--mu);margin:12px 0 0">
          Your monthly plan includes
          {{ subscription.quota.toLocaleString() }} verification credits.
          <span v-if="subscription.payg_enabled">
            Additional verifications are charged at the applicable
            pay-as-you-go rate after your credits are exhausted.
          </span>
          <span v-else>
            Additional verifications require an eligible plan or
            additional credits.
          </span>
        </p>
      </div>

      <!-- Daily Request Chart -->
      <div class="ch">
        <div style="display:flex;justify-content:space-between;font-size:.85rem;color:var(--mu);margin-bottom:8px">
          <span>Requests per day</span>
          <span>{{ peak }}</span>
        </div>

        <svg id="chart" viewBox="0 0 600 150" preserveAspectRatio="none">
          <rect
            v-for="(v, i) in chartBars"
            :key="range + '-' + i"
            :x="i * (600 / range) + (600 / range) * 0.15"
            :y="150 - Math.max(2, v / chartMax * 140)"
            :width="(600 / range) * 0.7"
            :height="Math.max(2, v / chartMax * 140)"
            rx="3"
            :style="{ animationDelay: i * 18 + 'ms' }"
          >
            <title>{{ v }} requests</title>
          </rect>
        </svg>
      </div>

      <!-- API Request History -->
      <div class="ch">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;gap:10px;flex-wrap:wrap">
          <b>API Requests</b>
          <select v-model="filter" @change="changeFilter">
            <option value="all">All results</option>
            <option value="m">Matches</option>
            <option value="n">No match</option>
          </select>
        </div>

        <div class="tw">
          <table>
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Date</th>
                <th>Result</th>
                <th>Similarity</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="t in pageData.rows" :key="t.id">
                <td><code>{{ t.id }}</code></td>
                <td>{{ fmtDate(t.t) }}</td>
                <td>
                  <span class="chip" :class="t.match ? 'ok' : 'bad'">
                    {{ t.match ? 'Match' : 'No match' }}
                  </span>
                </td>
                <td>{{ t.sim }}%</td>
              </tr>
              <tr v-if="!pageData.rows.length">
                <td colspan="4">No API requests found.</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Pagination -->
        <div class="pg">
          <span>
            Page {{ pageData.page }} of {{ pageData.pageCount }}
            · {{ pageData.total }} requests
          </span>
          <span>
            <button
              class="btn gh sm"
              :disabled="pageData.page <= 1"
              @click="prevPage"
            >
              ←
            </button>
            <button
              class="btn gh sm"
              :disabled="pageData.page >= pageData.pageCount"
              @click="nextPage"
            >
              →
            </button>
          </span>
        </div>
      </div>

    </div>
  </div>
</template>

<style scoped>
/* ==========================================================
   Base sheet
   ========================================================== */
.sheet {
  padding-left: env(safe-area-inset-left, 0);
  padding-right: env(safe-area-inset-right, 0);
}

.sheet .w {
  padding-inline: 16px;
}

/* ==========================================================
   Header
   ========================================================== */
.sheet-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  gap: 12px;
  flex-wrap: wrap;
  padding: 16px 0 12px;
}

.sheet-header-info {
  min-width: 0;
  flex: 1 1 220px;
}

.sheet-header-info h2 {
  font-size: 1.4rem !important;
  word-break: break-word;
}

.sheet-header-info p {
  font-size: .85rem;
  word-break: break-all;
}

.sheet-header-controls {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

/* ==========================================================
   KPI grid
   ========================================================== */
.sheet-kp {
  grid-template-columns: repeat(4, 1fr);
}

/* ==========================================================
   Cards
   ========================================================== */
.sheet .ch {
  padding: 14px;
}

.sheet #chart {
  height: auto;
  min-height: 120px;
}

/* ==========================================================
   Table
   ========================================================== */
.sheet .tw {
  -webkit-overflow-scrolling: touch;
}

.sheet table {
  min-width: 520px;
}

.sheet table th,
.sheet table td {
  font-size: .82rem;
  padding: 8px 10px;
}

.sheet table code {
  font-size: .72rem;
  word-break: break-all;
}

/* ==========================================================
   Pagination
   ========================================================== */
.sheet .pg {
  gap: 10px;
  font-size: .8rem;
}

/* ==========================================================
   Tablet
   ========================================================== */
@media (max-width: 780px) {
  .sheet-kp {
    grid-template-columns: repeat(2, 1fr);
    gap: 10px;
  }

  .sheet-kp > div {
    padding: 12px;
  }

  .sheet-kp b {
    font-size: 1.25rem;
  }
}

/* ==========================================================
   Phone
   ========================================================== */
@media (max-width: 560px) {
  .sheet .w {
    padding-inline: 12px;
  }

  .sheet-header {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .sheet-header-controls {
    width: 100%;
  }

  .sheet-header-controls select,
  .sheet-header-controls .btn {
    flex: 1 1 auto;
    min-width: 0;
  }

  .sheet-header-info h2 {
    font-size: 1.25rem !important;
  }

  .sheet .ch {
    padding: 12px;
  }

  .sheet #chart {
    min-height: 100px;
  }

  .sheet .pg {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .sheet .pg > span:last-child {
    display: flex;
    gap: 8px;
    justify-content: flex-end;
  }

  .sheet table {
    min-width: 460px;
  }

  .sheet table th,
  .sheet table td {
    font-size: .78rem;
    padding: 7px 8px;
  }
}

/* ==========================================================
   Small phone
   ========================================================== */
@media (max-width: 400px) {
  .sheet-kp {
    grid-template-columns: 1fr;
  }

  .sheet-header-info p {
    font-size: .78rem;
  }
}
</style>