<script setup lang="ts">
import { ElFormItem } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElFormItem v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElFormItem>
</template>
