<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { api } from '../lib/api'
import { setApiKey } from '../store'
import { toast } from '../lib/toast'

const files = ref([null, null])
const previewUrls = ref(['', ''])
const fileInputs = ref([])
const over = ref([false, false])
const scanning = ref([false, false])
const dotPositions = ref([[], []])
const threshold = ref(80)
const showFlow = ref(false)
const showResult = ref(false)
const result = ref(null)
const stepStates = ref(['', '', '', '', ''])
const barWidth = ref(0)
const gaugeOffset = ref(440)
const displayedPct = ref('0%')
const stillWaiting = ref(false)
const userKey = ref('')
const userKeyError = ref('')

const steps = [
  'Uploading images',
  'Detecting faces',
  'Mapping facial landmarks',
  'Comparing face embeddings',
  'Calculating similarity',
]

const STEP_MS = 550

const canGo = computed(() => files.value[0] && files.value[1])
const resultKind = computed(() => result.value?.kind || 'ok')
const gaugeColor = computed(() => {
  if (resultKind.value !== 'ok') return 'var(--bad)'
  return result.value?.match ? 'var(--ok)' : 'var(--bad)'
})

function setFile(i, f) {
  if (!f || !f.type.startsWith('image/')) {
    toast('Please choose an image file')
    return
  }
  if (f.size > 10485760) {
    toast('Image must be under 10MB')
    return
  }
  if (previewUrls.value[i]) URL.revokeObjectURL(previewUrls.value[i])
  files.value[i] = f
  previewUrls.value[i] = URL.createObjectURL(f)
}

function clearFile(i) {
  if (previewUrls.value[i]) URL.revokeObjectURL(previewUrls.value[i])
  files.value[i] = null
  previewUrls.value[i] = ''
  if (fileInputs.value[i]) fileInputs.value[i].value = ''
}

function onDrop(i, e) {
  over.value[i] = false
  setFile(i, e.dataTransfer.files[0])
}

function genDots() {
  return Array.from({ length: 14 }, () => ({
    left: 30 + Math.random() * 40 + '%',
    top: 22 + Math.random() * 50 + '%',
    delay: (Math.random() * 0.8).toFixed(2) + 's',
  }))
}

const sleep = ms => new Promise(r => setTimeout(r, ms))

async function animateUntil(rqPromise) {
  let response = null
  let failure = null
  rqPromise
    .then(r => { response = r })
    .catch(e => { failure = e })

  for (let i = 0; i < steps.length; i++) {
    stepStates.value[i] = 'act'
    barWidth.value = (i / steps.length) * 100
    await sleep(STEP_MS)

    if (i === steps.length - 1) {
      if (!response && !failure) {
        stillWaiting.value = true
        barWidth.value = 95
        while (!response && !failure) await sleep(120)
        stillWaiting.value = false
      }
    } else if (response || failure) {
      for (let j = i; j < steps.length; j++) stepStates.value[j] = 'done'
      barWidth.value = 100
      break
    }

    stepStates.value[i] = 'done'
    barWidth.value = ((i + 1) / steps.length) * 100
  }

  while (!response && !failure) await sleep(120)

  scanning.value = [false, false]
  barWidth.value = 100
  await sleep(180)
  showFlow.value = false

  return { response, failure }
}

async function start() {
  userKeyError.value = ''
  stepStates.value = steps.map(() => '')
  barWidth.value = 0
  showResult.value = false
  result.value = null
  stillWaiting.value = false
  scanning.value = [true, true]
  dotPositions.value = [genDots(), genDots()]

  await sleep(300)
  showFlow.value = true

  const fd = new FormData()
  fd.append('image_a', files.value[0])
  fd.append('image_b', files.value[1])
  fd.append('threshold', threshold.value)

  const { response, failure } = await animateUntil(api('/demo/compare', { body: fd }))

  if (failure) {
    handleFailure(failure)
    return
  }

  renderSuccess(response)
}

function handleFailure(failure) {
  const status = failure.status
  const detail = String(failure.detail || failure.message || '')

  if (status === 429) {
    result.value = {
      kind: 'rate_limited',
      message:
        detail ||
        'The public demo has hit its rate limit. Paste your API key below to keep comparing.',
    }
    showResult.value = true
    return
  }

  const isNoFace = /no face|face.*detect/i.test(detail) || status === 422
  if (isNoFace) {
    result.value = {
      kind: 'no_face',
      message: detail || 'No face detected in the image.',
    }
    showResult.value = true
    return
  }

  toast(detail || 'Request failed, please try again')
}

