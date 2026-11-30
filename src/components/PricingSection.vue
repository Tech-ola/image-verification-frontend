<script setup>
defineEmits(['open-modal'])
</script>

<template>
  <section id="pricing" style="padding-top:10px">
    <div class="w" style="text-align:center">
      <h2>Simple, <span class="gr">pay-as-you-go</span> pricing</h2>
      <p>Both plans use the exact same model and accuracy. Only the limits differ.</p>

      <div class="g2 pricing-3" style="text-align:left">
        <div class="pl">
          <h3>Free</h3>
          <div class="pc">₦0<small> / forever</small></div>
          <p>Perfect for testing and side projects.</p>
          <ul>
            <li><b style="color:var(--tx)">10 verifications</b> per day</li>
            <li>5 requests per minute</li>
            <li>Same model and accuracy</li>
            <li>Instant key, only an email needed</li>
            <li>Community support</li>
          </ul>
          <button class="btn gh full" @click="$emit('open-modal', 'free')">Get free API key</button>

          <a
            class="malt"
            href="https://buymeamalt.com/@olayinka"
            target="_blank"
            rel="noopener noreferrer"
          >
            <span class="malt-emoji" aria-hidden="true">🍺</span>
            <span>Buy me a malt</span>
          </a>
        </div>

        <div class="pl hot">
          <span class="bd">Most popular</span>
          <h3>Pay as you go</h3>
          <div class="pc">₦32,000<small> / month</small></div>
          <p>For production apps that need to scale.</p>
          <ul>
            <li><b style="color:var(--tx)">1,000 verifications</b> included each month</li>
            <li>₦32 per extra verification (overage)</li>
            <li>Billed monthly · recurring · cancel anytime</li>
            <li>Usage analytics and transaction history</li>
            <li>Priority email support, 99.9% uptime SLA</li>
          </ul>
          <button class="btn full" @click="$emit('open-modal', 'paid')">Start pay as you go</button>
        </div>

        <div class="pl">
          <h3>Contact support</h3>
          <div class="pc">Free<small> / all plans</small></div>
          <p>Questions, bugs, or enterprise requests.</p>
          <ul>
            <li>Reach the Mimgv team directly</li>
            <li>Guaranteed response within 24 hours</li>
            <li>Billing, API and integration help</li>
            <li>Custom plan or volume enquiries</li>
            <li>Priority for paid customers</li>
          </ul>
          <button class="btn gh full" @click="$emit('open-modal', 'support')">
            Contact support
          </button>
        </div>
      </div>
    </div>
  </section>
</template>

<style scoped>
.pricing-3 {
  grid-template-columns: repeat(3, 1fr);
}

.malt {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-top: 14px;
  font-size: 0.82rem;
  color: var(--mu);
  text-decoration: none;
  align-self: center;
  transition: color 0.2s ease;
}
.malt:hover {
  color: var(--tx);
}
.malt-emoji {
  font-size: 0.95rem;
  line-height: 1;
}

@media (max-width: 1020px) {
  .pricing-3 {
    grid-template-columns: 1fr 1fr;
  }
  .pricing-3 > .pl:nth-child(3) {
    grid-column: 1 / -1;
  }
}

@media (max-width: 640px) {
  .pricing-3 {
    grid-template-columns: 1fr;
  }
  .pricing-3 > .pl:nth-child(3) {
    grid-column: auto;
  }
  .malt {
    margin-top: 12px;
    font-size: 0.8rem;
  }
}
</style>