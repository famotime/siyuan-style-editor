import { readFileSync } from "node:fs"
import { resolve } from "node:path"
import {
  createApp,
  h,
  nextTick,
} from "vue"

import CollapseHeader from "@/components/StyleEditorShell/CollapseHeader.vue"

async function mountCollapseHeader(overrides?: Record<string, unknown>) {
  const onToggle = vi.fn()
  const container = document.createElement("div")
  document.body.append(container)

  const app = createApp({
    render() {
      return h(CollapseHeader, {
        collapsed: false,
        title: "基础配置",
        titleTooltip: "提示文案",
        onToggle,
        ...overrides,
      }, {
        actions: overrides?.actionsSlot
          ? () => h("span", { class: "header-actions-slot" }, "slot")
          : undefined,
      })
    },
  })

  app.mount(container)
  await nextTick()

  return {
    container,
    onToggle,
    unmount() {
      app.unmount()
      container.remove()
    },
  }
}

describe("collapseHeader", () => {
  afterEach(() => {
    document.body.innerHTML = ""
    vi.clearAllMocks()
  })

  it("renders the title with its tooltip and the collapse button", async () => {
    const {
      container,
      unmount,
    } = await mountCollapseHeader()

    const heading = container.querySelector(".section-heading__title") as HTMLElement
    expect(heading?.textContent).toContain("基础配置")
    expect(heading?.getAttribute("data-se-tooltip")).toBe("提示文案")
    expect(heading?.getAttribute("data-tooltip")).toBeNull()

    const collapseBtn = container.querySelector(".panel-collapse-btn") as HTMLButtonElement
    expect(collapseBtn).not.toBeNull()
    expect(collapseBtn.getAttribute("aria-label")).toBe("折叠面板")

    unmount()
  })

  it("emits toggle on collapse button click and reflects the collapsed state", async () => {
    const {
      container,
      onToggle,
      unmount,
    } = await mountCollapseHeader()

    const collapseBtn = container.querySelector(".panel-collapse-btn") as HTMLButtonElement
    collapseBtn.click()
    expect(onToggle).toHaveBeenCalledOnce()

    unmount()
  })

  it("switches the collapse button copy when collapsed", async () => {
    const {
      container,
      unmount,
    } = await mountCollapseHeader({ collapsed: true })

    const collapseBtn = container.querySelector(".panel-collapse-btn") as HTMLButtonElement
    expect(collapseBtn.getAttribute("aria-label")).toBe("展开面板")

    const icon = container.querySelector(".panel-collapse-btn__icon") as SVGElement
    expect(icon.classList.contains("panel-collapse-btn__icon--collapsed")).toBe(true)

    unmount()
  })

  it("renders the actions slot between the title and the collapse button", async () => {
    const {
      container,
      unmount,
    } = await mountCollapseHeader({ actionsSlot: true })

    const children = [...container.children].map((node) => node.className || node.tagName)
    expect(children.indexOf("section-heading__title"))
      .toBeLessThan(children.indexOf("header-actions-slot"))
    expect(children.indexOf("header-actions-slot"))
      .toBeLessThan(children.indexOf("panel-collapse-btn"))

    unmount()
  })

  it("declares fill: none in CSS for wireframe SVG icons to override SiYuan reset", () => {
    const collapseHeader = readFileSync(resolve(__dirname, "CollapseHeader.vue"), "utf8")
    const searchBar = readFileSync(resolve(__dirname, "ConfigSearchBar.vue"), "utf8")
    const searchEmpty = readFileSync(resolve(__dirname, "ConfigSearchEmpty.vue"), "utf8")

    expect(collapseHeader).toMatch(/\.panel-collapse-btn__icon\s*\{[^}]*fill:\s*none;/)
    expect(searchBar).toMatch(/\.config-search-bar__icon svg\s*\{[^}]*fill:\s*none;/)
    expect(searchBar).toMatch(/\.config-search-bar__clear svg\s*\{[^}]*fill:\s*none;/)
    expect(searchBar).toMatch(/\.config-search-bar__filter-icon\s*\{[^}]*fill:\s*none;/)
    expect(searchEmpty).toMatch(/\.config-search-empty__icon svg\s*\{[^}]*fill:\s*none;/)
  })

  it("uses scoped data-se-tooltip with wrapping and container width bounds", () => {
    const collapseHeader = readFileSync(resolve(__dirname, "CollapseHeader.vue"), "utf8")
    const featureSection = readFileSync(resolve(__dirname, "FeatureSection.vue"), "utf8")
    const targetStudio = readFileSync(resolve(__dirname, "TargetStudio.vue"), "utf8")
    const searchBar = readFileSync(resolve(__dirname, "ConfigSearchBar.vue"), "utf8")
    const appVue = readFileSync(resolve(__dirname, "../../App.vue"), "utf8")

    expect(appVue).toContain("container-type: inline-size;")
    expect(appVue).toContain("isolation: isolate;")
    expect(appVue).toMatch(/\.style-editor-shell\s*\{[^}]*z-index:\s*0;/)
    for (const content of [collapseHeader, featureSection, targetStudio]) {
      expect(content).not.toContain("data-tooltip")
      expect(content).toContain("data-se-tooltip")
      expect(content).toContain("white-space: pre-wrap;")
      expect(content).toContain("100cqi")
    }
    expect(searchBar).toContain("white-space: pre-wrap;")
    expect(searchBar).toContain("100cqi")
    expect(searchBar).toMatch(/\.config-search-bar\s*\{[^}]*z-index:\s*5;/)
    expect(featureSection).toMatch(/\.feature-card:hover,\s*\.feature-card:focus-within\s*\{[^}]*z-index:\s*8;/)
    expect(targetStudio).toMatch(/\.target-preview-card:hover,\s*\.target-preview-card:focus-within\s*\{[^}]*z-index:\s*8;/)
  })
})
