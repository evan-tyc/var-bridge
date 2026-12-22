<script setup lang="ts">
import { RotateCcw } from 'lucide-vue-next';
import { computed, ref, useId } from 'vue';
import ActivePill from '@/components/common/ActivePill.vue';
import SectionHeader from '@/components/common/SectionHeader.vue';
import AdvancedTokensPanel from '@/components/controls/AdvancedTokensPanel.vue';
import ColorHexInput from '@/components/controls/ColorHexInput.vue';
import FontSizeSegmentedControl from '@/components/controls/FontSizeSegmentedControl.vue';
import PresetSwatches from '@/components/controls/PresetSwatches.vue';
import RangeSliderField from '@/components/controls/RangeSliderField.vue';
import WcagCheckPanel from '@/components/controls/WcagCheckPanel.vue';
import {
  FONT_SIZE_OPTIONS,
  ON_PRIMARY_HEX,
  RADIUS_RANGE,
  TOKEN_COLOR_FIELDS,
  TOKEN_PRESETS,
} from '@/constants/tokens';
import { UI_BTN_OUTLINE_SM } from '@/constants/uiClasses';
import { useTokenStore } from '@/stores/useTokenStore';
import type {
  PrimaryTextMode,
  TokenColorKey,
  TokenPreset,
  TokenPresetId,
  WcagFixAnimationEvent,
  WcagFixOutcome,
  WcagPairId,
} from '@/types/tokens';
import { resolveRovingIndex, setButtonRef } from '@/utils/rovingFocus';

const PAIR_INVOLVED_KEYS: Record<WcagPairId, readonly TokenColorKey[]> = {
  textPrimaryOnBackground: ['textPrimary', 'background'],
  textPrimaryOnSurface: ['textPrimary', 'surface'],
  textMutedOnBackground: ['textMuted', 'background'],
  textMutedOnSurface: ['textMuted', 'surface'],
  onPrimaryOnPrimary: ['primary'],
};

const props = withDefaults(
  defineProps<{
    idPrefix?: string;
    highlightedKeys?: readonly TokenColorKey[];
    wcagAnchored?: boolean;
    showMobileReset?: boolean;
    canReset?: boolean;
  }>(),
  {
    idPrefix: '',
    highlightedKeys: () => [],
    wcagAnchored: false,
    showMobileReset: false,
    canReset: false,
  },
);

const emit = defineEmits<{
  'preset-applied': [preset: TokenPreset];
  'wcag-fixed': [outcome: WcagFixOutcome];
  reset: [];
}>();

const PRIMARY_TEXT_MODE_OPTIONS: ReadonlyArray<{
  value: PrimaryTextMode;
  label: string;
  hex: string;
}> = [
  { value: 'light', label: '白字', hex: ON_PRIMARY_HEX.light },
  { value: 'dark', label: '深字', hex: ON_PRIMARY_HEX.dark },
];

const tokenStore = useTokenStore();
const wcagFixAnimation = ref<WcagFixAnimationEvent | null>(null);
const primaryTextModeRefs: Array<HTMLButtonElement | null> = [];
const primaryTextModePillLayoutId = `primary-text-mode-pill-${useId()}`;
let fixAnimationNonce = 0;

const isPrimaryTextModeFailed = computed(() =>
  tokenStore.wcagResults.some((item) => item.pairId === 'onPrimaryOnPrimary' && !item.passAA),
);

function handlePrimaryTextModeKeydown(event: KeyboardEvent, currentIndex: number): void {
  const nextIndex = resolveRovingIndex(event, currentIndex, PRIMARY_TEXT_MODE_OPTIONS.length);
  const option = nextIndex !== null ? PRIMARY_TEXT_MODE_OPTIONS[nextIndex] : undefined;
  if (!option || nextIndex === null) {
    return;
  }
  event.preventDefault();
  tokenStore.setPrimaryTextMode(option.value);
  primaryTextModeRefs[nextIndex]?.focus();
}

const failedColorKeys = computed<Set<TokenColorKey>>(() => {
  const keys = new Set<TokenColorKey>();
  for (const result of tokenStore.wcagResults) {
    if (!result.passAA) {
      for (const key of PAIR_INVOLVED_KEYS[result.pairId]) {
        keys.add(key);
      }
    }
  }
  return keys;
});

