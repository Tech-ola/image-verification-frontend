import { ref } from 'vue'

export const toastMessage = ref('')
export const toastVisible = ref(false)
let timer = null

export function toast(msg) {
  toastMessage.value = msg
  toastVisible.value = true
  clearTimeout(timer)
  timer = setTimeout(() => { toastVisible.value = false }, 3500)
}