function renderSuccess(response) {
  result.value = {
    kind: 'ok',
    match: response.match,
    similarity: response.similarity,
    threshold: response.threshold,
    request_id: response.request_id,
  }
  showResult.value = true
  gaugeOffset.value = 440

  nextTick()
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      gaugeOffset.value = 440 * (1 - response.similarity / 100)
    })
  )

  const t0 = performance.now()
  const anim = t => {
    const p = Math.min(1, (t - t0) / 1400)
    displayedPct.value =
      (response.similarity * (1 - Math.pow(1 - p, 3))).toFixed(1) + '%'
    if (p < 1) requestAnimationFrame(anim)
  }
  requestAnimationFrame(anim)
}

async function runWithUserKey() {
  userKeyError.value = ''
  const key = userKey.value.trim()

  if (!key) {
    userKeyError.value = 'Please paste your API key.'
    return
  }
  if (key.length < 10) {
    userKeyError.value = 'That key looks too short.'
    return
  }

  setApiKey(key)

  showResult.value = false
  result.value = null
  stepStates.value = steps.map(() => '')
  barWidth.value = 0
  stillWaiting.value = false
  scanning.value = [true, true]
  dotPositions.value = [genDots(), genDots()]

  await sleep(200)
  showFlow.value = true

  const fd = new FormData()
  fd.append('image_a', files.value[0])
  fd.append('image_b', files.value[1])
  fd.append('threshold', threshold.value)

  const { response, failure } = await animateUntil(api('/compare', { body: fd }))

  if (failure) {
    const status = failure.status
    const detail = String(failure.detail || failure.message || '')

    if (status === 401) {
      userKeyError.value = 'That key was rejected. Check it and try again.'
      result.value = {
        kind: 'rate_limited',
        message: 'Your API key was rejected (401). Paste a valid key to continue.',
      }
      showResult.value = true
      return
    }

    if (status === 429) {
      userKeyError.value = 'Your key has hit its own rate limit. Try again later.'
      result.value = {
        kind: 'rate_limited',
        message:
          'Your API key has hit its own rate limit. Wait a moment and retry.',
      }
      showResult.value = true
      return
    }

    const isNoFace = /no face|face.*detect/i.test(detail) || status === 422
    if (isNoFace) {
      result.value = {
        kind: 'no_face',
        message: detail || 'No face detected in the image.',
      }
      showResult.value = true
      return
    }

    toast(detail || 'Request failed, please try again')
    return
  }

  renderSuccess(response)
}

function reset() {
  showResult.value = false
  result.value = null
  userKeyError.value = ''
  clearFile(0)
  clearFile(1)
}

onBeforeUnmount(() => {
  previewUrls.value.forEach(u => u && URL.revokeObjectURL(u))
})
</script>

