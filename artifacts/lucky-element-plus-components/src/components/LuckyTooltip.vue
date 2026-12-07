<script setup lang="ts">
import { computed } from 'vue'
import { ElTooltip } from 'element-plus'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  popperClass?: ClassValue
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])
</script>

<template>
  <ElTooltip v-bind="$attrs" :popper-class="resolvedPopperClass">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElTooltip>
</template>
