export type PreReviewIssueSource = 'form' | 'template' | 'supplement'

export type PreReviewBriefingIssue = {
  key: string
  module: string
  message: string
  source?: PreReviewIssueSource
  /** Short field label used to summarize template import issues. */
  label?: string
}

export type PreReviewBriefingInput = {
  issues: readonly PreReviewBriefingIssue[]
  waiting?: { message: string }
  automated?: readonly string[]
  submitted?: boolean
}

export type PreReviewBriefingItem = {
  key: string
  kind: 'issue' | 'template' | 'waiting'
  label: string
  message: string
  count: number
  issueKeys: string[]
}

export type PreReviewBriefingModel = {
  humanCount: number
  waitingCount: number
  items: PreReviewBriefingItem[]
  automated: string[]
  state: 'attention' | 'waiting' | 'ready' | 'submitted'
  headline: string
  summary: string
}

// Canonical reading order follows the form top to bottom; unknown modules keep encounter order.
const moduleOrder = ['文件信息', '相关方', '申报与条款', '费用与用箱', '货物信息', '箱号列表', '接收设置', '表单校验', '模板导入'] as const

function moduleRank(module: string) {
  const index = moduleOrder.indexOf(module as typeof moduleOrder[number])
  return index === -1 ? moduleOrder.length : index
}

function groupSummary(issues: readonly PreReviewBriefingIssue[]) {
  if (issues.every(issue => issue.source === 'template')) {
    const fields = [...new Set(issues.map(issue => issue.label).filter((value): value is string => !!value))]
    return fields.length ? fields.join('、') + '对应字段需要核对' : issues[0]!.message
  }
  return issues.length === 1 ? issues[0]!.message : issues[0]!.message + '等 ' + issues.length + ' 项'
}

export function buildPreReviewBriefing(input: PreReviewBriefingInput): PreReviewBriefingModel {
  const groups = new Map<string, PreReviewBriefingIssue[]>()
  for (const issue of input.issues) {
    const grouped = groups.get(issue.module) ?? []
    grouped.push(issue)
    groups.set(issue.module, grouped)
  }
  const items: PreReviewBriefingItem[] = [...groups]
    .sort(([a], [b]) => moduleRank(a) - moduleRank(b))
    .map(([label, issues]) => ({
      key: 'module-' + label,
      kind: issues.every(issue => issue.source === 'template') ? 'template' : 'issue',
      label,
      message: groupSummary(issues),
      count: issues.length,
      issueKeys: issues.map(issue => issue.key),
    }))
  if (input.waiting) {
    items.push({
      key: 'waiting',
      kind: 'waiting',
      label: '补料往来',
      message: input.waiting.message,
      count: 1,
      issueKeys: ['waiting'],
    })
  }

  const waitingCount = input.waiting ? 1 : 0
  const humanCount = items.filter(item => item.kind !== 'waiting').reduce((total, item) => total + item.count, 0)
  const automated = [...(input.automated ?? [])]
  if (input.submitted) {
    return {
      humanCount: 0,
      waitingCount: 0,
      items: [],
      automated,
      state: 'submitted',
      headline: '已模拟提交 · 未发送船公司',
      summary: '当前委托已退出 Agent 待处理范围，仍可查看资料。',
    }
  }
  if (!humanCount && !waitingCount) {
    return {
      humanCount,
      waitingCount,
      items,
      automated,
      state: 'ready',
      headline: '预审未发现待处理项。请浏览整单，再决定是否提交。',
      summary: automated.length ? '系统已完成的内容已列在下方，无需逐项重复确认。' : '其余字段已通过当前校验。',
    }
  }
  const headline = humanCount
    ? '还有 ' + humanCount + ' 项需要你处理' + (waitingCount ? '，另有 ' + waitingCount + ' 项等待客户' : '')
    : '有 ' + waitingCount + ' 项等待客户反馈'
  return {
    humanCount,
    waitingCount,
    items,
    automated,
    state: humanCount ? 'attention' : 'waiting',
    headline,
    summary: '每完成一项，这里会按当前表单重新判断；无需重复确认已通过校验的内容。',
  }
}
