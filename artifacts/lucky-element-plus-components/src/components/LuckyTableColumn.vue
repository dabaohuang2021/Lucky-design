<script setup lang="ts">
import { ElTableColumn } from 'element-plus'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElTableColumn v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElTableColumn>
</template>
