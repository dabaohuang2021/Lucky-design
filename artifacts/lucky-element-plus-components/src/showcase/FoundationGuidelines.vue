<script setup lang="ts">
const radii = [
  { token: 'none', value: '0px', usage: '表格单元格、连续分区与视口预览边缘' },
  { token: 'checkbox', value: '2px', usage: 'Checkbox 专用，不用于普通按钮' },
  { token: 'small', value: '4px', usage: '默认按钮、输入框、Select、Tag、分页与编辑表格控件' },
  { token: 'medium', value: '8px', usage: 'Dialog、Popover、通知与独立内容容器' },
  { token: 'pill', value: '12px', usage: '胶囊筛选与大圆角 Badge；小圆角 Badge 使用 badge-small（4px）' },
]
const spacing = [
  { token: '4', usage: '同一信息内部的紧密排列、紧凑状态项垂直内边距' },
  { token: '8', usage: '16px 图标与 14px 文字的间距；详情范式紧凑表单项的纵向间距' },
  { token: '12', usage: '一级 Tab 标题到描边；下级状态行与主状态行的间距' },
  { token: '16', usage: '操作按钮组间距、下级状态项间距与相邻布局列的常用沟槽' },
  { token: '20', usage: '基础表单组件现有的默认纵向间距；不要与详情紧凑表单的 8px 混用' },
  { token: '24', usage: '独立内容区的常用内边距、相邻业务分组的间距' },
  { token: '32', usage: '主要内容模块之间的留白，不用于拉大表单行距' },
]
const shadows = [
  { token: 'popover', label: '轻量浮层', usage: 'Select 下拉、Dropdown、Popover；只提升临时内容，不抬高整页卡片' },
  { token: 'overlay', label: '模态浮层', usage: 'Dialog、MessageBox、Notification；遮罩与焦点管理由组件负责' },
  { token: 'navigation', label: '产品导航', usage: '产品顶栏与正文的层级区隔，不给普通分隔线重复加阴影' },
  { token: 'sticky-left', label: '左固定列', usage: '阴影向右，仅在中间内容向左滚动后显示' },
  { token: 'sticky-right', label: '右固定列', usage: '阴影向左，仅在右侧仍有被遮挡的滚动内容时显示' },
]
const stateRules = [
  { state: '默认', border: '使用控件或表格的基础边框 Token', priority: '基础层' },
  { state: '悬停', border: '使用 neutral-border-placeholder，不把 Select 悬停改成品牌色', priority: '覆盖默认' },
  { state: '键盘焦点', border: '控件使用可见焦点样式；鼠标点击不显示键盘焦点环', priority: '高于默认 / 悬停' },
  { state: '错误', border: '使用 danger 主色边框；错误优先于聚焦色，错误解除后恢复基础边框', priority: '最高' },
]
</script>

