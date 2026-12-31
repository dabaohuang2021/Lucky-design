# Lucky design 设计系统工作台

本目录是 Lucky design 的品牌主题与组件验收工作台，不是完整生产组件库。页面以成熟设计系统的门户结构组织品牌介绍、执行约定、基础规范、组件实例、AI Coding 入口与业务页面范式；实现方式是对 Element Plus 2.14.8 做薄封装，保留其原生 props、事件、插槽和 `v-model` 行为。

- 验收页：<http://127.0.0.1:4175/>
- 数值事实源：`../lucky-homepage/tokens.json`
- 视觉基线：`../lucky-homepage/design-spec.html`
- 中文场景：验收页顶层使用 `ElConfigProvider` 加载 `zh-cn` locale

## 共享表单与编辑网格

新增或调整字段时，先遵循[新增表单字段执行规范](docs/adding-form-fields.md)，覆盖字段结构、布局、来源、校验、草稿及验收要求。

- `LuckyForm` / `LuckyFormItem`：默认项间距 8px。错误文案进入正常布局流，和错误描边、超限计数统一使用 Danger Primary `#FF5733`。左右标签按控件高度居中。详情的 grid 布局由 grid 提供 8px 间隔。
- `LuckyTabs.variant`：`primary` 一级导航、`secondary` 32px 二级导航、`document` 49px 资料页头。导航展示区保留三种独立示例，详情使用 `document`。
- `LuckyTable.variant`：默认 `default` 保留列表样式；`editable` 自动启用完整线框、单元格融合控件与聚焦提示。不改变列表固定列约定。
- `LuckyTableField`：编辑网格的字段包装，`error?: string` 控制红框和悬停原因，`appendTo?: HTMLElement` 指定浮层容器；字段值和业务校验由调用方负责。它不替代 Element Plus Form 的提交校验。
- 表单区提供编辑网格示例，并可通过站内搜索 `LuckyTableField` 定位。

```vue
<LuckyTable :data="rows" variant="editable">
  <LuckyTableColumn label="名称">
    <template #default="{ row }">
      <LuckyTableField :error="row.name?.trim() ? '' : '名称不能为空'">
        <LuckyInput v-model="row.name" aria-label="名称" />
      </LuckyTableField>
    </template>
  </LuckyTableColumn>
</LuckyTable>
```

详情箱货字段已统一必填错误呈现，件数校验非负整数、毛重与体积校验非负数；这是当前示例的基础校验，实际业务范围与提交校验仍需接入方确认。提交、保存与发送接口尚未接入。

## 页面范式入口

- 列表范式：<http://127.0.0.1:4175/#patterns>，提供筛选、状态导航、固定列表格、列设置、分页和视口预览；点击提单号可进入详情预览并返回列表。
- 详情范式：<http://127.0.0.1:4175/#pattern-detail>，实现位于 `src/pages/bill-detail/`。工作区包括资料预览、字段来源和引用、相关方、文件／付款／报关信息、箱货明细与往来邮件。
- 客户协作：可预览需要补充的字段和有错误的整张箱货表；往来邮件中提供一封固定的客户提交样例。打开邮件标题的“一键引用”可按分组或字段选择，箱货按整表引用；冲突时需确认覆盖，引用后仍需保存草稿。
- 会话草稿：详情按提单身份隔离，保存和放弃修改仅作用于本次会话；刷新后不保留。返回列表、关闭预览及 Escape 对未保存修改提供保护。
- 服务边界：客户填写链接和服务端有效期、客户真实提交、邮件发送、船公司提交及持久化尚未接入。链接未生成时无法复制完整邀请；页面中的客户提交邮件和数据为固定样例。

详情视口预览不展示产品导航，左侧资料和右侧表单独立滚动。PDF 在详情区域接近视口时加载，邮件富文本在首次打开发送邮件时加载。详情范围、验证与已知限制见 [详情范式审查记录](verification/detail-audit.md)。

## 演示说明与需求迭代

当前阶段为 **Lucky Design 1.0 产品经理试用验收**。在全屏预览打开演示说明，使用顶栏“分享演示”复制带状态快照的链接。快照包含页面、当前需求、详情委托 ID、优先级和进度。普通链接读取该地址的浏览器设置。接收方临时修改仅对当前分享页面生效。

在列表或详情的全屏预览中点击“演示说明”，进入演示版并打开可拖动、缩放的需求浮窗。关闭说明只隐藏需求浮窗，退出全屏才恢复原始版；列表和详情预览之间跳转保留演示状态。版本切换会取消待确认引用、关闭引用选择并清理定位高亮。列表邮件预览的统一样式已纳入原始版。

