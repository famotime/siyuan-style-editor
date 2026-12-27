<template>
  <div
    class="style-editor-shell"
    :style="panelThemeVars"
    :data-theme-mode="themeAppearance"
  >
    <section class="style-card style-card--workspace">
      <WorkspaceHero
        :imported-style-signature="importedStyleSignature"
        :status-copy="statusCopy"
        :set-import-file-input-ref="setImportFileInputRef"
        :theme-appearance="themeAppearance"
        @create-preview-document="handleCreateStylePreviewDocument"
        @extract="handleExtractStyles"
        @reset="handleResetAllStyles"
        @export="handleExportStyles"
        @open-import="openImportStylesPicker"
        @import-change="handleImportStylesChange"
      />

      <ConfigSearchBar
        v-model="searchQuery"
        v-model:active-only="activeOnly"
      />

      <ConfigSearchEmpty
        v-if="isSearchActive && !hasAnyMatches"
        :message="activeOnly && !searchQuery.trim() ? t('noActiveConfigs') : undefined"
        :clear-label="activeOnly && !searchQuery.trim() ? t('clearFilter') : undefined"
        @clear="clearSearch"
      />

      <TargetStudio
        v-if="!isSearchActive || hasBasicMatches"
        v-model:collapsed="basicCollapsed"
        :search-query="searchQuery"
        :style-target-options="filteredStyleTargetOptions"
        :selected-target="runtimeState.selectedTarget"
        :selected-channel="runtimeState.selectedChannel"
        :get-target-preview-style="getTargetPreviewStyle"
        :get-channel-swatch="getChannelSwatch"
        :is-inline-palette-open-for-target="isInlinePaletteOpenForTarget"
        :profile="runtimeState.profile"
        @save-preset-palette="handleSavePresetPalette"
        @select-target="selectPreviewTarget"
        @swap-channel-value="handleSwapTargetChannelValues"
        @activate-channel="handleTargetChannelActivation"
        @update-target-enabled="updateTargetEnabled"
      />

      <FeatureSection
        v-if="!isSearchActive || hasAdvancedMatches"
        v-model:collapsed="advancedCollapsed"
        kicker="Advanced Config"
        :title="t('advancedConfig')"
        :search-query="searchQuery"
        :feature-style-options="filteredBodySafeFeatureOptions"
        :feature-profile="runtimeState.featureProfile"
        :theme-appearance="themeAppearance"
        @update-feature-style="handleUpdateFeatureStyle"
      />

      <FeatureSection
        v-if="!isSearchActive || hasEditorUiMatches"
        v-model:collapsed="editorUiCollapsed"
        kicker="Editor UI"
        :title="t('editorUi')"
        :search-query="searchQuery"
        :feature-style-options="filteredEditorUiFeatureOptions"
        :feature-profile="runtimeState.featureProfile"
        :theme-appearance="themeAppearance"
        @update-feature-style="handleUpdateFeatureStyle"
      />
    </section>

    <FloatingPalettePanel
      v-model:custom-color-draft="customColorDraft"
      :visible="isInlinePaletteVisible"
      :selected-target-label="t(selectedTargetMeta.value)"
      :selected-channel-label="selectedChannelLabel"
      :panel-theme-vars="panelThemeVars"
      :set-floating-palette-ref="setFloatingPaletteRef"
      :floating-palette-style="floatingPaletteStyle"
      :set-inline-color-field-ref="setInlineColorFieldRef"
      :inline-color-field-style="inlineColorFieldStyle"
      :inline-color-thumb-style="inlineColorThumbStyle"
      :color-picker-value="colorPickerValue"
      :inline-hue="inlineHue"
      :custom-color-placeholder="customColorPlaceholder"
      :is-custom-color-draft-valid="isCustomColorDraftValid"
      :is-preset-palette-section-expanded="isPresetPaletteSectionExpanded"
      :preset-palette-collections="presetPaletteCollections"
      :active-preset-palette-id="activePresetPaletteId"
      :active-preset-palette="activePresetPalette"
      :selected-swatch="selectedSwatch"
      @cancel="cancelInlinePalettePanel"
      @inline-color-field-pointerdown="handleInlineColorFieldPointerDown"
      @hue-input="handleInlineHueInput"
      @apply-custom-color="applyCustomColorDraft"
      @delete-preset-palette="handleDeletePresetPalette"
      @toggle-preset-palette-section="togglePresetPaletteSection"
      @apply-preset-palette-sequence="handlePresetPaletteBatchApply"
      @select-preset-palette-tab="selectPresetPaletteTab"
      @select-preset-color="handlePresetColorSelection"
      @clear-selected-target-color="handleClearSelectedTargetColor"
    />
  </div>
</template>

<script setup lang="ts">
import type { StyleTarget } from "@/lib/style-profile"
import type { PaintChannel } from "@/style-editor-runtime"

