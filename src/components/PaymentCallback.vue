<script setup>
import { ref, onMounted } from 'vue'
import { verifyPayment } from '../lib/api'
import { setApiKey } from '../store'
import { copy } from '../lib/clipboard'
import { toast } from '../lib/toast'

const state = ref('loading')      // 'loading' | 'success' | 'error'
const apiKey = ref('')
const errorMsg = ref('')
const email = ref('')

onMounted(async () => {
  const params = new URLSearchParams(window.location.search)
  const reference = params.get('reference') || params.get('trxref')
  email.value = localStorage.getItem('Mimgv_pending_email') || ''

  if (!reference) {
    state.value = 'error'
    errorMsg.value = 'No payment reference found in the URL.'
    return
  }

  try {
    const r = await verifyPayment(reference)
    apiKey.value = r.key
    setApiKey(r.key)
    try { localStorage.removeItem('Mimgv_pending_email') } catch (e) {}
    state.value = 'success'
    toast('Payment confirmed — API key ready')
  } catch (e) {
    state.value = 'error'
    errorMsg.value = e.message || 'We could not verify your payment.'
  }
})

function goHome() { window.location.href = '/' }
</script>

<template>
  <div class="w" style="min-height:100vh;display:flex;align-items:center;justify-content:center;padding:40px 20px">
    <div class="card" style="max-width:560px;width:100%;text-align:center">
      <!-- LOADING -->
      <template v-if="state === 'loading'">
        <div class="gg" style="margin:0 auto 18px">
          <svg width="80" height="80" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="32" stroke="var(--s2)" stroke-width="6" fill="none" />
            <circle cx="40" cy="40" r="32" stroke="var(--ac)" stroke-width="6" fill="none"
                    stroke-linecap="round" stroke-dasharray="180" stroke-dashoffset="140">
              <animateTransform attributeName="transform" type="rotate"
                                from="0 40 40" to="360 40 40" dur="1s" repeatCount="indefinite" />
            </circle>
          </svg>
        </div>
        <h2>Verifying your payment…</h2>
        <p>Hold tight, this only takes a moment.</p>
      </template>

      <!-- SUCCESS -->
      <template v-else-if="state === 'success'">
        <div style="font-size:3rem;line-height:1;margin-bottom:8px">🎉</div>
        <h2>Payment successful</h2>
        <p v-if="email">Thanks, <b>{{ email }}</b>. Your subscription is active.</p>
        <p v-else>Your subscription is active.</p>

        <div style="text-align:left;margin:20px 0 8px">
          <label style="font-size:.85rem;color:var(--mu)">Your API key</label>
          <div class="kb on" style="margin-top:6px">
            <span style="flex:1">{{ apiKey }}</span>
            <button class="btn gh sm" @click="copy(apiKey)">Copy</button>
          </div>
        </div>

        <div class="sum" style="margin-top:16px;text-align:left">
          <b>Plan:</b> ₦32,000 / month · 1,000 verifications included<br>
          <b>Overage:</b> ₦32 per extra verification<br>
          <b>Billing:</b> Recurring · cancel anytime
        </div>

        <div style="display:flex;gap:10px;margin-top:20px;flex-wrap:wrap;justify-content:center">
          <button class="btn" @click="goHome">Back to home</button>
        </div>
        <p style="margin-top:14px;font-size:.82rem">
          A confirmation email with your key has been sent.
        </p>
      </template>

      <!-- ERROR -->
      <template v-else>
        <div style="font-size:3rem;line-height:1;margin-bottom:8px">⚠️</div>
        <h2>We couldn’t verify your payment</h2>
        <p>{{ errorMsg }}</p>
        <div style="display:flex;gap:10px;margin-top:20px;justify-content:center;flex-wrap:wrap">
          <button class="btn" @click="goHome">Back to home</button>
        </div>
        <p style="margin-top:14px;font-size:.82rem">
          If you were charged, contact support with your Paystack reference.
        </p>
      </template>
    </div>
  </div>
</template>