- 需求文案、标题、验收说明和定位目标集中在 `src/pattern-review/requirements.ts`。新增需求先在这里定义；界面会生成列表和正文，可指定优先级，未指定时默认 P2。新增交互仍修改对应 Vue 业务组件，新增定位目标需在列表／详情入口接入。
- 每次新增或调整原型需求，必须同步更新上述需求定义的规则、路径、验收要点及实现边界；已有规则被替代时同步修正旧说明，不自动标记需求完成。
- 优先级按 P0 → P3 排序。普通预览中手动优先级与需求状态存于当前浏览器的 `localStorage`，重开标签页或重启服务后保留。
- `LuckyFloatingFrame` 统一需求浮窗和提单填写引导的标题、关闭按钮、内边距、边框和阴影；拖动、缩放和显示状态由调用方负责。
- 弹窗和浮窗的标题栏关闭按钮默认透明，悬停显示 24 × 24px、r4 的 BorderExtralight 浅底和品牌主色图标，键盘聚焦时额外显示焦点描边。
- `RequirementLocationHighlight` 供详情字段和列表邮件共用：定位后透明度渐变闪烁三次，重复定位重新开始；关闭说明或目标弹窗立即清理。位置只在滚动、缩放或目标尺寸变化时更新。
- `--lucky-z-review`、`--lucky-z-review-highlight`、`--lucky-z-review-menu` 是展示站演示工具的专用层级，分别用于说明浮窗、定位边框和优先级菜单，高于业务模态窗口。

运行 `npm run verify` 完成生产构建和演示流程回归；单独运行 `npm run verify:review` 会自动启动独立本地服务并验证版本切换、浮窗规范及缩窗边界、优先级、客户引用与覆盖取消、邮件预览和定位。不依赖已打开的预览服务。

产品经理使用 AI coding 迭代的步骤、示例提示词和人工验收路径见[产品经理迭代指南](docs/pm-iteration.md)。

## 命名与接入

设计系统名称为 **Lucky design**。代码包、目录、组件、类型、CSS 和交付文档统一使用 Lucky 命名空间：

- 组件与类型：`LuckyButton`、`LuckyTable`、`LuckyProductNavigation`、`LuckyStatus`。
- CSS 变量与主题作用域：`--lucky-*`、`.lucky-theme`。
- 主题入口：`src/styles/element-plus-lucky.scss`；Sass 变量：`element-plus-lucky-var.scss`。
- 组件目录：`artifacts/lucky-element-plus-components`；规范目录：`artifacts/lucky-homepage`。

本次是整体命名迁移，调用方需同步更新 import、组件标签、Token 引用与主题类名。执行 `npm run check:names` 检查旧命名残留。原始产品标识中的「小沓AI」保留，不作为设计系统名称。

## 组件展示站接入示例

按钮与输入、选择器、筛选组合、选择与切换、表单、编辑网格、状态与反馈、导航、浮层共九处接入代码复用内部 `ShowcaseCode`，统一折叠、复制及代码滚动展示。`ShowcaseCode` 不作为 Lucky 公共组件导出；业务项目复用 `src/components/index.ts` 中的品牌化封装并加载主题与 Token。

同步配置示例区分已保存值与编辑草稿：保存仅在当前演示实例生效；取消、关闭按钮和 Escape 在有修改时请求确认；继续编辑保留草稿，放弃后恢复已保存值。刷新后恢复默认值，不调用服务。导航组件切换主状态会清空下级状态，重复点击已选下级可取消。

展示站与页面范式的回归统一由 `npm run verify` 执行，不再以根目录历史脚本作为验收入口。代码可编译与示例交互通过不等于业务路由、保存、通知或提交服务已经接入；详情范式的单独问题仍见 `verification/detail-audit.md`。

## 本地运行

独立接入演示：<http://127.0.0.1:4175/integration-demo.html>，也可从概览点击“打开接入演示”。独立 HTML / Vue 入口加载品牌主题、Token 和组件覆盖样式，不加载展示站 `app.css`。生产构建同时输出该入口。

演示流程：空列表 → 新建任务 → 必填校验 → 修正错误 → 确认弹窗 → 本地保存 → 列表查看 → 再次编辑。取消、关闭确认弹窗和 Escape 保留编辑内容；返回列表或 Escape 离开编辑时保护未保存修改；确认放弃恢复原记录。保存仅在当前页面内存中生效，刷新清空，不连接任何业务 API。

