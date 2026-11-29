<script setup>
import { ref, computed, nextTick, onBeforeUnmount } from 'vue'
import { api } from '../lib/api'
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
const steps = [
  'Uploading images',
  'Detecting faces',
  'Mapping facial landmarks',
  'Comparing face embeddings',
  'Calculating similarity',
]

const STEP_MS = 550

const canGo = computed(() => files.value[0] && files.value[1])
const gaugeColor = computed(() => result.value?.match ? 'var(--ok)' : 'var(--bad)')

function setFile(i, f) {
  if (!f || !f.type.startsWith('image/')) return toast('Please choose an image file')
  if (f.size > 10485760) return toast('Image must be under 10MB')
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

async function start() {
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

  const rqPromise = api('/demo/compare', { body: fd })

  let response = null
  let failed = null
  rqPromise
    .then(r => { response = r })
    .catch(e => { failed = e })

  for (let i = 0; i < steps.length; i++) {
    stepStates.value[i] = 'act'
    // Progress bar advances to the START of the current step
    barWidth.value = (i / steps.length) * 100

    const stepStart = Date.now()

    await sleep(STEP_MS)

    if (i === steps.length - 1) {
      if (!response && !failed) {
        stillWaiting.value = true
        barWidth.value = 95    
        while (!response && !failed) {
          await sleep(120)
        }
        stillWaiting.value = false
      }
    } else {
      if (response || failed) {
        for (let j = i; j < steps.length; j++) stepStates.value[j] = 'done'
        barWidth.value = 100
        break
      }
    }

    stepStates.value[i] = 'done'
    barWidth.value = ((i + 1) / steps.length) * 100
    void stepStart
  }

  while (!response && !failed) await sleep(120)

  scanning.value = [false, false]

  if (failed) {
    showFlow.value = false
    return toast('Request failed, try again')
  }

  barWidth.value = 100
  await sleep(180)
  showFlow.value = false

  result.value = response
  showResult.value = true
  gaugeOffset.value = 440

  await nextTick()
  requestAnimationFrame(() => requestAnimationFrame(() => {
    gaugeOffset.value = 440 * (1 - response.similarity / 100)
  }))

  const t0 = performance.now()
  const anim = t => {
    const p = Math.min(1, (t - t0) / 1400)
    displayedPct.value = (response.similarity * (1 - Math.pow(1 - p, 3))).toFixed(1) + '%'
    if (p < 1) requestAnimationFrame(anim)
  }
  requestAnimationFrame(anim)
}

function reset() {
  showResult.value = false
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
              <i v-for="(d, k) in dotPositions[i-1]" :key="k"
                 :style="{ left: d.left, top: d.top, '--d': d.delay }"></i>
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
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.waiting-hint {
  margin-top: 12px;
  font-size: .85rem;
  color: var(--mu);
  animation: waitPulse 1.4s ease-in-out infinite;
}
@keyframes waitPulse {
  0%, 100% { opacity: .5; }
  50%      { opacity: 1; }
}
</style>