<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted } from 'vue'
import type { Component } from 'vue'
import { ElDialog } from 'element-plus'
import { X } from '@lucide/vue'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  modalClass?: ClassValue
  closeIcon?: Component
}>()

const resolvedModalClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.modalClass,
])

const resolvedCloseIcon = computed(() => props.closeIcon ?? X)

let landmarkObserver: MutationObserver | undefined

const normalizeDialogLandmarks = () => {
  document.querySelectorAll<HTMLElement>('.el-dialog__header').forEach((header) => {
    if (header.getAttribute('role') !== 'presentation') header.setAttribute('role', 'presentation')
  })
}

onMounted(() => {
  normalizeDialogLandmarks()
  // Element Plus renders its dialog title inside a <header>, which Axe treats
  // as a second banner landmark next to the application header.
  landmarkObserver = new MutationObserver(normalizeDialogLandmarks)
  landmarkObserver.observe(document.body, { childList: true, subtree: true })
})

onBeforeUnmount(() => {
  landmarkObserver?.disconnect()
})
</script>

<template>
  <ElDialog v-bind="$attrs" :close-icon="resolvedCloseIcon" :class="['lucky-theme', $attrs.class]" :modal-class="resolvedModalClass">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElDialog>
</template>
