import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
} from "vue"

import {
  createPanelThemeVars,
  detectSiyuanThemeAppearance,
  SIYUAN_THEME_SIGNAL_ATTRIBUTES,
} from "@/lib/panel-theme"

export function usePanelThemeVars() {
  const themeAppearance = ref(detectSiyuanThemeAppearance(false))

  function syncThemeAppearance() {
    if (typeof window === "undefined") {
      return
    }

    const prefersDark = window.matchMedia?.("(prefers-color-scheme: dark)").matches ?? false
    themeAppearance.value = detectSiyuanThemeAppearance(prefersDark)
  }

  let themeObserver: MutationObserver | null = null
  let mediaQuery: MediaQueryList | null = null

  onMounted(() => {
    syncThemeAppearance()

    // 思源切换主题时会修改 html/body 的 class 与主题属性，matchMedia 覆盖系统配色变化，
    // 二者已足够感知主题切换，无需额外轮询。
    if (typeof document !== "undefined") {
      themeObserver = new MutationObserver(syncThemeAppearance)
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: SIYUAN_THEME_SIGNAL_ATTRIBUTES,
      })
      themeObserver.observe(document.body, {
        attributes: true,
        attributeFilter: SIYUAN_THEME_SIGNAL_ATTRIBUTES,
      })
    }

    if (typeof window !== "undefined" && window.matchMedia) {
      mediaQuery = window.matchMedia("(prefers-color-scheme: dark)")
      mediaQuery.addEventListener?.("change", syncThemeAppearance)
    }
  })

  onBeforeUnmount(() => {
    themeObserver?.disconnect()
    themeObserver = null

    mediaQuery?.removeEventListener?.("change", syncThemeAppearance)
    mediaQuery = null
  })

  const panelThemeVars = computed(() => {
    return createPanelThemeVars(themeAppearance.value)
  })

  return {
    panelThemeVars,
    themeAppearance,
  }
}
