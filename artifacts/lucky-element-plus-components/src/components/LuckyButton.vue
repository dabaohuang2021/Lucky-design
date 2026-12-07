<script setup lang="ts">
import { ElButton } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElButton v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElButton>
</template>
