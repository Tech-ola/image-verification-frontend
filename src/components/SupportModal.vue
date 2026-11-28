<script setup>
import { ref, nextTick, onMounted, onUnmounted } from 'vue'
import { api } from '../lib/api'
import gsap from 'gsap'

const visible = ref(false)
const name = ref('')
const email = ref('')
const subject = ref('')
const message = ref('')
const error = ref('')
const success = ref(null) // { ticket_id }
const busy = ref(false)

function open() {
  visible.value = true
  success.value = null
  error.value = ''
  nextTick(() => {
    document.getElementById('sup-name')?.focus()
    gsap.from('.bx', {
      y: 30,
      opacity: 0,
      scale: 0.96,
      duration: 0.4,
      ease: 'back.out(1.5)',
    })
  })
}

function close() {
  visible.value = false
  name.value = ''
  email.value = ''
  subject.value = ''
  message.value = ''
  error.value = ''
  success.value = null
  busy.value = false
}

const okEmail = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)

async function submit() {
  error.value = ''

  if (name.value.trim().length < 2)
    return (error.value = 'Please enter your name.')
  if (!okEmail(email.value.trim()))
    return (error.value = 'Please enter a valid email address.')
  if (subject.value.trim().length < 3)
    return (error.value = 'Please enter a subject.')
  if (message.value.trim().length < 10)
    return (error.value = 'Message must be at least 10 characters.')

  busy.value = true
  try {
    const r = await api('/support', {
      json: {
        name: name.value.trim(),
        email: email.value.trim().toLowerCase(),
        subject: subject.value.trim(),
        message: message.value.trim(),
      },
    })
    success.value = r
    await nextTick()
    gsap.from('.support-success', { y: 10, opacity: 0, duration: 0.3 })
  } catch (e) {
    error.value = 'Could not send your request. Please try again.'
  } finally {
    busy.value = false
  }
}

function onKeydown(e) {
  if (!visible.value) return
  if (e.key === 'Escape') close()
  if (e.key === 'Enter' && e.target?.tagName === 'INPUT') submit()
}
onMounted(() => document.addEventListener('keydown', onKeydown))
onUnmounted(() => document.removeEventListener('keydown', onKeydown))

defineExpose({ open })
</script>

<template>
  <div class="md" :class="{ on: visible }" @click.self="close">
    <div class="bx">
      <button class="x" aria-label="Close" @click="close">×</button>

      <!-- Success state -->
      <div v-if="success" class="support-success">
        <h3>Message sent 🎉</h3>
        <p>
          Thanks {{ name }} — we've received your request and will reply to
          <b>{{ email }}</b> within 24 hours.
        </p>
        <div class="sum" style="margin:14px 0 18px">
          <b>Ticket ID:</b> {{ success.ticket_id }}
        </div>
        <button class="btn full" @click="close">Close</button>
      </div>

      <!-- Form state -->
      <div v-else>
        <h3>Contact support</h3>
        <p>Tell us what's happening and we'll get back to you by email.</p>

        <input
          id="sup-name"
          class="t"
          v-model="name"
          placeholder="Your name"
          autocomplete="name"
        />
        <input
          class="t"
          type="email"
          v-model="email"
          placeholder="you@company.com"
          autocomplete="email"
        />
        <input
          class="t"
          v-model="subject"
          placeholder="Subject (e.g. API key not working)"
          maxlength="200"
        />
        <textarea
          class="t"
          v-model="message"
          placeholder="Describe your issue or question…"
          rows="5"
          maxlength="5000"
          style="resize:vertical;font-family:inherit"
        ></textarea>

        <p class="er">{{ error }}</p>

        <button class="btn full" :disabled="busy" @click="submit">
          {{ busy ? 'Sending…' : 'Send message' }}
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.bx textarea.t {
  width: 100%;
  padding: 13px 14px;
  border-radius: 12px;
  border: 1px solid var(--ln);
  background: var(--s2);
  color: var(--tx);
  font: inherit;
  margin: 6px 0;
  min-height: 120px;
}
.bx textarea.t:focus {
  outline: 2px solid var(--ac);
}
</style>