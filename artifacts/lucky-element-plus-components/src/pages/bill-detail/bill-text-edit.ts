export type BillTextRules = {
  label: string
  validationLabel?: string
  maxLength?: number
  maxLines?: number
  required?: boolean
  url?: boolean
}

export type BillTextEdit = BillTextRules & {
  value: string
  apply: (value: string) => void
  rows?: number
}

export const billPartyTextRows = 7
export const billPartyTextRules = { validationLabel: '详细信息', maxLength: 300, maxLines: 5, required: true } as const

export function normalizeBillText(value: string) {
  return value.replace(/\r\n?/g, '\n')
}

export function splitBillPartyText(value: string) {
  const characters = [...normalizeBillText(value)]
  const limit = billPartyTextRules.maxLength
  let boundary = limit
  if (characters.length > limit && !/\s/u.test(characters[limit]!)) {
    while (boundary > 0 && !/\s/u.test(characters[boundary - 1]!)) boundary--
  }
  return {
    visible: characters.slice(0, boundary).join(''),
    excess: characters.slice(boundary).join(''),
  }
}

export function billLongTextError(value: string, rules: BillTextRules) {
  const text = normalizeBillText(value)
  return [billTextFieldError(text, rules), ...billCharacterErrors(text)].filter(Boolean).join('，')
}

export function billTextFieldError(value: string, rules: BillTextRules) {
  const label = rules.validationLabel ?? rules.label
  if (rules.required && !value.trim()) return `${label}不能为空`
  if (rules.maxLines && value.split('\n').length > rules.maxLines) return `${label}最多${rules.maxLines}行`
  if (rules.maxLength && [...value].length > rules.maxLength) return `${label}最多${rules.maxLength}个字符`
  if (rules.url && /[\n ]/.test(value)) return `${label}不能包含空格或换行`
  return ''
}

export const allowedBillCharacter = /^[A-Za-z0-9 &*()_+/:;"',.#=@$?!<>%\n-]$/
export const displayInstruction = /[显顯]示/
export const chineseCharacter = /\p{Script=Han}/u
export const innerBillSpaces = /(?<=[^\s])[ \u3000]{2,}(?=[^\s])/gu
export const leadingChineseLabel = /^\p{Script=Han}+[:：,，;；、=＝/／|｜\-－—]/u

const punctuation: Record<string, string> = {
  '。': '.', '、': ',', '“': '"', '”': '"', '‘': "'", '’': "'", '〈': '<', '〉': '>', '《': '<', '》': '>',
}

export function toHalfWidth(character: string) {
  if (character === '　') return ' '
  const code = character.charCodeAt(0)
  if (code >= 0xff01 && code <= 0xff5e) return String.fromCharCode(code - 0xfee0)
  return punctuation[character] ?? character
}

export function billCharacterErrors(value: string) {
  let chinese = 0
  let convertible = 0
  let other = 0
  for (const character of value) {
    if (allowedBillCharacter.test(character)) continue
    if (chineseCharacter.test(character)) chinese++
    else if (toHalfWidth(character) !== character) convertible++
    else other++
  }
  return [
    chinese ? `有${chinese}个中文字符` : '',
    convertible ? `有${convertible}个字符需转半角` : '',
    other ? `有${other}个不支持的字符` : '',
  ].filter(Boolean)
}

export function wrapPositions(value: string, width: number) {
  const positions: number[] = []
  let lineStart = 0
  let lastSpace = -1
  for (const match of value.matchAll(/[^ \n]+|[ \n]/gu)) {
    const index = match.index
    if (match[0] === '\n') {
      lineStart = index + 1
      lastSpace = -1
    } else if (match[0] === ' ') {
      if (index > lineStart && value[index - 1] !== ' ') lastSpace = index
    } else if (lastSpace >= lineStart && index + match[0].length - lineStart > width) {
      positions.push(lastSpace)
      lineStart = lastSpace + 1
      lastSpace = -1
    }
  }
  return positions
}
