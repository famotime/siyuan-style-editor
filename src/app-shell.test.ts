import { readFileSync } from "node:fs"
import {
  resolve,
} from "node:path"
import {
  createApp,
  nextTick,
  reactive,
  ref,
} from "vue"

import App from "@/App.vue"

const mockUseStyleEditorShell = vi.hoisted(() => vi.fn())

vi.mock("@/composables/use-style-editor-shell", () => ({
  useStyleEditorShell: () => mockUseStyleEditorShell(),
}))

function createShellState(options: {
  isInlinePaletteVisible?: boolean
  isPresetPaletteSectionExpanded?: boolean
} = {}) {
  const runtimeState = reactive({
    featureProfile: {
      imageRadius: {
        enabled: false,
        values: {
          radius: 6,
        },
      },
      linkStyle: {
        enabled: false,
        values: {
          color: "#4fc3f7",
          hoverColor: "#1de9b6",
          lineStyle: "dashed",
        },
      },
      paragraphHover: {
        enabled: false,
        values: {
          backgroundColor: "hsla(0, 0%, 77%, 0.035)",
          shadowSize: 3,
          transitionMs: 350,
        },
      },
    },
    profile: {
      heading1: {
        backgroundColor: "",
        color: "#224488",
        enabled: false,
      },
      mark: {
        backgroundColor: "#fff2a8",
        color: "",
        enabled: false,
      },
    },
    selectedChannel: "color",
    selectedTarget: "heading1",
  })

  return {
    FEATURE_STYLE_OPTIONS: [
      {
        controls: [
          {
            key: "backgroundColor",
            label: "悬停底色",
            type: "color",
          },
          {
            key: "transitionMs",
            label: "过渡时间",
            type: "number",
          },
        ],
        hint: "鼠标经过正文块时提供轻微底色和阴影反馈。",
        label: "段落悬停高亮",
        preview: "段落块",
        risk: "正文安全",
        value: "paragraphHover",
      },
      {
        controls: [
          {
            key: "radius",
            label: "图片圆角",
            type: "number",
          },
        ],
        hint: "为编辑区图片增加统一圆角。",
        label: "圆角图片",
        preview: "图片",
        risk: "正文安全",
        value: "imageRadius",
      },
      {
        controls: [
          {
            key: "color",
            label: "链接字色",
            type: "color",
          },
          {
            key: "lineStyle",
            label: "下划线",
            options: [
              {
                label: "虚线",
                value: "dashed",
              },
            ],
            type: "select",
          },
        ],
        hint: "统一块内超链接的颜色和悬停反馈。",
        label: "超链接强调",
        preview: "链接",
        risk: "正文安全",
        value: "linkStyle",
      },
    ],
    bodySafeFeatureOptions: [
      {
        controls: [
          {
            key: "backgroundColor",
            label: "悬停底色",
            type: "color",
          },
          {
            key: "transitionMs",
            label: "过渡时间",
            type: "number",
          },
        ],
        hint: "鼠标经过正文块时提供轻微底色和阴影反馈。",
        label: "段落悬停高亮",
        preview: "段落块",
        risk: "正文安全",
        value: "paragraphHover",
      },
      {
        controls: [
          {
            key: "radius",
            label: "图片圆角",
            type: "number",
          },
        ],
        hint: "为编辑区图片增加统一圆角。",
        label: "圆角图片",
        preview: "图片",
        risk: "正文安全",
        value: "imageRadius",
      },
      {
        controls: [
          {
            key: "color",
            label: "链接字色",
            type: "color",
          },
          {
            key: "lineStyle",
            label: "下划线",
            options: [
              {
                label: "虚线",
                value: "dashed",
              },
            ],
            type: "select",
          },
        ],
        hint: "统一块内超链接的颜色和悬停反馈。",
        label: "超链接强调",
        preview: "链接",
        risk: "正文安全",
        value: "linkStyle",
      },
    ],
    editorUiFeatureOptions: [],
    STYLE_TARGET_OPTIONS: [
      {
        hint: "用于文章总标题与大章节入口",
        label: "H1 标题",
        shortLabel: "H1",
        value: "heading1",
      },
      {
        hint: "用于显式标记重点内容",
        label: "高亮文本",
        shortLabel: "HL",
        value: "mark",
      },
    ],
    activePresetPalette: ref({
      colors: [
        {
          label: "#224488",
          value: "#224488",
        },
        {
          label: "#5B8DEF",
          value: "#5B8DEF",
        },
        {
          label: "#F6D365",
          value: "#F6D365",
        },
      ],
      id: "custom-palette-1",
      label: "My Favorite",
    }),
    activePresetPaletteId: ref("custom-palette-1"),
    activateTargetChannel: vi.fn(),
    applyCustomColorDraft: vi.fn(),
    cancelInlinePalettePanel: vi.fn(),
    colorPickerValue: ref("#5b8def"),
    customColorDraft: ref("#5b8def"),
    customColorPlaceholder: ref("#5b8def"),
    floatingPaletteRef: ref<HTMLElement | null>(null),
    floatingPaletteStyle: ref({
      left: "12px",
      top: "24px",
      transformOrigin: "top left",
    }),
    getChannelSwatch: vi.fn((target: string, channel: string) => ({
      background: channel === "color"
        ? runtimeState.profile[target as "heading1" | "mark"].color || "var(--panel-text)"
        : runtimeState.profile[target as "heading1" | "mark"].backgroundColor || "linear-gradient(135deg, #fff, #eee)",
      isEmpty: false,
    })),
    getTargetPreviewStyle: vi.fn((target: string) => ({
      color: runtimeState.profile[target as "heading1" | "mark"].color || "var(--panel-text)",
    })),
    handleClearSelectedTargetColor: vi.fn(),
    handleCreateStylePreviewDocument: vi.fn(),
    handleExportStyles: vi.fn(),
    handleExtractStyles: vi.fn(),
    handleImportStylesChange: vi.fn(),
    handleInlineColorFieldPointerDown: vi.fn(),
    handleInlineHueInput: vi.fn(),
    handleDeletePresetPalette: vi.fn(),
    handlePresetPaletteBatchApply: vi.fn(),
    handlePresetColorSelection: vi.fn(),
    handleResetAllStyles: vi.fn(),
    handleSavePresetPalette: vi.fn(),
    handleSwapTargetChannelValues: vi.fn(),
    handleUpdateFeatureStyle: vi.fn(),
    importFileInputRef: ref<HTMLInputElement | null>(null),
    inlineColorFieldRef: ref<HTMLElement | null>(null),
    inlineColorFieldStyle: ref({
      background: "linear-gradient(180deg, #fff, #000)",
    }),
    inlineColorThumbStyle: ref({
      background: "#5b8def",
      left: "50%",
      top: "40%",
    }),
    inlineHue: ref(218),
    isCustomColorDraftValid: ref(true),
    isInlinePaletteOpenForTarget: vi.fn((target: string) => target === "heading1"),
    isInlinePaletteVisible: ref(options.isInlinePaletteVisible ?? false),
    importedStyleSignature: ref("Paper Glow from Alice"),
    isPresetPaletteSectionExpanded: ref(options.isPresetPaletteSectionExpanded ?? true),
    openImportStylesPicker: vi.fn(),
    panelThemeVars: ref({
      "--panel-accent-outline": "#7c92a4",
      "--panel-card-bg": "#fffaf2",
      "--panel-chip-bg": "rgba(255, 255, 255, 0.54)",
      "--panel-dot-border": "#000000",
      "--panel-swatch-dot-ring": "rgba(111, 82, 48, 0.44)",
      "--panel-text": "#111111",
    }),
    presetPaletteCollections: [
      {
        colors: [
          {
            label: "#224488",
            value: "#224488",
          },
          {
            label: "#5B8DEF",
            value: "#5B8DEF",
          },
          {
            label: "#F6D365",
            value: "#F6D365",
          },
        ],
        id: "custom-palette-1",
        label: "My Favorite",
      },
      {
        colors: [
          {
            label: "#5B8DEF",
            value: "#5B8DEF",
          },
          {
            label: "#91C8FF",
            value: "#91C8FF",
          },
          {
            label: "#F6D365",
            value: "#F6D365",
          },
        ],
        id: "cool-blue",
        label: "Cool Blue",
      },
      {
        colors: [
          {
            label: "#F6D365",
            value: "#F6D365",
          },
          {
            label: "#F2A65A",
            value: "#F2A65A",
          },
          {
            label: "#D97B2D",
            value: "#D97B2D",
          },
        ],
        id: "warm-sand",
        label: "Warm Sand",
      },
    ],
    runtimeState,
    selectPresetPaletteTab: vi.fn(),
    selectedChannelLabel: ref("文字颜色"),
    selectedSwatch: ref("#5B8DEF"),
    selectedTargetMeta: ref({
      hint: "用于文章总标题与大章节入口",
      label: "H1 标题",
      shortLabel: "H1",
      value: "heading1",
    }),
    selectPreviewTarget: vi.fn(),
    statusCopy: ref("当前正在编辑标题颜色"),
    themeAppearance: ref("light"),
    togglePresetPaletteSection: vi.fn(),
  }
}

