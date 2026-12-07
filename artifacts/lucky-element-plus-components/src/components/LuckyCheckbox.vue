<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { ElCheckbox } from 'element-plus'

defineOptions({ inheritAttrs: false })

const checkboxRef = ref<InstanceType<typeof ElCheckbox> | null>(null)
let ariaObserver: MutationObserver | undefined

onMounted(async () => {
  await nextTick()
  const root = checkboxRef.value?.$el as HTMLElement | undefined
  if (!root) return

  const removeInvalidCheckedState = () => {
    if (root.getAttribute('role') !== 'checkbox') root.removeAttribute('aria-checked')
  }

  // Element Plus 2.14.8 places aria-checked="mixed" on its <label>, where the
  // attribute is prohibited. The native input still exposes mixed state.
  ariaObserver = new MutationObserver(removeInvalidCheckedState)
  ariaObserver.observe(root, { attributes: true, attributeFilter: ['aria-checked'] })
  removeInvalidCheckedState()
})

onBeforeUnmount(() => {
  ariaObserver?.disconnect()
})
</script>

<template>
  <ElCheckbox ref="checkboxRef" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElCheckbox>
</template>
