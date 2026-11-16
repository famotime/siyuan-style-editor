import type {
  StyleRule,
  StyleTarget,
} from "@/lib/style-profile"

export function buildTargetPreviewStyle(
  target: StyleTarget,
  rule: Partial<StyleRule>,
  fallbackTextColor: string,
) {
  return {
    backgroundColor: rule.backgroundColor || undefined,
    color: rule.color || fallbackTextColor,
    // 预览卡片中 strong 目标默认保持粗体观感
    fontWeight: target === "strong" ? "700" : undefined,
  }
}

export function buildChannelSwatchStyle(value: string, fallbackColor: string) {
  return {
    background: value || fallbackColor,
    isEmpty: !value,
  }
}
