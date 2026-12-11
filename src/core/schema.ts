export interface Option {
  value: string | number
  label: string
}

export type Tone = 'success' | 'danger' | 'warning' | 'info' | 'neutral' | 'accent'

export type QueryWidget = 'input' | 'select' | 'daterange' | 'number'

export interface QueryField {
  name: string
  label: string
  widget: QueryWidget
  param?: string | [string, string]
  options?: Option[]
  placeholder?: string
}

export type ColumnRender = 'text' | 'tag' | 'datetime' | 'date' | 'money'

export interface Column {
  field: string
  title: string
  width?: string
  align?: 'left' | 'center' | 'right'
  render?: ColumnRender
  map?: Record<string, { text: string; tone: Tone }>
  sortable?: boolean
}

export type FormWidget = 'input' | 'number' | 'select' | 'textarea' | 'date' | 'password'

export interface FormField {
  name: string
  label: string
  widget: FormWidget
  options?: Option[]
  required?: boolean
  placeholder?: string
  span?: 1 | 2
}

export interface ApiBinding {
  url: string
  method?: 'GET' | 'POST' | 'PUT' | 'DELETE'
}

export interface RowAction {
  label: string
  action: 'view' | 'edit' | 'delete'
  tone?: Tone
}

export interface MenuNode {
  key: string
  label: string
  icon: string
  route: string
}

export interface StatCard {
  label: string
  value: string
  delta?: string
  tone: Tone
  icon: string
}

export interface LinkCard {
  label: string
  desc: string
  route: string
  icon: string
}

export interface ActivityItem {
  time: string
  text: string
  tone: Tone
}

export interface OverviewData {
  notice: string
  cards: StatCard[]
  activity: ActivityItem[]
}

export interface TreeNode {
  id: string | number
  name: string
  parentId: string | number | null
  count?: number
}

export interface PageResult<T> {
  rows: T[]
  total: number
}

export type Row = Record<string, any>