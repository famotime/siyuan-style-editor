import type { FeatureStyleOption } from "@/lib/style-feature-catalog"
import type { StyleTargetMeta } from "@/lib/style-target-catalog"
import {
  describe,
  expect,
  it,
} from "vitest"
import { nextTick } from "vue"
import { useConfigSearch } from "./use-config-search"

describe("useConfigSearch", () => {
  const mockTargets: StyleTargetMeta[] = [
    {
      cssSelector: ".h1",
      extractSelector: ".h1",
      hint: "H1 标题提示",
      label: "H1 标题",
      shortLabel: "H1",
      value: "heading1",
    },
    {
      cssSelector: ".blockquote",
      extractSelector: ".blockquote",
      hint: "引述块提示",
      label: "引述块",
      shortLabel: "”",
      value: "blockquote",
    },
  ]

  const mockBodySafeFeatures: FeatureStyleOption[] = [
    {
      controls: [],
      group: "排版",
      hint: "段落呼吸感",
      label: "段落呼吸感",
      preview: "",
      risk: "正文安全",
      value: "paragraphHover",
    },
  ]

  const mockEditorUiFeatures: FeatureStyleOption[] = [
    {
      controls: [],
      group: "界面",
      hint: "侧边栏宽度控制",
      label: "侧边栏定制",
      preview: "",
      risk: "全屋改造",
      value: "sidebarCustomization" as any,
    },
  ]

  it("无搜索词时返回全量列表并维持初始折叠状态", () => {
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      styleTargetOptions: mockTargets,
    })

    expect(search.isSearchActive.value).toBe(false)
    expect(search.filteredStyleTargetOptions.value).toHaveLength(2)
    expect(search.filteredBodySafeFeatureOptions.value).toHaveLength(1)
    expect(search.filteredEditorUiFeatureOptions.value).toHaveLength(1)
    expect(search.hasAnyMatches.value).toBe(true)
    expect(search.basicCollapsed.value).toBe(false)
    expect(search.advancedCollapsed.value).toBe(true)
    expect(search.editorUiCollapsed.value).toBe(true)
  })

  it("搜索时正确过滤并自动展开有结果的分类", async () => {
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      styleTargetOptions: mockTargets,
    })

    search.searchQuery.value = "侧边栏"
    await nextTick()

    expect(search.isSearchActive.value).toBe(true)
    expect(search.filteredStyleTargetOptions.value).toHaveLength(0)
    expect(search.filteredBodySafeFeatureOptions.value).toHaveLength(0)
    expect(search.filteredEditorUiFeatureOptions.value).toHaveLength(1)
    expect(search.hasBasicMatches.value).toBe(false)
    expect(search.hasAdvancedMatches.value).toBe(false)
    expect(search.hasEditorUiMatches.value).toBe(true)
    expect(search.hasAnyMatches.value).toBe(true)

    // 全屋改造原本折叠，搜到后自动展开
    expect(search.editorUiCollapsed.value).toBe(false)
  })

  it("搜索无结果时 hasAnyMatches 为 false", async () => {
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      styleTargetOptions: mockTargets,
    })

    search.searchQuery.value = "不存在的关键词xyz"
    await nextTick()

    expect(search.hasBasicMatches.value).toBe(false)
    expect(search.hasAdvancedMatches.value).toBe(false)
    expect(search.hasEditorUiMatches.value).toBe(false)
    expect(search.hasAnyMatches.value).toBe(false)
  })

  it("清空搜索时恢复用户搜索前的折叠状态", async () => {
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      styleTargetOptions: mockTargets,
    })

    // 用户手动把基础粉刷折叠，高级定制展开
    search.basicCollapsed.value = true
    search.advancedCollapsed.value = false
    search.editorUiCollapsed.value = true

    // 触发搜索
    search.searchQuery.value = "段落"
    await nextTick()

    // 搜索时，如果搜到段落，高级定制会自动展开
    expect(search.advancedCollapsed.value).toBe(false)

    // 清空搜索
    search.clearSearch()
    await nextTick()

    expect(search.searchQuery.value).toBe("")
    expect(search.basicCollapsed.value).toBe(true)
    expect(search.advancedCollapsed.value).toBe(false)
    expect(search.editorUiCollapsed.value).toBe(true)
  })

  it("搜索期间手动折叠不会被后续按键覆盖", async () => {
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      styleTargetOptions: mockTargets,
    })

    search.searchQuery.value = "段落"
    await nextTick()
    // 进入搜索时有匹配的分类自动展开（仅此一次）
    expect(search.advancedCollapsed.value).toBe(false)

    // 用户手动折叠高级定制
    search.advancedCollapsed.value = true

    // 继续输入：手动折叠保持，不被自动展开覆盖
    search.searchQuery.value = "段落样式"
    await nextTick()
    expect(search.advancedCollapsed.value).toBe(true)

    // 清空后按进入搜索前的快照还原（高级定制默认折叠）
    search.searchQuery.value = ""
    await nextTick()
    expect(search.advancedCollapsed.value).toBe(true)
  })

  it("勾选已生效配置后仅保留三类中的已生效项并自动展开对应分类", async () => {
    const activeTargets = new Set<string>(["blockquote"])
    const activeFeatures = new Set<string>(["paragraphHover"])
    const search = useConfigSearch({
      bodySafeFeatureOptions: mockBodySafeFeatures,
      editorUiFeatureOptions: mockEditorUiFeatures,
      isFeatureActive: (featureId) => activeFeatures.has(featureId),
      isTargetActive: (target) => activeTargets.has(target),
      styleTargetOptions: mockTargets,
    })

    expect(search.activeOnly.value).toBe(false)
    expect(search.advancedCollapsed.value).toBe(true)

    search.activeOnly.value = true
    await nextTick()

    expect(search.isSearchActive.value).toBe(true)
    expect(search.filteredStyleTargetOptions.value.map((item) => item.value)).toEqual(["blockquote"])
    expect(search.filteredBodySafeFeatureOptions.value.map((item) => item.value)).toEqual(["paragraphHover"])
    expect(search.filteredEditorUiFeatureOptions.value).toHaveLength(0)
    expect(search.hasBasicMatches.value).toBe(true)
    expect(search.hasAdvancedMatches.value).toBe(true)
    expect(search.hasEditorUiMatches.value).toBe(false)
    expect(search.hasAnyMatches.value).toBe(true)
    expect(search.advancedCollapsed.value).toBe(false)

    // 组合关键词筛选：只匹配“段落”
    search.searchQuery.value = "段落"
    await nextTick()
    expect(search.filteredStyleTargetOptions.value).toHaveLength(0)
    expect(search.filteredBodySafeFeatureOptions.value.map((item) => item.value)).toEqual(["paragraphHover"])

    // clearSearch 同时清空关键词和已生效配置筛选项，并还原折叠状态
    search.clearSearch()
    await nextTick()
    expect(search.searchQuery.value).toBe("")
    expect(search.activeOnly.value).toBe(false)
    expect(search.isSearchActive.value).toBe(false)
    expect(search.advancedCollapsed.value).toBe(true)
    expect(search.filteredStyleTargetOptions.value).toHaveLength(2)
  })
})
