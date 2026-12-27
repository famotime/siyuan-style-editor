import type { FeatureDefinition } from "../feature-style-types"
import {
  colorWithAlpha,
  createDefaultConfig,
  numberValue,
  px,
  stringValue,
} from "../feature-style-types"
import {
  colorControl,
  numberControl,
  selectControl,
} from "./controls"

function hexToRgb(hex: string): string | null {
  const h = hex.replace(/^#/, "")
  if (/^[0-9a-f]{3}$/i.test(h)) {
    const r = Number.parseInt(h[0] + h[0], 16)
    const g = Number.parseInt(h[1] + h[1], 16)
    const b = Number.parseInt(h[2] + h[2], 16)
    return `${r}, ${g}, ${b}`
  }
  if (!/^[0-9a-f]{6}$/i.test(h)) {
    return null
  }
  const r = Number.parseInt(h.substring(0, 2), 16)
  const g = Number.parseInt(h.substring(2, 4), 16)
  const b = Number.parseInt(h.substring(4, 6), 16)
  return `${r}, ${g}, ${b}`
}

export const THEME_DEFINITIONS: FeatureDefinition[] = [
  {
    buildCss: (config) => `
:root {
  --b3-theme-background: ${stringValue(config.values.backgroundColor, "var(--style-editor-editor-bg)")};
}`.trim(),
    controls: [
      colorControl("backgroundColor", "背景色"),
    ],
    defaults: createDefaultConfig({
      backgroundColor: "var(--style-editor-editor-bg)",
    }),
    hint: "覆盖编辑区背景变量，影响整个阅读和编辑外壳。",
    label: "编辑区背景色",
    group: "文档外观",
    preview: "背景",
    risk: "全屋改造",
    value: "editorBackground",
  },
  {
    buildCss: (config) => `
.protyle-wysiwyg [data-node-id][refcount] {
  position: relative;
  outline: none;
}

.protyle-wysiwyg [data-node-id][refcount]::before {
  content: "";
  position: absolute;
  top: 0;
  left: 0;
  width: ${px(config.values.cornerLength, 12)};
  height: ${px(config.values.cornerLength, 12)};
  border-top: ${px(config.values.strokeWidth, 2)} solid ${stringValue(config.values.color, "rgba(255, 165, 0, 0.7)")};
  border-left: ${px(config.values.strokeWidth, 2)} solid ${stringValue(config.values.color, "rgba(255, 165, 0, 0.7)")};
  pointer-events: none;
  box-sizing: border-box;
}

.protyle-wysiwyg [data-node-id][refcount]::after {
  content: "";
  position: absolute;
  right: 0;
  bottom: 0;
  width: ${px(config.values.cornerLength, 12)};
  height: ${px(config.values.cornerLength, 12)};
  border-right: ${px(config.values.strokeWidth, 2)} solid ${stringValue(config.values.color, "rgba(255, 165, 0, 0.7)")};
  border-bottom: ${px(config.values.strokeWidth, 2)} solid ${stringValue(config.values.color, "rgba(255, 165, 0, 0.7)")};
  pointer-events: none;
  box-sizing: border-box;
}

[data-type="NodeBlockQueryEmbed"] [data-node-id][refcount]::before,
[data-type="NodeBlockQueryEmbed"] [data-node-id][refcount]::after {
  display: none;
}`.trim(),
    controls: [
      colorControl("color", "角标颜色"),
      numberControl("cornerLength", "角标长度", {
        max: 32,
        min: 4,
        step: 1,
        unit: "px",
      }),
      numberControl("strokeWidth", "线条粗细", {
        max: 6,
        min: 1,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      color: "rgba(255, 165, 0, 0.7)",
      cornerLength: 12,
      strokeWidth: 2,
    }),
    hint: "为有引用计数的正文块增加两角短实线提示。",
    label: "被引用块角标",
    group: "引用与链接",
    preview: "被引用",
    risk: "正文安全",
    value: "referencedBlockCorners",
  },
  {
    buildCss: (config) => `
.protyle-attr--refcount {
  height: ${px(config.values.size, 16)};
  width: ${px(config.values.size, 16)};
  padding: 0;
  line-height: ${px(config.values.size, 16)};
  text-align: center;
  background-color: ${stringValue(config.values.backgroundColor, "oklch(50% 0.02 250 / 0.3)")};
  color: ${stringValue(config.values.color, "oklch(75% 0 0)")};
  border-radius: ${px(config.values.radius, 3)};
  transition: background-color 160ms ease, color 160ms ease, transform 160ms ease, box-shadow 160ms ease;
}

.protyle-attr--refcount:hover {
  background-color: ${stringValue(config.values.hoverBackgroundColor, "oklch(60% 0.15 250 / 0.95)")};
  color: ${stringValue(config.values.hoverColor, "white")};
  transform: scale(${numberValue(config.values.hoverScale, 1.15)});
  box-shadow: 0 0 ${px(config.values.glowSize, 10)} ${stringValue(config.values.glowColor, "oklch(70% 0.25 250 / 1)")};
}`.trim(),
    controls: [
      colorControl("backgroundColor", "徽标底色"),
      colorControl("color", "徽标字色"),
      colorControl("hoverBackgroundColor", "悬停底色"),
      colorControl("glowColor", "发光颜色"),
      numberControl("size", "徽标尺寸", {
        max: 28,
        min: 12,
        step: 1,
        unit: "px",
      }),
      numberControl("radius", "圆角", {
        max: 12,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("hoverScale", "悬停放大", {
        max: 1.8,
        min: 1,
        step: 0.05,
      }),
      numberControl("glowSize", "发光强度", {
        max: 24,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      backgroundColor: "oklch(50% 0.02 250 / 0.3)",
      color: "oklch(75% 0 0)",
      glowColor: "oklch(70% 0.25 250 / 1)",
      glowSize: 10,
      hoverBackgroundColor: "oklch(60% 0.15 250 / 0.95)",
      hoverColor: "white",
      hoverScale: 1.15,
      radius: 3,
      size: 16,
    }),
    hint: "调整块右上角引用次数徽标的颜色、尺寸和悬停反馈。",
    label: "引用次数徽标",
    group: "引用与链接",
    preview: "3",
    risk: "正文安全",
    value: "refcountBadge",
  },
  {
    buildCss: (config) => `
.protyle-hint {
  padding: ${px(config.values.paddingY, 2)} ${px(config.values.paddingX, 5)};
  border-radius: ${px(config.values.radius, 6)};
  max-height: ${stringValue(config.values.maxHeight, "50vh")};
  overflow-y: auto;
}
.protyle-hint .b3-list-item {
  margin: ${px(config.values.itemMarginY, 5)} 0;
  min-height: ${px(config.values.itemMinHeight, 45)};
  border-radius: ${px(config.values.itemRadius, 6)};
}
.b3-list--background .b3-list-item:hover:not(.b3-list-item--focus):not(.dragover),
.b3-list--background .b3-list-item--focus:not(.dragover) {
  background-color: ${stringValue(config.values.hoverBgColor, "var(--style-editor-card-bg-soft)")};
}`.trim(),
    controls: [
      colorControl("hoverBgColor", "悬停背景"),
      numberControl("radius", "容器圆角", {
        max: 12,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("itemMinHeight", "选项最小高度", {
        max: 72,
        min: 28,
        step: 4,
        unit: "px",
      }),
      selectControl("maxHeight", "最大高度", [
        {
          label: "40vh",
          value: "40vh",
        },
        {
          label: "50vh",
          value: "50vh",
        },
        {
          label: "60vh",
          value: "60vh",
        },
        {
          label: "70vh",
          value: "70vh",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      hoverBgColor: "var(--style-editor-card-bg-soft)",
      itemMinHeight: 45,
      itemMarginY: 5,
      itemRadius: 6,
      maxHeight: "50vh",
      paddingX: 5,
      paddingY: 2,
      radius: 6,
    }),
    hint: "调整引用搜索菜单的候选项高度、圆角和悬停背景。",
    label: "引用搜索菜单",
    group: "引用与链接",
    preview: "搜索",
    risk: "全屋改造",
    value: "refSearchMenu",
  },
  {
    buildCss: (config) => `
.backlinkMList .b3-list-item,
.backlinkList .b3-list-item {
  position: sticky;
  top: 0;
  z-index: 2;
  background-color: ${stringValue(config.values.backgroundColor, "var(--b3-list-hover, #363636)")};
}`.trim(),
    controls: [
      colorControl("backgroundColor", "固定背景"),
    ],
    defaults: createDefaultConfig({
      backgroundColor: "var(--b3-list-hover, #363636)",
    }),
    hint: "在反链和提及面板中固定文档名称不随滚动消失。",
    label: "反链固定标题",
    group: "引用与链接",
    preview: "反链",
    risk: "全屋改造",
    value: "backlinkSticky",
  },
  {
    buildCss: (config) => {
      const maxWidth = px(Math.min(760, Math.max(320, numberValue(config.values.maxWidth, 480))), 480)
      const fontSize = px(Math.min(16, Math.max(11, numberValue(config.values.fontSize, 13))), 13)
      const showHeader = stringValue(config.values.showHeader, "show") !== "hide"
      const refColor = stringValue(config.values.refColor, "var(--b3-theme-primary)")
      const refBgColor = stringValue(config.values.refBgColor, "transparent")
      const hideBreadcrumb = stringValue(config.values.hideBreadcrumb, "yes") === "yes"
      const expandEllipsis = stringValue(config.values.expandEllipsis, "yes") === "yes"

      const breadcrumbRules = hideBreadcrumb
        ? `
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__bar {
  margin: 0 !important;
  padding: 0 !important;
  border: none !important;
  min-height: 0 !important;
  background: none !important;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__bar > :is(span, svg) {
  display: none !important;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__bar:not(:has(.backlinkTypeFold)) {
  position: relative;
  height: 0 !important;
  overflow: visible !important;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__bar:not(:has(.backlinkTypeFold)):has(+ [data-node-id]:not([data-subtype="t"]))::after {
  content: "";
  position: absolute;
  left: -12px;
  top: 11px;
  width: 4px;
  height: 4px;
  border-radius: 50%;
  background: currentColor;
  color: var(--b3-theme-on-surface);
  opacity: 0.55;
  pointer-events: none;
}`
        : ""

      const ellipsisRules = expandEllipsis
        ? `
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__item:has(> svg > use[*|href="#iconMore"]):has(+ [data-node-id].fn__none) {
  display: none !important;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__item:has(> svg > use[*|href="#iconMore"]):has(+ [data-node-id].fn__none) ~ [data-node-id].fn__none:not([data-backlink-type-folded]) {
  display: block !important;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg > .protyle-breadcrumb__item:has(> svg > use[*|href="#iconMore"]):has(+ [data-node-id].fn__none) ~ [data-node-id].fn__none:is(.list, .li, .sb):not([data-backlink-type-folded]) {
  display: flex !important;
}`
        : ""

      return `
.block__popover.block__popover--backlinks {
  --style-editor-ref-card-width: ${maxWidth};
  --style-editor-ref-card-header: ${showHeader ? "flex" : "none"};
  --style-editor-ref-card-font: ${fontSize};
  box-sizing: border-box;
  width: min(var(--style-editor-ref-card-width), calc(100vw - 32px));
  height: auto;
  min-height: min(82px, 30vh);
  border-radius: 9px;
  box-shadow: 0 4px 18px rgb(0 0 0 / 14%), 0 1px 4px rgb(0 0 0 / 6%);
}
.block__popover--backlinks > .block__content,
.block__popover--backlinks > .block__content > .block__backlinks,
.block__popover--backlinks .block__backlinks > .backlinkList {
  flex: 0 1 auto;
  min-height: 0;
}
.block__popover--backlinks > .block__content {
  border-radius: inherit;
}
.block__popover--backlinks .block__backlinks > .backlinkList {
  overflow: auto;
  overscroll-behavior: contain;
  padding-block: 2px 5px;
}
.block__popover.block__popover--backlinks > .block__icons--menu {
  position: absolute;
  top: 0;
  right: 3px;
  z-index: 10;
  width: 78px;
  height: 30px;
  min-height: 0;
  padding: 0;
  background: transparent;
}
.block__popover--backlinks .block__backlinks > .backlinkList__header {
  display: var(--style-editor-ref-card-header);
  box-sizing: border-box;
  min-height: 30px;
  padding: 2px 86px 2px 10px;
  background: var(--b3-theme-surface);
  font-size: 12px;
  align-items: center;
}
.block__popover--backlinks .backlinkList__item > .b3-list-item {
  --b3-ui-list-height: 25px;
  margin: 1px 5px;
  font-size: var(--style-editor-ref-card-font);
  font-weight: 600;
}
.block__popover--backlinks .backlinkList__item > .protyle {
  min-height: 0;
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg {
  padding: 3px 14px 5px 29px !important;
  font-size: var(--style-editor-ref-card-font) !important;
  line-height: 1.6;
  color: var(--b3-theme-on-background);
}
.block__popover--backlinks .backlinkList__item .protyle-wysiwyg span[data-type~="block-ref"] {
  color: ${refColor} !important;
  background-color: ${refBgColor} !important;
  border: none !important;
  border-radius: 3px !important;
  font-weight: 500 !important;
}${showHeader ? "" : `
.block__popover--backlinks .backlinkList__item > .b3-list-item {
  padding-right: 86px;
}`}${breadcrumbRules}${ellipsisRules}`.trim()
    },
    controls: [
      numberControl("maxWidth", "浮窗宽度", {
        max: 760,
        min: 320,
        slider: true,
        step: 10,
        unit: "px",
      }),
      numberControl("fontSize", "正文字号", {
        max: 16,
        min: 11,
        step: 1,
        unit: "px",
      }),
      selectControl("showHeader", "显示标题栏", [
        {
          label: "显示",
          value: "show",
        },
        {
          label: "隐藏",
          value: "hide",
        },
      ]),
      colorControl("refColor", "引用文本颜色"),
      colorControl("refBgColor", "引用文本底色"),
      selectControl("hideBreadcrumb", "隐藏面包屑路径", [
        {
          label: "是",
          value: "yes",
        },
        {
          label: "否",
          value: "no",
        },
      ]),
      selectControl("expandEllipsis", "展开省略后续块", [
        {
          label: "是",
          value: "yes",
        },
        {
          label: "否",
          value: "no",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      expandEllipsis: "yes",
      fontSize: 13,
      hideBreadcrumb: "yes",
      maxWidth: 480,
      refBgColor: "transparent",
      refColor: "var(--b3-theme-primary)",
      showHeader: "show",
    }),
    hint: "优化点击引用计数打开的反链浮窗，收起冗余路径并按来源分组高亮引用位置，保留用户手动折叠态。",
    label: "反链浮窗简洁排版",
    group: "引用与链接",
    preview: "浮窗",
    risk: "全屋改造",
    value: "backlinkPopoverCompact",
  },
  {
    buildCss: (config) => `
.protyle-title__input {
  font-size: ${px(config.values.fontSize, 40)};
}
.protyle-title__input:empty:after {
  color: ${stringValue(config.values.placeholderColor, "oklch(32.89% 0.0107 91.66 / 0.5)")};
}`.trim(),
    controls: [
      numberControl("fontSize", "标题字号", {
        max: 64,
        min: 20,
        step: 2,
        unit: "px",
      }),
      colorControl("placeholderColor", "占位提示色"),
    ],
    defaults: createDefaultConfig({
      fontSize: 40,
      placeholderColor: "oklch(32.89% 0.0107 91.66 / 0.5)",
    }),
    hint: "调整文档标题字号和空标题占位提示颜色。",
    label: "文档标题",
    group: "文档外观",
    preview: "标题",
    risk: "全屋改造",
    value: "documentTitle",
  },
  {
    buildCss: (config) => `
.protyle-background .protyle-background__img img {
  margin: 0 ${px(config.values.marginX, 5)};
  border-radius: ${px(config.values.radius, 6)};
  width: calc(100% - ${px(numberValue(config.values.marginX, 5) * 2, 10)});
}`.trim(),
    controls: [
      numberControl("radius", "图片圆角", {
        max: 24,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("marginX", "左右边距", {
        max: 24,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      marginX: 5,
      radius: 6,
    }),
    hint: "调整头图圆角和左右边距。",
    label: "头图样式",
    group: "文档外观",
    preview: "头图",
    risk: "全屋改造",
    value: "headImage",
  },
  {
    buildCss: (config) => `
.b3-chips__doctag .b3-chip {
  border-radius: ${px(config.values.radius, 6)};
  padding: 0 0 1px ${px(config.values.paddingX, 8)};
  font-size: ${numberValue(config.values.fontSize, 90)}%;
  font-weight: ${numberValue(config.values.fontWeight, 600)};
}
.b3-chips__doctag .b3-chip::before {
  content: "#";
}
.b3-chips__doctag .b3-chip.b3-chip--secondary {
  background-color: ${stringValue(config.values.secondaryBg, "var(--style-editor-tag-bg)")};
  color: ${stringValue(config.values.secondaryColor, "var(--style-editor-tag-color)")};
}`.trim(),
    controls: [
      colorControl("secondaryBg", "标签底色"),
      colorControl("secondaryColor", "标签字色"),
      numberControl("radius", "标签圆角", {
        max: 16,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      fontSize: 90,
      fontWeight: 600,
      paddingX: 8,
      radius: 6,
      secondaryBg: "var(--style-editor-tag-bg)",
      secondaryColor: "var(--style-editor-tag-color)",
    }),
    hint: "调整头图下方文档标签的圆角、颜色和字号。",
    label: "文档标签",
    group: "文档外观",
    preview: "标签",
    risk: "全屋改造",
    value: "docTag",
  },
  {
    buildCss: (config) => `
.sy__file .b3-list--background:nth-child(5n-4) {
  background-color: ${stringValue(config.values.color1, "var(--style-editor-tree-block-1)")} !important;
  box-shadow: 0 0 0 1px ${stringValue(config.values.color1, "var(--style-editor-tree-block-1)")} inset;
  border-radius: ${px(config.values.radius, 6)};
}
.sy__file .b3-list--background:nth-child(5n-3) {
  background-color: ${stringValue(config.values.color2, "var(--style-editor-tree-block-2)")} !important;
  box-shadow: 0 0 0 1px ${stringValue(config.values.color2, "var(--style-editor-tree-block-2)")} inset;
  border-radius: ${px(config.values.radius, 6)};
}
.sy__file .b3-list--background:nth-child(5n-2) {
  background-color: ${stringValue(config.values.color3, "var(--style-editor-tree-block-3)")} !important;
  box-shadow: 0 0 0 1px ${stringValue(config.values.color3, "var(--style-editor-tree-block-3)")} inset;
  border-radius: ${px(config.values.radius, 6)};
}
.sy__file .b3-list--background:nth-child(5n-1) {
  background-color: ${stringValue(config.values.color4, "var(--style-editor-tree-block-4)")} !important;
  box-shadow: 0 0 0 1px ${stringValue(config.values.color4, "var(--style-editor-tree-block-4)")} inset;
  border-radius: ${px(config.values.radius, 6)};
}
.sy__file .b3-list--background:nth-child(5n) {
  background-color: ${stringValue(config.values.color5, "var(--style-editor-tree-block-5)")} !important;
  box-shadow: 0 0 0 1px ${stringValue(config.values.color5, "var(--style-editor-tree-block-5)")} inset;
  border-radius: ${px(config.values.radius, 6)};
}
.sy__file .b3-list--background:nth-child(5n-4),
.sy__file .b3-list--background:nth-child(5n-3),
.sy__file .b3-list--background:nth-child(5n-2),
.sy__file .b3-list--background:nth-child(5n-1),
.sy__file .b3-list--background:nth-child(5n) {
  margin: ${px(config.values.gapY, 4)} 0;
}`.trim(),
    controls: [
      colorControl("color1", "分组色 1"),
      colorControl("color2", "分组色 2"),
      colorControl("color3", "分组色 3"),
      numberControl("radius", "圆角", {
        max: 12,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      color1: "var(--style-editor-tree-block-1)",
      color2: "var(--style-editor-tree-block-2)",
      color3: "var(--style-editor-tree-block-3)",
      color4: "var(--style-editor-tree-block-4)",
      color5: "var(--style-editor-tree-block-5)",
      gapY: 4,
      radius: 6,
    }),
    hint: "为文档树条目按五色循环设置彩色分块背景。",
    label: "文档树彩色分块",
    group: "导航与面板",
    preview: "树",
    risk: "全屋改造",
    value: "docTreeColorBlocks",
  },
  {
    buildCss: (config) => {
      const desktopIndent = px(config.values.desktopIndent, 24)
      const mobileIndent = px(config.values.mobileIndent, 30)
      const hoverFlatten = stringValue(config.values.hoverFlatten, "off") === "on"
      const guideLine = stringValue(config.values.guideLine, "off") === "on"
      const guideLineColor = stringValue(config.values.guideLineColor, "color-mix(in srgb, currentColor 12%, transparent)")
      const legacyDepthRules = Array.from({ length: 10 }, (_, index) => {
        const depth = index + 1
        const nestedUl = " > ul".repeat(depth)
        return `ul[data-url]${nestedUl} > li[data-type="navigation-file"]:not(.file-tree__row) {\n  --file-tree-depth: ${depth};\n}`
      }).join("\n")

      const hoverFlattenRule = hoverFlatten
        ? `

@media (hover: hover) {
  body .sy__file .file-tree__row:hover:not(.dragover):not(.dragover__top):not(.dragover__bottom),
  body .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row):hover:not(.dragover):not(.dragover__top):not(.dragover__bottom) {
    --file-tree-indent: 0px;
  }
}`
        : ""

      const guideLineRule = guideLine
        ? `

/* 层级竖向引导线（仅适用于思源 v3.8.10+ 新版 .file-tree__row 文档树结构） */
.file-tree__items li.file-tree__row[data-type="navigation-file"]::after {
  content: "";
  position: absolute;
  left: 23.5px;
  width: calc(var(--file-tree-depth, 0) * var(--file-tree-indent, ${desktopIndent}));
  top: 0;
  bottom: 0;
  pointer-events: none;
  background: repeating-linear-gradient(90deg, ${guideLineColor} 0 1px, transparent 1px var(--file-tree-indent, ${desktopIndent}));
}`
        : ""

      return `
html[data-frontend="desktop"] .file-tree__row,
html[data-frontend="desktop-window"] .file-tree__row,
html[data-frontend="browser-desktop"] .file-tree__row {
  --file-tree-indent: ${desktopIndent};
}

html[data-frontend="mobile"] .b3-list--mobile .file-tree__row,
html[data-frontend="browser-mobile"] .b3-list--mobile .file-tree__row {
  --file-tree-indent: ${mobileIndent};
}

/* 兼容思源 v3.8.9 及更早版本（行内 padding-left + 嵌套 ul） */
${legacyDepthRules}

html[data-frontend="desktop"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row),
html[data-frontend="desktop-window"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row),
html[data-frontend="browser-desktop"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) {
  --file-tree-indent: ${desktopIndent};
  --file-toggle-width: calc(var(--file-tree-depth, 1) * var(--file-tree-indent) + 18px) !important;
  --file-action-offset: calc(var(--file-tree-depth, 1) * var(--file-tree-indent) + 20px) !important;
}

html[data-frontend="desktop"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) > .b3-list-item__toggle,
html[data-frontend="desktop-window"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) > .b3-list-item__toggle,
html[data-frontend="browser-desktop"] .sy__file ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) > .b3-list-item__toggle {
  padding-left: calc(var(--file-tree-depth, 1) * var(--file-tree-indent)) !important;
}

html[data-frontend="mobile"] .b3-list--mobile [data-type="sidebar-file"] ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row),
html[data-frontend="browser-mobile"] .b3-list--mobile [data-type="sidebar-file"] ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) {
  --file-tree-indent: ${mobileIndent};
  --file-toggle-width: calc(var(--file-tree-depth, 1) * var(--file-tree-indent) + 20px) !important;
}

html[data-frontend="mobile"] .b3-list--mobile [data-type="sidebar-file"] ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) > .b3-list-item__toggle,
html[data-frontend="browser-mobile"] .b3-list--mobile [data-type="sidebar-file"] ul[data-url] li[data-type="navigation-file"]:not(.file-tree__row) > .b3-list-item__toggle {
  padding-left: calc(var(--file-tree-depth, 1) * var(--file-tree-indent)) !important;
}${hoverFlattenRule}${guideLineRule}`.trim()
    },
    controls: [
      numberControl("desktopIndent", "桌面端缩进", {
        max: 48,
        min: 8,
        slider: true,
        step: 1,
        unit: "px",
      }),
      numberControl("mobileIndent", "移动端缩进", {
        max: 64,
        min: 8,
        slider: true,
        step: 1,
        unit: "px",
      }),
      selectControl("hoverFlatten", "悬停抹平缩进", [
        {
          label: "关闭",
          value: "off",
        },
        {
          label: "开启",
          value: "on",
        },
      ]),
      selectControl("guideLine", "层级引导线", [
        {
          label: "关闭",
          value: "off",
        },
        {
          label: "开启",
          value: "on",
        },
      ]),
      colorControl("guideLineColor", "引导线颜色"),
    ],
    defaults: createDefaultConfig({
      desktopIndent: 24,
      guideLine: "off",
      guideLineColor: "color-mix(in srgb, currentColor 12%, transparent)",
      hoverFlatten: "off",
      mobileIndent: 30,
    }),
    hint: "自定义桌面端与移动端文档树每级缩进距离（兼容 v3.8.10+ 变量与旧版嵌套结构，最高 10 层），可选悬停抹平缩进与层级引导线（引导线仅新版文档树生效）。",
    label: "文档树缩进",
    group: "导航与面板",
    preview: "缩进",
    risk: "全屋改造",
    value: "docTreeIndent",
  },
  {
    buildCss: (config) => {
      const color = stringValue(config.values.color, "var(--b3-theme-primary)")
      const width = px(Math.min(10, Math.max(1, Math.round(numberValue(config.values.width, 3)))), 3)
      return `.sy__file .b3-list--background .b3-list-item--focus,
#sidebar .b3-list--mobile [data-type="sidebar-file"] .b3-list-item--focus {
  box-shadow: inset ${width} 0 0 0 ${color};
}`
    },
    controls: [
      colorControl("color", "强调色"),
      numberControl("width", "线条宽度", {
        max: 10,
        min: 1,
        slider: true,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      color: "var(--b3-theme-primary)",
      width: 3,
    }),
    hint: "在文档树中为当前打开的笔记左缘添加强调色竖条，不占用布局避免文字抖动。",
    label: "文档树打开笔记强调色",
    group: "导航与面板",
    preview: "▌",
    risk: "全屋改造",
    value: "docTreeOpenedAccent",
  },
  {
    buildCss: (config) => `
.sy__outline ul.b3-list.b3-list--background [data-subtype*="h"] > span:first-child::after {
  visibility: visible !important;
  position: relative;
  left: 8px;
  border-radius: 4px;
  opacity: 1;
  font-size: ${px(config.values.fontSize, 10)};
  pointer-events: none;
}
.sy__outline ul.b3-list.b3-list--background [data-subtype="h1"] > span:first-child::after { content: "❶"; color: ${stringValue(config.values.h1Color, "var(--style-editor-outline-h1)")}; }
.sy__outline ul.b3-list.b3-list--background [data-subtype="h2"] > span:first-child::after { content: "❷"; color: ${stringValue(config.values.h2Color, "var(--style-editor-outline-h2)")}; }
.sy__outline ul.b3-list.b3-list--background [data-subtype="h3"] > span:first-child::after { content: "❸"; color: ${stringValue(config.values.h3Color, "var(--style-editor-outline-h3)")}; }
.sy__outline ul.b3-list.b3-list--background [data-subtype="h4"] > span:first-child::after { content: "❹"; color: ${stringValue(config.values.h4Color, "var(--style-editor-outline-h4)")}; }
.sy__outline ul.b3-list.b3-list--background [data-subtype="h5"] > span:first-child::after { content: "❺"; color: ${stringValue(config.values.h5Color, "var(--style-editor-outline-h5)")}; }
.sy__outline ul.b3-list.b3-list--background [data-subtype="h6"] > span:first-child::after { content: "❻"; color: ${stringValue(config.values.h6Color, "var(--style-editor-outline-h6)")}; }`.trim(),
    controls: [
      colorControl("h1Color", "H1 颜色"),
      colorControl("h2Color", "H2 颜色"),
      colorControl("h3Color", "H3 颜色"),
      numberControl("fontSize", "字号", {
        max: 16,
        min: 8,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      fontSize: 10,
      h1Color: "var(--style-editor-outline-h1)",
      h2Color: "var(--style-editor-outline-h2)",
      h3Color: "var(--style-editor-outline-h3)",
      h4Color: "var(--style-editor-outline-h4)",
      h5Color: "var(--style-editor-outline-h5)",
      h6Color: "var(--style-editor-outline-h6)",
    }),
    hint: "在大纲标题前显示彩色数字标志。",
    label: "大纲数字标志",
    group: "导航与面板",
    preview: "❶",
    risk: "全屋改造",
    value: "outlineNumber",
  },
  {
    buildCss: (config) => {
      const activeColor = stringValue(config.values.activeColor, "var(--b3-theme-primary)")
      const activeBgColor = stringValue(
        config.values.activeBgColor,
        "color-mix(in srgb, var(--b3-theme-primary) 12%, transparent)",
      )
      const guideLineColor = stringValue(config.values.guideLineColor, "var(--b3-border-color)")
      const fontSize = px(Math.min(18, Math.max(12, numberValue(config.values.fontSize, 14))), 14)
      const indentStep = px(Math.min(24, Math.max(8, numberValue(config.values.indentStep, 14))), 14)
      const lineHeight = px(Math.min(40, Math.max(22, numberValue(config.values.lineHeight, 30))), 30)
      const hideCounters = stringValue(config.values.hideCounters, "yes") === "yes"

      const hideCounterRules = hideCounters
        ? `
.sy__outline > .b3-list-item > .counter,
.sy__outline [data-treetype="outline"] > .counter,
.sy__outline [data-treetype="outline"] > .b3-list-item__graphic,
.sy__outline [data-treetype="outline"] > .b3-list-item__toggle::after {
  display: none !important;
  content: none !important;
}`
        : ""

      return `
.sy__outline {
  --style-editor-outline-size: ${fontSize};
  --style-editor-outline-step: ${indentStep};
  --style-editor-outline-line: ${lineHeight};
  --style-editor-outline-active: ${activeColor};
  --style-editor-outline-active-bg: ${activeBgColor};
  --style-editor-outline-rule: ${guideLineColor};
  --style-editor-outline-text: color-mix(in srgb, var(--b3-theme-on-background) 88%, transparent);
  --style-editor-outline-child: color-mix(in srgb, var(--b3-theme-on-background) 72%, transparent);
  --style-editor-outline-deep: color-mix(in srgb, var(--b3-theme-on-background) 58%, transparent);
  --style-editor-outline-hover: color-mix(in srgb, var(--b3-theme-on-background) 6%, transparent);
}
.sy__outline > .b3-list-item {
  margin: 0 10px 3px 14px;
  min-height: 26px;
}
.sy__outline > .b3-list-item > .b3-list-item__text {
  font-size: 13px;
  font-weight: 500;
  color: var(--style-editor-outline-deep) !important;
}${hideCounterRules}
.sy__outline ul.b3-list--background {
  margin-inline: 10px 8px;
  padding: 0 !important;
  box-shadow: inset 2px 0 var(--style-editor-outline-rule);
  --style-editor-outline-depth: 0;
}
.sy__outline ul.b3-list--background ul { --style-editor-outline-depth: 1; padding-inline-start: 0 !important; }
.sy__outline ul.b3-list--background ul ul { --style-editor-outline-depth: 2; }
.sy__outline ul.b3-list--background ul ul ul { --style-editor-outline-depth: 3; }
.sy__outline ul.b3-list--background ul ul ul ul { --style-editor-outline-depth: 4; }
.sy__outline ul.b3-list--background ul ul ul ul ul { --style-editor-outline-depth: 5; }
.sy__outline li.b3-list-item[data-treetype="outline"] {
  --style-editor-outline-ink: var(--style-editor-outline-child);
  --style-editor-outline-weight: 400;
  box-sizing: border-box;
  margin: 0 0 4px !important;
  padding: 0 5px 0 calc(4px + var(--style-editor-outline-depth, 0) * var(--style-editor-outline-step)) !important;
  min-height: var(--style-editor-outline-line);
  line-height: var(--style-editor-outline-line);
  border-radius: 0 !important;
  background: transparent !important;
  color: var(--style-editor-outline-ink) !important;
  transition: background-color 0.12s ease;
}
.sy__outline li[data-treetype="outline"][data-subtype="h1"] {
  --style-editor-outline-ink: var(--style-editor-outline-text);
  --style-editor-outline-weight: 600;
}
.sy__outline li.b3-list-item[data-treetype="outline"]:is([data-subtype="h3"], [data-subtype="h4"], [data-subtype="h5"], [data-subtype="h6"]) {
  --style-editor-outline-ink: var(--style-editor-outline-deep);
}
.sy__outline li.b3-list-item[data-treetype="outline"] > .b3-list-item__text {
  min-width: 0;
  font-size: var(--style-editor-outline-size) !important;
  line-height: 22px !important;
  font-weight: var(--style-editor-outline-weight) !important;
  color: var(--style-editor-outline-ink) !important;
  white-space: nowrap;
  display: block;
  text-overflow: ellipsis;
  overflow: hidden;
}
.sy__outline li[data-treetype="outline"] > .b3-list-item__text span:not([data-type~="tag"]) {
  color: inherit !important;
  font-size: inherit !important;
}
.sy__outline li[data-treetype="outline"] > .b3-list-item__text span[style*="margin-left"],
.sy__outline li[data-treetype="outline"] > .b3-list-item__text span[style*="padding-left"] {
  margin-left: 0 !important;
  padding-left: 0 !important;
}
.sy__outline li[data-treetype="outline"] > .b3-list-item__toggle {
  padding: 0 !important;
  margin: 0 1px 0 0 !important;
  width: 16px;
  height: 24px;
  flex: 0 0 16px;
  justify-content: center;
  color: var(--style-editor-outline-ink);
  background: none !important;
}
.sy__outline li.b3-list-item[data-treetype="outline"]:hover {
  background: var(--style-editor-outline-hover) !important;
}
.sy__outline li.b3-list-item[data-treetype="outline"].b3-list-item--focus {
  --style-editor-outline-ink: var(--style-editor-outline-active);
  background: var(--style-editor-outline-active-bg) !important;
  box-shadow: inset 3px 0 var(--style-editor-outline-active) !important;
}`.trim()
    },
    controls: [
      colorControl("activeColor", "当前章节强调色"),
      colorControl("activeBgColor", "当前章节底色"),
      colorControl("guideLineColor", "层级引导线色"),
      numberControl("fontSize", "标题字号", {
        max: 18,
        min: 12,
        step: 1,
        unit: "px",
      }),
      numberControl("indentStep", "层级缩进", {
        max: 24,
        min: 8,
        slider: true,
        step: 1,
        unit: "px",
      }),
      numberControl("lineHeight", "单行高度", {
        max: 40,
        min: 22,
        step: 1,
        unit: "px",
      }),
      selectControl("hideCounters", "隐藏计数与图标", [
        {
          label: "是",
          value: "yes",
        },
        {
          label: "否",
          value: "no",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      activeBgColor: "color-mix(in srgb, var(--b3-theme-primary) 12%, transparent)",
      activeColor: "var(--b3-theme-primary)",
      fontSize: 14,
      guideLineColor: "var(--b3-border-color)",
      hideCounters: "yes",
      indentStep: 14,
      lineHeight: 30,
    }),
    hint: "隐藏大纲计数与默认图标，按真实嵌套深度显示引导线并高亮当前章节（与「大纲数字标志」同时启用时建议择一）。",
    label: "简洁风格大纲",
    group: "导航与面板",
    preview: "纲",
    risk: "全屋改造",
    value: "outlineCleanStyle",
  },
  {
    buildCss: (config) => `
.protyle-gutters {
  transition: top ${numberValue(config.values.transitionMs, 150)}ms ease-out;
}
.protyle-gutters button svg {
  color: ${stringValue(config.values.iconColor, "var(--style-editor-list-marker)")};
  border-radius: ${px(config.values.iconRadius, 4)};
}
.protyle-gutters button:hover svg {
  background-color: ${stringValue(config.values.hoverBg, "var(--style-editor-toolbar-hover-bg)")};
}`.trim(),
    controls: [
      colorControl("iconColor", "图标颜色"),
      colorControl("hoverBg", "悬停背景"),
      numberControl("transitionMs", "过渡时间", {
        max: 400,
        min: 0,
        step: 50,
        unit: "ms",
      }),
    ],
    defaults: createDefaultConfig({
      hoverBg: "var(--style-editor-toolbar-hover-bg)",
      iconColor: "var(--style-editor-list-marker)",
      iconRadius: 4,
      transitionMs: 150,
    }),
    hint: "调整块标图标颜色、悬停背景和移动过渡速度。",
    label: "块标动画",
    group: "操作界面",
    preview: "⋮⋮",
    risk: "全屋改造",
    value: "blockGutterAnim",
  },
  {
    buildCss: (config) => {
      if (stringValue(config.values.hideSelectionToolbar, "show") === "hide") {
        return `.protyle-toolbar {
  display: none !important;
}`
      }
      return `
.protyle-toolbar {
  padding: ${px(config.values.padding, 2)};
}
.protyle-toolbar .protyle-toolbar__item {
  height: ${px(config.values.buttonSize, 28)};
  width: ${px(config.values.buttonSize, 28)};
  border-radius: ${px(config.values.buttonRadius, 4)};
}
.protyle-toolbar .protyle-toolbar__item:hover {
  background-color: ${stringValue(config.values.hoverBg, "var(--style-editor-toolbar-hover-bg)")};
}
.protyle-toolbar .protyle-toolbar__item--current {
  color: ${stringValue(config.values.currentColor, "var(--style-editor-toolbar-current)")};
}`.trim()
    },
    controls: [
      selectControl("hideSelectionToolbar", "选中文字工具条", [
        {
          label: "显示",
          value: "show",
        },
        {
          label: "隐藏",
          value: "hide",
        },
      ]),
      colorControl("hoverBg", "悬停背景"),
      colorControl("currentColor", "选中项颜色"),
      numberControl("buttonSize", "按钮尺寸", {
        max: 40,
        min: 20,
        step: 2,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      buttonRadius: 4,
      buttonSize: 28,
      currentColor: "var(--style-editor-toolbar-current)",
      hideSelectionToolbar: "show",
      hoverBg: "var(--style-editor-toolbar-hover-bg)",
      padding: 2,
    }),
    hint: "调整文字工具条的显隐、按钮尺寸、悬停背景和选中项颜色。",
    label: "工具条样式",
    group: "操作界面",
    preview: "工具",
    risk: "全屋改造",
    value: "toolbarStyle",
  },
  {
    buildCss: (config) => `
.hint--menu {
  border-radius: ${px(config.values.radius, 6)};
  padding: ${px(config.values.padding, 5)};
}
.hint--menu > div {
  min-width: ${stringValue(config.values.minWidth, "50vw")};
  column-width: ${px(config.values.columnWidth, 180)};
}
.hint--menu .b3-list-item__text {
  color: ${stringValue(config.values.textColor, "rgb(240, 240, 240)")};
}`.trim(),
    controls: [
      numberControl("radius", "菜单圆角", {
        max: 16,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("columnWidth", "列宽度", {
        max: 280,
        min: 120,
        step: 20,
        unit: "px",
      }),
      colorControl("textColor", "文字颜色"),
    ],
    defaults: createDefaultConfig({
      columnWidth: 180,
      minWidth: "50vw",
      padding: 5,
      radius: 6,
      textColor: "rgb(240, 240, 240)",
    }),
    hint: "调整斜杠菜单的列宽、圆角和文字颜色。",
    label: "斜杠菜单",
    group: "操作界面",
    preview: "/",
    risk: "全屋改造",
    value: "slashMenu",
  },
  {
    buildCss: (config) => `
.emojis {
  width: ${px(config.values.panelWidth, 366)} !important;
}
.emojis__item {
  height: ${px(config.values.itemSize, 32)};
  width: ${px(config.values.itemSize, 32)};
  font-size: ${px(config.values.emojiFontSize, 22)};
}`.trim(),
    controls: [
      numberControl("panelWidth", "面板宽度", {
        max: 480,
        min: 280,
        step: 10,
        unit: "px",
      }),
      numberControl("itemSize", "表情尺寸", {
        max: 48,
        min: 24,
        step: 2,
        unit: "px",
      }),
      numberControl("emojiFontSize", "字号", {
        max: 36,
        min: 14,
        step: 2,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      emojiFontSize: 22,
      itemSize: 32,
      panelWidth: 366,
    }),
    hint: "调整表情面板宽度和表情项尺寸。",
    label: "表情面板",
    group: "操作界面",
    preview: "😊",
    risk: "全屋改造",
    value: "emojiPanel",
  },
  {
    buildCss: (config) => `
.fn__flex-column #searchList > .b3-list-item[data-type='search-item'] {
  padding-bottom: ${px(config.values.itemPaddingBottom, 20)};
  margin: ${px(config.values.itemMargin, 6)};
}
.fn__flex-column #searchList .b3-list-item[data-type='search-item'] > .b3-list-item__text {
  line-height: ${numberValue(config.values.lineHeight, 1.3)};
}
.fn__flex-column #searchList > .b3-list-item:not([data-type='search-item']):not([data-type="search-new"]) {
  border-radius: ${px(config.values.groupRadius, 4)} ${px(config.values.groupRadius, 4)} 0 0;
  margin: ${px(config.values.itemMargin, 6)} ${px(config.values.itemMargin, 6)} 0 ${px(config.values.itemMargin, 6)};
}`.trim(),
    controls: [
      numberControl("itemMargin", "条目间距", {
        max: 16,
        min: 0,
        step: 2,
        unit: "px",
      }),
      numberControl("lineHeight", "行高", {
        max: 2,
        min: 1,
        step: 0.1,
      }),
      numberControl("groupRadius", "分组圆角", {
        max: 12,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      groupRadius: 4,
      itemMargin: 6,
      itemPaddingBottom: 20,
      lineHeight: 1.3,
    }),
    hint: "调整多行搜索结果的间距、行高和分组圆角。",
    label: "搜索面板",
    group: "导航与面板",
    preview: "搜索",
    risk: "全屋改造",
    value: "searchPanel",
  },
  {
    value: "editorWidth",
    label: "编辑器宽度",
    hint: "自定义编辑区最大宽度和内容内边距",
    group: "文档外观",
    preview: "↔️",
    risk: "全屋改造",
    controls: [
      numberControl("maxWidth", "最大宽度", {
        max: 2000,
        min: 600,
        slider: true,
        step: 10,
        unit: "px",
      }),
      selectControl("fullWidth", "全宽模式", [
        {
          label: "否",
          value: "no",
        },
        {
          label: "是",
          value: "yes",
        },
      ]),
      numberControl("contentPadding", "内容边距", {
        max: 60,
        min: 0,
        slider: true,
        step: 2,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      maxWidth: 900,
      fullWidth: "no",
      contentPadding: 16,
    }),
    buildCss: (config) => {
      const maxWidth = px(config.values.maxWidth, 900)
      const fullWidth = stringValue(config.values.fullWidth, "no")
      const contentPadding = px(config.values.contentPadding, 16)

      const widthRule = fullWidth === "yes"
        ? ".protyle-content { max-width: 100% !important; }"
        : `.protyle-content { max-width: ${maxWidth} !important; }`

      return `${widthRule}

.protyle-content {
  padding-left: ${contentPadding} !important;
  padding-right: ${contentPadding} !important;
}`
    },
  },
  {
    value: "topBarStyle",
    label: "顶栏样式",
    hint: "自定义顶栏背景、高度和边框（透明/毛玻璃/自定义色）",
    group: "操作界面",
    preview: "🔧",
    risk: "全屋改造",
    controls: [
      selectControl("mode", "风格", [
        {
          label: "默认",
          value: "default",
        },
        {
          label: "透明",
          value: "transparent",
        },
        {
          label: "毛玻璃",
          value: "glass",
        },
        {
          label: "沉浸亚克力",
          value: "acrylic",
        },
      ]),
      numberControl("blurRadius", "模糊半径", {
        max: 20,
        min: 0,
        slider: true,
        step: 1,
        unit: "px",
      }),
      colorControl("backgroundColor", "背景色"),
      numberControl("height", "高度", {
        max: 48,
        min: 32,
        slider: true,
        step: 1,
        unit: "px",
      }),
      selectControl("borderBottom", "底边线", [
        {
          label: "显示",
          value: "show",
        },
        {
          label: "隐藏",
          value: "hide",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      mode: "default",
      blurRadius: 12,
      backgroundColor: "#ffffff",
      height: 36,
      borderBottom: "show",
    }),
    buildCss: (config) => {
      const mode = stringValue(config.values.mode, "default")
      const blurRadius = px(config.values.blurRadius, 12)
      const backgroundColor = stringValue(config.values.backgroundColor, "#ffffff")
      const height = px(config.values.height, 36)
      const borderBottom = stringValue(config.values.borderBottom, "show")

      const rules: string[] = [`#toolbar { height: ${height} !important; }`]

      if (mode === "transparent") {
        rules.push("#toolbar { background: transparent !important; }")
      } else if (mode === "glass") {
        rules.push(`#toolbar { background: ${colorWithAlpha(backgroundColor, "cc")} !important; backdrop-filter: blur(${blurRadius}) !important; -webkit-backdrop-filter: blur(${blurRadius}) !important; }`)
      } else if (mode === "acrylic") {
        rules.push(`#toolbar { background: ${colorWithAlpha(backgroundColor, "a0")} !important; backdrop-filter: blur(24px) saturate(200%) !important; -webkit-backdrop-filter: blur(24px) saturate(200%) !important; }`)
      } else {
        rules.push(`#toolbar { background: ${backgroundColor} !important; }`)
      }

      if (borderBottom === "hide") {
        rules.push("#toolbar { border-bottom: none !important; box-shadow: none !important; }")
      }

      return rules.join("\n")
    },
  },
  {
    value: "scrollbarStyle",
    label: "滚动条样式",
    hint: "自定义滚动条宽度、颜色和显示模式",
    group: "系统元素",
    preview: "📏",
    risk: "全屋改造",
    controls: [
      numberControl("width", "宽度", {
        max: 16,
        min: 4,
        slider: true,
        step: 1,
        unit: "px",
      }),
      colorControl("trackColor", "轨道颜色"),
      colorControl("thumbColor", "滑块颜色"),
      numberControl("thumbRadius", "滑块圆角", {
        max: 8,
        min: 0,
        step: 1,
        unit: "px",
      }),
      selectControl("hideMode", "显示模式", [
        {
          label: "始终显示",
          value: "always",
        },
        {
          label: "悬停显示",
          value: "hover",
        },
        {
          label: "完全隐藏",
          value: "hidden",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      width: 6,
      trackColor: "transparent",
      thumbColor: "var(--style-editor-scrollbar-thumb)",
      thumbRadius: 4,
      hideMode: "always",
    }),
    buildCss: (config) => {
      const width = px(config.values.width, 6)
      const trackColor = stringValue(config.values.trackColor, "transparent")
      const thumbColor = stringValue(config.values.thumbColor, "var(--style-editor-scrollbar-thumb)")
      const thumbRadius = px(config.values.thumbRadius, 4)
      const hideMode = stringValue(config.values.hideMode, "always")

      if (hideMode === "hidden") {
        return "::-webkit-scrollbar { display: none !important; }\n* { scrollbar-width: none !important; }"
      }

      const hover = hideMode === "hover"
        ? `::-webkit-scrollbar { width: ${width} !important; opacity: 0; transition: opacity 200ms ease; }\n::-webkit-scrollbar:hover { opacity: 1; }`
        : `::-webkit-scrollbar { width: ${width} !important; }`

      return `${hover}

::-webkit-scrollbar-track {
  background: ${trackColor} !important;
}

::-webkit-scrollbar-thumb {
  background: ${thumbColor} !important;
  border-radius: ${thumbRadius} !important;
}`
    },
  },
  {
    value: "boldTextStyle",
    label: "加粗文本样式",
    hint: "自定义加粗文本的颜色、背景色和字重",
    group: "行内元素",
    preview: "B",
    risk: "正文安全",
    controls: [
      colorControl("color", "文字颜色"),
      colorControl("backgroundColor", "背景色"),
      numberControl("borderRadius", "背景圆角", {
        max: 8,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("fontWeight", "字重", {
        max: 900,
        min: 600,
        step: 100,
      }),
    ],
    defaults: createDefaultConfig({
      color: "var(--style-editor-mark-color)",
      backgroundColor: "var(--style-editor-mark-bg)",
      borderRadius: 3,
      fontWeight: 700,
    }),
    buildCss: (config) => {
      const color = stringValue(config.values.color, "var(--style-editor-mark-color)")
      const bg = stringValue(config.values.backgroundColor, "var(--style-editor-mark-bg)")
      const radius = px(config.values.borderRadius, 3)
      const weight = numberValue(config.values.fontWeight, 700)

      return `strong, b, span[data-type~="strong"] {
  color: ${color} !important;
  background-color: ${bg} !important;
  border-radius: ${radius} !important;
  font-weight: ${weight} !important;
  padding: 0 2px !important;
}`
    },
  },
  {
    value: "tabBarStyle",
    label: "页签栏样式",
    hint: "自定义页签高度、字号和活动指示器",
    group: "操作界面",
    preview: "📑",
    risk: "全屋改造",
    controls: [
      numberControl("height", "页签高度", {
        max: 44,
        min: 28,
        slider: true,
        step: 1,
        unit: "px",
      }),
      numberControl("fontSize", "字号", {
        max: 16,
        min: 11,
        step: 1,
        unit: "px",
      }),
      selectControl("activeIndicator", "活动指示器", [
        {
          label: "底线",
          value: "border",
        },
        {
          label: "背景",
          value: "background",
        },
        {
          label: "无",
          value: "none",
        },
      ]),
      colorControl("indicatorColor", "指示器颜色"),
      colorControl("backgroundColor", "背景色"),
    ],
    defaults: createDefaultConfig({
      height: 32,
      fontSize: 13,
      activeIndicator: "border",
      indicatorColor: "var(--style-editor-link-color)",
      backgroundColor: "transparent",
    }),
    buildCss: (config) => {
      const height = px(config.values.height, 32)
      const fontSize = px(config.values.fontSize, 13)
      const indicator = stringValue(config.values.activeIndicator, "border")
      const indicatorColor = stringValue(config.values.indicatorColor, "var(--style-editor-link-color)")
      const bgColor = stringValue(config.values.backgroundColor, "transparent")

      let indicatorCss = ""
      if (indicator === "border") {
        indicatorCss = `.layout-tab-bar .item--focus { border-bottom: 2px solid ${indicatorColor} !important; }`
      } else if (indicator === "background") {
        indicatorCss = `.layout-tab-bar .item--focus { background: ${colorWithAlpha(indicatorColor, "22")} !important; }`
      }

      return `.layout-tab-bar {
  height: ${height} !important;
  background: ${bgColor} !important;
}

.layout-tab-bar .item {
  font-size: ${fontSize} !important;
}

${indicatorCss}`
    },
  },
  {
    value: "breadcrumbStyle",
    label: "面包屑样式",
    hint: "自定义面包屑文字颜色、背景和字号",
    group: "导航与面板",
    preview: "🧭",
    risk: "全屋改造",
    controls: [
      colorControl("textColor", "文字颜色"),
      colorControl("backgroundColor", "背景色"),
      colorControl("separatorColor", "分隔符颜色"),
      numberControl("fontSize", "字号", {
        max: 14,
        min: 11,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      textColor: "var(--style-editor-list-color)",
      backgroundColor: "transparent",
      separatorColor: "var(--style-editor-list-marker)",
      fontSize: 12,
    }),
    buildCss: (config) => {
      const textColor = stringValue(config.values.textColor, "var(--style-editor-list-color)")
      const bgColor = stringValue(config.values.backgroundColor, "transparent")
      const sepColor = stringValue(config.values.separatorColor, "var(--style-editor-list-marker)")
      const fontSize = px(config.values.fontSize, 12)

      return `.protyle-breadcrumb {
  color: ${textColor} !important;
  background-color: ${bgColor} !important;
  font-size: ${fontSize} !important;
}

.protyle-breadcrumb__separator {
  color: ${sepColor} !important;
}`
    },
  },
  {
    value: "dockStyle",
    label: "停靠栏样式",
    hint: "自定义停靠栏图标大小、背景色、宽度及侧边栏分离",
    group: "导航与面板",
    preview: "📌",
    risk: "全屋改造",
    controls: [
      numberControl("iconSize", "图标大小", {
        max: 28,
        min: 16,
        slider: true,
        step: 1,
        unit: "px",
      }),
      colorControl("backgroundColor", "背景色"),
      colorControl("hoverColor", "悬停颜色"),
      numberControl("width", "宽度", {
        max: 56,
        min: 36,
        slider: true,
        step: 2,
        unit: "px",
      }),
      selectControl("splitSeparate", "侧边栏分离", [
        {
          label: "关闭",
          value: "no",
        },
        {
          label: "开启",
          value: "yes",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      iconSize: 20,
      backgroundColor: "transparent",
      hoverColor: "var(--style-editor-card-bg-soft)",
      width: 40,
      splitSeparate: "no",
    }),
    buildCss: (config) => {
      const iconSize = px(config.values.iconSize, 20)
      const bgColor = stringValue(config.values.backgroundColor, "transparent")
      const hoverColor = stringValue(config.values.hoverColor, "var(--style-editor-card-bg-soft)")
      const width = px(config.values.width, 40)
      const splitSeparate = stringValue(config.values.splitSeparate, "no")

      const splitRule = splitSeparate === "yes"
        ? `\n\n.dock__split {\n  height: stretch !important;\n  opacity: 0 !important;\n}`
        : ""

      return `.dock {
  background: ${bgColor} !important;
  width: ${width} !important;
}

.dock__item {
  width: ${iconSize} !important;
  height: ${iconSize} !important;
}

.dock__item:hover {
  background: ${hoverColor} !important;
}${splitRule}`
    },
  },
  {
    value: "searchHighlight",
    label: "搜索高亮色",
    hint: "自定义搜索匹配项和当前匹配项的高亮颜色",
    preview: "🔍",
    risk: "全屋改造",
    group: "系统元素",
    controls: [
      colorControl("matchColor", "匹配项颜色"),
      colorControl("currentMatchColor", "当前匹配颜色"),
      numberControl("matchBorderRadius", "高亮圆角", {
        max: 4,
        min: 0,
        step: 1,
        unit: "px",
      }),
    ],
    defaults: createDefaultConfig({
      matchColor: "var(--style-editor-search-match-bg)",
      currentMatchColor: "var(--style-editor-search-current-bg)",
      matchBorderRadius: 2,
    }),
    buildCss: (config) => {
      const matchColor = stringValue(config.values.matchColor, "var(--style-editor-search-match-bg)")
      const currentColor = stringValue(config.values.currentMatchColor, "var(--style-editor-search-current-bg)")
      const radius = px(config.values.matchBorderRadius, 2)

      return `.protyle-wysiwyg mark[data-type="search-mark"] {
  background-color: ${matchColor} !important;
  border-radius: ${radius} !important;
}

.protyle-wysiwyg mark[data-type="search-mark"].search-mark--current {
  background-color: ${currentColor} !important;
}`
    },
  },
  {
    value: "dialogStyle",
    label: "对话框样式",
    hint: "自定义弹窗圆角、背景模糊和阴影",
    preview: "💬",
    risk: "全屋改造",
    group: "系统元素",
    controls: [
      numberControl("borderRadius", "圆角", {
        max: 24,
        min: 0,
        slider: true,
        step: 2,
        unit: "px",
      }),
      numberControl("backdropBlur", "背景模糊", {
        max: 20,
        min: 0,
        step: 1,
        unit: "px",
      }),
      numberControl("backdropOpacity", "遮罩透明度", {
        max: 1,
        min: 0,
        step: 0.05,
      }),
      selectControl("shadowIntensity", "阴影", [
        {
          label: "无",
          value: "none",
        },
        {
          label: "轻",
          value: "light",
        },
        {
          label: "重",
          value: "heavy",
        },
      ]),
      selectControl("exitMaskAlwaysBlur", "退出遮罩始终模糊", [
        {
          label: "关闭",
          value: "off",
        },
        {
          label: "开启",
          value: "on",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      borderRadius: 12,
      backdropBlur: 8,
      backdropOpacity: 0.5,
      exitMaskAlwaysBlur: "off",
      shadowIntensity: "light",
    }),
    buildCss: (config) => {
      const radius = px(config.values.borderRadius, 12)
      const blur = px(config.values.backdropBlur, 8)
      const opacity = numberValue(config.values.backdropOpacity, 0.5)
      const shadow = stringValue(config.values.shadowIntensity, "light")
      const exitMaskAlwaysBlur = stringValue(config.values.exitMaskAlwaysBlur, "off") === "on"

      const SHADOW_MAP: Record<string, string> = {
        none: "none",
        light: "0 8px 32px rgba(0,0,0,0.12)",
        heavy: "0 16px 64px rgba(0,0,0,0.24)",
      }

      const exitMaskRule = exitMaskAlwaysBlur
        ? `

body #exitProgress .b3-dialog__scrim--progress {
  animation: none;
}`
        : ""

      return `.b3-dialog__container {
  border-radius: ${radius} !important;
  box-shadow: ${SHADOW_MAP[shadow]} !important;
}

.b3-dialog__scrim:not(.b3-dialog__scrim--progress) {
  backdrop-filter: blur(${blur}) !important;
  -webkit-backdrop-filter: blur(${blur}) !important;
  background-color: rgba(0, 0, 0, ${opacity}) !important;
}

.av__panel > .b3-dialog__scrim,
.b3-dialog__scrim[style*="transparent"],
.mobile-bottom-sheet-dialog .b3-dialog__scrim {
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
}${exitMaskRule}`
    },
  },
  {
    value: "commandPanelWidth",
    label: "命令面板宽度",
    hint: "按思源原生 80vw 等比缩放桌面端命令面板宽度。",
    preview: "⌘P",
    risk: "全屋改造",
    group: "操作界面",
    controls: [
      numberControl("widthPercent", "面板宽度", {
        max: 100,
        min: 20,
        slider: true,
        step: 5,
        unit: "%",
      }),
    ],
    defaults: createDefaultConfig({
      widthPercent: 60,
    }),
    buildCss: (config) => {
      const percent = Math.min(100, Math.max(20, Math.round(numberValue(config.values.widthPercent, 60))))
      const widthVw = Number(((80 * percent) / 100).toFixed(2))
      return `[data-key="dialog-commandpanel"] .b3-dialog__container {
  width: ${widthVw}vw !important;
}`
    },
  },
  {
    value: "customThemePrimary",
    label: "全局自定义主色",
    hint: "直接重写思源内置的主题主色变量，全局改变交互和焦点配色。",
    preview: "🎨",
    risk: "全屋改造",
    group: "文档外观",
    controls: [
      colorControl("primaryColor", "主题主色"),
    ],
    defaults: createDefaultConfig({
      primaryColor: "#0969da",
    }),
    buildCss: (config) => {
      const primaryColor = stringValue(config.values.primaryColor, "")
      if (!primaryColor) return ""

      const primaryColorRgb = hexToRgb(primaryColor)
      const rgbLine = primaryColorRgb === null
        ? ""
        : `  --b3-theme-primary-rgb: ${primaryColorRgb} !important;\n`
      return `
:root {
  --b3-theme-primary: ${primaryColor} !important;
${rgbLine}}
      `.trim()
    },
  },
  {
    value: "layoutCompactMode",
    label: "界面紧凑模式",
    hint: "微调侧边栏、文件树、编辑区、页签栏和控制项的间距与字体大小以提高信息密度。",
    preview: "🗜️",
    risk: "全屋改造",
    group: "文档外观",
    controls: [
      selectControl("density", "紧凑密度", [
        {
          label: "无",
          value: "none",
        },
        {
          label: "温和",
          value: "moderate",
        },
        {
          label: "紧凑",
          value: "compact",
        },
        {
          label: "极致",
          value: "extreme",
        },
      ]),
      selectControl("fontScale", "字号缩放", [
        {
          label: "100%",
          value: "100",
        },
        {
          label: "98%",
          value: "98",
        },
        {
          label: "96%",
          value: "96",
        },
        {
          label: "94%",
          value: "94",
        },
        {
          label: "92%",
          value: "92",
        },
        {
          label: "90%",
          value: "90",
        },
      ]),
      selectControl("sidebar", "侧边栏应用", [
        {
          label: "开启",
          value: "yes",
        },
        {
          label: "关闭",
          value: "no",
        },
      ]),
      selectControl("editor", "编辑区应用", [
        {
          label: "开启",
          value: "yes",
        },
        {
          label: "关闭",
          value: "no",
        },
      ]),
      selectControl("tabs", "页签栏应用", [
        {
          label: "开启",
          value: "yes",
        },
        {
          label: "关闭",
          value: "no",
        },
      ]),
      selectControl("dialogs", "对话框应用", [
        {
          label: "开启",
          value: "yes",
        },
        {
          label: "关闭",
          value: "no",
        },
      ]),
      selectControl("controls", "控制项应用", [
        {
          label: "开启",
          value: "yes",
        },
        {
          label: "关闭",
          value: "no",
        },
      ]),
    ],
    defaults: createDefaultConfig({
      density: "compact",
      fontScale: "96",
      sidebar: "yes",
      editor: "yes",
      tabs: "yes",
      dialogs: "yes",
      controls: "yes",
    }),
    buildCss: (config) => {
      const density = stringValue(config.values.density, "none")
      const fontScaleStr = stringValue(config.values.fontScale, "100")

      if (density === "none" && fontScaleStr === "100") {
        return ""
      }

      const scale = density === "none" ? 1.0 : density === "moderate" ? 0.8 : density === "compact" ? 0.6 : 0.4
      const f = Number.parseInt(fontScaleStr, 10) / 100.0

      const enableSidebar = stringValue(config.values.sidebar, "yes") === "yes"
      const enableEditor = stringValue(config.values.editor, "yes") === "yes"
      const enableTabs = stringValue(config.values.tabs, "yes") === "yes"
      const enableDialogs = stringValue(config.values.dialogs, "yes") === "yes"
      const enableControls = stringValue(config.values.controls, "yes") === "yes"

      const rules: string[] = []

      // 1. 侧边栏与文件树
      if (enableSidebar) {
        rules.push(`
          /* 侧边栏图标间距 */
          .dock__item { padding: ${6 * scale}px !important; }
          /* 文件树列表项 */
          .b3-list-item {
            padding: ${4 * scale}px ${8 * scale}px !important;
            min-height: ${18 * scale + 6}px !important;
            line-height: ${18 * scale + 6}px !important;
          }
          .b3-list-item--hide-action { line-height: ${18 * scale + 6}px !important; }
          .b3-list-item__text { line-height: ${16 * scale + 6}px !important; }
          /* 文件树字体缩放 */
          .file-tree { font-size: ${12 * f}px !important; }
          .sidebar { font-size: ${13 * f}px !important; }
        `)
      }

      // 2. 编辑区与正文排版
      if (enableEditor) {
        rules.push(`
          /* 工具栏间距 */
          .toolbar {
            gap: ${4 * scale}px !important;
            padding: ${4 * scale}px ${8 * scale}px !important;
          }
          /* 编辑区容器 Padding */
          .protyle-content { padding: ${8 * scale}px !important; }
          /* 正文元素紧凑排版 */
          .protyle-wysiwyg .bq, .protyle-wysiwyg .li, .protyle-wysiwyg .p {
            line-height: 1.4 !important;
          }
          /* 标题 margin 紧凑化 */
          .protyle-wysiwyg h1, .protyle-wysiwyg h2, .protyle-wysiwyg h3,
          .protyle-wysiwyg h4, .protyle-wysiwyg h5, .protyle-wysiwyg h6 {
            margin: ${4 * scale}px 0 !important;
            padding: ${4 * scale}px 0 !important;
          }
          /* 代码块 Padding 缩放 */
          .protyle-wysiwyg .code-block .hljs { padding: ${6 * scale}px !important; }
        `)
      }

      // 3. 页签栏
      if (enableTabs) {
        rules.push(`
          /* 页签项 Padding 与行高 */
          .layout-tab-bar .item {
            padding: ${4 * scale}px ${12 * scale}px !important;
            line-height: ${16 * scale + 8}px !important;
            font-size: ${12 * f}px !important;
          }
          .tab {
            padding: ${6 * scale}px ${12 * scale}px !important;
            font-size: ${12 * f}px !important;
          }
        `)
      }

      // 4. 对话框
      if (enableDialogs) {
        rules.push(`
          /* 对话框容器及内部 Padding */
          .b3-dialog { padding: ${12 * scale}px !important; }
          .b3-dialog__header {
            padding: ${8 * scale}px ${12 * scale}px !important;
            font-size: ${14 * f}px !important;
          }
          .b3-dialog__body {
            padding: ${8 * scale}px !important;
            font-size: ${13 * f}px !important;
          }
        `)
      }

      // 5. 控制项与菜单按钮
      if (enableControls) {
        rules.push(`
          /* 按钮紧凑 Padding */
          .b3-button {
            padding: ${6 * scale}px ${12 * scale}px !important;
            font-size: ${12 * f}px !important;
          }
          /* 输入框和下拉框 */
          .b3-text-field, .b3-input, .b3-select {
            padding: ${6 * scale}px ${8 * scale}px !important;
            font-size: ${12 * f}px !important;
          }
          /* 菜单列表项 */
          .b3-menu__item {
            padding: ${6 * scale}px ${12 * scale}px !important;
            min-height: ${18 * scale + 6}px !important;
            line-height: ${16 * scale + 4}px !important;
            font-size: ${12 * f}px !important;
          }
          .b3-menu { padding: ${4 * scale}px 0 !important; }
        `)
      }

      return rules.join("\n")
    },
  },
]
