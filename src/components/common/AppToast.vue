<script setup lang="ts">
import { Check, RotateCcw, X } from 'lucide-vue-next';
import { AnimatePresence, Motion } from 'motion-v';
import { ref, watch } from 'vue';
import { SPRING_BOUNCY } from '@/utils/motion';

const props = withDefaults(
  defineProps<{
    message: string | null;
    toastKey?: number;
    durationMs?: number | null;
    actionLabel?: string;
    dismissible?: boolean;
    paused?: boolean;
    offsetClass?: string;
  }>(),
  {
    toastKey: 0,
    durationMs: null,
    actionLabel: undefined,
    dismissible: false,
    paused: false,
    offsetClass: 'inset-x-3 bottom-5 sm:inset-x-auto sm:right-5',
  },
);

const emit = defineEmits<{
  action: [];
  dismiss: [];
  pause: [];
  resume: [];
}>();

const isHovered = ref(false);
const isFocusWithin = ref(false);

function syncPauseState(): void {
  if (isHovered.value || isFocusWithin.value) {
    emit('pause');
  } else {
    emit('resume');
  }
}

function handleMouseEnter(): void {
  isHovered.value = true;
  syncPauseState();
}

function handleMouseLeave(): void {
  isHovered.value = false;
  syncPauseState();
}

function handleFocusIn(): void {
  isFocusWithin.value = true;
  syncPauseState();
}

function handleFocusOut(event: FocusEvent): void {
  const container = event.currentTarget instanceof HTMLElement ? event.currentTarget : null;
  const nextTarget = event.relatedTarget instanceof Node ? event.relatedTarget : null;
  if (container && nextTarget && container.contains(nextTarget)) {
    return;
  }
  isFocusWithin.value = false;
  syncPauseState();
}

watch([() => props.message, () => props.toastKey], () => {
  isHovered.value = false;
  isFocusWithin.value = false;
});
</script>

<template>
  <div
    aria-live="polite"
    aria-atomic="true"
    data-testid="toast-live-region"
    class="pointer-events-none fixed z-60 flex justify-center sm:justify-end"
    :class="props.offsetClass"
  >
    <AnimatePresence mode="wait">
      <Motion
        v-if="props.message"
        :key="props.toastKey"
        role="status"
        :initial="{ opacity: 0, y: 36, scale: 0.82, rotate: -1.5 }"
        :animate="{ opacity: 1, y: 0, scale: 1, rotate: 0 }"
        :exit="{
          opacity: 0,
          y: 18,
          scale: 0.88,
          transition: { duration: 0.15, ease: 'easeIn' },
        }"
        :transition="SPRING_BOUNCY"
        class="pointer-events-auto relative flex w-full max-w-[calc(100vw-1.5rem)] items-center justify-between gap-2 overflow-hidden border border-zinc-900 bg-zinc-900 px-3 py-2 text-[13px] font-medium text-white shadow-md sm:w-auto sm:max-w-md sm:gap-3 sm:px-4 sm:py-2.5 dark:border-lava dark:bg-gorilla-canvas dark:text-zinc-100"
        @mouseenter="handleMouseEnter"
        @mouseleave="handleMouseLeave"
        @focusin="handleFocusIn"
        @focusout="handleFocusOut"
      >
        <div class="flex min-w-0 items-center gap-2">
          <Motion
            as="span"
            :initial="{ scale: 0.4, rotate: -45 }"
            :animate="{ scale: 1, rotate: 0 }"
            :transition="SPRING_BOUNCY"
            class="inline-flex shrink-0"
          >
            <Check class="h-3.5 w-3.5 shrink-0 dark:text-lava" aria-hidden="true" />
          </Motion>
          <span class="leading-snug">{{ props.message }}</span>
        </div>

        <div
          v-if="props.actionLabel || props.dismissible"
          class="flex shrink-0 items-center gap-1.5"
        >
          <button
            v-if="props.actionLabel"
            type="button"
            data-testid="toast-action-button"
            class="inline-flex shrink-0 cursor-pointer items-center gap-1 border border-white/60 px-2.5 py-1 text-xs font-semibold text-white transition-colors hover:bg-white hover:text-zinc-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:border-lava dark:text-lava dark:hover:bg-lava dark:hover:text-lava-ink dark:focus-visible:outline-lava"
            @click="emit('action')"
          >
            <RotateCcw class="h-3 w-3" aria-hidden="true" />
            <span>{{ props.actionLabel }}</span>
          </button>

          <button
            v-if="props.dismissible"
            type="button"
            data-testid="toast-dismiss-button"
            aria-label="關閉提示"
            class="inline-flex h-7 w-7 cursor-pointer items-center justify-center text-zinc-300 transition-colors hover:bg-white/15 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white dark:text-gorilla-muted dark:hover:bg-white/10 dark:hover:text-zinc-100 dark:focus-visible:outline-lava"
            @click="emit('dismiss')"
          >
            <X class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <span
          v-if="props.durationMs && props.durationMs > 0"
          :key="`${props.toastKey}-${props.durationMs}`"
          data-testid="toast-progress-bar"
          aria-hidden="true"
          :style="{
            animationDuration: `${props.durationMs}ms`,
            animationPlayState: props.paused ? 'paused' : 'running',
          }"
          class="toast-countdown-bar pointer-events-none absolute inset-x-0 bottom-0 h-[3px] bg-brand dark:bg-lava"
        />
      </Motion>
    </AnimatePresence>
  </div>
</template>
