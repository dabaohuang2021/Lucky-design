<script setup lang="ts">
import { computed, onMounted, onUpdated, ref } from 'vue'
import type { Component } from 'vue'
import { ElPagination } from 'element-plus'
import { ChevronLeft, ChevronRight } from '@lucide/vue'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  popperClass?: ClassValue
  prevIcon?: Component
  nextIcon?: Component
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])

const resolvedPrevIcon = computed(() => props.prevIcon ?? ChevronLeft)
const resolvedNextIcon = computed(() => props.nextIcon ?? ChevronRight)

const root = ref<HTMLElement | null>(null)

// Element Plus renders the page-size Select without an accessible name.
// Give it one from inside the wrapper instead of patching it per page.
const labelPageSizeSelect = () => {
  const combobox = root.value?.querySelector<HTMLInputElement>('.el-pagination__sizes input[role="combobox"]')
  if (combobox && !combobox.getAttribute('aria-label')) {
    combobox.setAttribute('aria-label', '每页条数')
  }
}

onMounted(labelPageSizeSelect)
onUpdated(labelPageSizeSelect)
</script>

<template>
  <span ref="root" class="lucky-pagination">
    <ElPagination
      v-bind="$attrs"
      :prev-icon="resolvedPrevIcon"
      :next-icon="resolvedNextIcon"
      :popper-class="resolvedPopperClass"
    />
  </span>
</template>
