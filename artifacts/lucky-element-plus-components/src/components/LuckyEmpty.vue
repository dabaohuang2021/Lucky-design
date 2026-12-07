<script setup lang="ts">
import { ElEmpty } from 'element-plus'
import { Inbox } from '@lucide/vue'

defineOptions({ inheritAttrs: false })
</script>

<template>
  <ElEmpty v-bind="$attrs">
    <template v-if="!$slots.image" #image>
      <Inbox class="lucky-empty-icon" />
    </template>
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElEmpty>
</template>
