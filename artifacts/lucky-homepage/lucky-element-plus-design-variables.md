# Lucky design × Element Plus 品牌 Token 规范

> 版本：`1.1.16-spec`  
> Element Plus 基线：`2.14.8`  
> 状态：规范层合同，不含 Vue Demo、共享组件或生产包  
> 数值事实源：`tokens.json`；CSS API：`tokens.css`；主题适配：`element-plus-theme.css`

## 1. 职责、事实源与优先级

这套规范不是从 Element Plus 默认主题“换几个颜色”，而是保留 Element Plus 2.14.8 的组件结构、无障碍行为与公开扩展点，把 Lucky design 的品牌值、几何、状态和业务例外稳定地映射进去。

| 优先级 | 负责方 | 权威内容 |
|---:|---|---|
| 1 | Lucky design `tokens.json` | Token 数值、状态、别名、例外与设计稿证据 |
| 2 | Lucky design `tokens.css` | 页面可消费的 `--lucky-*` CSS 变量 |
| 3 | Lucky design 视觉规范 | 组件语义、变体、状态与页面骨架 |
| 4 | Element Plus 2.14.8 | 组件 DOM、props、slots、交互与公开 CSS 变量 |
| 5 | Lucky design Adapter | `--lucky-*` → `--el-*` 与少量受控选择器 |

明确边界：

- Element Plus 默认值不是 Lucky design 的默认值。
- 业务页面不得直接消费 `--el-*`，只消费 `--lucky-*`。
- Token 缺失时先登记 Registry；禁止在业务页面写裸值。
- 结论冲突时，Lucky design 已确认的品牌值与业务例外优先；组件行为优先遵循 Element Plus 的公开能力。

## 2. Lucky design 四层 Token

| 层级 | 示例 | 用法 |
|---|---|---|
| Primitive | `color.palette.brand.primary = #5745FF` | 只用于定义语义或组件 Token |
| Semantic | `border.color.control`、`effect.shadow.overlay` | 业务页面优先引用 |
| Component | `component.control.height.standard = 32px`、`component.table.row-height = auto` | 只允许登记过的变体 |
| Page Exception | 首页表格列宽、VGM 特有结构 | 必须说明页面范围、理由与证据 |

当前 Registry 为 239 项，其中六组完整色板为 36 项；A2UI 278 项已逐项覆盖，结论为 `adopted 70 / mapped 91 / exception 34 / excluded 83`。完整数据只在 `tokens.json` 维护，本文件不复制全量矩阵。

## 3. Element Plus 适配原则

1. **结构不改**：不复制组件 CSS，不重建 Element Plus 的表单、表格或浮层行为。
2. **公开变量优先**：先映射 `--el-*`；没有公开变量时，才使用主题入口内的受控选择器。
3. **一套主题入口**：应用只加载一次 `element-plus-theme.css`。
4. **作用域明确**：主题挂在 `.lucky-theme`，不污染同页其他设计系统。
5. **浮层同样受控**：Dialog、Select 下拉、DatePicker 面板、Message、Notification、Tooltip 等 Teleport 内容必须显式获得 `.lucky-theme` 或等效变量上下文。
6. **不反写派生态**：Adapter 为 Element Plus 补齐的中间色，不新增为 Lucky design 品牌档位。
7. **版本冻结**：本规范以 Element Plus 2.14.8 验证；升级前必须重跑本文件的变量存在性检查。

## 4. 品牌色映射

Lucky design 品牌色板为六档，Element Plus 主色是更密的九档色阶。Deep 作为设计色阶保留，其余五个语义档映射到最近档位：

| Lucky design Token | 值 | Element Plus 变量 | 映射类型 |
|---|---:|---|---|
| `color.palette.brand.primary` | `#5745FF` | `--el-color-primary` | direct |
| `color.palette.brand.dark` | `#402EE6` | `--el-color-primary-dark-2` | direct |
| `color.palette.brand.light` | `#6C5CFF` | `--el-color-primary-light-3` | direct |
| `color.palette.brand.lighter` | `#BAB3FF` | `--el-color-primary-light-7` | direct |
| `color.palette.brand.extralight` | `#F1F0FF` | `--el-color-primary-light-9` | direct |

