<script setup lang="ts">
import { ElRadio } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElRadio v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElRadio>
</template>
