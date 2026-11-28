<script setup>
defineEmits(['open-modal'])
</script>

<template>
  <section id="usage" class="us" style="padding-top:10px">
    <div class="w">
      <h2>Usage and billing</h2>
      <p>Review every request and transaction.</p>
      <div class="card">
        <p style="margin-bottom:18px">We’ll email a one-time code to verify it’s you.</p>
        <button class="btn" @click="$emit('open-modal', 'otp')">View my usage →</button>
      </div>
    </div>
  </section>
</template>