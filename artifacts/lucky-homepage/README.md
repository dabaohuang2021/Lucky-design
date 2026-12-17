# Lucky design 视觉设计规范

> 版本：`1.1.16-spec`  
> 日期：2026-11-23  
> 范围：桌面后台通用规范层 + Element Plus 品牌适配；组件工作台（`../lucky-element-plus-components`）是本规范的视觉与交互验收页，不作为业务模板或生产组件库。  
> 设计稿：[Lucky design 设计稿 / 页面 1](https://js.design/f/bHQg1h?mode=design&p=WUfh2zuilU)（页面 `7:268`；主画板 `0:14706`）

## 1. 当前结论

本版完成了设计规范的事实源、视觉规则、交互规则、生成约束与 Element Plus 接入约束。新的设计稿或 HTML 原型应从本版规范出发，不得再从开发截图或单个页面样式反向推测基线。

```text
Registry Token       239
A2UI Token           278
A2UI 覆盖结论         adopted 70 / mapped 91 / exception 34 / excluded 83
兼容别名              73
Lucky design 例外    11
视觉 Token 分层       Primitive / Semantic / Component / Page Exception
```

本版仍保留 **5 个权威 pending**：`EX-008`、`EX-009`、`EX-010`、`EX-011`、`layout.table.middle-width.home`。（`effect.inset.brand` 归入 `EX-011`，不单列。）`EX-005` 已随 2026-11-20 字体栈冻结关闭。这些项目必须在生成时保留边界，不能被当作已经闭环的事实。

本版采用用户确认的中性色板与状态 Dark 作为视觉基线，不为了局部 AA 指标继续压暗文字。颜色对比度由 `EX-012` 统一登记；组件工作台只对非颜色规则执行 axe-core，业务页面仍需独立验收，因此本规范**不宣称整体 WCAG AA 合规**。

## 2. 事实源与优先级

| 优先级 | 文件 | 职责 |
|---:|---|---|
| 1 | `tokens.json` | 唯一数值事实源；Token、别名、例外、A2UI 覆盖与证据登记 |
| 2 | `tokens.css` | CSS 变量实现；新代码只使用 `--lucky-*` |
| 3 | `design-spec.html` | 视觉语义入口；采用 17 章正文与 A–D 四个精简附录。A2UI 完整覆盖矩阵只在 `tokens.json#a2uiCoverage`，规范页保留覆盖摘要、例外、5 个权威 pending 与追溯入口 |
| 4 | `interaction-framework.md` | 列表、编辑维护、配置弹窗、资料校对及状态交互行为 |
| 5 | `generation-contract.md` | 设计稿与 HTML 的生成结构、引用和禁止项 |
| 6 | `element-plus-adapter.md` | Element Plus 2.14.8 的主题入口、作用域、浮层与扩展点约束 |
| 7 | `element-plus-theme.css` | `--lucky-*` → `--el-*` 的可接入品牌主题适配层 |
| 8 | `lucky-element-plus-design-variables.md` | Lucky design × Element Plus 的完整品牌 Token 与组件映射规范 |
| 9 | `token-board.html` | **仅历史审计证据**，不是规范事实源，不参与新页面取值 |

发生冲突时：数值读 `tokens.json`；视觉语义读 `design-spec.html`；交互行为读 `interaction-framework.md`；前端接入读 `element-plus-adapter.md` 与 `lucky-element-plus-design-variables.md`。语义冲突必须登记为例外或 pending，不能静默选择一方。

`design-spec.html` 的阅读顺序固定为：原则与适用范围 → 基础视觉属性 → 组件与状态 → 可访问性与交互 → 生成接入与治理 → 附录。A2UI 完整矩阵、278 项 Token 与使用规则只在 `tokens.json#a2uiCoverage` 维护；规范页保留覆盖摘要与追溯入口，避免正文和附录形成两套规范。

§01 末尾的「协作执行条款」是设计、研发与 AI 编码的共同基线（字体范围、Lucide 图标、标准 32 + T4 正文、Token 纪律与状态矩阵）；§15 引用 `generation-contract.md` §12 的可复制提示词模板。

## 3. Token 体系

| 层 | 用途 | 约束 |
|---|---|---|
| Primitive | 原始颜色、字号、行高、字重、间距、圆角、Effect 等值 | 定义与追溯；页面优先通过语义层消费 |
| Semantic | 边框、布局宽度、Effect、动效、层级等语义别名 | 组件与页面按语义引用 |
| Component | Select、状态标签、表格、筛选胶囊、操作列等组件几何 | 只允许登记过的变体 |
| Page Exception | 首页专用颜色、设计稿字体例外等 | 限定页面范围，不扩散为全局语义 |

`tokens.css` 只把 `--lucky-*` 作为当前 API。73 个旧变量保留为**兼容别名**，状态为 `deprecated`，`deprecatedIn: 1.1.0-spec`，`removeIn: 1.2.0`；新页面、原型和新组件不得继续引用旧变量。

### 3.1 已确认的常用基线

| 项目 | 值 |
|---|---|
| 正文 T4 | `14 / 22`，Regular |
| 辅助 T5 | `12 / 20`，Regular |
| 一级 Tab | `20 / 28`，Semibold；标题到选中描边 `12px` |
| 二级 Tab | `32px / T4 14 / 22`；常规 400，选中 500；标题到选中描边 `10px` |
| 状态单选过滤项 | `32px / T4 14 / 22 / Semibold 600`；标题到选中描边 `10px`；组间距 `40px`；名称与数量徽标间距 `8px`；徽标 `22px` 高 / 最小 `19px` / T5 `12 / 20` / 左右 `6px`；选中下划线覆盖整项 |
| 控件字号 | 40px → T3 `16 / 24`；32px → T4 `14 / 22`；28px → T5 `12 / 20` |
| Select | 标准 `32px`（默认）/ 大 `40px` / 紧凑 `28px`；均为 Registry Token；内部文字 `14 / 16 / 12px`；页面范式筛选使用标准 32 |
| 状态标签 | 高 `24px`，圆角 `4px`，T5；父容器高 `32px` |
| 表头 / 数据行 | `32px / Auto`；`64px` 仅为单行参考 |
| 控件圆角 | `4px` |
| 卡片 / 浮层圆角 | `8px` |
| 徽标圆角 | 大档 `12px`；小档 `4px` |
| 页面最小宽度 | `1280px` |
| 桌面导航高度 | `56px`（`layout.nav.height`） |
| 主侧栏宽度 | `216px`（`layout.sidebar.width`） |

色板以 `color.palette.*` 为唯一事实源，共六组、每组六档：电光紫（品牌）、Danger、Warning、Success、Lakeblue（辅助）、Purple（辅助）。第 3 档固定为 Primary；六档名称依次为 Deep / Dark / Primary / Light / Lighter / Extralight。表单错误文案、描边与超限计数使用 Danger Primary `#FF5733`。状态标签、胶囊、消息与数字角标默认使用同组 Dark：Danger、Warning、Pending 直接引用 Dark，Success、Info 使用既有的 `status.success.deep` / `status.info.deep` Dark 别名；`text-strong`（Deep）只保留给明确要求高对比的专项场景。待确认标签的 `#F5F0FF` 是状态专用浅底，不等同于 Purple Extralight `#F1F0FF`。页面例外必须通过 `canonical` 指向色板，不得复制裸值。

## 4. 页面布局与表格

### 4.1 首页

| 分区 | 内容 | 数值 |
|---|---|---:|
| 左固定 | 5 列：160 / 150 / 100 / 120 / 140 | `670px` |
| 中滚动 | 19 列 | `2630px` |
| 右固定 | 操作列 | `80px` |
| 分区合计 | 670 + 2630 + 80 | `3380px` |
| 记录总宽 | 设计稿记录 | `3398px` |
| 差异 | 3398 − 3380 | `18px`，pending |

左右固定列分别使用对应方向的 sticky Effect；只有表格容器横向滚动，页面级不得出现横向溢出。

### 4.2 VGM 提交页

VGM 提交是主画板 `0:14706` 内的一级 Tab `0:14711`，复用提单接单骨架，不新增颜色、字号或圆角 Token。

```text
17 列 = 左固定 5 列 690
      + 中滚动 11 列 1730
      + 右固定 1 列 80
      = 2500px
```

固定分区已确认；具体列宽与字段归属仍为 `pending-design-readback`，不得提前宣称闭环。页面状态、操作矩阵和业务推断见 `design-spec.html` 附录 C。

## 5. 交互与生成约定

- 列表页按“应用栏 → 导航 → 一级 Tab → 筛选 → 状态区 → 表格 → 分页”组织。
- 提交式筛选必须有查询快照；筛选草稿不得静默改变已生效条件。
- 查询、状态、排序和页大小变化回第 1 页；翻页不重新提交筛选草稿。
- 左侧固定 5 列、右侧固定操作列、中间横向滚动；返回详情时恢复页码、排序、横滚位置和触发行。
- 弹窗管理焦点进入、焦点限制、提交锁定和关闭后焦点恢复。
- 编辑修改必须区分 dirty 与保存中、成功和失败；离开或关闭前保护未保存内容。
- 必须定义 loading、empty、error、no-permission、dirty 及组合状态。

### 5.1 协作约定

组件工作台概览把以下条款作为设计、研发与 AI 编码的共同执行约定；完整文本与提示词见 `generation-contract.md` §12。

| 条款 | 约定 |
|---|---|
| 字体范围 | UI、标题与正文使用 `--lucky-font-family-sans`；默认正文 T4 `14 / 22 / 400` |
| 数字字体 | 重要统计数字使用 Barlow Medium 500 + `tabular-nums`，不用于普通文案 |
| 图标 | 仅使用 Lucide，线宽 `1.75`，尺寸 `14 / 16 / 20`，颜色继承文字色 |
| 组件默认 | 未声明尺寸时标准 `32px` + T4 `14 / 22`；页面范式筛选 Select 使用标准 32 |
| Token 纪律 | 只引用 Semantic / Component Token；不写裸值，不做页面级 `.el-*` 深层覆盖 |
- 禁止裸色值、裸字号、裸圆角、裸阴影、页面级 `.el-*` 深层覆盖和未登记变体。

完整行为见 `interaction-framework.md`，生成边界见 `generation-contract.md`。

## 6. Element Plus 接入约定

- Element Plus 基线固定为 2.14.8；唯一主题入口按 Element Plus → `tokens.css` → `element-plus-theme.css` 顺序加载。
- 主题作用域为 `.lucky-theme`；业务页面只消费 `--lucky-*`，`--el-*` 仅在适配层使用。
- Dialog、Popper、Select 下拉、日期面板、消息与提示等 Teleport 浮层必须继承同一主题上下文。
- 品牌六档中，Primary / Dark / Light / Lighter / Extralight 映射到 Element Plus 的 `primary / dark-2 / light-3 / light-7 / light-9`；Deep 保留为设计色阶，`light-5 / light-8` 为 adapter-derived。
- 优先使用公开 props、slots 和公开 CSS 变量；确需受控适配时，只能在主题入口集中登记选择器和回归范围。
- 禁止页面级 `.el-*` 深层覆盖、页面内 `!important`、第二套主题或私有 Token 命名空间。
- 本阶段只定义接入合同并提供主题适配 CSS；组件工作台中的薄封装仅用于视觉与交互验收，不构成生产组件包。

Vue 3 版本、包命名空间、生产主题包导出路径和共享组件包结构仍为 `pending`，在实现阶段冻结；Element Plus 基线为 `2.14.8`。

## 7. 例外、兼容与验收边界

| 项目 | 当前状态 | 约束 |
|---|---|---|
| 字体 | 已确认 | UI 与正文使用 `--lucky-font-family-sans`；重要统计数字使用 `--lucky-font-family-numeric`（Barlow Medium 500，等宽数字）；图标统一 Lucide 线性图标 |
| VGM 列宽 | `pending-design-readback` | 左 690 / 中 1730 / 右 80 为草案，不自称已验收 |
| 首页 18px 差异 | `pending` | 不得为抹平差异擅自改列宽 |
| 状态标签父容器 padding | `pending` | 30 个为 4，`0:16331` / `0:16681` 为 6；标签 24 / 父容器 32 为硬约束 |
| 品牌内阴影 | `pending` | 保留 Effect 证据，alpha 和生产适用范围待回读 |
| 状态标签对比度 | 已登记例外 | 标签、胶囊、消息与数字角标默认使用状态 Dark；相关 AA 不达标组合由 `EX-012` 管理，不再用 Deep 全局压暗 |
| 生产验收 | 未完成 | 响应式、全部组件实例、交互状态与实现还原度尚未验收 |

历史审计过程保留在 `token-board.html` 和附录 B；历史快照不能被解释为当前未关闭项，也不能与 `tokens.json`、`design-spec.html` 的当前口径并列成为事实源。

## 8. 文件索引

| 文件 | 用途 |
|---|---|
| `tokens.json` | 机器可读数值事实源、Registry、A2UI 覆盖、别名、例外与验证状态 |
| `tokens.css` | `--lucky-*` CSS 变量与兼容别名 |
| `design-spec.html` | 人工阅读的视觉规范入口 |
| `interaction-framework.md` | 交互行为事实源 |
| `generation-contract.md` | 设计稿与 HTML 生成合同 |
| `element-plus-adapter.md` | Element Plus 接入合同 |
| `element-plus-theme.css` | Lucky design 品牌主题适配层 |
| `lucky-element-plus-design-variables.md` | Lucky design × Element Plus Token 与组件映射规范 |
| `token-board.html` | 历史 Token 盘点与审计证据，不修改、不作为新规范 |
| `design-spec.png` | 规范正文归档截图（需在最终规范确认后重新生成） |
| `README.md` | 本索引与版本说明 |

## 9. 版本记录

| 版本 | 日期 | 变更 |
|---|---|---|
| `1.1.16-spec` | 2026-11-23 | 恢复用户确认的中性色板：Regular `#74777F`、Secondary `#A9ABB2`、Placeholder `#C9CBD0`，并补全使用场景；危险按钮、危险提示、数字气泡、状态标签与胶囊文字回退到 Dark；不新增颜色，对比度组合登记为 EX-012 |
| `1.1.15-spec` | 2026-11-23 | 无障碍收敛：Neutral/Regular 与 Placeholder 提升至 `#696C74`；新增 5 个状态 `text-strong` Token，标签文字改用同组 Deep；正文与状态标签达到 WCAG AA，工作台通过 axe-core 桌面、弹窗与移动端检查；Registry 增至 239 项 |
| `1.1.14-spec` | 2026-11-23 | 按即时设计稿节点复核状态单选过滤项：全部选项 T4 14/22 Semibold；数量徽标改为 22px 高、最小 19px、左右内距 6px、T5 12/20 Semibold；补登 3 个组件 Token，Registry 增至 234 项 |
| `1.1.13-spec` | 2026-11-23 | 细化 Tab 垂直节奏：一级 Tab 标题到选中描边 12px，二级 Tab 与状态项为 10px；页面范式移除筛选区与二级 Tab 之间的上分割线，二级 Tab 组底部增加与一级 Tab 同色同高的 1px 分割线 |
| `1.1.12-spec` | 2026-11-23 | 按设计稿确认二级 Tab 与状态单选过滤项统一为 **32 / T4 14/22**；组内间距 40px、名称与数量徽标间距 8px；状态下划线覆盖整项；二级 Tab 左缘与一级 Tab、筛选容器和表格对齐；Tab 焦点环统一为 2px BrandLighter |
| `1.1.11-spec` | 2026-11-23 | 收敛导航与筛选交互态：一级 / 二级 Tab 首项文字贴内容左缘，后续项保持 20px 左右内距，首项选中下划线等于文字宽度；已选 Select 悬停显示清空并恢复左侧 8px 内距；DatePicker 常显箭头、悬停显示清空、清空后恢复筛选名称；状态单选过滤项移除残留选中阴影并补充键盘焦点环 |
| `1.1.10-spec` | 2026-11-23 | 按修正后的设计稿同步：状态单选过滤项改为 **32 / T5**，取消整项底色与描边，改为文字下划线；筛选控件按“名称 / 名称 + 值”自动扩宽；单行数据行基准 64px，单元格上下内边距收敛为 4px |
| `1.1.9-spec` | 2026-11-20 | 按设计稿实测收敛：页面范式改用 Element Plus Table（固定列 + 横向滚动 + 选中行）；二级 Tab 内容区的 8 项更正为**状态单选过滤项**（28 / T5 / r4，非 Select）；新增操作胶囊 24 / r12、表头 T4 中性色、Tab 选中 3px 下划线、分页当前页品牌实心、Dialog 1px 描边；Registry 增至 231 项 |
| `1.1.8-spec` | 2026-11-20 | 设计系统对外名称统一为 **Lucky design**；组件工作台概览新增「协作约定」执行条款（字体范围、Lucide 图标、标准 32 / T4 正文默认值）与可复制的 AI Coding 提示词；Registry 223 项 |
| `1.1.7-spec` | 2026-11-20 | 新增 `font.family.numeric`（Barlow / 500 / tabular-nums）用于重要统计数字，`font.family.number` 降级为兼容别名；新增 `icon.library = lucide`，组件工作台统一产品字体并替换 Element Plus 默认图标；Registry 增至 223 项 |
| `1.1.6-spec` | 2026-11-20 | 冻结产品字体栈 `"Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", Arial, sans-serif`；设计稿、HTML 与 Element Plus 共用 `--lucky-font-family-sans`，Element Plus `$font-family` 改为消费该 Token；关闭 `EX-005`，权威 pending 由 6 项减为 5 项 |
| `1.1.5-spec` | 2026-11-19 | 登记 `layout.nav.height` 56px 与 `layout.sidebar.width` 216px，供产品页骨架与组件工作台复用；A2UI `--a2-nav-height`、`--a2-sidebar-width` 由 excluded 改为 mapped；同步组件工作台页面骨架去私有尺寸；Registry 增至 220 项 |
| `1.1.4-spec` | 2026-11-19 | 登记六组完整品牌 / 状态 / 辅助色板，每组六档并固定第 3 档为主色；新增 `color.palette.*` 事实源，状态语义与页面例外改为引用对应色阶；同步组件工作台完整色板区、Element Plus 浅描边映射与 Popover 标题字重；Registry 增至 218 项 |
| `1.1.3-spec` | 2026-11-19 | 补齐完整 H1–H8 / T1–T5 字阶，13 级均登记并绑定 Token；Registry 增至 182 项 |
| `1.1.2-spec` | 2026-11-18 | 明确控件未声明尺寸时默认标准 `32px`、正文默认 T4 `14 / 22 / 400`；将间距由封闭九档改为开放式 4px 节奏，补登 `6 / 10 / 14 / 18 / 28 / 40 / 48 / 56 / 64px`；同步 A2UI 覆盖结论为 `adopted 70 / mapped 91 / exception 34 / excluded 83`，Registry 增至 143 项；40px 控件内部文字统一为 T3 `16 / 24` |
| `1.1.1-spec` | 2026-11-17<br/>修订 2026-11-18 | 建立单一事实源、四层 Token、A2UI 278 项覆盖、73 个兼容别名、11 个例外、交互/生成/Element Plus 三份合同；保留 6 个权威 pending。移除重复 A2UI 矩阵和全量索引，合并为 17 章正文与 A–D 四个精简附录；处理 9 条浏览器批注，补充 `backgroundB`、五档状态色、完整 H/T 层级、三档控件、Auto 数据行、16×16 复选框和 1px 行分割线；建立 Element Plus 2.14.8 品牌适配层，Registry 为 134 项 |
| `1.0.3` | 2026-11-10 | 首页盘点与局部样式收口，仅作为历史版本 |

下一兼容移除版本为 `1.2.0`。生产级 HTML 原型与共享组件包须在本版规范审批通过后启动；当前组件工作台仅是验收页，不作为生产交付。
