<script setup lang="ts">
import { ElSwitch } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElSwitch v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElSwitch>
</template>
