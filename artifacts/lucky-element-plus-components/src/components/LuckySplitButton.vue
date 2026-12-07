<script setup lang="ts">
import { computed, ref } from 'vue'
import { ElButton, ElButtonGroup, ElDropdown, ElDropdownItem, ElDropdownMenu } from 'element-plus'
import { ChevronDown } from '@lucide/vue'
import type { ClassValue } from 'element-plus/es/utils/typescript'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
  popperClass?: ClassValue
}>()

const resolvedPopperClass = computed<ClassValue>(() => [
  'lucky-theme',
  props.popperClass,
])
const dropdownOpen = ref(false)

const emit = defineEmits<{
  click: []
  command: [command: string]
}>()

const handleCommand = (command: string) => {
  emit('command', command)
}
</script>

<template>
  <ElButtonGroup v-bind="$attrs" class="lucky-split-button">
    <ElButton type="primary" class="lucky-split-button__main" @click="emit('click')">
      <slot />
    </ElButton>
    <ElDropdown
      trigger="click"
      placement="bottom-end"
      :popper-class="resolvedPopperClass"
      @command="handleCommand"
      @visible-change="dropdownOpen = $event"
    >
      <ElButton
        type="primary"
        class="lucky-split-button__trigger"
        aria-label="更多查询操作"
        :aria-expanded="dropdownOpen"
      >
        <span class="lucky-split-button__arrow" :class="{ 'is-open': dropdownOpen }">
          <ChevronDown :size="14" :stroke-width="1.75" />
        </span>
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <slot name="dropdown">
            <ElDropdownItem command="save">保存为新条件组</ElDropdownItem>
          </slot>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
  </ElButtonGroup>
</template>