Element Plus 仍需要 `light-5` 与 `light-8` 用于 hover、focus、禁用与混合状态。它们是 **adapter-derived**：

```css
--el-color-primary-light-5:
  color-mix(in srgb, var(--lucky-color-brand-primary) 50%, var(--lucky-color-neutral-white));
--el-color-primary-light-8:
  color-mix(in srgb, var(--lucky-color-brand-primary) 16%, var(--lucky-color-neutral-white));
```

这两项不是 Lucky design 品牌第 6、7 档，不得重新命名为品牌 Token，也不得反向写入设计稿。

## 5. 完整映射矩阵

| Lucky design Token | Element Plus 变量 / 扩展点 | 组件 | 映射类型 | 回归说明 |
|---|---|---|---|---|
| `--lucky-font-family-sans` | `--el-font-family` | 全局 | direct | 设计稿、HTML 与 Element Plus 共用同一字体栈 |
| `--lucky-font-family-numeric` | 组件级 `font-family` | 统计数字 | direct | Barlow Medium 500；仅用于重要指标、计数、箱量与版本号，不改变 Element Plus 全局字体 |
| `--lucky-icon-library` | `lucide` | 图标 | direct | 封装组件统一注入 Lucide；不得再用 Element Plus 默认可见图标 |
| `--lucky-font-size-body` | `--el-font-size-base` | 全局 | direct | T4 正文 14 |
| `--lucky-font-size-caption` | `--el-font-size-small` | 辅助文字 | direct | T5 12/20 |
| `--lucky-font-size-title` | `--el-font-size-large` | 标题 | direct | T3 16/24 |
| `--lucky-color-neutral-primary` | `--el-text-color-primary` | 全局 | direct | 主文字 #17181A |
| `--lucky-color-neutral-regular` | `--el-text-color-regular` | 全局 | direct | 常规文字 |
| `--lucky-color-neutral-secondary` | `--el-text-color-secondary` | 全局 | direct | 占位、禁用需另行区分 |
| `--lucky-color-neutral-placeholder` | `--el-text-color-placeholder` | Input / Select | direct | 不使用 Element Plus 默认灰 |
| `--lucky-color-neutral-white` | `--el-bg-color`、`--el-bg-color-overlay` | 全局 / 浮层 | direct | 纯白面板 |
| `--lucky-color-neutral-border-extralight` | `--el-bg-color-page`、`--el-fill-color-light` | 页面 / 表头 | direct | 冷灰底 |
| `--lucky-color-neutral-border-lighter` | `--el-fill-color-lighter`、`--el-border-color-lighter` | 弱填充 / 弱边框 | direct | 不替代控件边框 |
| `--lucky-border-color-control` | `--el-border-color` | Input / Select / 复选框 | direct | 1px |
| `--lucky-border-color-weak` | `--el-border-color-light`、`--el-table-border-color` | 表格 / 弱分割 | direct | 1px |
| `--lucky-radius-small` | `--el-border-radius-base`、`--el-border-radius-small` | 控件 / 标签 | direct | r4 |
| `--lucky-radius-medium` | `--el-dialog-border-radius`、`--el-popover-border-radius` 等 | 卡片 / 浮层 | direct | r8 |
| `--lucky-control-height-large` | `--el-component-size-large` | 大控件 | direct | 40 |
| `--lucky-control-height-standard` | `--el-component-size` | 标准控件 | direct | 32 |
| `--lucky-control-height-compact` | `--el-component-size-small` | 紧凑控件 | direct | 28；仅用于明确声明的紧凑区域 |
| `--lucky-control-font-size-large` | `$input-font-size.large`、`$button-font-size.large` | 大控件 | direct | 40px 内部文字 T3 16/24 |
| `--lucky-control-font-size-standard` | `$input-font-size.default`、`$button-font-size.default` | 标准控件 | direct | 32px 内部文字 T4 14/22 |
| `--lucky-control-font-size-compact` | `$input-font-size.small`、`$button-font-size.small` | 紧凑控件 | direct | 28px 内部文字 T5 12/20 |
| `--lucky-checkbox-size` | `--el-checkbox-input-width/height` | Checkbox | direct | 16×16 |
| `--lucky-radius-checkbox` | `--el-checkbox-border-radius` | Checkbox | direct | r2 |
| `--lucky-status-tag-height` | `.el-tag` 受控选择器 | Tag | controlled-adapter | Element Plus 无公开高度变量 |
| `--lucky-status-tag-padding-x` | `.el-tag` 受控选择器 | Tag | controlled-adapter | 左右 8 |
| `--lucky-font-size-caption` | `--el-tag-font-size` | Tag | direct | T5 字号 12；字重与行高由受控选择器锁定为 400 / 20 |
| `--lucky-table-header-height` | `.el-table__header th` 受控选择器 | Table | controlled-adapter | 32；无公开表头高度变量 |
| `--lucky-table-row-height` | `.el-table__body td` | Table | controlled-adapter | `auto`；不得锁死 64 |
| `--lucky-table-row-height-single-line-reference` | 设计稿参考 | Table | unsupported | 64 仅单行参考，不进入 CSS 固定高度 |
| `--lucky-effect-shadow-overlay` | `--el-dialog-box-shadow` 等 | Dialog / Notification | direct | 浮层阴影 |
| `--lucky-effect-shadow-popover` | `--el-popper-box-shadow` 可选 | Tooltip / Popover | direct | 若公开变量可用 |
| `--lucky-effect-shadow-sticky-left` | `--el-table-fixed-left-column` | Table | direct | 左侧固定列阴影；使用公开变量 |
| `--lucky-effect-shadow-sticky-right` | `--el-table-fixed-right-column` | Table | direct | 右侧固定列阴影；使用公开变量 |
| `--lucky-color-status-success-text` | `--el-color-success` | 全局状态 | direct | Success 主色 |
| `--lucky-color-status-success-bg` | `--el-color-success-light-9` | 全局状态 | direct | Success 浅底 |
| `--lucky-color-status-success-border` | `--el-color-success-light-8` | 全局状态 | direct | Success 描边 |
| `--lucky-color-status-warning-text` | `--el-color-warning` | 全局状态 | direct | Warning 主色 |
| `--lucky-color-status-warning-bg` | `--el-color-warning-light-9` | 全局状态 | direct | Warning 浅底 |
| `--lucky-color-status-danger-text` | `--el-color-danger` | 全局状态 | direct | 危险状态文字使用 Danger Dark |
| `--lucky-color-palette-danger-primary` | `--el-color-error` | 表单校验 | direct | 表单错误文案、描边与超限计数使用 Danger Primary |
| `--lucky-color-status-danger-bg` | `--el-color-danger-light-9`、`--el-color-error-light-9` | 全局状态 | direct | Danger / Error 共用浅底 |
| `--lucky-color-status-info-text` | `--el-color-info` | 全局状态 | direct | Info 主色 |
| `--lucky-color-status-info-bg` | `--el-color-info-light-9` | 全局状态 | direct | Info 浅底 |
| `--lucky-color-status-info-border` | `--el-color-info-light-8` | 全局状态 | direct | Info 描边 |