<template>
  <div class="foundation-guidelines">
    <article id="foundation-radius" class="foundation-card">
      <h3>圆角</h3>
      <p class="foundation-rule-intro">按组件语义使用，不用圆角区分选中、悬停或危险状态。</p>
      <table class="foundation-rule-table">
        <caption class="visually-hidden">圆角 Token 与使用场景</caption>
        <thead><tr><th scope="col">示例 / Token</th><th scope="col">使用场景</th></tr></thead>
        <tbody><tr v-for="item in radii" :key="item.token">
          <td><div class="foundation-radius-example" :data-foundation-token="`--lucky-radius-${item.token}`" :style="{ borderRadius: `var(--lucky-radius-${item.token})` }">{{ item.value }}</div><code>--lucky-radius-{{ item.token }}</code></td>
          <td>{{ item.usage }}</td>
        </tr></tbody>
      </table>
      <p class="foundation-rule-note">不新增 10 / 14 / 16px 圆角。1px 的 icon-geometry 仅用于图标内部几何，不作为容器档位；头像沿用组件的圆形规则。</p>
    </article>
    <article id="foundation-spacing" class="foundation-card">
      <h3>间距</h3>
      <p class="foundation-rule-intro">优先使用 4 / 8 / 12 / 16 / 24 / 32px；同类关系保持同档间距。</p>
      <table class="foundation-rule-table">
        <caption class="visually-hidden">间距 Token 与使用场景</caption>
        <thead><tr><th scope="col">示例 / Token</th><th scope="col">使用场景</th></tr></thead>
        <tbody><tr v-for="item in spacing" :key="item.token">
          <td><div class="foundation-space-example" :data-foundation-token="`--lucky-space-${item.token}`" :style="{ width: `var(--lucky-space-${item.token})` }" /><code>--lucky-space-{{ item.token }}</code></td>
          <td>{{ item.usage }}</td>
        </tr></tbody>
      </table>
      <p class="foundation-rule-note">2 / 6 / 10 等已登记值用于明确的组件细节，例如二级 Tab 标题到描边 10px；不要把局部例外当页面间距。表单错误插入文档流并撑开，不覆盖下一项；详情紧凑表单仍保留 8px 行间距。</p>
      <details class="foundation-spacing-more"><summary>其他间距的使用边界</summary><p>0 用于连续单元格和无缝拼接；2 / 6 用于图标内部和徽标等紧凑细节；14 / 18 / 20 / 28 只在已有组件规则明确指定时使用；40 / 48 / 56 / 64 用于低密度展示区的大段留白，不用于拉开后台表单。控件高度、导航高度使用对应的语义 Token，不因数值相同就改用 space。</p></details>
    </article>
    <article id="foundation-grid" class="foundation-card foundation-card--wide">
      <h3>栅格与布局</h3>
      <p class="foundation-rule-intro">面向中后台 1280px 及以上桌面，1920px 为标准参考，同时覆盖 2560px / 3440px。布局跟随可用容器宽度，不按屏幕宽度机械放大字号与控件。</p>
      <div class="foundation-layout-examples">
        <div><div class="foundation-layout-demo"><span>流式工作区</span></div><h4>列表 · 使用剩余宽度</h4><p>筛选顺序换行，操作组在最后一行右端。表格横向滚动限制在自身，分页保留在视口内。</p></div>
        <div><div class="foundation-layout-demo foundation-layout-demo--equal"><span>表单分组</span><span>表单分组</span></div><h4>表单 · 等分对齐</h4><p>同组列宽、label 宽度和控件起点一致；列间优先使用 space-16，长文本可跨列，不强塞多列。</p></div>
        <div><div class="foundation-layout-demo foundation-layout-demo--detail"><span>资料 40%</span><span>表单 60%</span></div><h4>详情 · 2 : 3 分栏</h4><p>左侧证据，右侧编辑，分栏内部独立滚动。宽屏增加工作面积，不增加无意义的表单列数。</p></div>
      </div>
      <p class="foundation-rule-note">这是现有页面范式的布局约定，不新增 12 / 24 栏栅格 Token。CSS Grid / Flex 子项设置 min-width: 0，纵向滚动区设置 min-height: 0。左 5 列＋右 1 列固定不随窄屏偷偷减少；大表格不设页面级横向滚动。已废弃的 content-max-width 不作为业务预览宽度上限。悬浮操作覆盖滚动内容时，滚动容器需按按钮组实际高度和底边距离预留空间；不固定照抄某一页面的留白值。</p>
    </article>
    <article id="foundation-shadow" class="foundation-card foundation-card--wide">
      <h3>阴影</h3>
      <p class="foundation-rule-intro">使用阴影表达真实叠层或滚动遮挡，不用阴影装饰所有卡片。普通分组优先使用留白与现有边框色。</p>
      <table class="foundation-rule-table">
        <caption class="visually-hidden">阴影 Token 与使用场景</caption>
        <thead><tr><th scope="col">示例 / Token</th><th scope="col">使用场景与边界</th></tr></thead>
        <tbody><tr v-for="item in shadows" :key="item.token">
          <td><div class="foundation-shadow-example" :data-foundation-token="`--lucky-effect-shadow-${item.token}`" :style="{ boxShadow: `var(--lucky-effect-shadow-${item.token})` }">{{ item.label }}</div><code>--lucky-effect-shadow-{{ item.token }}</code></td>
          <td>{{ item.usage }}</td>
        </tr></tbody>
      </table>
      <p class="foundation-rule-note">阴影不代替 z-index。固定单元格必须有不透明背景并处于滚动单元格之上；左右阴影分别使用方向 Token，不能互换。浮层继续使用 Lucky 封装的挂载容器与焦点管理，不在业务页另写阴影值。</p>
    </article>
    <article id="foundation-states" class="foundation-card foundation-card--wide">
      <h3>边框与交互状态</h3>
      <p class="foundation-rule-intro">状态样式有明确优先级。错误信息不等于动作禁用；是否阻止保存或提交由业务校验规则决定。</p>
      <table class="foundation-rule-table">
        <caption class="visually-hidden">边框与焦点状态优先级</caption>
        <thead><tr><th scope="col">状态</th><th scope="col">边框行为</th><th scope="col">优先级</th></tr></thead>
        <tbody><tr v-for="rule in stateRules" :key="rule.state"><th scope="row">{{ rule.state }}</th><td>{{ rule.border }}</td><td>{{ rule.priority }}</td></tr></tbody>
      </table>
      <p class="foundation-rule-note">数字角标、文字角标与未读点表达不同信息：未读点固定为 8 × 8px，使用危险主色并锚定所属对象；数字角标沿用 Badge 尺寸与圆角。悬浮操作不得盖住可编辑内容，滚动区应按悬浮区实际尺寸预留底部可视空间。</p>
      <p class="foundation-rule-note">Popover 是锚点式非模态浮层，不显示遮罩、不锁定底层操作；Dialog 是模态浮层，负责遮罩、焦点约束和关闭恢复。两者不能只靠视觉样式互换。</p>
    </article>
  </div>
