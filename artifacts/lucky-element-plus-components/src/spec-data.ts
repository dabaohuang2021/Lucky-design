import packageDocument from '../package.json'
import tokenDocument from '../../lucky-homepage/tokens.json'
import * as componentExports from './components'

type RegistryToken = {
  id?: string
  name?: string
  value?: string | number
  cssVar?: string
  type?: string
  layer?: string
  scope?: string[]
  palette?: {
    family: string
    step: string
    index: number
    role: string
  }
}

const registry = tokenDocument.registry as RegistryToken[]

const getToken = (id: string) => registry.find((token) => token.id === id)

const requireToken = (id: string) => {
  const token = getToken(id)
  if (!token?.value) throw new Error(`Missing registry token: ${id}`)
  return token
}

export const specVersion = tokenDocument.version
export const specVersionShort = specVersion.replace('-spec', '')
export const specDate = tokenDocument.$metadata.date
export const specMonth = specDate.slice(0, 7).replace('-', '.')
export const registryCount = registry.length
export const componentCount = Object.keys(componentExports).filter((name) => /^Lucky[A-Z]/.test(name)).length
export const elementPlusVersion =
  String(packageDocument.dependencies['element-plus']).match(/\d+\.\d+\.\d+/)?.[0] ?? ''

const tokenSearchTarget = (id: string) => {
  if (id.startsWith('color.')) return 'foundation-palette'
  if (id.startsWith('type.') || id.startsWith('font.')) return 'foundation-type'
  if (id.startsWith('component.tab')) return 'navigation'
  if (id.startsWith('component.table') || id.startsWith('layout.table')) return 'component-table'
  if (
    id.startsWith('component.status') ||
    id.startsWith('component.badge') ||
    id.startsWith('radius.badge')
  ) {
    return 'feedback'
  }
  if (id.startsWith('component.checkbox') || id.startsWith('radius.checkbox')) return 'selection'
  if (id.startsWith('radius.')) return 'foundation-radius'
  if (id.startsWith('space.')) return 'foundation-spacing'
  if (id.startsWith('layout.')) return 'foundation-grid'
  if (id.startsWith('effect.shadow.')) return 'foundation-shadow'
  return 'foundation-control'
}

export const tokenSearchEntries = registry.map((token) => {
  const id = token.id ?? ''
  return {
    title: `${token.name ?? id} · ${String(token.value ?? '')}`,
    meta: `${id}${token.cssVar ? ` · ${token.cssVar}` : ''}`,
    target: tokenSearchTarget(id),
    keywords: [id, token.name, token.cssVar, token.value, token.type, token.layer, ...(token.scope ?? [])]
      .filter(Boolean)
      .join(' '),
  }
})

const paletteMeta = {
  brand: {
    name: '电光紫',
    role: '品牌主色',
    description: '主操作、链接与选中态；第 3 档为品牌 Primary。',
  },
  danger: {
    name: '危险',
    role: '状态色',
    description: '异常、失败与危险操作；标签与提示默认使用同组 Dark，Deep 仅专项高对比。',
  },
  warning: {
    name: '警告',
    role: '状态色',
    description: '待处理、超时与警示；标签与提示默认使用同组 Dark，Deep 仅专项高对比。',
  },
  success: {
    name: '成功',
    role: '状态色',
    description: '完成、通过和成功反馈；标签默认使用同组 Dark，Deep 仅专项高对比。',
  },
  lakeblue: {
    name: 'Lakeblue',
    role: '辅助色',
    description: '信息提示、辅助链接与数据可视化；当前映射 info 语义。',
  },
  purple: {
    name: 'Purple',
    role: '辅助色',
    description: '草稿、待确认与次级分类；标签默认使用同组 Dark，Deep 仅专项高对比。',
  },
} as const

export const colorPalettes = (Object.keys(paletteMeta) as Array<keyof typeof paletteMeta>).map((family) => ({
  id: family,
  ...paletteMeta[family],
  colors: registry
    .filter((token) => token.palette?.family === family)
    .sort((a, b) => (a.palette?.index ?? 0) - (b.palette?.index ?? 0))
    .map((token) => ({
      name: token.palette?.step ?? '',
      value: String(token.value),
      tone: (token.palette?.index ?? 0) <= 4 ? 'dark' : 'light',
      primary: token.palette?.index === 3,
    })),
}))

const neutralMeta = [
  { id: 'color.neutral.backgroundB', role: '纯黑 · 遮罩', tone: 'dark' },
  { id: 'color.neutral.primary', role: '文字主色', tone: 'dark' },
  { id: 'color.neutral.regular', role: '辅助文字', tone: 'dark' },
  { id: 'color.neutral.secondary', role: '弱提示文字', tone: 'light' },
  { id: 'color.neutral.placeholder', role: '占位文本', tone: 'light' },
  { id: 'color.neutral.border-base', role: '边框', tone: 'light' },
  { id: 'color.neutral.border-light', role: '弱边框', tone: 'light' },
  { id: 'color.neutral.border-lighter', role: '弱分隔', tone: 'light' },
  { id: 'color.neutral.border-extralight', role: '浅底', tone: 'light' },
  { id: 'color.neutral.white', role: '背景', tone: 'light' },
] as const

export const neutralScale = neutralMeta.map((item) => {
  const token = requireToken(item.id)
  return {
    name: token.name?.split('/').at(-1) ?? item.id,
    value: String(token.value),
    role: item.role,
    tone: item.tone,
  }
})