映射类型固定为：

- `direct`：直接映射公开 CSS 变量。
- `derived`：Element Plus 需要的中间值，由 Lucky design 品牌值计算得到。
- `controlled-adapter`：没有原生扩展点，只在主题适配层集中使用。
- `unsupported`：只作为设计参考或业务约束，不强行伪造 CSS 变量。

### 5.1 状态语义映射

Element Plus 的 `success / warning / danger / error / info` 内置状态色阶统一映射到 Lucky design 的 `text / bg / border` 三层语义。主色使用 `text`，浅底使用 `bg`；描边优先使用 Registry 已登记的 `border`。

| Element Plus 状态 | `--el-color-*` | `--el-color-*-light-9` | `--el-color-*-light-8` | 来源 |
|---|---|---|---|---|
| Success | `color.status.success.text` | `color.status.success.bg` | `color.status.success.border` | direct |
| Warning | `color.status.warning.text` | `color.status.warning.bg` | 由 warning text 混白 32% | **derived** |
| Danger | `color.status.danger.text` | `color.status.danger.bg` | 由 danger text 混白 32% | **derived** |
| Error | 复用 `color.status.danger.text` | 复用 `color.status.danger.bg` | 由 danger text 混白 32% | **derived** |
| Info | `color.status.info.text` | `color.status.info.bg` | `color.status.info.border` | direct |

