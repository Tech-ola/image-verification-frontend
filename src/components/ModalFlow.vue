<script setup>
import { ref, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { api } from '../lib/api'
import { setApiKey } from '../store'
import { toast } from '../lib/toast'
import { copy } from '../lib/clipboard'
import gsap from 'gsap'

const emit = defineEmits(['usage'])

const visible = ref(false)
const mode = ref('free')          // 'free' | 'paid' | 'otp'
const step = ref('email')          // 'email' | 'redirect' | 'key' | 'otp'
const email = ref('')
const errors = ref({ e1: '', e3: '' })
const busyEmail = ref(false)
const emailBtnText = ref('Continue')
const busyOtp = ref(false)
const otpBtnText = ref('Verify')
const generatedKey = ref('')
const keyMessage = ref('')
const otpDigits = ref(['', '', '', '', '', ''])
const otpEmail = ref('')

const title = computed(() => ({
  free: 'Get your free API key',
  paid: 'Start pay as you go',
  otp: 'Verify your email',
}[mode.value]))
const subtitle = computed(() => ({
  free: 'Enter your email and we’ll generate a key instantly. 20 verifications per day.',
  paid: 'Enter your email. You’ll be redirected to Paystack to complete the ₦32,000/month subscription.',
  otp: 'Enter the email you used for your paid account. We’ll send a 6-digit code.',
}[mode.value]))

function open(m) {
  mode.value = m
  visible.value = true
  errors.value = { e1: '', e3: '' }
  step.value = 'email'
  email.value = ''
  nextTick(() => {
    document.getElementById('em')?.focus()
    gsap.from('.bx', { y: 30, opacity: 0, scale: 0.96, duration: 0.4, ease: 'back.out(1.5)' })
  })
}
function close() { visible.value = false }
function show(s) {
  step.value = s
  nextTick(() => gsap.from('#s-' + s, { y: 14, opacity: 0, duration: 0.35 }))
}

const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

async function submitEmail() {
  email.value = email.value.trim().toLowerCase()
  if (!okEmail(email.value)) {
    errors.value.e1 = 'Please enter a valid email address.'
    return
  }
  errors.value.e1 = ''
  busyEmail.value = true
  emailBtnText.value = 'Please wait…'

  try {
    if (mode.value === 'paid') {
      // 1. Ask the backend for a Paystack checkout URL
      emailBtnText.value = 'Redirecting to Paystack…'
      const r = await api('/keys/paid', {
        json: { email: email.value, plan: 'paid', currency: 'NGN' },
      })
      // 2. Save email so the callback page can show it
      try { localStorage.setItem('Mimgv_pending_email', email.value) } catch (e) {}
      // 3. Redirect the whole window
      window.location.href = r.authorization_url
      return
    }

    if (mode.value === 'otp') {
      await sendOtp()
      return
    }

    // free flow — unchanged
    const r = await api('/keys/free', {
      json: { email: email.value, plan: 'free' },
    })
    setApiKey(r.key)
    generatedKey.value = r.key
    keyMessage.value = 'Free plan: 20 verifications per day. Keep your key secret.'
    show('key')
  } catch (e) {
    errors.value.e1 = 'Something went wrong. Try again.'
  } finally {
    busyEmail.value = false
    emailBtnText.value = 'Continue'
  }
}

async function sendOtp() {
  const r = await api('/otp/send', { json: { email: email.value } })
  otpEmail.value = email.value
  otpDigits.value = ['', '', '', '', '', '']
  show('otp')
  nextTick(() => document.querySelector('#otp input')?.focus())
}

function onOtpInput(i, e) {
  e.target.value = e.target.value.replace(/\D/g, '')
  otpDigits.value[i] = e.target.value
  if (e.target.value && i < 5) nextTick(() => document.querySelectorAll('#otp input')[i+1]?.focus())
}
function onOtpKey(i, e) {
  if (e.key === 'Backspace' && !otpDigits.value[i] && i > 0)
    nextTick(() => document.querySelectorAll('#otp input')[i-1]?.focus())
}
function onOtpPaste(e) {
  const d = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(0, 6)
  if (!d) return
  e.preventDefault()
  d.split('').forEach((c, k) => otpDigits.value[k] = c)
  nextTick(() => document.querySelectorAll('#otp input')[Math.min(d.length, 5)]?.focus())
}

async function submitOtp() {
  const code = otpDigits.value.join('')
  if (code.length < 6) { errors.value.e3 = 'Enter all 6 digits.'; return }
  busyOtp.value = true; otpBtnText.value = 'Verifying…'
  try {
    await api('/otp/verify', { json: { email: otpEmail.value, code } })
    close()
    emit('usage', otpEmail.value)
  } catch (e) {
    errors.value.e3 = 'That code is incorrect. Try again.'
  } finally { busyOtp.value = false; otpBtnText.value = 'Verify' }
}

async function resendOtp(e) {
  e.preventDefault()
  try { await sendOtp() } catch (x) {}
}

function onKeydown(e) {
  if (!visible.value) return
  if (e.key === 'Escape') close()
  if (e.key === 'Enter') {
    if (step.value === 'email') submitEmail()
    else if (step.value === 'otp') submitOtp()
  }
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

defineExpose({ open })
</script>

<template>
  <div class="md" :class="{ on: visible }" @click.self="close">
    <div class="bx">
      <button class="x" aria-label="Close" @click="close">×</button>

      <!-- Email step -->
      <div class="stepv" :class="{ on: step === 'email' }">
        <h3>{{ title }}</h3>
        <p>{{ subtitle }}</p>
        <input class="t" id="em" type="email" v-model="email"
               placeholder="you@company.com" autocomplete="email">
        <p class="er">{{ errors.e1 }}</p>
        <button class="btn full" :disabled="busyEmail" @click="submitEmail">{{ emailBtnText }}</button>
      </div>

      <!-- Key step (free only — paid key shown on callback page) -->
      <div class="stepv" :class="{ on: step === 'key' }">
        <h3>You’re all set 🎉</h3>
        <p>{{ keyMessage }}</p>
        <div class="kb on" style="margin-bottom:14px">
          <span style="flex:1">{{ generatedKey }}</span>
        </div>
        <button class="btn full" @click="copy(generatedKey)">Copy key</button>
      </div>

      <!-- OTP step -->
      <div class="stepv" :class="{ on: step === 'otp' }">
        <h3>Enter your code</h3>
        <p>We sent a 6-digit code to {{ otpEmail }}.</p>
        <div class="otp" id="otp">
          <input v-for="(_, i) in 6" :key="i"
                 inputmode="numeric" maxlength="1"
                 :aria-label="'Digit ' + (i + 1)"
                 :value="otpDigits[i]"
                 @input="onOtpInput(i, $event)"
                 @keydown="onOtpKey(i, $event)"
                 @paste="onOtpPaste">
        </div>
        <p class="er" style="text-align:center">{{ errors.e3 }}</p>
        <button class="btn full" :disabled="busyOtp" @click="submitOtp">{{ otpBtnText }}</button>
        <p style="text-align:center;font-size:.82rem;margin:12px 0 0">
          <a href="#" style="color:var(--ac)" @click="resendOtp">Resend code</a>
        </p>
      </div>
    </div>
  </div>
</template>