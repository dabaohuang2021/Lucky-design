// Documentation snippets use the public wrappers; no demo-page CSS is required.
export const feedbackExampleCode = `<script setup lang="ts">
import { LuckyBadge, LuckyEmpty, LuckyTag } from './components'
<` + `/script>

<template>
  <LuckyTag status="success">已完成</LuckyTag>
  <LuckyTag status="warning" variant="outline">待处理</LuckyTag>
  <LuckyBadge :value="12" shape="large"><span>任务</span></LuckyBadge>
  <LuckyBadge value="新" shape="small"><span>消息</span></LuckyBadge>
  <LuckyBadge dot aria-label="有未读消息"><span>未读邮件</span></LuckyBadge>
  <LuckyBadge :value="128" :max="99">
    <LuckyTag status="success" variant="outline">邮件</LuckyTag>
  </LuckyBadge>
  <LuckyEmpty description="暂无待处理任务" />
</template>`

export const navigationExampleCode = `<script setup lang="ts">
import { ref } from 'vue'
import { ElTabPane } from 'element-plus'
import { LuckyProductNavigation, LuckyStatusFilter, LuckyTabs } from './components'
const product = ref('receive')
const primary = ref('workbench')
const secondary = ref('all')
const document = ref('materials')
const status = ref('pending')
const child = ref('')
const unreadStatus = ref('pending')
const unreadChild = ref('')
const items = [
  { key: 'receive', label: '委托接单' },
  { key: 'booking', label: '订舱任务' },
  { key: 'settings', label: '更多设置', children: [
    { key: 'team', label: '团队设置' },
  ] },
]
// 总数和未读数是独立数据；以下为本地样例，不代表真实任务。
const options = [
  { value: 'all', label: '全部', count: 20 },
  { value: 'pending', label: '待处理', count: 12, unreadCount: 3, children: [
    { value: 'preview', label: '待生成预览件', count: 8, unreadCount: 2 },
    { value: 'submit', label: '待提交船公司', count: 4, unreadCount: 1 },
  ] },
  { value: 'closed', label: '已关闭', count: 8 },
]
<` + `/script>

<template>
  <!-- 仅切换本地选中项；真实页面跳转由调用方处理 select 事件。 -->
  <LuckyProductNavigation v-model="product" :items="items" />
  <LuckyTabs v-model="primary" variant="primary">
    <ElTabPane label="工作台" name="workbench">工作台内容</ElTabPane>
    <ElTabPane label="任务中心" name="tasks">任务中心内容</ElTabPane>
  </LuckyTabs>
  <LuckyTabs v-model="secondary" variant="secondary">
    <ElTabPane label="全部任务" name="all">全部任务内容</ElTabPane>
    <ElTabPane label="待接单" name="pending">待接单内容</ElTabPane>
  </LuckyTabs>
  <LuckyTabs v-model="document" variant="document">
    <ElTabPane label="提单补料" name="materials">提单补料内容</ElTabPane>
    <ElTabPane label="往来邮件" name="mail">往来邮件内容</ElTabPane>
  </LuckyTabs>
  <LuckyStatusFilter v-model="status" v-model:sub-model-value="child"
    :options="options" divided aria-label="默认状态导航" />
  <LuckyStatusFilter v-model="unreadStatus" v-model:sub-model-value="unreadChild"
    :options="options" variant="unread" divided aria-label="未读状态导航" />
</template>`

