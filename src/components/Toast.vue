<script setup>
import { toastMessage, toastVisible } from '../lib/toast'
</script>

<template>
  <div class="ts" :class="{ on: toastVisible }">{{ toastMessage }}</div>
</template>