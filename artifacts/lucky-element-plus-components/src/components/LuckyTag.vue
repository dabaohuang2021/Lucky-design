<script setup lang="ts">
import { computed } from 'vue'
import { ElTag } from 'element-plus'
import type { LuckyStatus, LuckyStatusVariant } from './types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    status?: LuckyStatus
    variant?: LuckyStatusVariant
  }>(),
  {
    status: 'neutral',
    variant: 'solid',
  },
)

const tagClass = computed(() => [
  `lucky-tag--${props.variant}`,
  `lucky-tag--${props.status}`,
])
</script>

<template>
  <ElTag v-bind="$attrs" :class="tagClass">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElTag>
</template>
