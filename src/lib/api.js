import { store } from '../store'

const CONFIG = {
  MOCK: false,
  BASE_URL: import.meta.env.VITE_API_URL ?? 'https://api.mimgv.com/v1',
}

const PRICE = 0.02
const sleep = ms => new Promise(r => setTimeout(r, ms))
const hex = n =>
  [...crypto.getRandomValues(new Uint8Array(n))]
    .map(b => b.toString(16).padStart(2, '0'))
    .join('')
const hash = s => {
  let h = 7
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return h
}
const rnd = s => () => {
  s |= 0
  s = (s + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

export async function api(path, { body, json } = {}) {
  if (CONFIG.MOCK) return mock(path, body, json)

  const headers = { Authorization: 'Bearer ' + store.apiKey }
  let payloadBody

  if (json) {
    headers['Content-Type'] = 'application/json'
    payloadBody = JSON.stringify(json)
  } else {
    payloadBody = body
  }

  const res = await fetch(CONFIG.BASE_URL + path, {
    method: 'POST',
    headers,
    body: payloadBody,
  })

  let payload = null
  const text = await res.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text // non-JSON body
    }
  }

  if (!res.ok) {
    const detail =
      (payload && typeof payload === 'object' && (payload.detail || payload.message)) ||
      (typeof payload === 'string' && payload) ||
      `HTTP ${res.status}`
    const err = new Error(detail)
    err.status = res.status
    err.detail = detail
    err.payload = payload
    throw err
  }

  return payload
}


export async function verifyPayment(reference) {
  if (CONFIG.MOCK) {
    await sleep(800)
    return {
      key: 'vk_live_' + Math.random().toString(16).slice(2, 18),
      plan: 'paid',
    }
  }

  const res = await fetch(
    `${CONFIG.BASE_URL}/keys/verify/${encodeURIComponent(reference)}`,
  )

  let payload = null
  const text = await res.text()
  if (text) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = text
    }
  }

  if (!res.ok) {
    const detail =
      (payload && typeof payload === 'object' && (payload.detail || payload.message)) ||
      (typeof payload === 'string' && payload) ||
      `HTTP ${res.status}`
    const err = new Error(detail)
    err.status = res.status
    err.detail = detail
    err.payload = payload
    throw err
  }

  return payload
}


async function mock(path, body, j) {
  await sleep(550)

  if (path === '/keys') {
    return {
      key: (j.plan === 'paid' ? 'vk_live_' : 'vk_free_') + hex(16),
      plan: j.plan,
    }
  }

  if (path === '/otp/send') {
    store.otpCode = String(100000 + Math.floor(Math.random() * 900000))
    return { sent: true, demo_code: store.otpCode }
  }

  if (path === '/otp/verify') {
    if (j.code !== store.otpCode) {
      const err = new Error('Invalid or expired code')
      err.status = 400
      err.detail = err.message
      throw err
    }
    return { token: hex(12) }
  }

  if (path === '/usage') {
    const r = rnd(hash(j.email))
    const tx = []
    const now = Date.now()
    const n = 70 + Math.floor(r() * 120)
    for (let i = 0; i < n; i++) {
      const s = +(r() < 0.55 ? 80 + r() * 19.5 : 15 + r() * 62).toFixed(1)
      tx.push({
        id: 'req_' + Math.floor(r() * 1e9).toString(36),
        t: now - r() * 30 * 864e5,
        sim: s,
        match: s >= 80,
        cost: PRICE,
      })
    }
    return { tx: tx.sort((a, b) => b.t - a.t) }
  }

  const a = body.get('image_a')
  const b = body.get('image_b')
  const th = +body.get('threshold')
  let s
  if (a.name === b.name && a.size === b.size) {
    s = 97 + Math.random() * 2.5
  } else {
    s = 18 + (hash(a.name + a.size + b.name + b.size) % 780) / 10 + Math.random() * 3
  }
  s = Math.min(99.8, +s.toFixed(1))
  return { match: s >= th, similarity: s, threshold: th }
}