</template>

<style scoped>
.foundation-guidelines { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); align-items: start; gap: var(--lucky-space-16); margin-bottom: var(--lucky-space-24); }
.foundation-card { min-width: 0; scroll-margin-top: var(--lucky-layout-nav-height); }
.foundation-card--wide { grid-column: 1 / -1; }
h3 { margin: 0; font-size: var(--lucky-font-size-h6); line-height: var(--lucky-line-height-h6); font-weight: var(--lucky-font-weight-h6); }
h4 { margin: var(--lucky-space-12) 0 var(--lucky-space-4); font-size: var(--lucky-font-size-h7); line-height: var(--lucky-line-height-h7); font-weight: var(--lucky-font-weight-h7); }
.foundation-rule-intro { margin: var(--lucky-space-8) 0 var(--lucky-space-16); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
.foundation-rule-table { width: 100%; border-collapse: collapse; table-layout: fixed; font-size: var(--lucky-font-size-t4); line-height: var(--lucky-line-height-t4); }
th, td { padding: var(--lucky-space-12) var(--lucky-space-8); text-align: left; vertical-align: middle; overflow-wrap: anywhere; border-bottom: var(--lucky-border-width) solid var(--lucky-color-neutral-border-lighter); }
th { color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-h8); font-weight: var(--lucky-font-weight-h8); }
th:first-child { width: 44%; }
#foundation-shadow th:first-child { width: 40%; }
code { display: block; margin-top: var(--lucky-space-8); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.foundation-radius-example, .foundation-shadow-example { display: inline-flex; align-items: center; justify-content: center; padding: var(--lucky-space-4) var(--lucky-space-12); background: var(--lucky-color-neutral-white); border: var(--lucky-border-width) solid var(--lucky-border-color-control); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.foundation-shadow-example { margin: var(--lucky-space-8) 0; border-radius: var(--lucky-radius-small); }
.foundation-space-example { height: var(--lucky-space-8); background: var(--lucky-color-brand-primary); }
.foundation-layout-examples { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: var(--lucky-space-24); }
.foundation-layout-examples p { margin: 0; font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); color: var(--lucky-color-neutral-regular); }
.foundation-layout-demo { display: grid; gap: var(--lucky-space-16); }
.foundation-layout-demo--equal { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.foundation-layout-demo--detail { grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); }
.foundation-layout-demo span { padding: var(--lucky-space-16) var(--lucky-space-4); text-align: center; background: var(--lucky-color-brand-extralight); color: var(--lucky-color-brand-primary); border-radius: var(--lucky-radius-small); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.foundation-rule-note { margin: var(--lucky-space-16) 0 0; color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.foundation-spacing-more { margin-top: var(--lucky-space-12); color: var(--lucky-color-neutral-regular); font-size: var(--lucky-font-size-t5); line-height: var(--lucky-line-height-t5); }
.foundation-spacing-more summary { cursor: pointer; }
.foundation-spacing-more p { margin-top: var(--lucky-space-8); }
</style>
