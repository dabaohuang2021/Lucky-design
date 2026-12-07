<script setup lang="ts">
import { computed } from 'vue'
import type { Component } from 'vue'
import { ElInput } from 'element-plus'
import { CircleX } from '@lucide/vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{ clearIcon?: Component }>()
const resolvedClearIcon = computed(() => props.clearIcon ?? CircleX)
</script>

<template>
  <ElInput v-bind="$attrs" :clear-icon="resolvedClearIcon">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElInput>
</template>