async function mountApp(shellState: ReturnType<typeof createShellState>) {
  mockUseStyleEditorShell.mockReturnValue(shellState)

  const container = document.createElement("div")
  document.body.append(container)

  const app = createApp(App)
  app.mount(container)
  await nextTick()

  return {
    container,
    unmount() {
      app.unmount()
      container.remove()
    },
  }
}

function click(element: Element | null) {
  expect(element).not.toBeNull()
  element!.dispatchEvent(new MouseEvent("click", { bubbles: true }))
}

describe("app shell", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.clearAllMocks()
  })

  it("renders the hero actions in order and wires the import input", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const heroButtons = [...container.querySelectorAll(".workspace-hero__actions button")]
    expect(heroButtons.map((button) => button.textContent?.trim())).toEqual([
      "提取样式",
      "清除样式",
      "导入样式",
      "导出样式",
      "生成样式效果预览文档",
    ])

    click(heroButtons[0])
    click(heroButtons[1])
    click(heroButtons[2])
    click(heroButtons[4])

    expect(shellState.handleExtractStyles).toHaveBeenCalledOnce()
    expect(shellState.handleResetAllStyles).toHaveBeenCalledOnce()
    expect(shellState.openImportStylesPicker).toHaveBeenCalledOnce()
    expect(shellState.handleCreateStylePreviewDocument).toHaveBeenCalledOnce()

    const input = container.querySelector(".workspace-hero__file-input")
    expect(input?.getAttribute("type")).toBe("file")
    expect(input?.getAttribute("accept")).toBe(".json,application/json")
    expect(shellState.importFileInputRef.value).toBe(input)
    input?.dispatchEvent(new Event("change", { bubbles: true }))
    expect(shellState.handleImportStylesChange).toHaveBeenCalledOnce()
    expect(container.querySelector(".workspace-hero__import-signature")?.textContent).toContain("Paper Glow from Alice")

    const brandIcon = container.querySelector(".workspace-hero__brand-icon") as HTMLImageElement | null
    expect(brandIcon).not.toBeNull()
    expect(brandIcon?.getAttribute("alt")).toBe("")
    expect(brandIcon?.getAttribute("width")).toBe("54")
    expect(brandIcon?.getAttribute("height")).toBe("54")
    expect(brandIcon?.getAttribute("src")).toBeTruthy()

    expect(container.querySelector(".inline-palette-panel")).toBeNull()

    click(heroButtons[3])
    await nextTick()
    expect(shellState.handleExportStyles).not.toHaveBeenCalled()
    expect(container.querySelector(".workspace-hero__actions")?.querySelector(".workspace-hero__export-form")).toBeNull()
    expect(container.querySelector(".workspace-hero__export-panel")).not.toBeNull()
    expect(container.querySelector(".workspace-hero__export-panel")?.textContent).toContain("作者")
    expect(container.querySelector(".workspace-hero__export-panel")?.textContent).toContain("样式名称")

    const exportAuthorInput = container.querySelector(".workspace-hero__export-input--author") as HTMLInputElement | null
    const exportStyleInput = container.querySelector(".workspace-hero__export-input--style") as HTMLInputElement | null
    expect(exportAuthorInput?.value).toBe("无名")
    expect(exportStyleInput?.value).toBe("无名样式")

    exportAuthorInput!.value = "Alice"
    exportAuthorInput!.dispatchEvent(new Event("input", { bubbles: true }))
    exportStyleInput!.value = "Paper Glow"
    exportStyleInput!.dispatchEvent(new Event("input", { bubbles: true }))
    container.querySelector(".workspace-hero__export-panel")?.dispatchEvent(new Event("submit", {
      bubbles: true,
      cancelable: true,
    }))
    await nextTick()

    expect(shellState.handleExportStyles).toHaveBeenCalledOnce()
    expect(shellState.handleExportStyles).toHaveBeenCalledWith("Alice", "Paper Glow")
    expect(container.querySelector(".workspace-hero__export-panel")).toBeNull()

    unmount()
  })

  it("renders feature cards in both FeatureSection panels", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const featureSections = container.querySelectorAll(".feature-section")

    expect(featureSections.length).toBe(2)

    const bodySafeCards = featureSections[0].querySelectorAll(".feature-card")
    const editorUiCards = featureSections[1].querySelectorAll(".feature-card")

    expect(bodySafeCards.length).toBe(shellState.bodySafeFeatureOptions.length)
    expect(editorUiCards.length).toBe(shellState.editorUiFeatureOptions.length)

    unmount()
  })

  it("constrains export signature fields inside the panel grid", () => {
    const componentSource = readFileSync(
      resolve(process.cwd(), "src", "components", "StyleEditorShell", "WorkspaceHero.vue"),
      "utf8",
    ).replace(/\r\n/g, "\n")

    expect(componentSource).toContain([
      ".workspace-hero__export-field {",
      "  display: grid;",
      "  gap: 6px;",
      "  min-width: 0;",
    ].join("\n"))
    expect(componentSource).toContain([
      ".workspace-hero__export-input {",
      "  width: 100%;",
      "  min-width: 0;",
      "  box-sizing: border-box;",
    ].join("\n"))
    expect(componentSource).toContain([
      ".workspace-hero__preview-button {",
      "  grid-column: 1 / -1;",
    ].join("\n"))
  })

  it("renders target cards from the style target catalog and wires card actions", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const cards = [...container.querySelectorAll(".target-preview-card")]
    expect(cards).toHaveLength(2)
    expect(cards[0]?.classList.contains("target-preview-card--selected")).toBe(true)
    expect(cards[1]?.classList.contains("target-preview-card--selected")).toBe(false)

    const saveButton = container.querySelector(".target-studio__save")
    expect(saveButton?.textContent?.trim()).toBe("")
    expect(saveButton?.getAttribute("aria-label")).toBe("保存当前配色为色卡")
    expect(saveButton?.getAttribute("data-se-tooltip")).toBe("保存当前配色")
    expect(saveButton?.getAttribute("data-tooltip")).toBeNull()
    expect(saveButton?.getAttribute("title")).toBeNull()
    expect(saveButton?.querySelector(".target-studio__save-icon")).not.toBeNull()
    expect(saveButton?.querySelector(".target-studio__save-icon-notch")).not.toBeNull()
    expect(saveButton?.querySelector(".target-studio__save-icon-label")).not.toBeNull()

    click(saveButton)
    await nextTick()
    expect(shellState.handleSavePresetPalette).not.toHaveBeenCalled()
    expect(container.querySelector(".target-studio__save-form")).not.toBeNull()

    const saveInput = container.querySelector(".target-studio__save-input") as HTMLInputElement | null
    expect(saveInput).not.toBeNull()
    expect(saveInput?.value).toBe("")
    expect(container.querySelector(".target-studio__save-confirm")).not.toBeNull()

    saveInput!.value = "My Favorite"
    saveInput!.dispatchEvent(new Event("input", { bubbles: true }))
    container.querySelector(".target-studio__save-form")?.dispatchEvent(new Event("submit", {
      bubbles: true,
      cancelable: true,
    }))
    await nextTick()
    expect(shellState.handleSavePresetPalette).toHaveBeenCalledOnce()
    expect(shellState.handleSavePresetPalette).toHaveBeenCalledWith("My Favorite")
    expect(container.querySelector(".target-studio__save-form")).toBeNull()

    click(cards[1]?.querySelector(".target-preview-card__surface") ?? null)
    expect(shellState.selectPreviewTarget).toHaveBeenCalledWith("mark")

    const secondCardButtons = cards[1]?.querySelectorAll(".channel-orb") ?? []
    click(secondCardButtons[0] ?? null)
    click(secondCardButtons[1] ?? null)

    expect(shellState.activateTargetChannel).toHaveBeenNthCalledWith(1, "mark", "color", expect.any(MouseEvent))
    expect(shellState.activateTargetChannel).toHaveBeenNthCalledWith(2, "mark", "backgroundColor", expect.any(MouseEvent))

    unmount()
  })

  it("swaps channel colors by dragging one orb onto another without triggering click activation", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const cards = [...container.querySelectorAll(".target-preview-card")]
    const sourceOrb = cards[0]?.querySelectorAll(".channel-orb")[0] as HTMLElement | null
    const targetOrb = cards[1]?.querySelectorAll(".channel-orb")[1] as HTMLElement | null

    expect(sourceOrb).not.toBeNull()
    expect(targetOrb).not.toBeNull()

    sourceOrb!.dispatchEvent(new MouseEvent("mousedown", {
      bubbles: true,
      clientX: 16,
      clientY: 16,
    }))
    window.dispatchEvent(new MouseEvent("mousemove", {
      bubbles: true,
      clientX: 40,
      clientY: 40,
    }))
    targetOrb!.dispatchEvent(new MouseEvent("mouseenter", {
      bubbles: true,
      clientX: 40,
      clientY: 40,
    }))
    window.dispatchEvent(new MouseEvent("mouseup", {
      bubbles: true,
      clientX: 40,
      clientY: 40,
    }))
    await nextTick()

    expect(shellState.handleSwapTargetChannelValues).toHaveBeenCalledWith(
      {
        channel: "color",
        target: "heading1",
      },
      {
        channel: "backgroundColor",
        target: "mark",
      },
    )
    expect(shellState.activateTargetChannel).not.toHaveBeenCalled()

    unmount()
  })

  it("renders the floating palette with the expected controls and interaction wiring", async () => {
    const shellState = createShellState({
      isInlinePaletteVisible: true,
      isPresetPaletteSectionExpanded: true,
    })
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    expect(document.body.querySelector(".inline-palette-panel")).not.toBeNull()
    expect(document.body.textContent).toContain("正在编辑 H1 标题 的文字颜色")

    const customColorField = document.body.querySelector(".custom-color-field") as HTMLInputElement | null
    expect(customColorField?.value).toBe("#5b8def")
    expect(customColorField?.placeholder).toBe("#5b8def")
    expect(shellState.floatingPaletteRef.value).toBe(document.body.querySelector(".inline-palette-panel--floating"))
    expect(shellState.inlineColorFieldRef.value).toBe(document.body.querySelector(".inline-color-picker__field"))

    const presetTabFrames = [...document.body.querySelectorAll(".preset-palette-tab-frame")]
    const presetTabs = [...document.body.querySelectorAll(".preset-palette-tab")]
    expect(presetTabs).toHaveLength(3)
    expect(presetTabs[0]?.getAttribute("style")).toContain("linear-gradient(")
    expect(presetTabs[0]?.textContent).toContain("My Favorite")
    expect(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete")).not.toBeNull()
    expect(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete")?.textContent?.trim()).toBe("")
    expect(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete-icon")).not.toBeNull()
    expect(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete-lid")).not.toBeNull()
    expect(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete-body")).not.toBeNull()
    expect(presetTabs[0]?.getAttribute("style")).toContain("#5B8DEF")
    expect(presetTabs[0]?.getAttribute("style")).toContain("#F6D365")
    expect(presetTabFrames[1]?.querySelector(".preset-palette-tab__delete")).toBeNull()
    click(presetTabs[2] ?? null)
    expect(shellState.selectPresetPaletteTab).toHaveBeenCalledWith("warm-sand")
    presetTabs[0]?.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))
    expect(shellState.handlePresetPaletteBatchApply).toHaveBeenCalledWith("custom-palette-1")

    click(presetTabFrames[0]?.querySelector(".preset-palette-tab__delete") ?? null)
    await nextTick()
    expect(document.body.querySelector(".preset-palette-tab__delete-confirm")).not.toBeNull()
    click(document.body.querySelector(".preset-palette-tab__delete-confirm"))
    expect(shellState.handleDeletePresetPalette).toHaveBeenCalledWith("custom-palette-1")

    const toggleButton = document.body.querySelector(".inline-palette-panel__toggle")
    expect(toggleButton?.textContent?.trim()).toBe("")
    expect(toggleButton?.getAttribute("aria-label")).toBe("折叠预设配色")
    expect(toggleButton?.getAttribute("data-tooltip")).toBeNull()
    expect(toggleButton?.getAttribute("title")).toBeNull()
    expect(toggleButton?.querySelector(".inline-palette-panel__toggle-icon")).not.toBeNull()

    click(toggleButton)
    expect(shellState.togglePresetPaletteSection).toHaveBeenCalledOnce()

    click(document.body.querySelector(".custom-color-apply"))
    expect(shellState.applyCustomColorDraft).toHaveBeenCalledOnce()

    const swatchButtons = [...document.body.querySelectorAll(".swatch-chip")]
    expect(swatchButtons).toHaveLength(4)
    click(swatchButtons[0] ?? null)
    expect(shellState.handlePresetColorSelection).toHaveBeenCalledWith("#224488")

    click(swatchButtons.at(-1) ?? null)
    expect(shellState.handleClearSelectedTargetColor).toHaveBeenCalledOnce()

    click(document.body.querySelector(".inline-palette-panel__close"))
    expect(shellState.cancelInlinePalettePanel).toHaveBeenCalledOnce()

    expect(container.querySelector(".style-editor-shell")).not.toBeNull()

    unmount()
  })

  it("renders the floating palette above the default document layer", async () => {
    const shellState = createShellState({
      isInlinePaletteVisible: true,
    })
    const { unmount } = await mountApp(shellState)

    const backdrop = document.body.querySelector(".inline-palette-backdrop")
    const panel = document.body.querySelector(".inline-palette-panel--floating")

    expect(backdrop).not.toBeNull()
    expect(panel).not.toBeNull()
    expect(getComputedStyle(backdrop as Element).zIndex).toBe("10")
    expect(getComputedStyle(panel as Element).zIndex).toBe("11")
    expect(panel?.getAttribute("style")).toContain("border-width: 1px;")
    expect(panel?.getAttribute("style")).toContain("border-style: solid;")
    expect(panel?.getAttribute("style")).toContain("border-color: var(--panel-accent-outline);")
    expect(panel?.getAttribute("style")).toContain("--panel-dot-border: #000000;")
    expect(panel?.getAttribute("style")).toContain("--panel-swatch-dot-ring: rgba(111, 82, 48, 0.44);")

    unmount()
  })

  it("renders the clear swatch as a slashed circular icon without visible text", async () => {
    const shellState = createShellState({
      isInlinePaletteVisible: true,
      isPresetPaletteSectionExpanded: true,
    })
    const { unmount } = await mountApp(shellState)

    const clearChip = document.body.querySelector(".swatch-chip--clear")

    expect(clearChip).not.toBeNull()
    expect(clearChip?.getAttribute("aria-label")).toBe("恢复默认颜色")
    expect(clearChip?.textContent?.trim()).toBe("")
    expect(clearChip?.querySelector(".swatch-chip__dot-clear-surface")).not.toBeNull()
    expect(clearChip?.querySelector(".swatch-chip__dot-clear-slash")).not.toBeNull()

    unmount()
  })

  it("keeps borders only on the bottom circular swatches", async () => {
    const shellState = createShellState({
      isInlinePaletteVisible: true,
      isPresetPaletteSectionExpanded: true,
    })
    const { unmount } = await mountApp(shellState)

    const presetTab = document.body.querySelector(".preset-palette-tab") as HTMLElement | null
    const swatchChip = document.body.querySelector(".swatch-chip") as HTMLElement | null
    const swatchDot = document.body.querySelector(".swatch-chip__dot") as HTMLElement | null

    expect(presetTab).not.toBeNull()
    expect(swatchChip).not.toBeNull()
    expect(swatchDot).not.toBeNull()
    expect(getComputedStyle(presetTab!).borderTopWidth).toBe("0px")
    expect(getComputedStyle(swatchChip!).borderTopWidth).toBe("0px")
    expect(getComputedStyle(swatchDot!).borderTopWidth).toBe("1px")

    unmount()
  })

  it("通过全局搜索输入框搜索配置项并在空结果时显示空状态", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const searchInput = container.querySelector(".config-search-bar__input") as HTMLInputElement
    expect(searchInput).not.toBeNull()
    expect(searchInput.placeholder).toBe("搜索配置项...")

    // 输入“圆角图片”搜索
    searchInput.value = "圆角图片"
    searchInput.dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()

    // 基础粉刷没有圆角图片，应该被过滤隐藏
    expect(container.querySelector(".target-studio")).toBeNull()
    // 高级定制包含“圆角图片”，应该展示
    expect(container.querySelector(".feature-section")).not.toBeNull()
    expect(container.textContent).toContain("圆角图片")

    // 输入不存在的内容
    searchInput.value = "不存在的配置项12345"
    searchInput.dispatchEvent(new Event("input", { bubbles: true }))
    await nextTick()

    // 所有分类隐藏，展示空状态
    expect(container.querySelector(".target-studio")).toBeNull()
    expect(container.querySelector(".feature-section")).toBeNull()
    const emptyState = container.querySelector(".config-search-empty")
    expect(emptyState).not.toBeNull()
    expect(emptyState?.textContent).toContain("未找到相关配置项")

    // 点击清空按钮
    const clearBtn = emptyState?.querySelector(".config-search-empty__btn") as HTMLButtonElement
    expect(clearBtn).not.toBeNull()
    clearBtn.click()
    await nextTick()

    // 清空后分类恢复显示
    expect(container.querySelector(".target-studio")).not.toBeNull()
    expect(container.querySelector(".config-search-empty")).toBeNull()

    unmount()
  })

  it("点击已生效配置筛选项后仅显示已生效项，无生效项时展示空状态并支持清空", async () => {
    const shellState = createShellState()
    const {
      container,
      unmount,
    } = await mountApp(shellState)

    const filterBtn = container.querySelector(".config-search-bar__filter") as HTMLButtonElement
    expect(filterBtn).not.toBeNull()
    expect(filterBtn.getAttribute("aria-pressed")).toBe("false")
    expect(filterBtn.getAttribute("aria-label")).toBe("仅显示已生效配置")
    expect(filterBtn.getAttribute("data-tooltip")).toBeNull()
    const tooltipId = filterBtn.getAttribute("aria-describedby")
    expect(tooltipId).toBeTruthy()
    expect(container.querySelector(`#${tooltipId}`)?.textContent?.trim()).toBe("仅显示已生效配置")
    expect(filterBtn.textContent?.trim()).toBe("")

    // 无任何已生效项时勾选，显示专用空状态
    filterBtn.click()
    await nextTick()
    expect(filterBtn.getAttribute("aria-pressed")).toBe("true")
    expect(container.querySelector(`#${tooltipId}`)?.textContent?.trim()).toBe("仅显示已生效配置（点击显示全部）")
    expect(container.querySelector(".target-studio")).toBeNull()
    expect(container.querySelector(".feature-section")).toBeNull()
    const emptyState = container.querySelector(".config-search-empty")
    expect(emptyState?.textContent).toContain("当前没有已生效的配置项")
    expect(emptyState?.textContent).toContain("清空筛选")

    // 启用一个基础粉刷项与一个高级定制项后，对应分类立即出现且仅含已生效项
    shellState.runtimeState.profile.heading1.enabled = true
    shellState.runtimeState.featureProfile.imageRadius.enabled = true
    await nextTick()
    expect(container.querySelector(".config-search-empty")).toBeNull()
    expect(container.querySelectorAll(".target-studio .target-preview-card")).toHaveLength(1)
    expect(container.querySelector(".target-studio")?.textContent).toContain("H1")
    expect(container.querySelectorAll(".feature-section")).toHaveLength(1)
    expect(container.querySelector(".feature-section")?.textContent).toContain("圆角图片")
    expect(container.querySelector(".feature-section")?.textContent).not.toContain("段落悬停高亮")

    // 再次点击取消筛选，恢复全量显示
    filterBtn.click()
    await nextTick()
    expect(filterBtn.getAttribute("aria-pressed")).toBe("false")
    expect(container.querySelectorAll(".target-studio .target-preview-card").length).toBeGreaterThan(1)

    unmount()
  })
})