export const overlayExampleCode = `<script setup lang="ts">
import { computed, nextTick, reactive, ref } from 'vue'
import { LuckyButton, LuckyDialog, LuckyForm, LuckyFormItem, LuckyRadio, LuckyRadioGroup, LuckySwitch, LuckyTooltip, LuckyPopover } from './components'
const dialogOpen = ref(false)
const dirtyDialogOpen = ref(false)
const savedDemoConfiguration = reactive({ scope: 'mine', enabled: true })
const demoConfigurationNotice = ref('')
const formState = reactive({
  enabled: true,
  scope: 'mine',
})


const demoConfigurationDirty = computed(() => formState.scope !== savedDemoConfiguration.scope || formState.enabled !== savedDemoConfiguration.enabled)
function openDemoConfiguration() {
  Object.assign(formState, savedDemoConfiguration)
  demoConfigurationNotice.value = ''
  dialogOpen.value = true
}
function requestDemoConfigurationClose() {
  if (demoConfigurationDirty.value) dirtyDialogOpen.value = true
  else dialogOpen.value = false
}
async function discardDemoConfiguration() {
  Object.assign(formState, savedDemoConfiguration)
  dirtyDialogOpen.value = false
  await nextTick()
  dialogOpen.value = false
}
function saveDemoConfiguration() {
  Object.assign(savedDemoConfiguration, { scope: formState.scope, enabled: formState.enabled })
  dialogOpen.value = false
  demoConfigurationNotice.value = '配置已保存在本次演示中，未连接服务，刷新后恢复默认值'
}
const closeDirtyDialog = () => { dirtyDialogOpen.value = false }
<` + `/script>

<template>
  <LuckyTooltip content="任务将在创建后 5 分钟内同步" placement="top">
    <LuckyButton>悬停查看说明</LuckyButton>
  </LuckyTooltip>
  <LuckyPopover title="同步规则" content="同步规则为演示说明，未连接服务。" trigger="click">
    <template #reference><LuckyButton>查看规则</LuckyButton></template>
  </LuckyPopover>
  <LuckyButton @click="openDemoConfiguration">打开配置弹窗</LuckyButton>
  <p role="status" aria-live="polite">{{ demoConfigurationNotice }}</p>
<LuckyDialog v-model="dialogOpen" title="同步配置" width="520px" :before-close="requestDemoConfigurationClose">
      <p>仅在本次演示中保存同步频率和通知方式，不调用服务。</p>
      <LuckyForm label-position="top">
        <LuckyFormItem label="同步频率">
          <LuckyRadioGroup v-model="formState.scope">
            <LuckyRadio value="mine">每 5 分钟</LuckyRadio>
            <LuckyRadio value="team">每小时</LuckyRadio>
          </LuckyRadioGroup>
        </LuckyFormItem>
        <LuckyFormItem label="失败通知">
          <LuckySwitch v-model="formState.enabled" aria-label="失败通知开关" />
        </LuckyFormItem>
      </LuckyForm>
      <template #footer>
        <LuckyButton @click="requestDemoConfigurationClose">取消</LuckyButton>
        <LuckyButton type="primary" @click="saveDemoConfiguration">保存配置</LuckyButton>
      </template>
    </LuckyDialog>

    <LuckyDialog v-model="dirtyDialogOpen" title="放弃未保存的修改？" width="440px">
      <p>当前配置尚未保存，关闭后本次修改将丢失。</p>
      <template #footer>
        <LuckyButton @click="closeDirtyDialog">继续编辑</LuckyButton>
        <LuckyButton type="danger" @click="discardDemoConfiguration">放弃修改</LuckyButton>
      </template>
    </LuckyDialog>
</template>`

export const editableGridExampleCode = `<script setup lang="ts">
import { reactive } from 'vue'
import { LuckyInput, LuckyTable, LuckyTableColumn, LuckyTableField } from './components'
const rows = reactive([{ name: '', quantity: 1 }])
<` + `/script>

<template>
  <LuckyTable :data="rows" variant="editable">
    <LuckyTableColumn label="名称" min-width="200">
      <template #default="{ row }">
        <LuckyTableField :error="row.name.trim() ? '' : '名称不能为空'">
          <LuckyInput v-model="row.name" aria-label="编辑网格名称" />
        </LuckyTableField>
      </template>
    </LuckyTableColumn>
    <LuckyTableColumn label="数量" min-width="120">
      <template #default="{ row }">
        <LuckyTableField :error="String(row.quantity).trim() !== '' && Number.isInteger(Number(row.quantity)) && Number(row.quantity) >= 0 ? '' : '数量须为非负整数'">
          <LuckyInput v-model.number="row.quantity" type="number" :min="0" aria-label="编辑网格数量" />
        </LuckyTableField>
      </template>
    </LuckyTableColumn>
  </LuckyTable>
</template>`
