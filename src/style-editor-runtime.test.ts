import {
  applyPaletteColor,
  applyPaletteSequenceToTargets,
  deleteCustomPresetPalette,
  exportCurrentStyles,
  extractCurrentStyles,
  flushPendingPersist,
  getFeatureConfig,
  importStyles,
  initializeRuntime,
  persistCurrentStyles,
  previewPaletteColor,
  resetAllStyles,
  resetFeatureStyles,
  runtimeState,
  saveCurrentProfileAsPresetPalette,
  selectChannel,
  selectTarget,
  swapTargetChannelValues,
  t,
  teardownRuntime,
  updateFeatureStyle,
} from "@/style-editor-runtime"

function createPluginStub(savedState?: unknown) {
  return {
    loadData: vi.fn().mockResolvedValue(savedState),
    saveData: vi.fn().mockResolvedValue(undefined),
  }
}

describe("style editor runtime", () => {
  afterEach(() => {
    teardownRuntime()
    document.head.innerHTML = ""
    document.body.innerHTML = ""
  })

  it("initializes from persisted state and injects the stylesheet", async () => {
    const plugin = createPluginStub({
      profile: {
        heading1: { color: "rgb(200, 40, 40)" },
      },
    })

    await initializeRuntime(plugin as never)

    expect(plugin.loadData).toHaveBeenCalledWith("style-editor.json")
    expect(runtimeState.ready).toBe(true)
    expect(runtimeState.profile.heading1.color).toBe("rgb(200, 40, 40)")

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain('[data-type="NodeHeading"].h1')
    expect(styleElement?.textContent).toContain("color: rgb(200, 40, 40) !important;")
  })

  it("injects global theme variables before default target styles", async () => {
    const plugin = createPluginStub({
      profile: {
        heading1: {
          enabled: true,
        },
      },
    })

    await initializeRuntime(plugin as never)

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("--style-editor-heading1-color: #31465f;")
    expect(styleElement?.textContent).toContain("--style-editor-heading1-color: #9fb7d7;")
    expect(styleElement?.textContent).toContain("color: var(--style-editor-heading1-color) !important;")
  })

  it("applies palette colors, persists them, and resets back to defaults", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#f6d365")
    await flushPendingPersist()

    expect(runtimeState.profile.mark.backgroundColor).toBe("#f6d365")
    expect(plugin.saveData).toHaveBeenLastCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        mark: expect.objectContaining({
          backgroundColor: "#f6d365",
        }),
      }),
    }))

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("background-color: #f6d365 !important;")

    await resetAllStyles()
    await flushPendingPersist()

    expect(runtimeState.profile.mark.backgroundColor).toBe("var(--style-editor-mark-bg)")
    expect(plugin.saveData).toHaveBeenCalledTimes(2)
    expect(styleElement?.textContent).toContain("--style-editor-heading1-color")
    expect(styleElement?.textContent).not.toContain("background-color: #f6d365 !important;")
  })

  it("previews palette colors without persisting until they are explicitly applied", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("mark")
    selectChannel("backgroundColor")
    await previewPaletteColor("#f6d365")

    expect(runtimeState.profile.mark.backgroundColor).toBe("#f6d365")
    expect(plugin.saveData).not.toHaveBeenCalled()

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("background-color: #f6d365 !important;")

    await persistCurrentStyles()

    expect(plugin.saveData).toHaveBeenCalledOnce()
    expect(plugin.saveData).toHaveBeenLastCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        mark: expect.objectContaining({
          backgroundColor: "#f6d365",
        }),
      }),
    }))
  })

  it("applies a palette sequence to targets in order and persists once", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    await applyPaletteSequenceToTargets(
      ["heading1", "heading2", "heading3", "heading4"],
      "color",
      ["#224488", "#5b8def", "#f6d365"],
    )
    await flushPendingPersist()

    expect(runtimeState.profile.heading1.color).toBe("#224488")
    expect(runtimeState.profile.heading2.color).toBe("#5b8def")
    expect(runtimeState.profile.heading3.color).toBe("#f6d365")
    expect(runtimeState.profile.heading4.color).toBe("var(--style-editor-heading4-color)")
    expect(plugin.saveData).toHaveBeenCalledOnce()
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading1: expect.objectContaining({
          color: "#224488",
        }),
        heading2: expect.objectContaining({
          color: "#5b8def",
        }),
        heading3: expect.objectContaining({
          color: "#f6d365",
        }),
        heading4: expect.objectContaining({
          color: "var(--style-editor-heading4-color)",
        }),
      }),
    }))

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("color: #224488 !important;")
    expect(styleElement?.textContent).toContain("color: #f6d365 !important;")
  })

  it("swaps colors across any two target channels and persists once", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("heading2")
    selectChannel("color")
    await applyPaletteColor("#224488")
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#fff2a8")
    await flushPendingPersist()
    vi.clearAllMocks()

    await swapTargetChannelValues(
      {
        channel: "color",
        target: "heading2",
      },
      {
        channel: "backgroundColor",
        target: "mark",
      },
    )
    await flushPendingPersist()

    expect(runtimeState.profile.heading2.color).toBe("#fff2a8")
    expect(runtimeState.profile.mark.backgroundColor).toBe("#224488")
    expect(plugin.saveData).toHaveBeenCalledOnce()
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading2: expect.objectContaining({
          color: "#fff2a8",
        }),
        mark: expect.objectContaining({
          backgroundColor: "#224488",
        }),
      }),
    }))

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("color: #fff2a8 !important;")
    expect(styleElement?.textContent).toContain("background-color: #224488 !important;")
  })

  it("updates feature styles, injects their css, persists them, and resets them", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    await updateFeatureStyle("imageRadius", {
      enabled: true,
      values: {
        radius: 14,
      },
    })
    await flushPendingPersist()

    expect(runtimeState.featureProfile.imageRadius.enabled).toBe(true)
    expect(runtimeState.featureProfile.imageRadius.values.radius).toBe(14)
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.objectContaining({
        imageRadius: expect.objectContaining({
          enabled: true,
          values: expect.objectContaining({
            radius: 14,
          }),
        }),
      }),
      profile: expect.any(Object),
    }))

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain(".protyle-wysiwyg img {")
    expect(styleElement?.textContent).toContain("border-radius: 14px !important;")

    await resetAllStyles()

    expect(runtimeState.featureProfile.imageRadius.enabled).toBe(false)
    expect(styleElement?.textContent).toContain("--style-editor-heading1-color")
    expect(styleElement?.textContent).not.toContain(".protyle-wysiwyg img")
  })

  it("returns normalized feature config snapshots and resets feature styles without clearing target styles", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#fff2a8")
    await updateFeatureStyle("blockquoteFrame", {
      enabled: true,
      values: {
        backgroundColor: "#FFFAFA",
        color: "#4D4D4D",
        lineColor: "#3D9140",
        padding: 4,
      },
    })
    await flushPendingPersist()
    vi.clearAllMocks()

    const config = getFeatureConfig("blockquoteFrame")
    expect(config).toEqual(expect.objectContaining({
      enabled: true,
      values: expect.objectContaining({
        backgroundColor: "#FFFAFA",
        color: "#4D4D4D",
        lineColor: "#3D9140",
        padding: 4,
      }),
    }))
    config.values.backgroundColor = "#000000"
    expect(runtimeState.featureProfile.blockquoteFrame.values.backgroundColor).toBe("#FFFAFA")

    await resetFeatureStyles()
    await flushPendingPersist()

    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")
    expect(runtimeState.featureProfile.blockquoteFrame.enabled).toBe(false)
    expect(runtimeState.featureProfile.blockquoteFrame.values.backgroundColor).toBe("var(--style-editor-blockquote-bg)")
    expect(plugin.saveData).toHaveBeenCalledOnce()
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      featureProfile: expect.objectContaining({
        blockquoteFrame: expect.objectContaining({
          enabled: false,
        }),
      }),
      profile: expect.objectContaining({
        mark: expect.objectContaining({
          backgroundColor: "#fff2a8",
        }),
      }),
    }))

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("background-color: #fff2a8 !important;")
    expect(styleElement?.textContent).not.toContain("border-left: 0.25em solid #3D9140")
  })

  it("can roll previewed palette colors back to the last committed value without persisting", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#fff2a8")
    await flushPendingPersist()
    vi.clearAllMocks()

    await previewPaletteColor("#f6d365")
    await previewPaletteColor("#fff2a8")

    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")
    expect(plugin.saveData).not.toHaveBeenCalled()

    const styleElement = document.getElementById("siyuan-style-editor-style")
    expect(styleElement?.textContent).toContain("background-color: #fff2a8 !important;")
  })

  it("extracts styles from the current document and persists the extracted profile", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    document.body.innerHTML = `
      <div class="protyle-wysiwyg" style="color: rgb(34, 34, 34);">
        <div data-type="NodeHeading" class="h1" style="color: rgb(200, 40, 40);">Heading 1</div>
        <mark style="background-color: rgb(255, 240, 180);">Mark</mark>
      </div>
    `

    const result = await extractCurrentStyles()
    await flushPendingPersist()

    expect(result).toEqual({
      extractedTargetCount: 2,
      matchedTargetCount: 2,
    })
    expect(runtimeState.profile.heading1.color).toBe("rgb(200, 40, 40)")
    expect(runtimeState.profile.mark.backgroundColor).toBe("rgb(255, 240, 180)")
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      customPresetPalettes: [],
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading1: expect.objectContaining({
          color: "rgb(200, 40, 40)",
        }),
        mark: expect.objectContaining({
          backgroundColor: "rgb(255, 240, 180)",
        }),
      }),
    }))
  })

  it("exports the current profile as a portable style document", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#f6d365")
    await flushPendingPersist()

    const exported = exportCurrentStyles({
      author: "Alice",
      styleName: "Paper Glow",
    })
    const payload = JSON.parse(exported)

    expect(payload).toMatchObject({
      author: "Alice",
      styleName: "Paper Glow",
      type: "siyuan-style-editor-profile",
      version: 1,
      profile: expect.objectContaining({
        mark: expect.objectContaining({
          backgroundColor: "#f6d365",
        }),
      }),
    })
    expect(typeof payload.exportedAt).toBe("string")
  })

  it("imports a local style document, returns its metadata, and persists it", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    const result = await importStyles(JSON.stringify({
      author: "Alice",
      type: "siyuan-style-editor-profile",
      version: 1,
      exportedAt: "2026-03-26T00:00:00.000Z",
      profile: {
        heading2: {
          color: "#3355aa",
        },
        mark: {
          backgroundColor: "#fff2a8",
        },
      },
      styleName: "Paper Glow",
    }))
    await flushPendingPersist()

    expect(result).toEqual({
      metadata: {
        author: "Alice",
        styleName: "Paper Glow",
      },
      styledTargetCount: 2,
    })
    expect(runtimeState.profile.heading2.color).toBe("#3355aa")
    expect(runtimeState.profile.mark.backgroundColor).toBe("#fff2a8")
    expect(plugin.saveData).toHaveBeenLastCalledWith("style-editor.json", expect.objectContaining({
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading2: expect.objectContaining({
          color: "#3355aa",
        }),
        mark: expect.objectContaining({
          backgroundColor: "#fff2a8",
        }),
      }),
      customPresetPalettes: [],
    }))
  })

  it("saves the current selected colors as a custom preset palette and persists it to the front of the list", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("heading1")
    selectChannel("color")
    await applyPaletteColor("#3355aa")
    selectTarget("mark")
    selectChannel("backgroundColor")
    await applyPaletteColor("#fff2a8")
    await flushPendingPersist()
    vi.clearAllMocks()

    const result = await saveCurrentProfileAsPresetPalette("My Favorite")
    await flushPendingPersist()

    expect(result).toEqual(expect.objectContaining({
      colorCount: 4,
      label: "My Favorite",
      palette: expect.objectContaining({
        id: expect.stringMatching(/^custom-palette-/),
        label: "My Favorite",
      }),
    }))
    expect(runtimeState.customPresetPalettes[0]).toEqual({
      colors: [
        {
          label: "#3355aa",
          value: "#3355aa",
        },
        {
          label: "var(--style-editor-heading-bg)",
          value: "var(--style-editor-heading-bg)",
        },
        {
          label: "var(--style-editor-mark-color)",
          value: "var(--style-editor-mark-color)",
        },
        {
          label: "#fff2a8",
          value: "#fff2a8",
        },
      ],
      id: expect.stringMatching(/^custom-palette-/),
      label: "My Favorite",
    })
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading1: expect.objectContaining({
          color: "#3355aa",
        }),
        mark: expect.objectContaining({
          backgroundColor: "#fff2a8",
        }),
      }),
      customPresetPalettes: [
        expect.objectContaining({
          id: expect.stringMatching(/^custom-palette-/),
          label: "My Favorite",
        }),
      ],
    }))
  })

  it("deletes a saved custom preset palette and persists the remaining palette list", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)

    selectTarget("heading1")
    selectChannel("color")
    await applyPaletteColor("#3355aa")
    await flushPendingPersist()

    const savedPalette = await saveCurrentProfileAsPresetPalette("My Favorite")
    await flushPendingPersist()
    vi.clearAllMocks()

    const result = await deleteCustomPresetPalette(savedPalette.palette.id)
    await flushPendingPersist()

    expect(result).toEqual({
      id: savedPalette.palette.id,
      label: "My Favorite",
    })
    expect(runtimeState.customPresetPalettes).toEqual([])
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      featureProfile: expect.any(Object),
      profile: expect.objectContaining({
        heading1: expect.objectContaining({
          color: "#3355aa",
        }),
      }),
      customPresetPalettes: [],
    }))
  })

  it("tears down the runtime state and removes the stylesheet", async () => {
    const plugin = createPluginStub({
      profile: {
        heading1: { color: "rgb(200, 40, 40)" },
      },
    })

    await initializeRuntime(plugin as never)
    teardownRuntime()

    expect(runtimeState.ready).toBe(false)
    expect(runtimeState.selectedTarget).toBe("heading1")
    expect(runtimeState.selectedChannel).toBe("color")
    expect(runtimeState.profile.heading1.color).toBe("var(--style-editor-heading1-color)")
    expect(document.getElementById("siyuan-style-editor-style")).toBeNull()
  })

  it("escapes regex metacharacters in translation replacement keys", () => {
    expect(t("meta", { "k(": "v" }, "A {k(} B")).toBe("A v B")
    expect(t("meta", { "k[0]": "v" }, "A {k[0]} B")).toBe("A v B")
    expect(t("meta", { k$: "v" }, "A {k$} B")).toBe("A v B")
    expect(t("meta", { count: "3" }, "共 {count} 项")).toBe("共 3 项")
  })

  it("serializes persisted writes so a new commit waits for the in-flight saveData", async () => {
    const plugin = createPluginStub()
    const saveDataCalls: Array<Record<string, unknown>> = []
    let releaseFirstSave!: () => void
    const firstSaveGate = new Promise<void>((resolve) => {
      releaseFirstSave = resolve
    })
    plugin.saveData = vi.fn().mockImplementation((_key: string, data: Record<string, unknown>) => {
      saveDataCalls.push(data)
      if (saveDataCalls.length === 1) {
        return firstSaveGate
      }
      return Promise.resolve()
    })

    await initializeRuntime(plugin as never)
    vi.useFakeTimers()
    try {
      await applyPaletteColor("#ff0000")
      vi.advanceTimersByTime(300)
      await Promise.resolve()
      expect(plugin.saveData).toHaveBeenCalledTimes(1)

      // 第一次写入仍在飞行中：新的防抖计时器到点后不得并发写入
      await applyPaletteColor("#00ff00")
      vi.advanceTimersByTime(300)
      await Promise.resolve()
      expect(plugin.saveData).toHaveBeenCalledTimes(1)

      releaseFirstSave()
      await flushPendingPersist()
      expect(plugin.saveData).toHaveBeenCalledTimes(2)
      expect(plugin.saveData).toHaveBeenLastCalledWith("style-editor.json", expect.objectContaining({
        profile: expect.objectContaining({
          heading1: expect.objectContaining({ color: "#00ff00" }),
        }),
      }))
    }
    finally {
      vi.useRealTimers()
    }
  })

  it("flushes pending writes on teardown with the pre-teardown snapshot and plugin", async () => {
    const plugin = createPluginStub()
    await initializeRuntime(plugin as never)
    vi.useFakeTimers()
    try {
      await applyPaletteColor("#123456")
      // 防抖尚未到点，写入仍处于挂起状态
      vi.advanceTimersByTime(1)
    }
    finally {
      vi.useRealTimers()
    }

    teardownRuntime()
    await flushPendingPersist()

    expect(plugin.saveData).toHaveBeenCalledTimes(1)
    expect(plugin.saveData).toHaveBeenCalledWith("style-editor.json", expect.objectContaining({
      profile: expect.objectContaining({
        heading1: expect.objectContaining({ color: "#123456" }),
      }),
    }))
  })

  it("generates distinct ids for custom palettes saved in the same millisecond", async () => {
    await initializeRuntime(createPluginStub() as never)
    await applyPaletteColor("#224488")

    const first = await saveCurrentProfileAsPresetPalette("第一张")
    const second = await saveCurrentProfileAsPresetPalette("第二张")

    expect(first.palette.id).not.toBe(second.palette.id)
    expect(first.palette.id.startsWith("custom-palette-")).toBe(true)
  })

  it("rejects state mutations before the runtime is ready", async () => {
    await expect(applyPaletteColor("#ff0000")).rejects.toThrow("runtime 尚未就绪")
    expect(document.getElementById("siyuan-style-editor-style")).toBeNull()
  })

  it("discards in-flight initialization when the plugin is torn down mid-load", async () => {
    let releaseLoad!: (value: unknown) => void
    const loadGate = new Promise<unknown>((resolve) => {
      releaseLoad = resolve
    })
    const plugin = {
      loadData: vi.fn().mockReturnValue(loadGate),
      saveData: vi.fn().mockResolvedValue(undefined),
    }

    const initialization = initializeRuntime(plugin as never)
    teardownRuntime()
    releaseLoad({
      profile: {
        heading1: { color: "rgb(200, 40, 40)" },
      },
    })
    await initialization

    expect(runtimeState.ready).toBe(false)
    expect(runtimeState.profile.heading1.color).toBe("var(--style-editor-heading1-color)")
    expect(document.getElementById("siyuan-style-editor-style")).toBeNull()
  })

  it("logs loudly instead of silently skipping when persisting without a plugin", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => {})
    await persistCurrentStyles()
    await flushPendingPersist()
    expect(errorSpy).toHaveBeenCalledWith("[style-editor] 持久化样式状态失败:", expect.any(Error))
    errorSpy.mockRestore()
  })
})
