<script setup lang="ts">
import { onBeforeUnmount, onDeactivated, ref } from 'vue'

const rects = ref<{ top: number; left: number; width: number; height: number }[]>([])
const sequence = ref(0)
let elements: HTMLElement[] = []
let timer: ReturnType<typeof setTimeout> | undefined
let frame = 0
const observer = new ResizeObserver(scheduleUpdate)
function updateRects() {
  frame = 0
  rects.value = elements.filter(element => element.isConnected && element.getClientRects().length).map(element => {
    const { top, left, width, height } = element.getBoundingClientRect()
    return { top, left, width, height }
  })
}
function scheduleUpdate() {
  if (!frame) frame = requestAnimationFrame(updateRects)
}
function clear() {
  if (timer) clearTimeout(timer)
  cancelAnimationFrame(frame)
  frame = 0
  observer.disconnect()
  window.removeEventListener('scroll', scheduleUpdate, true)
  window.removeEventListener('resize', scheduleUpdate)
  elements.forEach(element => element.classList.remove('review-location-highlight'))
  elements = []
  rects.value = []
}
function highlight(...targets: (HTMLElement | null | undefined)[]) {
  clear()
  sequence.value++
  elements = targets.filter((element): element is HTMLElement => !!element)
  if (!elements.length) return
  elements.forEach(element => {
    element.classList.add('review-location-highlight')
    observer.observe(element)
  })
  window.addEventListener('scroll', scheduleUpdate, true)
  window.addEventListener('resize', scheduleUpdate)
  updateRects()
  window.dispatchEvent(new CustomEvent('lucky-review-location', { detail: elements[0] }))
  timer = setTimeout(clear, 3000)
}
defineExpose({ highlight, clear })
onBeforeUnmount(clear)
onDeactivated(clear)
</script>

<template>
  <Teleport to="body">
    <div v-for="(rect, index) in rects" :key="`${sequence}-${index}`" class="review-location-overlay" aria-hidden="true" :style="{ top: `${rect.top}px`, left: `${rect.left}px`, width: `${rect.width}px`, height: `${rect.height}px` }" />
  </Teleport>
</template>

<style scoped>
:global(.bill-detail-form__body .review-location-highlight[tabindex="-1"]:focus) { outline: none; }
.review-location-overlay { position: fixed; z-index: var(--lucky-z-review-highlight); box-sizing: border-box; pointer-events: none; outline: 2px solid color-mix(in srgb, var(--lucky-color-brand-primary) 48%, transparent); outline-offset: 2px; border-radius: var(--lucky-radius-small); animation: review-location-pulse 600ms linear 2; }
@keyframes review-location-pulse { 0%, 25% { outline-color: color-mix(in srgb, var(--lucky-color-brand-primary) 75%, transparent); opacity: 1; } 45%, 65% { opacity: 0; } 85%, 100% { opacity: 1; } }
</style>
