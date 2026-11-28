<script setup>
import { ref } from 'vue'
import NavBar from './components/NavBar.vue'
import HeroSection from './components/HeroSection.vue'
import TryItOut from './components/TryItOut.vue'
import PricingSection from './components/PricingSection.vue'
import DocsSection from './components/DocsSection.vue'
import UsageSection from './components/UsageSection.vue'
import FooterSection from './components/FooterSection.vue'
import ModalFlow from './components/ModalFlow.vue'
import UsageSheet from './components/UsageSheet.vue'
import SupportModal from './components/SupportModal.vue'
import Toast from './components/Toast.vue'
import PaymentCallback from './components/PaymentCallback.vue'

const path = window.location.pathname.replace(/\/+$/, '') || '/'
const isCallback = path === '/payment/callback'

const modal = ref(null)
const sheet = ref(null)
const support = ref(null)

function openModal(mode) {
  if (mode === 'support') support.value?.open()
  else modal.value?.open(mode)
}
function openSheet(email) { sheet.value?.open(email) }
</script>

<template>
  <PaymentCallback v-if="isCallback" />

  <template v-else>
    <NavBar @open-modal="openModal" />
    <HeroSection />
    <TryItOut />
    <PricingSection @open-modal="openModal" />
    <DocsSection @open-modal="openModal" />
    <UsageSection @open-modal="openModal" />
    <FooterSection />

    <ModalFlow ref="modal" @usage="openSheet" />
    <UsageSheet ref="sheet" />
    <SupportModal ref="support" />
  </template>

  <Toast />
</template>