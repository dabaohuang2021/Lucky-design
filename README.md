# Lucky design

基于 Vue 3 与 Element Plus 的品牌化组件、设计规范与可交互业务页面范式。

## 本地运行

需要 Node.js 22.19 或更新的兼容版本。

```bash
cd artifacts/lucky-element-plus-components
npm ci
npm run dev -- --host 127.0.0.1 --port 4174
```

打开 http://127.0.0.1:4174/ 。列表范式位于 `#patterns`，详情范式位于 `#pattern-detail`。

## 目录

- `artifacts/lucky-element-plus-components/`：展示站、Lucky 组件、主题及验证脚本。
- `artifacts/lucky-homepage/`：Token 事实源、设计规范及接入约定。
- `docs/superpowers/plans/`：详情范式需求与分阶段实施文档。

保留上述相对目录结构，展示站会直接导入规范目录中的 `tokens.json`。

## 验证

```bash
cd artifacts/lucky-element-plus-components
npm run build
npm run check:names
node lucky-page-contract.mjs
```

浏览器交互验证需要先启动 4174 端口的开发服务器，安装浏览器后执行对应脚本：

```bash
npx playwright install chromium
node lucky-pattern-interaction-verify.mjs
node lucky-detail-pattern-verify.mjs
```

更多说明见 [组件工作台 README](artifacts/lucky-element-plus-components/README.md) 和 [验证边界](artifacts/lucky-element-plus-components/verification/README.md)。

当前包含脱敏样例与本地交互；真实提交、发送和服务端存储需由业务项目接入。依赖、构建产物与历史走查截图不纳入版本库。
