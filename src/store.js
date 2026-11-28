import { reactive } from 'vue'

export const store = reactive({
  apiKey: 'YOUR_API_KEY',
  email: '',
  otpCode: null,
})

export function setApiKey(k) {
  store.apiKey = k
  try { localStorage.setItem('Mimgv_key', k) } catch (e) {}
}

try {
  const k = localStorage.getItem('Mimgv_key')
  if (k) store.apiKey = k
} catch (e) {}