<template>
  <section id="try">
    <div class="w">
      <h2>Try it out</h2>
      <p>Drop two photos, set how strict the match should be, and let the model decide.</p>

      <div class="card">
        <div class="pair">
          <label
            v-for="i in 2" :key="i"
            class="drop"
            :class="{ has: !!files[i-1], over: over[i-1], scanning: scanning[i-1] }"
            @dragover.prevent="over[i-1] = true"
            @dragleave.prevent="over[i-1] = false"
            @drop.prevent="onDrop(i-1, $event)"
          >
            <span class="tag">Image {{ i === 1 ? 'A' : 'B' }}</span>
            <button
              v-if="files[i-1]" class="rm" type="button" aria-label="Remove"
              @click.prevent.stop="clearFile(i-1)"
            >×</button>
            <input
              type="file" accept="image/*"
              :ref="el => { if (el) fileInputs[i-1] = el }"
              @change="setFile(i-1, $event.target.files[0])"
            >
            <img v-if="previewUrls[i-1]" :src="previewUrls[i-1]" alt="">
            <div v-if="scanning[i-1]" class="sl"></div>
            <div v-if="scanning[i-1]" class="dots">
              <i
                v-for="(d, k) in dotPositions[i-1]" :key="k"
                :style="{ left: d.left, top: d.top, '--d': d.delay }"
              ></i>
            </div>
            <div v-if="!files[i-1]" class="hint">
              <svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round">
                <path d="M12 16V4m0 0L7 9m5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>
              </svg>
              <b>Drop image</b>or tap to browse
            </div>
          </label>
        </div>

        <div class="ctrl">
          <div class="sld">
            <label>Minimum similarity for a match <b>{{ threshold }}%</b></label>
            <input type="range" min="50" max="99" v-model.number="threshold">
            <div class="pr">
              <button @click="threshold = 65">Lenient 65</button>
              <button @click="threshold = 80">Balanced 80</button>
              <button @click="threshold = 92">Strict 92</button>
            </div>
          </div>
          <button class="btn" :disabled="!canGo" @click="start">Try it out</button>
        </div>

        <div class="ov" :class="{ on: showFlow }">
          <h3>Analyzing faces…</h3>
          <ul class="stp">
            <li v-for="(s, i) in steps" :key="i" :class="stepStates[i]">
              <em>{{ stepStates[i] === 'done' ? '✓' : '' }}</em>{{ s }}
            </li>
          </ul>
          <div class="bar"><div :style="{ width: barWidth + '%' }"></div></div>
          <p v-if="stillWaiting" class="waiting-hint">Finishing up…</p>
        </div>

        <div class="ov" :class="{ on: showResult }">
          <template v-if="resultKind === 'no_face'">
            <div class="nf-icon" aria-hidden="true">
              <svg viewBox="0 0 64 64" fill="none" stroke="currentColor"
                   stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="32" cy="32" r="26" />
                <path d="M22 26h.01M42 26h.01" />
                <path d="M24 42c3-3 13-3 16 0" />
                <path d="M8 8l48 48" stroke="var(--bad)" />
              </svg>
            </div>
            <div class="vd bad">No face detected</div>
            <p class="nf-msg">{{ result?.message }}</p>
            <p class="nf-hint">
              Make sure each photo shows a clearly visible face. Good lighting,
              no heavy filters, and a front-facing angle work best.
            </p>
            <button class="btn gh" @click="reset">Try another pair</button>
          </template>

          <template v-else-if="resultKind === 'rate_limited'">
            <div class="rl-icon" aria-hidden="true">🔒</div>
            <div class="vd bad" style="font-size:1.25rem">Demo rate limit reached</div>
            <p class="nf-msg">{{ result?.message }}</p>
            <p class="nf-hint">
              Paste your API key below and we’ll run this same comparison on
              your own account. Your key is stored only in this browser.
            </p>

            <div class="key-form">
              <input
                v-model="userKey"
                class="key-input"
                type="password"
                placeholder="vk_free_… or vk_live_…"
                autocomplete="off"
                spellcheck="false"
                @keydown.enter="runWithUserKey"
              >
              <button class="btn" @click="runWithUserKey">Compare with my key</button>
            </div>

            <p v-if="userKeyError" class="key-error">{{ userKeyError }}</p>

            <p class="key-meta">
              Don’t have a key?
              <a href="#pricing" style="color:var(--ac);font-weight:600">Get one free</a>
              — takes 10 seconds.
            </p>

            <button class="btn gh" style="margin-top:14px" @click="reset">
              Start over
            </button>
          </template>

          <template v-else>
            <div class="th">
              <img :src="previewUrls[0]" alt="">
              <img :src="previewUrls[1]" alt="">
            </div>
            <div class="gg">
              <svg width="170" height="170" viewBox="0 0 170 170">
                <circle class="tr" cx="85" cy="85" r="70"/>
                <circle class="fg" cx="85" cy="85" r="70"
                        :style="{ strokeDashoffset: gaugeOffset, stroke: gaugeColor }"/>
              </svg>
              <div>{{ displayedPct }}</div>
            </div>
            <div class="vd" :class="result?.match ? 'ok' : 'bad'">
              {{ result?.match ? '✓ It’s a match' : '✕ Different people' }}
            </div>
            <p>{{ result?.match ? 'Above' : 'Below' }} your {{ result?.threshold }}% threshold.</p>
            <button class="btn gh" @click="reset">Compare again</button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.waiting-hint {
  margin-top: 12px;
  font-size: 0.85rem;
  color: var(--mu);
  animation: waitPulse 1.4s ease-in-out infinite;
}
@keyframes waitPulse {
  0%, 100% { opacity: 0.5; }
  50%      { opacity: 1; }
}

.nf-icon {
  width: 96px;
  height: 96px;
  color: var(--mu);
  margin: 8px 0 4px;
}
.nf-icon svg { width: 100%; height: 100%; }

.nf-msg {
  font-size: 1rem;
  color: var(--tx);
  margin: 6px 0 8px;
  font-weight: 500;
}

.nf-hint {
  max-width: 400px;
  margin: 0 auto 16px;
  font-size: 0.85rem;
  color: var(--mu);
  line-height: 1.5;
}

.rl-icon {
  font-size: 2.5rem;
  line-height: 1;
  margin-bottom: 6px;
}

.key-form {
  display: flex;
  gap: 10px;
  max-width: 480px;
  margin: 4px auto 6px;
  width: 100%;
  flex-wrap: wrap;
  justify-content: center;
}

.key-input {
  flex: 1 1 220px;
  min-width: 0;
  padding: 12px 14px;
  border-radius: 12px;
  border: 1px solid var(--ln);
  background: var(--s2);
  color: var(--tx);
  font: inherit;
  font-family: 'JetBrains Mono', monospace;
  font-size: 0.85rem;
}
.key-input:focus { outline: 2px solid var(--ac); }

.key-error {
  color: var(--bad);
  font-size: 0.82rem;
  margin: 6px 0 0;
}

.key-meta {
  font-size: 0.82rem;
  color: var(--mu);
  margin: 10px 0 0;
}

@media (max-width: 480px) {
  .key-form { flex-direction: column; }
  .key-input { flex: 1 1 auto; width: 100%; }
}
</style>