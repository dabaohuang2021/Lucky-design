<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { ElOption } from 'element-plus'
import { LuckyButton, LuckyDialog, LuckyForm, LuckyFormItem, LuckyInput, LuckyRadio, LuckyRadioGroup, LuckySelect } from '../../components'
import type { ReceiptAction, ReceiptActionValues } from './receipt-actions'

const props = defineProps<{
  appendTo?: HTMLElement
  action: ReceiptAction
  bill: string
  candidates: { key: string; bill: string; main: boolean }[]
  relation?: string
  error: string
}>()
const open = defineModel<boolean>({ required: true })
const emit = defineEmits<{ confirm: [values: ReceiptActionValues] }>()
const source = ref('system')
const values = reactive<ReceiptActionValues>({ scope: 'container', bill: '', relatedKey: '', role: '主单' })
const existingMain = computed(() => props.candidates.find(row => row.key === values.relatedKey)?.main)
watch(open, value => {
  if (!value) return
  source.value = 'system'
  Object.assign(values, { scope: 'container', bill: '', relatedKey: '', role: '主单' })
})
watch(existingMain, main => { if (main) values.role = '子单' })
watch(source, () => { values.bill = '' })
</script>

<template>
  <LuckyDialog :append-to="appendTo" v-model="open" :title="action" width="520px" :close-on-click-modal="false" @keydown.esc.stop.prevent="open = false">
    <LuckyForm label-position="top" class="receipt-action-form">
      <LuckyFormItem label="当前提单号"><span>{{ bill }}</span></LuckyFormItem>
      <template v-if="action === '标记已提交'">
        <p class="receipt-action-help">该委托已通过其他渠道完成提交，请选择需要回填的提交范围。</p>
        <LuckyFormItem label="提交范围">
          <LuckyRadioGroup v-model="values.scope" aria-label="提交范围"><LuckyRadio value="container">仅集装箱</LuckyRadio><LuckyRadio value="container-vgm">集装箱 &amp; VGM</LuckyRadio></LuckyRadioGroup>
        </LuckyFormItem>
      </template>
      <template v-else-if="action === '指定提单号'">
        <LuckyFormItem label="号码来源"><LuckyRadioGroup v-model="source" aria-label="号码来源"><LuckyRadio value="system">从系统内选择</LuckyRadio><LuckyRadio value="manual">手动输入</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
        <LuckyFormItem label="指定提单号" required :error="error">
          <LuckySelect :append-to="appendTo" v-if="source === 'system'" v-model="values.bill" filterable clearable aria-label="指定提单号" placeholder="请选择提单号"><ElOption v-for="row in candidates" :key="row.key" :value="row.bill" :label="row.bill" /></LuckySelect>
          <LuckyInput v-else v-model="values.bill" aria-label="指定提单号" placeholder="请输入提单号" />
        </LuckyFormItem>
      </template>
      <template v-else-if="action === '转为拆单'">
        <template v-if="relation"><LuckyFormItem label="当前拆单关系"><span>{{ relation }}</span></LuckyFormItem><p class="receipt-action-help">该提单已有拆单关系，此处仅供查看。若要拆单改单票，请到详情将单据类型切换为单票。</p></template>
        <template v-else>
          <p class="receipt-action-help">同一拆单只能有一个主单，可有多个子单。此操作用于建立关系，不用于调整已有拆单组。</p>
          <LuckyFormItem label="关联提单号" required :error="error"><LuckySelect :append-to="appendTo" v-model="values.relatedKey" filterable clearable aria-label="关联提单号" placeholder="请选择关联提单号"><ElOption v-for="row in candidates" :key="row.key" :value="row.key" :label="`${row.bill}${row.main ? '（已有主单）' : ''}`" /></LuckySelect></LuckyFormItem>
          <LuckyFormItem label="当前提单身份"><LuckyRadioGroup v-model="values.role" aria-label="当前提单身份"><LuckyRadio value="主单" :disabled="existingMain">主单</LuckyRadio><LuckyRadio value="子单">子单</LuckyRadio></LuckyRadioGroup></LuckyFormItem>
          <p v-if="existingMain" class="receipt-action-help">关联提单已有主单，当前提单只能作为子单加入。</p>
        </template>
      </template>
      <p v-else-if="action === '关闭'">确认在系统内终止跟进该提单号吗？</p>
    </LuckyForm>
    <template #footer>
      <LuckyButton v-if="!relation" @click="open = false">取消</LuckyButton>
      <LuckyButton type="primary" @click="emit('confirm', { ...values })">{{ relation ? '知道了' : `确认${action}` }}</LuckyButton>
    </template>
  </LuckyDialog>
</template>

<style scoped>
.receipt-action-form :deep(.el-form-item) { margin-bottom: var(--lucky-space-16); }
.receipt-action-form :deep(.el-select) { width: 100%; }
.receipt-action-form p { margin: 0 0 var(--lucky-space-16); font-size: var(--lucky-font-size-body); line-height: var(--lucky-line-height-body); }
.receipt-action-help { color: var(--lucky-color-neutral-regular); }
</style>