约束：

- `warning / danger / error` 的 `light-8` 是 **adapter-derived**，不写入 Registry，也不作为设计稿状态色。
- `error` 不新增独立 Lucky design 状态 Token；它复用 danger 语义，避免同一错误在组件与页面中呈现两种红。
- Element Plus 的其余 `light-*` 档位继续由 Element Plus 自身变量或 adapter 计算，不反向扩展 Lucky design 状态色阶。
- 状态标签或表单校验使用上述变量时，仍需按 `design-spec.html` 的实心 / 空心规则控制强调层级。

## 6. 组件状态与变体

### 6.1 控件

| 变体 | 高度 | 内部文字 | 圆角 | 使用范围 |
|---|---:|---|---:|---|
| 大 | 40 | T3 16 / 24 | 4 | 高点击热区、主操作 |
| 标准 | 32 | T4 14 / 22 | 4 | 默认；未声明尺寸的常规 Input / Select / Button |
| 紧凑 | 28 | T5 12 / 20 | 4 | 仅在明确声明的紧凑区域使用 |

控件未声明尺寸时使用标准 32。Select 的紧凑态必须通过组件的 `size="small"` 或登记过的 variant 使用 `--el-component-size-small`，不得在页面内直接设置高度。40 / 32 / 28 是三个独立变体，不是四舍五入后的视觉近似。内部文字必须随控件尺寸联动为 16 / 14 / 12px，不得仅缩放高度而沿用统一字号。

### 6.2 Status Tag

- 高度 24，水平内边距 8，圆角 4，文字 T5 `12 / 20 / 400`。
- 空心状态标注：文字色 + 描边，表示特殊状态，视觉强度高于正文但低于实心标签。
- 实心状态标签：浅底 + 文字色或深阶，更醒目。
- 状态标签的 24px 高度和 8px 内边距在 Element Plus 2.14.8 中没有完整公开变量，由 `.lucky-theme .el-tag` 受控适配。
- `--el-tag-font-size` 只承载 T5 字号；字重 400、行高 20 与高度、水平内边距一起由 `.lucky-theme .el-tag` 受控选择器锁定，不得误用 caption-semibold。
- 多选 Select 的已选值复用中性实心 Tag：`#E8EAEE` 底、`#17181A` 字、24px 高、r4、左右 8px。快捷删除按钮为 12px 圆形，默认透明底，悬停使用 `#E1E2E6` 底与 `#74777F` 图标，不使用品牌紫或 Element Plus 默认青色。
- 表单错误文案、描边与超限计数使用 Danger Primary `#FF5733`。状态标签、胶囊、消息与数字角标默认引用同组 Dark；`text-strong`（Deep）仅用于明确要求高对比的专项场景，不作为默认。相关 AA 不达标组合由 `EX-012` 管理。

### 6.3 Table

