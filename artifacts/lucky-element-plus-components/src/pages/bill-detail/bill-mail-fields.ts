export function extractBillMailFields(text: string) {
  return text.split(/\r?\n/).flatMap(line => {
    const match = line.match(/^(发货人|收货人|通知方|起运地|装货港|卸货港|目的地|付款方式|出单方式|货描|唛头|回执接收邮箱)[：:]\s*(.+)$/)
    const value = match?.[2]?.trim()
    return match && value ? [{ label: match[1]!, value }] : []
  })
}
