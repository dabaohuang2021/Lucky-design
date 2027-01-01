import fs from 'node:fs'

const css = fs.readFileSync(new URL('./src/styles/app.css', import.meta.url), 'utf8')
const app = fs.readFileSync(new URL('./src/App.vue', import.meta.url), 'utf8')
const selectShowcase = fs.readFileSync(new URL('./src/components/SelectShowcase.vue', import.meta.url), 'utf8')
const specData = fs.readFileSync(new URL('./src/spec-data.ts', import.meta.url), 'utf8')
const packageJson = JSON.parse(fs.readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
const componentIndex = fs.readFileSync(new URL('./src/components/index.ts', import.meta.url), 'utf8')
const exportedComponents = [...componentIndex.matchAll(/export \{ default as (Lucky[A-Z]\w*) \}/g)].map(
  (match) => match[1],
)
const componentCount = exportedComponents.length
const elementPlusVersion =
  String(packageJson.dependencies['element-plus']).match(/\d+\.\d+\.\d+/)?.[0] ?? ''

const failures = []
const expect = (condition, message) => {
  if (!condition) failures.push(message)
}

expect(!/--workbench-/.test(css), 'Workbench CSS must not declare or reference private --workbench-* tokens')
expect(!/#[0-9a-f]{3,8}\b/i.test(css), 'Workbench CSS must not contain raw hex colors')
expect(!/font-size:\s*\d/.test(css), 'Workbench CSS font sizes must reference type-scale tokens')
expect(!/border-radius:\s*\d/.test(css), 'Workbench CSS radii must reference radius tokens')
expect(!/!important/.test(css), 'Workbench CSS must not use page-level !important overrides')
const spacingDeclarations = [...css.matchAll(/(?:padding|margin|gap):\s*([^;{}]+)/g)].map((match) => match[1].trim())
expect(
  spacingDeclarations.every((value) => value === '0' || /var\(--lucky-(?:space|border-width)/.test(value)),
  'Workbench CSS spacing must reference space tokens',
)
expect(!/font-size:\s*\d/.test(app), 'Workbench markup must not inline font sizes')

const tokensCss = fs.readFileSync(new URL('./src/styles/tokens.css', import.meta.url), 'utf8')
const PRODUCT_FONT_STACK = '"Helvetica Neue", Helvetica, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", "微软雅黑", Arial, sans-serif'
expect(
  tokensCss.includes(`--lucky-font-family-sans: ${PRODUCT_FONT_STACK};`),
  'Product font stack must stay frozen in tokens.css',
)
expect(
  tokensCss.includes('--lucky-font-family-numeric: "Barlow"'),
  'Numeric font family must be Barlow with a Chinese fallback',
)
expect(
  tokensCss.includes('--lucky-font-weight-numeric: 500;'),
  'Numeric font weight must stay at Barlow Medium 500',
)
expect(
  tokensCss.includes('--lucky-icon-library: lucide;'),
  'Icon library token must remain lucide',
)
expect(
  css.includes('font-family: var(--lucky-font-family-numeric);'),
  'Important numeric statistics must use the numeric font token',
)
expect(!/--lucky-font-family-number/.test(css), 'Workbench CSS must not use the deprecated numeric alias')
expect(!/@element-plus\/icons-vue/.test(app), 'Workbench markup must not import Element Plus default icons')

// Spec docs: version, brand and Select rule stay aligned with the workbench
const oldNamespace = new RegExp(['agent', 'os'].join(''), 'i')
const specHtml = fs.readFileSync(new URL('../lucky-homepage/design-spec.html', import.meta.url), 'utf8')
const specReadme = fs.readFileSync(new URL('../lucky-homepage/README.md', import.meta.url), 'utf8')
const workbenchReadme = fs.readFileSync(new URL('./README.md', import.meta.url), 'utf8')
const tokensJson = JSON.parse(fs.readFileSync(new URL('../lucky-homepage/tokens.json', import.meta.url), 'utf8'))
const registryCount = tokensJson.registry.length
const a2uiSummary = tokensJson.a2uiCoverageSummary
const a2uiSummaryText = `adopted ${a2uiSummary.adopted} / mapped ${a2uiSummary.mapped} / exception ${a2uiSummary.exception} / excluded ${a2uiSummary.excluded}`
const neutralTokens = tokensJson.registry.filter((token) => token.id?.startsWith('color.neutral.'))
const neutralValues = Object.fromEntries(neutralTokens.map((token) => [token.id, token.value]))
const neutralAliases = tokensJson.aliases.filter((alias) =>
  ['--color-neutral-regular', '--color-neutral-placeholder'].includes(alias.legacy),
)
expect(/^\d+\.\d+\.\d+-spec$/.test(tokensJson.version), 'tokens.json must expose a semantic spec version')
expect(specData.includes('export const specVersion = tokenDocument.version'), 'Workbench version must derive from tokens.json')
expect(specData.includes('export const registryCount = registry.length'), 'Workbench Registry count must derive from tokens.json')
expect(specData.includes('export const componentCount = Object.keys(componentExports)'), 'Workbench component count must derive from component exports')
expect(specData.includes("String(packageDocument.dependencies['element-plus'])"), 'Workbench Element Plus version must derive from package.json')
expect(!app.includes('const specVersion ='), 'Workbench must not hard-code the spec version')
expect(specHtml.includes(`v${tokensJson.version}`) && specReadme.includes(tokensJson.version), 'Spec docs must carry the current tokens.json version')
expect(specReadme.includes(`Registry Token       ${registryCount}`), 'README must report the current Registry count')
const elementPlusVariables = fs.readFileSync(new URL('../lucky-homepage/lucky-element-plus-design-variables.md', import.meta.url), 'utf8')
const elementPlusAdapter = fs.readFileSync(new URL('../lucky-homepage/element-plus-adapter.md', import.meta.url), 'utf8')
const generationContract = fs.readFileSync(new URL('../lucky-homepage/generation-contract.md', import.meta.url), 'utf8')
expect(elementPlusVariables.includes(`Registry 为 ${registryCount} 项`), 'Element Plus variable spec must report the current Registry count')
expect(!/Registry 220|Registry 234|Registry Token\s+231/.test(elementPlusVariables + specReadme), 'Docs must not retain stale Registry counts')
expect(specReadme.includes(a2uiSummaryText), 'README A2UI summary must derive from tokens.json')
expect(specHtml.includes(a2uiSummaryText), 'Spec A2UI summary must match tokens.json')
expect(neutralTokens.length === 10, 'Neutral palette must contain exactly the 10 confirmed colors')
expect(
  neutralValues['color.neutral.regular'] === '#74777F' &&
    neutralValues['color.neutral.secondary'] === '#A9ABB2' &&
    neutralValues['color.neutral.placeholder'] === '#C9CBD0',
  'Neutral regular, secondary and placeholder values must match the confirmed palette',
)
expect(
  neutralAliases.every((alias) =>
    alias.value === neutralValues[
      alias.legacy === '--color-neutral-regular'
        ? 'color.neutral.regular'
        : 'color.neutral.placeholder'
    ],
  ),
  'Neutral compatibility aliases must resolve to the current confirmed values',
)
expect(
  tokensJson.exceptions.some((item) => item.id === 'EX-012' && item.status === 'confirmed'),
  'Color contrast must stay registered as confirmed exception EX-012',
)
expect(
  tokensJson.accessibility.standard.includes('EX-012'),
  'Accessibility standard must point color exceptions to EX-012',
)
expect(workbenchReadme.includes(`共 ${componentCount} 个封装`), 'Workbench README component count must match the export index')
expect(workbenchReadme.includes('LuckyFloatingFrame'), 'Workbench README must document LuckyFloatingFrame')
const componentSearchSource = app.slice(
  app.indexOf('const componentSearchEntries'),
  app.indexOf('const patternSearchEntries'),
)
const searchableComponents = new Set(
  [...componentSearchSource.matchAll(/\{ title: '(Lucky[A-Z]\w*)'/g)].map((match) => match[1]),
)
expect(
  exportedComponents.every((name) => searchableComponents.has(name)),
  `Every exported Lucky component must be searchable; missing: ${exportedComponents
    .filter((name) => !searchableComponents.has(name))
    .join(', ')}`,
)
expect(workbenchReadme.includes('16/24 padding'), 'Workbench README must document the shared 16/24 dialog frame')
expect(!workbenchReadme.includes('20/24 padding'), 'Workbench README must not retain the obsolete 20/24 dialog padding')
expect(!/共 22 个封装|22 个封装/.test(workbenchReadme), 'Workbench README must not retain the stale 22-component count')
expect(!specHtml.includes('7 个直接填色待修证据'), 'Spec must not retain closed icon-color findings as pending')
expect(specHtml.includes('<title>Lucky design') && !oldNamespace.test(specHtml), 'Spec page must be branded Lucky design only')
expect(!oldNamespace.test(specReadme), 'README must be branded Lucky design only')
expect(!/WCAG AA(?! 合规)/.test(workbenchReadme), 'Workbench README must not claim overall WCAG AA compliance')
expect(!workbenchReadme.includes('#696C74'), 'Workbench README must not retain the rejected neutral value')
expect(!elementPlusVariables.includes('#696C74'), 'Element Plus variable spec must not retain the rejected neutral value')
expect(!elementPlusVariables.includes('text-strong`，使用同组 Deep 值'), 'Element Plus variable spec must not make text-strong the tag default')
expect(!elementPlusAdapter.includes('text-strong`，使用同组 Deep 值'), 'Element Plus adapter must not make text-strong the tag default')
expect(generationContract.includes('EX-012'), 'Generation contract must reference the color-contrast exception')
expect(!specHtml.includes('文字统一使用同组 Deep'), 'Spec must not make Deep the default status text color')
expect(!/8 个筛选 Select 固定 28/.test(specHtml), 'Spec must not require compact 28 for pattern Selects')
expect(specHtml.includes('筛选区中的 Select 同样使用标准 32'), 'Spec must state filter Selects use standard 32')
expect(specHtml.includes('状态单选过滤项'), 'Spec must register the status single-choice filter item')
expect(/状态单选过滤项[\s\S]{0,500}32px \/ T4 14\/22/.test(specHtml), 'Status filters must stay 32 / T4 14/22 and not fall back to 28 / T5')
expect(/下划线覆盖名称与数量徽标/.test(specHtml), 'Status filter underline must span the full item')

// Public and technical names share the Lucky namespace.
const template = app.slice(app.indexOf('<template>'))
expect(!/v1\.1\.13/.test(template), 'Workbench template must not retain a stale release label')
expect(!oldNamespace.test(template), 'Visible workbench template must not contain the previous namespace')
expect(template.includes('Lucky design'), 'Workbench template must brand the system as Lucky design')

expect(!/<h1[^>]*>组件目录/.test(template), '组件目录 must not be an h1; the page hero owns the single h1')
expect((template.match(/<h1[\s>]/g) || []).length === 1, 'Workbench must expose exactly one h1')
// Overview governance contract
for (const clause of ['字体使用范围', '图标使用', '组件默认尺寸', 'Token 与状态']) {
  expect(template.includes(clause), `Overview collaboration contract must include: ${clause}`)
}
expect(template.includes('14 / 22') && template.includes('32px'), 'Contract must state standard 32 control and T4 14/22 body')
expect(template.includes('Lucide') && template.includes('1.75'), 'Contract must state Lucide with 1.75 stroke width')
expect(template.includes('Barlow'), 'Contract must state Barlow numeric usage')

// Global search, core examples and copy announcements
expect(app.includes('tokenSearchEntries'), 'Workbench search index must include Registry Tokens')
expect(template.includes('class="site-search-dialog"') && template.includes('role="combobox"'), 'Workbench must provide an accessible global search dialog')
expect(app.includes("event.metaKey || event.ctrlKey") && app.includes("event.key.toLowerCase() === 'k'"), 'Global search must support Cmd+K and Ctrl+K')
expect(app.includes('searchActiveIndex') && app.includes('ArrowDown') && app.includes('ArrowUp') && app.includes("event.key === 'Enter'"), 'Global search must support keyboard result navigation and Enter')
expect(app.includes("search-target-highlight") && app.includes('1600'), 'Search navigation must temporarily highlight the destination')
expect(template.includes('危险操作') && template.includes('键盘 Tab 聚焦查看'), 'Button example must cover danger and keyboard-focusable states')
expect(template.includes('placeholder="只读态"') && template.includes('aria-invalid="true"'), 'Input example must cover readonly and error states')
expect(selectShowcase.includes("label: '暂不可用港口', disabled: true"), 'Select example must include a disabled option')
expect(template.includes('label-position="top"'), 'Form example must cover top label layout')
expect(template.includes('role="status" aria-live="polite"'), 'Copy feedback must expose a polite live region')
expect(app.includes("已复制${copyLabel}") && app.includes('复制失败，请手动选择内容'), 'Copy feedback must announce success and failure')

// AI coding prompt block
const promptStart = app.indexOf('const aiPrompt')
expect(promptStart > -1, 'Workbench must define an AI coding prompt')
const promptOpen = app.indexOf('`', promptStart)
const promptBody = app.slice(promptOpen + 1, app.indexOf('`', promptOpen + 1))
for (const keyword of ['Lucky design', 'Vue 3', 'Element Plus', 'Lucide', 'Barlow', '32px', '14/22']) {
  expect(promptBody.includes(keyword), `AI prompt must mention ${keyword}`)
}
expect(template.includes("copyToken(aiPrompt)"), 'AI prompt must be copyable')

// Prompt has two renderings (page + contract). They must stay byte-identical.
const contract = fs.readFileSync(new URL('../lucky-homepage/generation-contract.md', import.meta.url), 'utf8')
const contractBlock = contract.split('```text')[1]?.split('```')[0]?.trim() ?? ''
expect(contractBlock.length > 0, 'generation-contract.md must keep the copyable prompt block')
const resolvedPromptBody = promptBody.replace('${elementPlusVersion}', elementPlusVersion)
const normalizeNewlines = value => value.replace(/\r\n?/g, '\n')
expect(
  normalizeNewlines(contractBlock) === normalizeNewlines(resolvedPromptBody.trim()),
  'Workbench AI prompt must stay identical to generation-contract.md §12.1',
)

// Pattern Selects use the standard variant
expect(
  !/<LuckySelect v-for="i in 8"/.test(template),
  'Pattern filters must not be modelled as eight Selects',
)
expect(template.includes('状态单选过滤项') || template.includes('状态单选过滤'), 'Pattern section must describe status single-choice filters')
const statusFilterWrapper = fs.readFileSync(new URL('./src/components/LuckyStatusFilter.vue', import.meta.url), 'utf8')
expect(template.includes('<LuckyStatusFilter'), 'Pattern status filters must use the shared LuckyStatusFilter wrapper')
expect(statusFilterWrapper.includes('<ElRadioButton') && statusFilterWrapper.includes('LuckyFilterGroup'), 'LuckyStatusFilter must delegate to Element Plus radio options, not Selects')
const tableWrapper = fs.readFileSync(new URL('./src/components/LuckyTable.vue', import.meta.url), 'utf8')
const tableColumnWrapper = fs.readFileSync(new URL('./src/components/LuckyTableColumn.vue', import.meta.url), 'utf8')
expect(template.includes('<LuckyTable') && template.includes('<LuckyTableColumn'), 'Pattern list must use the shared LuckyTable wrappers')
expect(tableWrapper.includes('<ElTable') && tableColumnWrapper.includes('<ElTableColumn'), 'LuckyTable wrappers must delegate to official Element Plus Table components')

console.log(JSON.stringify({ failures }, null, 2))
if (failures.length) process.exitCode = 1
