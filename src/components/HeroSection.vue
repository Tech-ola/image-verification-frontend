<script setup>
import { onMounted, ref } from 'vue'
import gsap from 'gsap'

const counters = ref([])
const stats = [
  { n: '2', label: 'images per verification' },
  { n: 'REST', label: 'API integration' },
  { n: '24/7', label: 'API availability target' },
];

onMounted(() => {
  gsap.from('[data-a]', {
    y: 26,
    opacity: 0,
    duration: 0.8,
    stagger: 0.12,
    ease: 'power3.out',
  })

  counters.value.forEach((el, i) => {
    if (!el || !stats[i]) return

    const target = stats[i].n

    // Numeric values get the counting animation
    if (typeof target === 'number' && Number.isFinite(target)) {
      const obj = { v: 0 }

      gsap.to(obj, {
        v: target,
        duration: 2,
        delay: 0.8,
        onUpdate: () => {
          el.textContent = Math.round(obj.v).toString()
        },
      })
    } else {
      // Text values are displayed directly
      el.textContent = String(target)
    }
  })
})
</script>

<template>
  <header class="hero w" id="home">     
    <span class="pill" data-a>● 99.6% accuracy on benchmark face datasets</span>

    <h1 data-a>Reliable face verification.<br><span class="gr">Built for real-world identity checks.</span></h1>

    <p data-a>Compare two facial images, receive a similarity score, and make informed identity verification decisions. Built for KYC, customer onboarding, fraud prevention, and identity verification workflows. Start free and scale as your needs grow.</p>

    <div class="cta" data-a>
      <a class="btn" href="#try">Try it out →</a>
      <a class="btn gh" href="#pricing">See pricing</a>
    </div>
    <div class="fc" data-a>
      <div class="fa">
        <svg viewBox="0 0 100 100" fill="none" stroke="var(--ac)" stroke-width="2.5">
          <circle cx="50" cy="40" r="20"/><path d="M14 92c4-24 20-32 36-32s32 8 36 32"/>
        </svg>
      </div>
      <div class="lnk"></div>
      <div class="fa">
        <svg viewBox="0 0 100 100" fill="none" stroke="var(--ac2)" stroke-width="2.5">
          <circle cx="50" cy="40" r="20"/><path d="M14 92c4-24 20-32 36-32s32 8 36 32"/>
        </svg>
      </div>
    </div>
    <div class="st" data-a>
      <div class="sc" v-for="(s, i) in stats" :key="i">
        <b :ref="el => { if (el) counters[i] = el }">0</b>
        <span>{{ s.label }}</span>
      </div>
    </div>
  </header>
</template>