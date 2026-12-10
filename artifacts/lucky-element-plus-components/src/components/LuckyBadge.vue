<script setup lang="ts">
import { computed } from 'vue'
import { ElBadge } from 'element-plus'
import type { ClassValue } from 'element-plus/es/utils/typescript'
import type { BadgeShape } from './types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    shape?: BadgeShape
    badgeClass?: ClassValue
    dot?: boolean
  }>(),
  {
    shape: 'large',
  },
)

const resolvedBadgeClass = computed<ClassValue>(() => [
  `lucky-badge--${props.shape}`,
  props.badgeClass,
])
</script>

<template>
  <ElBadge v-bind="$attrs" :badge-class="resolvedBadgeClass" :is-dot="dot || undefined">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElBadge>
</template>