const scopedId = (base: string): string => (props.idPrefix ? `${props.idPrefix}-${base}` : base);

function handleSelectPreset(presetId: TokenPresetId): void {
  const applied = tokenStore.applyPreset(presetId);
  if (applied) {
    emit('preset-applied', applied);
  }
}

function runWcagFix(apply: () => WcagFixOutcome | null): void {
  const prevRatios = {} as Record<WcagPairId, number>;
  const prevPassAA = {} as Record<WcagPairId, boolean>;
  for (const item of tokenStore.wcagResults) {
    prevRatios[item.pairId] = item.ratio;
    prevPassAA[item.pairId] = item.passAA;
  }
  const outcome = apply();
  if (outcome) {
    fixAnimationNonce += 1;
    wcagFixAnimation.value = { nonce: fixAnimationNonce, prevRatios, prevPassAA };
    emit('wcag-fixed', outcome);
  }
}
</script>

<template>
  <div
    class="divide-y divide-zinc-200 bg-white text-zinc-900 dark:divide-gorilla-divider dark:bg-gorilla dark:text-zinc-100"
  >
    <div
      :data-tour-target="props.idPrefix ? undefined : 'colors'"
      class="divide-y divide-zinc-200 dark:divide-gorilla-divider"
    >
      <PresetSwatches
        :presets="TOKEN_PRESETS"
        :active-preset-id="tokenStore.activePresetId"
        :heading-id="scopedId('section-swatches-heading')"
        @select="handleSelectPreset"
      />

      <section :aria-labelledby="scopedId('section-colors-heading')" class="@container px-4 py-3.5">
        <SectionHeader
          step="01"
          title="色彩配置"
          :heading-id="scopedId('section-colors-heading')"
          meta="6 TOKENS"
          class="mb-1.5"
        />
        <p class="mb-2.5 text-[11px] leading-snug text-zinc-500 dark:text-gorilla-muted">
          輔色僅用於次按鈕外框與標籤點綴，不作正文使用（故不列入正文對比檢核）。
        </p>

        <div class="grid grid-cols-1 gap-2.5 @[20rem]:grid-cols-2 lg:grid-cols-2">
          <ColorHexInput
            v-for="field in TOKEN_COLOR_FIELDS"
            :id="scopedId(`token-color-${field.key}`)"
            :key="field.key"
            :label="field.label"
            :hint="field.hint"
            :model-value="tokenStore.tokens.colors[field.key]"
            :highlighted="props.highlightedKeys.includes(field.key)"
            :has-wcag-warning="failedColorKeys.has(field.key)"
            @update:model-value="(hex) => tokenStore.setColor(field.key, hex)"
          />
        </div>

        <div
          class="mt-2.5 space-y-2 border border-zinc-300 bg-white px-3 py-2.5 dark:border-gorilla-border dark:bg-gorilla-recess"
        >
          <div class="flex items-center justify-between gap-2">
            <span
              :id="scopedId('primary-text-mode-label')"
              class="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200"
            >
              <span>主色按鈕字色</span>
              <span
                v-if="isPrimaryTextModeFailed"
                class="h-2 w-2 shrink-0 rounded-full bg-red-600 dark:bg-red-500"
                title="目前主色按鈕文字對比度未通過"
              >
                <span class="sr-only">對比度未通過</span>
              </span>
            </span>
            <span class="font-mono text-[11px] text-zinc-500 tabular-nums dark:text-gorilla-muted">
              {{ tokenStore.onPrimaryHex }}
            </span>
          </div>

          <div
            role="radiogroup"
            data-testid="primary-text-mode-group"
            :aria-labelledby="scopedId('primary-text-mode-label')"
            class="isolate grid grid-cols-2 border border-zinc-300 bg-white dark:border-gorilla-border-strong dark:bg-gorilla"
          >
            <button
              v-for="(option, index) in PRIMARY_TEXT_MODE_OPTIONS"
              :key="option.value"
              :ref="(el) => setButtonRef(primaryTextModeRefs, index, el)"
              type="button"
              role="radio"
              :data-testid="`primary-text-mode-${option.value}`"
              :aria-checked="tokenStore.primaryTextMode === option.value"
              :tabindex="tokenStore.primaryTextMode === option.value ? 0 : -1"
              class="relative inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 overflow-hidden px-2 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-zinc-900 dark:focus-visible:outline-lava"
              :class="[
                index > 0 ? 'border-l border-zinc-300 dark:border-gorilla-border-strong' : '',
                tokenStore.primaryTextMode === option.value
                  ? 'text-white focus-visible:outline-white dark:text-lava-ink dark:focus-visible:outline-lava-ink'
                  : 'text-zinc-800 hover:bg-zinc-100/80 dark:text-zinc-200 dark:hover:bg-gorilla-hover/80',
              ]"
              @click="tokenStore.setPrimaryTextMode(option.value)"
              @keydown="handlePrimaryTextModeKeydown($event, index)"
            >
              <ActivePill
                v-if="tokenStore.primaryTextMode === option.value"
                :layout-id="primaryTextModePillLayoutId"
              />
              <span class="relative z-10 inline-flex items-center gap-1.5">
                <span
                  class="h-2.5 w-2.5 shrink-0 border"
                  :class="
                    tokenStore.primaryTextMode === option.value
                      ? 'border-white/60 dark:border-lava-ink/40'
                      : 'border-zinc-400 dark:border-gorilla-border-strong'
                  "
                  :style="{ backgroundColor: option.hex }"
                  aria-hidden="true"
                />
                <span>{{ option.label }}</span>
              </span>
            </button>
          </div>
        </div>
      </section>
    </div>

    <WcagCheckPanel
      :results="tokenStore.wcagResults"
      :pass-count="tokenStore.wcagPassCount"
      :dual-background-conflict="tokenStore.dualBackgroundConflict"
      :fix-animation="wcagFixAnimation"
      :id-prefix="props.idPrefix"
      :anchored="props.wcagAnchored"
      step-number="02"
      @apply-color-fix="(pairId) => runWcagFix(() => tokenStore.applyWcagColorFix(pairId))"
      @apply-primary-text-mode="() => runWcagFix(() => tokenStore.applyPrimaryTextModeFix())"
      @apply-dual-bg-fix="
        (polarity) => runWcagFix(() => tokenStore.applyDualBackgroundFix(polarity))
      "
      @apply-all-fixes="() => runWcagFix(() => tokenStore.applyAllWcagFixes())"
    />

    <section :aria-labelledby="scopedId('section-scale-heading')" class="px-4 py-3.5">
      <SectionHeader
        step="03"
        title="圓角與字級"
        :heading-id="scopedId('section-scale-heading')"
        meta="SCALE"
        class="mb-2.5"
      />

      <div class="space-y-3">
        <RangeSliderField
          :id="scopedId('token-radius-px')"
          label="元件圓角"
          :model-value="tokenStore.tokens.radiusPx"
          :min="RADIUS_RANGE.min"
          :max="RADIUS_RANGE.max"
          :step="RADIUS_RANGE.step"
          @update:model-value="tokenStore.setRadiusPx"
        />

        <FontSizeSegmentedControl
          :id="scopedId('token-font-size-base-px')"
          label="基準字級"
          :model-value="tokenStore.tokens.fontSizeBasePx"
          :options="FONT_SIZE_OPTIONS"
          @update:model-value="tokenStore.setFontSizeBasePx"
        />
      </div>
    </section>

    <AdvancedTokensPanel :id-prefix="props.idPrefix" step-number="04" />

    <div v-if="props.showMobileReset" class="px-4 py-3 md:hidden">
      <button
        type="button"
        data-testid="mobile-reset-btn"
        :disabled="!props.canReset"
        title="重設為預設色票與設定"
        class="inline-flex h-9 w-full items-center justify-center gap-1.5 border text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-900 dark:focus-visible:outline-lava"
        :class="
          props.canReset
            ? `cursor-pointer ${UI_BTN_OUTLINE_SM}`
            : 'cursor-not-allowed border-zinc-300 bg-zinc-50 text-zinc-400 dark:border-gorilla-divider dark:bg-gorilla-disabled dark:text-zinc-500'
        "
        @click="emit('reset')"
      >
        <RotateCcw class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>重設為預設色票與設定</span>
      </button>
    </div>
  </div>
</template>