| 项目 | 规范 |
|---|---|
| 表头 | 32px，T4 14/22/400 |
| 数据行 | `auto`，随内容增长 |
| 单行参考 | 64px，只用于设计稿估算 |
| 行间分割 | 1px 横向线 |
| 固定列 | 左 5 列 + 右 1 列固定，中间横向滚动 |
| 页面横滚 | 禁止；只有表格容器可横滚 |
| 排序/筛选 | 变化后回第 1 页 |

禁止写法：

```css
.el-table__row { height: 64px; }
```

Element Plus 2.14.8 没有 `--el-table-row-height` 或 `--el-table-header-height`。表头和数据行维度由 `.lucky-theme` 内的受控适配完成。

Element Plus 2.14.8 提供左右独立的固定列阴影变量。Lucky design 不伪造单一 `--el-table-fixed-box-shadow`：

```css
--el-table-fixed-left-column: var(--lucky-effect-shadow-sticky-left);
--el-table-fixed-right-column: var(--lucky-effect-shadow-sticky-right);
```

### 6.4 Dialog / Popover / Message

- Dialog、MessageBox：r8；使用 overlay Effect。
- Popover、Tooltip：r8；使用 popover Effect。
- Notification：r8；使用 overlay Effect。
- Teleport 后必须仍处于 `.lucky-theme` 上下文。
- 禁止为不同页面设置不同弹窗圆角或阴影。

## 7. Teleport 与主题传播

Element Plus 的以下内容通常会挂到 `body`：

- Dialog / Drawer
- Select 下拉
- DatePicker / TimePicker 面板
- Message / Notification
- Tooltip / Popover
- Dropdown / ContextMenu

接入时必须满足至少一项：

1. 将 `append-to` / `teleported` 目标限定在 `.lucky-theme` 容器内；或
2. 为主题的 Teleport 容器显式添加 `.lucky-theme`；或
3. 通过 Element Plus 的主题上下文让浮层获得等效的 `--lucky-*` 和 `--el-*` 变量。

不能只给页面根节点加类，然后假设 Teleport 会自动继承。每次引入新的浮层组件都要做一次主题继承回归。

## 8. 加载顺序与主题入口

```html
<link rel="stylesheet" href="element-plus/theme-chalk/index.css">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="element-plus-theme.css">
<link rel="stylesheet" href="app.css">
```

```html
<div class="lucky-theme">
  <App />
</div>
```

规则：

- `tokens.css` 只发布 `--lucky-*` 当前 API，旧别名是 deprecated 兼容层。
- `element-plus-theme.css` 只负责 `--el-*` 映射和登记过的受控选择器。
- 业务 CSS 只能消费 `--lucky-*`，不能直接写 `--el-*`，也不能写页面级 `.el-*` 深层覆盖。
- 不使用 `!important` 修补主题；不使用第二套主题；不创建页面私有 Token 文件。

## 9. 禁止清单

- 禁止把 Element Plus 默认 `#409EFF` 作为 Lucky design 主色。
- 禁止伪造 `--el-table-row-height`、`--el-table-header-height`、`--el-tag-height`、`--el-tag-padding`。
- 禁止在页面中写 `.el-select__wrapper { height: 28px; }`、`.el-dialog__body { ... }` 等深层选择器。
- 禁止直接改组件内部结构或依赖未公开 DOM 层级。
- 禁止把 `light-5` / `light-8` 当作 Lucky design 品牌档位。
- 禁止把 64px 单行参考写成固定行高。
- 禁止用不同页面各自的标签圆角、表格行高或状态色。

## 10. 最小主题 CSS 示例