import ConfigSearchBar from "@/components/StyleEditorShell/ConfigSearchBar.vue"
import ConfigSearchEmpty from "@/components/StyleEditorShell/ConfigSearchEmpty.vue"
import FeatureSection from "@/components/StyleEditorShell/FeatureSection.vue"
import FloatingPalettePanel from "@/components/StyleEditorShell/FloatingPalettePanel.vue"
import TargetStudio from "@/components/StyleEditorShell/TargetStudio.vue"
import WorkspaceHero from "@/components/StyleEditorShell/WorkspaceHero.vue"
import { useConfigSearch } from "@/composables/use-config-search"
import { useStyleEditorShell } from "@/composables/use-style-editor-shell"
import { t } from "@/style-editor-runtime"

const {
  activePresetPalette,
  activePresetPaletteId,
  activateTargetChannel,
  applyCustomColorDraft,
  cancelInlinePalettePanel,
  colorPickerValue,
  customColorDraft,
  customColorPlaceholder,
  floatingPaletteRef,
  floatingPaletteStyle,
  getChannelSwatch,
  getTargetPreviewStyle,
  handleClearSelectedTargetColor,
  handleCreateStylePreviewDocument,
  handleDeletePresetPalette,
  handleExportStyles,
  handleExtractStyles,
  handleImportStylesChange,
  handleInlineColorFieldPointerDown,
  handleInlineHueInput,
  handlePresetPaletteBatchApply,
  handlePresetColorSelection,
  handleResetAllStyles,
  handleSavePresetPalette,
  handleSwapTargetChannelValues,
  handleUpdateFeatureStyle,
  importedStyleSignature,
  importFileInputRef,
  inlineColorFieldRef,
  inlineColorFieldStyle,
  inlineColorThumbStyle,
  inlineHue,
  isCustomColorDraftValid,
  isInlinePaletteOpenForTarget,
  isInlinePaletteVisible,
  isPresetPaletteSectionExpanded,
  panelThemeVars,
  presetPaletteCollections,
  runtimeState,
  selectPresetPaletteTab,
  togglePresetPaletteSection,
  themeAppearance,
  selectedChannelLabel,
  selectedSwatch,
  selectedTargetMeta,
  selectPreviewTarget,
  openImportStylesPicker,
  statusCopy,
  updateTargetEnabled,
  bodySafeFeatureOptions,
  editorUiFeatureOptions,
  STYLE_TARGET_OPTIONS,
} = useStyleEditorShell()

const {
  activeOnly,
  advancedCollapsed,
  basicCollapsed,
  clearSearch,
  editorUiCollapsed,
  filteredBodySafeFeatureOptions,
  filteredEditorUiFeatureOptions,
  filteredStyleTargetOptions,
  hasAdvancedMatches,
  hasAnyMatches,
  hasBasicMatches,
  hasEditorUiMatches,
  isSearchActive,
  searchQuery,
} = useConfigSearch({
  bodySafeFeatureOptions,
  editorUiFeatureOptions,
  isFeatureActive: (featureId) => Boolean(runtimeState.featureProfile[featureId]?.enabled),
  isTargetActive: (target) => Boolean(runtimeState.profile[target]?.enabled),
  styleTargetOptions: STYLE_TARGET_OPTIONS,
})

function setImportFileInputRef(element: Element | null) {
  importFileInputRef.value = element as HTMLInputElement | null
}

function setFloatingPaletteRef(element: Element | null) {
  floatingPaletteRef.value = element as HTMLElement | null
}

function setInlineColorFieldRef(element: Element | null) {
  inlineColorFieldRef.value = element as HTMLElement | null
}

function handleTargetChannelActivation(payload: {
  channel: PaintChannel
  event: MouseEvent
  target: StyleTarget
}) {
  void activateTargetChannel(payload.target, payload.channel, payload.event)
}
</script>

<style scoped lang="scss">
.style-editor-shell {
  position: relative;
  z-index: 0;
  isolation: isolate;
  min-height: 100%;
  padding: 8px;
  display: grid;
  align-content: start;
  box-sizing: border-box;
  container-type: inline-size;
  background:
    radial-gradient(circle at top left, var(--panel-glow-a), transparent 34%),
    radial-gradient(circle at bottom right, var(--panel-glow-b), transparent 30%),
    linear-gradient(180deg, var(--panel-shell-overlay), transparent 38%),
    var(--panel-shell-backdrop);
  color: var(--panel-text-muted);
  font-family: "Avenir Next", "PingFang SC", "Microsoft YaHei", sans-serif;
}

.style-card {
  position: relative;
  overflow: clip;
  display: grid;
  align-content: start;
  gap: 10px;
  padding: 12px 12px 16px;
  border: 1px solid var(--panel-card-stroke);
  border-radius: 16px;
  background:
    linear-gradient(135deg, var(--panel-glass), transparent 48%),
    linear-gradient(180deg, var(--panel-card-highlight), transparent 34%),
    var(--panel-card-bg);
  box-shadow: var(--panel-shadow);
}

.style-card--workspace {
  gap: 8px;
}

@media (max-width: 520px) {
  .style-editor-shell {
    padding: 6px;
  }

  .style-card {
    padding: 10px 10px 14px;
    border-radius: 12px;
  }
}
</style>
