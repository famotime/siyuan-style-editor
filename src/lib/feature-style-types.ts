export type FeatureStyleId =
  | "backlinkPopoverCompact"
  | "backlinkSticky"
  | "blockquoteFrame"
  | "blockGutterAnim"
  | "boldTextStyle"
  | "breadcrumbStyle"
  | "blockRefStyle"
  | "codeBlockStyle"
  | "docTag"
  | "docTreeColorBlocks"
  | "docTreeIndent"
  | "docTreeOpenedAccent"
  | "documentTitle"
  | "dockStyle"
  | "editorWidth"
  | "emojiPanel"
  | "fontFamily"
  | "headingDecoration"
  | "headingHierarchyIndent"
  | "headingNumbering"
  | "headImage"
  | "hrStyle"
  | "imageRadius"
  | "inlineCodeStyle"
  | "linkStyle"
  | "listBulletLine"
  | "editorBackground"
  | "markStyle"
  | "orderedListStyle"
  | "outlineCleanStyle"
  | "outlineNumber"
  | "paragraphHover"
  | "foldedBlockStyle"
  | "headingSpacing"
  | "scrollbarStyle"
  | "searchPanel"
  | "slashMenu"
  | "toolbarStyle"
  | "topBarStyle"
  | "typographyBase"
  | "unorderedListMarkerColor"
  | "referencedBlockCorners"
  | "refcountBadge"
  | "refSearchMenu"
  | "strikethroughStyle"
  | "tableStyle"
  | "tableAddButton"
  | "tabBarStyle"
  | "taskListStyle"
  | "underlineStyle"
  | "dialogStyle"
  | "commandPanelWidth"
  | "listMarkerStyle"
  | "searchHighlight"
  | "customThemePrimary"
  | "layoutCompactMode"
  | "inlineTagStyle"
  | "blockFullWidth"
  | "memoStyle"
  | "linkIcons"

type FeatureValueType = "color" | "number" | "select" | "text"

export interface FeatureStyleControlOption {
  label: string
  value: string
}

export interface FeatureStyleControl {
  key: string
  label: string
  max?: number
  min?: number
  options?: FeatureStyleControlOption[]
  placeholder?: string
  slider?: boolean
  step?: number
  type: FeatureValueType
  unit?: string
}

export interface FeatureStyleOption {
  controls: FeatureStyleControl[]
  group?: string
  hint: string
  label: string
  preview: string
  risk: "正文安全" | "全屋改造"
  value: FeatureStyleId
}

export interface FeatureStyleConfig {
  enabled: boolean
  values: Record<string, string | number | boolean>
}

export type FeatureStyleProfile = Record<FeatureStyleId, FeatureStyleConfig>

export type PartialFeatureStyleProfile = Partial<Record<FeatureStyleId, Partial<FeatureStyleConfig>>>

export interface FeatureDefinition extends FeatureStyleOption {
  buildCss: (config: FeatureStyleConfig) => string
  defaults: FeatureStyleConfig
}

export const LINE_STYLE_OPTIONS: FeatureStyleControlOption[] = [
  {
    label: "实线",
    value: "solid",
  },
  {
    label: "虚线",
    value: "dashed",
  },
  {
    label: "点线",
    value: "dotted",
  },
  {
    label: "波浪",
    value: "wavy",
  },
  {
    label: "无",
    value: "none",
  },
]

export const LINK_LINE_STYLE_OPTIONS = LINE_STYLE_OPTIONS.filter((option) => option.value !== "wavy")

export function px(value: unknown, fallback: number): string {
  return `${typeof value === "number" ? value : fallback}px`
}

export function em(value: unknown, fallback: number): string {
  return `${typeof value === "number" ? value : fallback}em`
}

export function numberValue(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback
}

export function stringValue(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value : fallback
}

// 给颜色追加透明度。6 位 hex 直接追加 alpha 字节；其余（var()、rgb() 等）用 color-mix 表达，
// 避免拼出 `var(--x)22` 这类无效 CSS。
export function colorWithAlpha(color: string, alphaHex: string): string {
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return `${color}${alphaHex}`
  }
  const percent = Math.round((Number.parseInt(alphaHex, 16) / 255) * 100)
  return `color-mix(in srgb, ${color} ${percent}%, transparent)`
}

export function lineStyleValue(value: unknown, fallback: string): string {
  const normalized = stringValue(value, fallback)
  return LINE_STYLE_OPTIONS.some((option) => option.value === normalized) ? normalized : fallback
}

export function optionValue(
  value: unknown,
  fallback: string,
  options: FeatureStyleControlOption[],
): string {
  const normalized = stringValue(value, fallback)
  return options.some((option) => option.value === normalized) ? normalized : fallback
}

export function createDefaultConfig(values: Record<string, string | number | boolean>): FeatureStyleConfig {
  return {
    enabled: false,
    values,
  }
}