```css
.lucky-theme {
  --el-color-primary: var(--lucky-color-brand-primary);
  --el-color-primary-dark-2: var(--lucky-color-brand-dark);
  --el-color-primary-light-3: var(--lucky-color-brand-light);
  --el-color-primary-light-7: var(--lucky-color-brand-lighter);
  --el-color-primary-light-9: var(--lucky-color-brand-extralight);
  --el-color-primary-light-5: color-mix(in srgb, var(--lucky-color-brand-primary) 50%, var(--lucky-color-neutral-white));
  --el-color-primary-light-8: color-mix(in srgb, var(--lucky-color-brand-primary) 16%, var(--lucky-color-neutral-white));

  --el-component-size-large: var(--lucky-control-height-large);
  --el-component-size: var(--lucky-control-height-standard);
  --el-component-size-small: var(--lucky-control-height-compact);
  --el-border-radius-base: var(--lucky-radius-small);
  --el-border-radius-small: var(--lucky-radius-small);
}
```

完整可用版本见 `element-plus-theme.css`。

## 11. 验证清单

### Token 与变量

- [ ] `tokens.json` 可解析。
- [ ] Registry ID 与 CSS 变量唯一。
- [ ] `tokens.css` 中每个 `var(--lucky-*)` 都有定义。
- [ ] `element-plus-theme.css` 中每个 `--el-*` 都在 Element Plus 2.14.8 的声明变量中存在。
- [ ] 不存在 `#409EFF`。
- [ ] 不存在伪造变量 `--el-table-row-height`、`--el-table-header-height`、`--el-tag-height`、`--el-tag-padding`。
- [ ] `light-5` / `light-8` 已标注 `derived`，没有写入 Registry。
- [ ] 状态色映射使用 text / bg / border 三层语义；`warning / danger / error light-8` 已标注 derived。
- [ ] Registry 239 项与规范页、README 统计一致。

### 组件与页面

- [ ] 未声明尺寸时默认使用标准 32；40 / 32 / 28 三档控件可区分，内部文字分别为 16 / 14 / 12px；紧凑 Select 仅用于明确声明的区域，页面范式筛选使用标准 32。
- [ ] Tag 高度 24、水平 padding 8、r4、T5 12/20/400。
- [ ] Table 表头 32、数据行 auto、1px 行线。
- [ ] 固定列使用 `--el-table-fixed-left-column` 与 `--el-table-fixed-right-column`，左右阴影不互换。
- [ ] 一级 / 二级 Tab 首项文字贴内容左缘，后续项左右内边距均为 20；一级 Tab 标题到选中描边 12px，二级 Tab 与状态项为 10px；二级 Tab 与状态单选过滤项使用 32 / T4 14/22，状态组间距 40px、名称与徽标间距 8px，选中下划线覆盖整项；筛选区与二级 Tab 之间无上分割线，二级 Tab 组底部使用 1px 分割线；已选 Select / DatePicker 悬停只显示清空图标，清空后恢复“名称 + 箭头”。
- [ ] 左 5 右 1 固定列，只有中间可横滚。
- [ ] Dialog、Popover、Notification 使用统一 r8 与 Effect。
- [ ] 所有 Teleport 浮层仍在 `.lucky-theme` 上下文。
- [ ] 1200px 宽度无页面级横向溢出。
- [ ] 无页面级 `.el-*` 深层覆盖、无 `!important`、无第二套主题。
- [ ] 业务页面的可访问性独立验收；不以工作台 axe-core 结果替代。

## 12. 版本、边界与待定

| 项目 | 状态 |
|---|---|
| Element Plus 2.14.8 | 已验证变量基线 |
| Vue 版本 / 包命名空间 / 导出路径 | `pending`，实现阶段冻结 |
| 产品字体映射 | 已确认：Helvetica Neue → PingFang SC → Microsoft YaHei 回退栈 |
| 状态标签对比度 | 使用状态 Dark 视觉基线；颜色例外由 `EX-012` 管理，业务页面仍为 `pending` |
| A2UI 278 项覆盖 | 已完成，统计见 `tokens.json` |
| 组件工作台薄封装 / 生产包 | 验收页薄封装已存在；生产共享组件包本阶段不交付 |

生产化实施时，以本文件、`tokens.json`、`tokens.css`、`element-plus-theme.css` 作为 Vue 3 + Element Plus 二次开发的输入；组件工作台继续作为视觉与交互回归页。