`LuckyForm` 通过组件 ref 提供 `validate`、`clearValidate` 和 `resetFields`，参数沿用 Element Plus；其余实例方法尚未透传。演示通过原生 `rules` 与 `validate()` 校验，不手写替代校验。入口源码位于 `src/integration-demo/`。

启动开发服务后运行 `npm run verify:integration`，验证 1280 / 1920 下的校验、主题浮层、保存、编辑、离开保护和刷新清空。可设置 `LUCKY_BASE_URL` 验证构建后的预览服务。

```bash
npm install
npm run dev
```

```bash
npm run typecheck
npm run verify
```

提交前逐项对照本批业务交互变更与演示说明：确认需求列表有对应记录，适用版本、操作路径、交互规则和验收要点与原型一致，并从列表及详情验证定位入口。

`npm run verify` 是发布前统一门禁，依次执行：

1. 页面契约与 Lucky 命名空间检查。
2. 类型检查和生产构建。
3. 自动启动本地服务的 25 项页面/交互回归，覆盖需求迭代流程、列表/详情数据联动、详情状态按钮、客户协作、基础规范、组件展示与整站布局一致性。
4. `verify:bundle` 包预算检查：首屏脚本、样式与首屏字体不超过 420 kB gzip（其中 JavaScript 320 kB、CSS 80 kB、字体 30 kB），并确认详情范式、PDF 预览和 PDF worker 不进入首屏。

当前首屏传输约为 384 kB gzip；可使用 `npm run verify:bundle` 单独查看各文件实测值。`npm run verify:integration` 继续覆盖独立接入演示。

## 检索与反馈

- 页头提供全局搜索，索引组件、Registry Token 与页面范式；支持 `⌘K / Ctrl+K`、上下键选择、Enter 跳转和 Escape 关闭，结果会临时高亮并聚焦目标。
- 复制版本号、AI 指令等内容时，视觉反馈保持轻量，同时通过 `role="status"` 与 `aria-live="polite"` 播报成功或失败结果。

## 本轮覆盖

| 组件 | Lucky design 约束 |
| --- | --- |
| `LuckyButton` | 标准 32（默认）/ 大 40 / 紧凑 28；r4；32：T4 14/22；40：T3 16/24；28：T5 12/20 |
| `LuckySplitButton` | 基于 `ElButtonGroup` + `ElDropdown`；32 高；主段 60 / 触发段 32；菜单 Teleport 自动继承品牌主题，菜单项 T4 / 正文字色 |
| `LuckyDatePicker` | 基于 `ElDatePicker`；日期范围默认 32 高、r4；输入文字 T4 14/22；Teleport 浮层继承品牌主题 |
| `LuckyInput` | 标准 32（默认）/ 大 40 / 紧凑 28；wrapper r4；内部文字 14/22、16/24、12/20；搜索框默认标准态 |
| `LuckySelect` | 标准 32（默认）/ 大 40 / 紧凑 28；wrapper r4；内部文字 14 / 16 / 12px；下拉选项固定 32 高、T4 14/32、左右各 16px（多选选中项右 32px 为勾选图标留位）；多选值复用中性实心 Tag（24 高 / r4 / 12/20）并保留快捷删除，删除按钮悬停为 `#E1E2E6` 底 + `#74777F` 图标；Teleport 浮层自动继承 `.lucky-theme` |
| `LuckyCheckbox` | 16 × 16；r2；标准横向表单组选项间距 24px，紧凑筛选/网格按场景覆盖 |
| `LuckyTag` | 24 高；r4；T5；`solid / outline` 与业务状态语义 |
| `LuckyCapsule` | 24 高；大圆角 r12 / 小圆角 r4；用于流程胶囊与带图标标签 |
| `LuckyTabs` | 一级 H5 20/28/500、高 40；二级 T4 14/22/400、选中 500、高 32 |
| `LuckyFilterGroup` | 筛选组布局封装；承载状态单选过滤项并统一组间距与分割线 |
| `LuckyStatusFilter` | 基于 `ElRadioGroup` + `ElRadioButton`；32 高、T4 14/22/600；数量徽标 22 高 / 最小 19 宽 / r12 / T5 12/20/600 |
| `LuckyForm` / `LuckyFormItem` | 复用 Element Plus 原生表单能力；标签、必填星号、错误文案按 Lucky design 主题适配 |
| `LuckyRadio` / `LuckyRadioGroup` | 原生单选交互；16 × 16 控件与 Lucky design 正文排版；标准横向组选项间距 24px，特殊布局由业务覆盖 |
| `LuckySwitch` | 40 × 20 轨道；圆形滑块；正文语义 |
| `LuckyPagination` | 标准 32（默认）/ 大 40 / 紧凑 28；r4 页码；中文分页文案；尺寸下拉 Teleport 主题 |
| `LuckyTable` / `LuckyTableColumn` | 薄封装官方 `ElTable / ElTableColumn`；固定列常驻高层级和不透明底，中间列独立横向滚动 |
| `LuckyDialog` | r8；16/24 padding；H6 16/24/600 标题；遮罩透明度 `.48`；主题随 Teleport 传递 |
| `LuckyFloatingFrame` | r8；16/24 padding；与 Dialog 共用边框、阴影与标题规格；拖动、缩放和显示状态由调用方负责 |
| `LuckyBadge` | 数字与文字角标 20 高，大圆角 r12、小圆角 r4；`dot` 为 8px 未读点 |
| `LuckyEmpty` | T4 空状态说明与中性视觉 |
| `LuckyTooltip` | Teleport 浮层继承 `.lucky-theme`；正文 T4 14/22 |
| `LuckyPopover` | Teleport 浮层继承 `.lucky-theme`；padding 16、r8；标题 H6 16/24/500、正文 T4 |

