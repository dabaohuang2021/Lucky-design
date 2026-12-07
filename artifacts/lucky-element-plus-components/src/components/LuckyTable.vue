<script setup lang="ts">
import { ElTable } from 'element-plus'
import type { TableVariant } from './types'

const props = withDefaults(defineProps<{ variant?: TableVariant; border?: boolean }>(), { variant: 'default' })

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElTable v-bind="$attrs" :border="props.variant === 'editable' || props.border" class="lucky-table" :class="{ 'lucky-table--editable': props.variant === 'editable' }">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElTable>
</template>
