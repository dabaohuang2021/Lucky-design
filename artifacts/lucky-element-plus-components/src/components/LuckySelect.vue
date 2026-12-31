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
  valueOnClear?: InstanceType<typeof ElSelect>['$props']['valueOnClear']
  emptyValues?: InstanceType<typeof ElSelect>['$props']['emptyValues']
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])

const resolvedSuffixIcon = computed(() => props.suffixIcon ?? ChevronDown)
const resolvedClearIcon = computed(() => props.clearIcon ?? CircleX)
// Detail forms use an empty string for a cleared single-value field so required
// validation reacts immediately. Multiple selects retain Element Plus' array default.
const resolvedValueOnClear = computed(() => props.valueOnClear === undefined ? '' : props.valueOnClear)
const resolvedEmptyValues = computed(() => {
  const values = [...(props.emptyValues ?? ['', undefined, null])]
  const clearValue = typeof resolvedValueOnClear.value === 'function' ? resolvedValueOnClear.value() : resolvedValueOnClear.value
  return values.some(value => Object.is(value, clearValue)) ? values : [...values, clearValue]
})
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    :suffix-icon="resolvedSuffixIcon"
    :clear-icon="resolvedClearIcon"
    :empty-values="resolvedEmptyValues"
    :value-on-clear="resolvedValueOnClear"
    :popper-class="resolvedPopperClass"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElSelect>
</template>
