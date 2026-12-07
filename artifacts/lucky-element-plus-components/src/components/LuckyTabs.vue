<script setup lang="ts">
import { computed } from 'vue'
import { ElTabs } from 'element-plus'
import type { TabVariant } from './types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    variant?: TabVariant
  }>(),
  {
    variant: 'primary',
  },
)

const tabsClass = computed(() => ['lucky-tabs', `lucky-tabs--${props.variant}`])
</script>

<template>
  <ElTabs v-bind="$attrs" :class="tabsClass">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElTabs>
</template>
