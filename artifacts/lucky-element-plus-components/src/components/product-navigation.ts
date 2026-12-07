export type ProductNavigationItem = {
  key: string
  label: string
  emphasized?: boolean
  disabled?: boolean
  children?: ProductNavigationItem[]
}