共 27 个封装：24 个薄封装（`LuckyButton`、`LuckyInput`、`LuckySelect`、`LuckyDatePicker`、`LuckyCheckbox`、`LuckyTag`、`LuckyCapsule`、`LuckyTabs`、`LuckyFilterGroup`、`LuckyStatusFilter`、`LuckyForm`、`LuckyFormItem`、`LuckyRadio`、`LuckyRadioGroup`、`LuckySwitch`、`LuckyPagination`、`LuckyTable`、`LuckyTableField`、`LuckyTableColumn`、`LuckyDialog`、`LuckyBadge`、`LuckyEmpty`、`LuckyTooltip`、`LuckyPopover`）与 3 个组合控件：基于 `ElButtonGroup` + `ElDropdown` 的 `LuckySplitButton`、基于 `ElMenu` 的 `LuckyProductNavigation`、统一非模态浮窗框架的 `LuckyFloatingFrame`。

未显式声明尺寸的 Input、Select、Button 均默认 32px；搜索控件同为 32px。水平按钮组默认间距 16px，页面通过布局容器控制间距，不使用 Element Plus 的相邻按钮默认外边距。

页面范式按提单接单设计稿还原：4 个一级 Tab、9 个筛选 Select、1 个日期范围、3 个复选框与 8 个状态过滤项。船公司由同一多选控件承接“默认态 / 已选态”，不重复渲染为两个筛选条件；筛选 Select 与 DatePicker 均使用标准 32px / T4 14/22，并按“名称 / 名称 + 值”自动扩宽；一级 Tab 标题到选中描边 12px，二级 Tab 与状态过滤项为 10px；状态组间距 40px、名称与徽标间距 8px。状态过滤项统一 T4 14/22 Semibold，数量徽标为 22px 高 / 最小 19px 宽 / r12 / T5 12/20 Semibold，选中态使用正文主色与整项 3px 下划线。筛选区与二级 Tab 之间无上分割线，二级 Tab 组底部使用与一级 Tab 相同的 1px 分割线。

页面范式表格通过 `LuckyTable` / `LuckyTableColumn` 使用官方 Element Plus Table 能力，并按设计稿展开为 25 列：左侧固定 5 列 670px、中间滚动 19 列 2630px、右侧固定操作列 80px，合计 3380px；只有表格容器横向滚动，页面本身不产生横向溢出。

## 概览与交付基线

工作台 `#overview` 提供基础规范、组件、页面范式、接入演示与 AI Coding 提示词入口，并展示交付基线和 Token 使用约定。执行约束与 `../lucky-homepage/generation-contract.md` §12 同源；品牌对外名称统一为 **Lucky design**，`--lucky-*`、`.lucky-theme`、`Lucky*` 与 `LuckyStatus` 统一采用 Lucky 技术命名空间。

## 详情范式本地草稿

详情工作区按提单身份隔离。本次会话内可保存、恢复各单字段、通知方同步状态、标签/备注/反馈和箱货信息；返回列表、关闭预览及 Escape 会保护未保存的表单修改。草稿仅在内存中，刷新后不保留；顶部保存按钮的提示说明该边界。提交船公司/提交预览件仅说明服务未接入，不模拟成功。发送邮件为独立本地编辑演示，不包含在表单草稿中。详见 `verification/detail-audit.md`；回归命令 `node verification/detail-draft-verify.mjs`。

## 文件边界

