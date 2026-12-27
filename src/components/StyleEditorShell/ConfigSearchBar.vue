<template>
  <div class="config-search-bar">
    <div class="config-search-bar__input-wrap">
      <span
        class="config-search-bar__icon"
        aria-hidden="true"
      >
        <svg
          width="15"
          height="15"
          viewBox="0 0 16 16"
          fill="none"
        >
          <path
            d="M7.33333 12.6667C10.2789 12.6667 12.6667 10.2789 12.6667 7.33333C12.6667 4.38781 10.2789 2 7.33333 2C4.38781 2 2 4.38781 2 7.33333C2 10.2789 4.38781 12.6667 7.33333 12.6667Z"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path
            d="M14 14L11.1 11.1"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </span>

      <input
        ref="inputRef"
        type="text"
        class="config-search-bar__input"
        :value="modelValue"
        :placeholder="t('searchConfigPlaceholder')"
        @input="handleInput"
        @keydown.esc="handleEsc"
      >

      <button
        v-if="modelValue"
        type="button"
        class="config-search-bar__clear"
        :aria-label="t('clearSearch')"
        :title="t('clearSearch')"
        @click="clear"
      >
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2.5 2.5L9.5 9.5M9.5 2.5L2.5 9.5"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
          />
        </svg>
      </button>
    </div>

    <div class="config-search-bar__filter-wrap">
      <button
        type="button"
        class="config-search-bar__filter"
        :class="{ 'config-search-bar__filter--active': activeOnly }"
        :aria-pressed="activeOnly"
        :aria-label="filterTooltip"
        :aria-describedby="filterTooltipId"
        @click="toggleActiveOnly"
      >
        <svg
          class="config-search-bar__filter-icon"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M2 3.25H14L9.5 8.5V12.5L6.5 13.75V8.5L2 3.25Z"
            stroke="currentColor"
            stroke-width="1.45"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <span
        :id="filterTooltipId"
        class="config-search-bar__tooltip"
        role="tooltip"
      >
        {{ filterTooltip }}
      </span>
    </div>
  </div>
</template>

<script setup lang="ts">
import {
  computed,
  ref,
} from "vue"
import { t } from "@/style-editor-runtime"

const props = withDefaults(
  defineProps<{
    activeOnly?: boolean
    modelValue: string
  }>(),
  {
    activeOnly: false,
  },
)

const emit = defineEmits<{
  "update:activeOnly": [value: boolean]
  "update:modelValue": [value: string]
}>()

const inputRef = ref<HTMLInputElement | null>(null)
const filterTooltipId = `style-editor-filter-tooltip-${Math.random().toString(36).slice(2, 9)}`
const filterTooltip = computed(() =>
  props.activeOnly ? t("activeOnlyTooltipOn") : t("activeOnlyTooltipOff"),
)

function handleInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  emit("update:modelValue", value)
}

function handleEsc() {
  emit("update:modelValue", "")
  inputRef.value?.blur()
}

function clear() {
  emit("update:modelValue", "")
  inputRef.value?.focus()
}

function toggleActiveOnly() {
  emit("update:activeOnly", !props.activeOnly)
}
</script>

<style scoped lang="scss">
.config-search-bar {
  position: relative;
  z-index: 20;
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  box-sizing: border-box;
}

.config-search-bar__input-wrap {
  position: relative;
  display: flex;
  align-items: center;
  flex: 1 1 auto;
  min-width: 0;
}

.config-search-bar__icon {
  position: absolute;
  left: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: var(--panel-text-subtle);
  pointer-events: none;
  transition: color 160ms ease;
}

.config-search-bar__icon svg {
  fill: none;
}

.config-search-bar__input {
  width: 100%;
  height: 38px;
  padding: 0 34px 0 36px;
  box-sizing: border-box;
  border: 1px solid var(--panel-card-inner-stroke);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel-card-bg) 85%, transparent 15%);
  color: var(--panel-text);
  font: inherit;
  font-size: 13px;
  line-height: 1;
  outline: none;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.08);
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    box-shadow 160ms ease;
}

.config-search-bar__input::placeholder {
  color: var(--panel-text-subtle);
  opacity: 0.8;
}

.config-search-bar__input:focus {
  border-color: var(--panel-accent);
  background: var(--panel-card-bg);
  box-shadow:
    inset 0 1px 2px rgba(0, 0, 0, 0.08),
    0 0 0 3px color-mix(in srgb, var(--panel-accent) 20%, transparent);
}

.config-search-bar__input-wrap:focus-within .config-search-bar__icon {
  color: var(--panel-accent);
}

.config-search-bar__clear {
  position: absolute;
  right: 8px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: color-mix(in srgb, var(--panel-text-subtle) 22%, transparent);
  color: var(--panel-text-muted);
  cursor: pointer;
  transition: background-color 140ms ease, color 140ms ease;
}

.config-search-bar__clear:hover {
  background: color-mix(in srgb, var(--panel-accent) 30%, transparent);
  color: var(--panel-text);
}

.config-search-bar__clear svg {
  fill: none;
}

.config-search-bar__filter-wrap {
  position: relative;
  flex: 0 0 38px;
  width: 38px;
  height: 38px;
}

.config-search-bar__filter {
  position: relative;
  width: 38px;
  height: 38px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  border: 1px solid var(--panel-card-inner-stroke);
  border-radius: 12px;
  background: color-mix(in srgb, var(--panel-card-bg) 85%, transparent 15%);
  color: var(--panel-text-subtle);
  cursor: pointer;
  transition:
    border-color 160ms ease,
    background-color 160ms ease,
    color 160ms ease,
    box-shadow 160ms ease;
}

.config-search-bar__tooltip {
  position: absolute;
  right: 0;
  top: calc(100% + 6px);
  width: max-content;
  max-width: min(240px, 85vw);
  max-width: min(240px, calc(100cqi - 36px));
  padding: 5px 9px;
  box-sizing: border-box;
  border-radius: 8px;
  background: var(--panel-text);
  color: var(--panel-card-bg);
  font-size: 11px;
  font-weight: 500;
  line-height: 1.4;
  text-align: left;
  white-space: pre-wrap;
  word-break: break-word;
  overflow-wrap: break-word;
  box-shadow: 0 6px 18px color-mix(in srgb, var(--panel-text) 20%, transparent);
  opacity: 0;
  pointer-events: none;
  transform: translateY(-2px);
  z-index: 10000;
  transition: opacity 140ms ease, transform 140ms ease;
}

.config-search-bar__filter-wrap:hover .config-search-bar__tooltip,
.config-search-bar__filter:focus-visible + .config-search-bar__tooltip {
  opacity: 1;
  transform: translateY(0);
}

.config-search-bar__filter:hover {
  border-color: color-mix(in srgb, var(--panel-accent) 55%, var(--panel-card-inner-stroke) 45%);
  color: var(--panel-text);
}

.config-search-bar__filter:focus-visible {
  outline: none;
  border-color: var(--panel-accent);
  box-shadow: 0 0 0 3px color-mix(in srgb, var(--panel-accent) 20%, transparent);
}

.config-search-bar__filter--active {
  border-color: var(--panel-accent-outline);
  background: var(--panel-chip-active-bg);
  color: var(--panel-accent);
}

.config-search-bar__filter--active::before {
  content: "";
  position: absolute;
  top: 6px;
  right: 6px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--panel-accent);
  pointer-events: none;
}

.config-search-bar__filter-icon {
  fill: none;
  flex: 0 0 auto;
}
</style>
