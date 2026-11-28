<script setup>
import { ref } from 'vue'
const open = ref(false)
const close = () => { open.value = false }
</script>

<template>
  <nav>
    <div class="w nv">
      <a href="#home" class="logo">
        <span class="logo-mark" aria-hidden="true">M</span>
        <span class="logo-text">Mimgv</span>
      </a>
      <button class="bg" aria-label="Menu" @click="open = !open">☰</button>
      <div class="lk" :class="{ open }">
        <a href="#try" @click="close">Try it out</a>
        <a href="#pricing" @click="close">Pricing</a>
        <a href="#docs" @click="close">Docs</a>
        <a href="#usage" @click="close">Usage</a>
        <button class="btn sm" @click="close(); $emit('open-modal', 'free')">
          Get API key
        </button>
      </div>
    </div>
  </nav>
</template>