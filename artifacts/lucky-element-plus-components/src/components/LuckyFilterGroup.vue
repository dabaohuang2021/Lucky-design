<script setup lang="ts">
import { computed } from 'vue'
import { ElRadioGroup } from 'element-plus'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    divided?: boolean
    fullBleed?: boolean
  }>(),
  {
    divided: false,
    fullBleed: false,
  },
)

const filterGroupClass = computed(() => [
  'lucky-filter-group',
  {
    'lucky-filter-group--divided': props.divided,
    'lucky-filter-group--full-bleed': props.fullBleed,
  },
])
</script>

<template>
  <ElRadioGroup v-bind="$attrs" :class="filterGroupClass">
    <slot />
  </ElRadioGroup>
</template>
