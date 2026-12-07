<script setup lang="ts">
import { ElForm } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElForm v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElForm>
</template>
