<script setup lang="ts">
import { computed } from 'vue'
import { ElButton } from 'element-plus'
import type { CapsuleAppearance, CapsuleShape, CapsuleTone } from './types'

defineOptions({ inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    appearance?: CapsuleAppearance
    shape?: CapsuleShape
    tone?: CapsuleTone
  }>(),
  {
    appearance: 'default',
    shape: 'large',
    tone: 'neutral',
  },
)

const capsuleClass = computed(() => [
  'lucky-capsule',
  `lucky-capsule--${props.appearance}`,
  `lucky-capsule--${props.shape}`,
  `lucky-capsule--${props.tone}`,
])
</script>

<template>
  <ElButton v-bind="$attrs" :class="capsuleClass">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </ElButton>
</template>
