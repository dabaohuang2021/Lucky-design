import { ref } from 'vue'
import type { LuckyStatus } from '../components/types'
import { requirementItems, type RequirementId } from './requirements'

export type RequirementStatus = 'in-progress' | 'completed' | 'closed'
export const requirementStatusOptions: { value: RequirementStatus; label: string; tone: LuckyStatus }[] = [
  { value: 'in-progress', label: '进行中', tone: 'progress' },
  { value: 'completed', label: '已完成', tone: 'success' },
  { value: 'closed', label: '已关闭', tone: 'neutral' },
]
export const requirementStatusMeta = Object.fromEntries(requirementStatusOptions.map(option => [option.value, option])) as Record<RequirementStatus, typeof requirementStatusOptions[number]>
const storageKey = 'lucky-review-statuses'
export const requirementStatuses = ref(Object.fromEntries(requirementItems.map(item => [item.id, 'in-progress'])) as Record<RequirementId, RequirementStatus>)
try {
  const saved = JSON.parse(sessionStorage.getItem(storageKey) || '{}') as Partial<Record<RequirementId, RequirementStatus>>
  for (const item of requirementItems) {
    if (requirementStatusOptions.some(option => option.value === saved[item.id])) requirementStatuses.value[item.id] = saved[item.id]!
  }
} catch { /* Start with defaults if session storage is unavailable or invalid. */ }

export function setRequirementStatus(id: RequirementId, status: RequirementStatus) {
  requirementStatuses.value = { ...requirementStatuses.value, [id]: status }
  try { sessionStorage.setItem(storageKey, JSON.stringify(requirementStatuses.value)) } catch { /* Keep the change for this page when storage is unavailable. */ }
}
