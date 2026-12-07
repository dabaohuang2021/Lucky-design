<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import { ElSelect } from 'element-plus'
import { ChevronDown, CircleX } from '@lucide/vue'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  popperClass?: ClassValue
  suffixIcon?: Component
  clearIcon?: Component
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])

const resolvedSuffixIcon = computed(() => props.suffixIcon ?? ChevronDown)
const resolvedClearIcon = computed(() => props.clearIcon ?? CircleX)
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    :suffix-icon="resolvedSuffixIcon"
    :clear-icon="resolvedClearIcon"
    :popper-class="resolvedPopperClass"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElSelect>
</template>
