<script setup lang="ts">
import { computed, defineComponent, h } from 'vue'
import type { Component } from 'vue'
import { ElDatePicker } from 'element-plus'
import { CalendarDays, CircleX } from '@lucide/vue'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  popperClass?: ClassValue
  prefixIcon?: Component
  clearIcon?: Component
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])

const DatePickerPrefixIcon = defineComponent({
  name: 'LuckyDatePickerPrefixIcon',
  setup: () => () => h(props.prefixIcon ?? CalendarDays, { 'aria-hidden': 'true' }),
})

const DatePickerClearIcon = defineComponent({
  name: 'LuckyDatePickerClearIcon',
  setup: () => () => h(props.clearIcon ?? CircleX, { 'aria-hidden': 'true' }),
})
</script>

<template>
  <ElDatePicker
    v-bind="$attrs"
    class="lucky-date-picker"
    :prefix-icon="DatePickerPrefixIcon"
    :clear-icon="DatePickerClearIcon"
    :popper-class="resolvedPopperClass"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElDatePicker>
</template>