- `src/components/`：薄封装和 Lucky design 语义属性，不重写 Element Plus 交互。
- `src/styles/element-plus-lucky-var.scss`：品牌主题的唯一 Sass 变量入口。
- `src/styles/element-plus-src/common/var.scss`：Element Plus 源码兼容转发入口。
- `src/styles/element-plus-theme.css`：集中适配尚未公开为变量的尺寸、状态和组件细节。
- `src/styles/tokens.css`：Lucky design 运行时设计 Token，优先使用 `--lucky-*`。
- `src/App.vue`：视觉与交互验收页，不作为业务页面模板。

页面组件不直接深层覆盖 `.el-*`。Element Plus 的 Select、Tooltip、Popover、Dialog 等 Teleport 内容，必须显式拥有 `.lucky-theme`；当前薄封装会自动合并用户传入的 `popper-class` / `modal-class`，避免覆盖调用方扩展。

## 验收结果

历史基线曾在 1346px 视口进行浏览器实测（不代表当前全站回归均通过）：控件三档尺寸、圆角、按钮字号与行高、Checkbox 16 × 16、Tag 两态、一级/二级 Tabs、Radio、Switch、Pagination 三档与中文 locale、Dialog 遮罩、Badge 两种圆角、Empty、Tooltip、Popover 均通过；25 列表格保持左 5 / 右 1 固定、中段横向滚动，查询分裂按钮菜单可正常展开；Select/Tooltip/Popover/Dialog/Pagination 浮层类名包含 `lucky-theme`；全局搜索的键盘导航、目标高亮、复制播报、选择器、页签切换、弹窗关闭与 Teleport 均由交互脚本验证；控制台无业务错误，页面无横向溢出。

验收截图：[lucky-components-overview.png](./lucky-components-overview.png)、[lucky-components-prompt.png](./lucky-components-prompt.png)、[lucky-components-patterns.png](./lucky-components-patterns.png)。

历史实测补充：3 组 Tabs 各自独立绑定，DOM id 无重复；页头在全部 8 个分区都有当前组高亮；键盘首个焦点为跳转链接，侧栏与页头有 2px 品牌色焦点环；所有 Select 组合框均有可访问名称（分页页大小由 `LuckyPagination` 补名称）；表格 760px 下改为容器内横向滚动，不再裁切列。

最近的整站审查发现箱货错误图标的 ARIA 语义及空表头仍待完善；部分文字对比度也需按正常文字、弱提示和禁用态逐项核对，已有颜色例外登记在 `EX-012`。因此不宣称非颜色规则全部通过或整体 WCAG AA 合规。组件面向 1280px 及以上桌面后台场景，不作为完整生产组件库发布。

### 产品导航菜单 `LuckyProductNavigation`

设计依据：原始即时设计稿「导航菜单」`0:15719`，56px 高、品牌区 192×32、品牌区与菜单间隔 40、菜单项间隔 24、T4 14/22。来源截图保存在 `output/product-navigation-source.png`。产品字体沿用 Web 字体栈，不使用设计稿微软雅黑覆盖。

```vue
<LuckyProductNavigation v-model="activeKey" :items="navigationItems" more-key="settings" @select="navigate">
  <template #brand><img src="/product-logo.svg" alt="产品名称" /></template>
  <template #account="{ compact }">
    <!-- 账号触发器始终保留头像；用户名使用 v-show="!compact" -->
  </template>
</LuckyProductNavigation>
```

`items: ProductNavigationItem[]`，每项包含唯一 `key`、`label`，以及可选的 `disabled`、`emphasized`（强调字重）、递归 `children`。`v-model` 是叶子菜单 key；`select(key, path)` 由调用方处理路由，不自动跳转。复用 Element Plus Menu 的键盘操作、禁用和子菜单；下拉层自动继承主题。`moreKey` 指定常驻「更多设置」项的 key（默认 `settings`，需包含该菜单项）。按容器实测宽度先通过账号插槽 `compact` 隐藏用户名，再从右向左收纳普通菜单，收入项放在原设置子项之前、维持原顺序；没有独立「…」入口。宽度恢复后自动展开，路由 key 不变，`path` 随当前菜单层级变化。`brand` 插槽替换默认原稿产品标识，`account` 插槽为空则不占用空间。

预览中的智能助理／更多设置下拉子项为演示数据，不代表已确认的业务菜单；账户服务未接入。实时复核确认选中下划线为 3px，智能助理使用强调字重；账号箭头为辅助文字色。设计文件只读，未更改源稿。

默认品牌区直接使用原稿 `0:15721` 导出的完整产品标识，保留「小沓AI」、竖线及原副标，按 192×32 显示；不改名、不重新排字。该产品品牌区与 Lucky design 组件工作台名称独立。
