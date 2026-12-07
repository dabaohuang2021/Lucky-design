<script setup lang="ts">
import { ElRadioGroup } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElRadioGroup v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElRadioGroup>
</template>
