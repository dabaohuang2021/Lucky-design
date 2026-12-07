<script setup lang="ts">
import { ElForm } from 'element-plus'
import type { FormInstance } from 'element-plus'
import { ref } from 'vue'

defineOptions({ inheritAttrs: false })
const form = ref<FormInstance>()
defineExpose({
  validate: (...args: Parameters<FormInstance['validate']>) => form.value!.validate(...args),
  clearValidate: (...args: Parameters<FormInstance['clearValidate']>) => form.value!.clearValidate(...args),
  resetFields: (...args: Parameters<FormInstance['resetFields']>) => form.value!.resetFields(...args),
})
</script>

<template>
  <ElForm ref="form" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElForm>
</template>
