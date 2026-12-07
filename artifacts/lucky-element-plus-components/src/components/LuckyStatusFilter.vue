<script setup lang="ts">
import { computed } from 'vue'
import { ElRadioButton, ElRadioGroup } from 'element-plus'
import LuckyBadge from './LuckyBadge.vue'
import LuckyFilterGroup from './LuckyFilterGroup.vue'

export type StatusFilterChildOption = {
  value: string
  label: string
  count: number
  unreadCount?: number
}

export type StatusFilterOption = {
  value: string
  label: string
  count: number
  unreadCount?: number
  children?: readonly StatusFilterChildOption[]
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    subModelValue?: string
    options: readonly StatusFilterOption[]
    variant?: 'default' | 'unread'
    divided?: boolean
    fullBleed?: boolean
    ariaLabel?: string
    subAriaLabel?: string
  }>(),
  {
    subModelValue: '',
    variant: 'default',
    divided: false,
    fullBleed: false,
    ariaLabel: undefined,
    subAriaLabel: undefined,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
  'update:subModelValue': [value: string]
}>()

const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: string) => {
    if (value !== props.modelValue) emit('update:subModelValue', '')
    emit('update:modelValue', value)
  },
})

const subOptions = computed(
  () => props.options.find((option) => option.value === props.modelValue)?.children ?? [],
)
const subFilterLabel = computed(
  () => props.subAriaLabel ?? (props.ariaLabel ? `${props.ariaLabel}下级` : '状态下级筛选'),
)
const statusFilterClass = computed(() => [
  'lucky-status-filter',
  {
    'lucky-status-filter--unread': props.variant === 'unread',
    'lucky-status-filter--full-bleed': props.fullBleed,
    'lucky-status-filter--has-children': subOptions.value.length > 0,
  },
])
</script>

<template>
  <div :class="statusFilterClass">
    <LuckyFilterGroup
      v-model="selectedValue"
      :divided="divided"
      :full-bleed="fullBleed"
      :aria-label="ariaLabel"
    >
      <ElRadioButton v-for="option in options" :key="option.value" :value="option.value">
        <span class="lucky-status-filter__label">{{ option.label }}<template v-if="variant === 'unread'">({{ option.count }})</template></span>
        <span v-if="variant === 'default'" class="lucky-status-filter__count">{{ option.count }}</span>
        <LuckyBadge v-if="variant === 'unread' && (option.unreadCount ?? 0) > 0" :value="option.unreadCount" :max="99" class="lucky-status-filter__unread" :aria-label="`${option.unreadCount} 条未读`" />
      </ElRadioButton>
    </LuckyFilterGroup>
    <ElRadioGroup
      v-if="subOptions.length"
      :model-value="subModelValue"
      class="lucky-status-filter__children"
      :aria-label="subFilterLabel"
    >
      <ElRadioButton
        v-for="option in subOptions"
        :key="option.value"
        :value="option.value"
        @click.prevent="emit('update:subModelValue', subModelValue === option.value ? '' : option.value)"
      >
        {{ option.label }}（{{ option.count }}）
        <LuckyBadge v-if="variant === 'unread' && (option.unreadCount ?? 0) > 0" :value="option.unreadCount" :max="99" class="lucky-status-filter__unread" :aria-label="`${option.unreadCount} 条未读`" />
      </ElRadioButton>
    </ElRadioGroup>
  </div>
</template>
