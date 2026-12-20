<template>
  <!-- 音乐歌词：复用 Firefly 悬浮歌词的三行居中、渐隐与随播放进度滚动 -->
  <section
    class="music-lyrics"
    :class="[`is-${status}`, { 'is-hidden': !showFloatingLyrics }]"
    role="region"
    aria-label="音乐歌词"
    :aria-hidden="!showFloatingLyrics ? 'true' : undefined"
    :inert="!showFloatingLyrics || undefined"
  >
    <!-- 手机端的悬浮歌词可单独收起；桌面端保留原三行歌词样式 -->
    <button
      ref="closeButton"
      type="button"
      class="lyrics-close"
      aria-label="收起悬浮歌词"
      title="收起歌词"
      @click="dismissLyrics"
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M6 6l12 12M18 6 6 18" />
      </svg>
    </button>
    <p v-if="status === 'ready'" class="lyrics-mobile-line" :title="activeLyricText">
      {{ activeLyricText }}
    </p>
    <div v-if="status === 'ready'" class="lyrics-viewport">
      <div class="lyrics-track" :style="trackStyle">
        <p
          v-for="(line, index) in displayLines"
          :key="index"
          class="lyrics-line"
          :class="{ 'is-active': index === activeIndex }"
          :title="line.display"
        >
          {{ line.display || "\u00a0" }}
        </p>
      </div>
    </div>
    <p v-else class="lyrics-status">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 15a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
        />
      </svg>
      <span>{{ statusText }}</span>
    </p>
  </section>
  <button
    v-show="isDismissed"
    ref="reopenButton"
    type="button"
    class="lyrics-reopen"
    aria-label="显示悬浮歌词"
    @click="restoreLyrics"
  >
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 15a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
      />
    </svg>
    <span>歌词</span>
  </button>
</template>

<script setup>
import { computed, nextTick, ref } from "vue";
import { musicPlayerConfig } from "@/config/musicConfig";
import { mainStore } from "@/store";

const store = mainStore();
const status = computed(() => store.musicLyricStatus);
const lyricsEnabled = computed(() => musicPlayerConfig.showFloatingLyrics !== false);
const showFloatingLyrics = computed(() => lyricsEnabled.value && store.playerLrcShow);
// 只有配置允许且被用户收起时才出现“歌词”入口，桌面端样式始终隐藏这个入口
const isDismissed = computed(() => lyricsEnabled.value && !store.playerLrcShow);
const closeButton = ref(null);
const reopenButton = ref(null);

const dismissLyrics = () => {
  store.playerLrcShow = false;
  nextTick(() => reopenButton.value?.focus());
};

const restoreLyrics = () => {
  store.playerLrcShow = true;
  nextTick(() => closeButton.value?.focus());
};
// 与样式中的行高、可视三行保持一致，首句和末句也能滚动到正中
const LINE_HEIGHT = 26;
const VISIBLE_LINES = 3;
const viewportHeight = LINE_HEIGHT * VISIBLE_LINES;

const activeIndex = computed(() => {
  if (!store.musicLyrics.length) return -1;
  return Math.max(0, Math.min(store.musicLyricIndex, store.musicLyrics.length - 1));
});

// 去掉日文、英文歌词行尾附带的中文翻译，保留 (yeah)、(ラララ) 等演唱内容
const getOriginalText = (text) => {
  const match = text.match(/\s*[(（]([^()（）]+)[)）]\s*$/);
  if (!match) return text;
  const inner = match[1];
  const main = text.slice(0, match.index).trim();
  if (main && /[\u4e00-\u9fff]/.test(inner) && /[\u3040-\u30ffA-Za-z]/.test(main)) {
    return main;
  }
  return text;
};

const displayLines = computed(() =>
  store.musicLyrics.map((line) => ({
    time: line.time,
    display: getOriginalText(line.text),
  })),
);
const activeLyricText = computed(() => displayLines.value[activeIndex.value]?.display || "♪");

const trackStyle = computed(() => ({
  transform: `translate3d(0, ${(viewportHeight - LINE_HEIGHT) / 2 - activeIndex.value * LINE_HEIGHT}px, 0)`,
}));

const statusText = computed(() => {
  if (store.musicLyricStatus === "loading") return "歌词加载中…";
  if (store.musicLyricStatus === "unavailable") return "这首歌暂时没有歌词";
  return "播放音乐后，这里会显示歌词";
});
</script>

<style lang="scss" scoped>
.music-lyrics {
  position: relative;
  width: 100%;
  height: 96px;
  margin-top: 0;
  overflow: hidden;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid rgb(255 255 255 / 8%);
  border-radius: 14px;
  background: rgb(0 0 0 / 30%);
  box-shadow: 0 10px 28px rgb(0 0 0 / 10%);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  color: #fff;
  transition: opacity 0.3s ease;

  &.is-hidden {
    opacity: 0;
    pointer-events: none;
  }
}

.lyrics-close,
.lyrics-mobile-line,
.lyrics-reopen {
  display: none;
}

.lyrics-viewport {
  --lyric-line-height: 26px;
  width: 100%;
  height: calc(var(--lyric-line-height) * 3);
  overflow: hidden;
  -webkit-mask-image: linear-gradient(
    to bottom,
    transparent 0,
    #000 22%,
    #000 78%,
    transparent 100%
  );
  mask-image: linear-gradient(to bottom, transparent 0, #000 22%, #000 78%, transparent 100%);
}

.lyrics-track {
  display: flex;
  flex-direction: column;
  transition: transform 0.48s cubic-bezier(0.22, 0.61, 0.36, 1);
  will-change: transform;
}

.lyrics-line {
  height: var(--lyric-line-height);
  margin: 0;
  padding: 0 22px;
  overflow: hidden;
  color: #fff;
  font-size: clamp(0.8125rem, 1vw, 0.9375rem);
  font-weight: 400;
  line-height: var(--lyric-line-height);
  letter-spacing: 0.015em;
  text-align: center;
  text-overflow: ellipsis;
  white-space: nowrap;
  opacity: 0.56;
  transform: scale(0.96);
  transform-origin: center;
  transition:
    opacity 0.32s ease,
    transform 0.32s ease,
    font-weight 0.32s ease;

  &.is-active {
    font-weight: 600;
    opacity: 1;
    transform: scale(1);
    text-shadow: 0 1px 6px rgb(0 0 0 / 30%);
  }
}

.lyrics-status {
  min-width: 0;
  margin: 0;
  padding: 0 22px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  color: rgb(255 255 255 / 68%);
  font-size: 0.875rem;
  line-height: 1.5;
  letter-spacing: 0.04em;
  text-align: center;

  svg {
    width: 17px;
    height: 17px;
    flex: 0 0 auto;
    fill: currentColor;
  }

  span {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.music-lyrics.is-loading .lyrics-status svg {
  animation: lyric-loading 1.4s ease-in-out infinite;
}

@keyframes lyric-loading {
  0%,
  100% {
    opacity: 0.45;
    transform: translateY(0);
  }
  50% {
    opacity: 1;
    transform: translateY(-2px);
  }
}

@media (prefers-reduced-motion: reduce) {
  .lyrics-track {
    transition: none;
  }

  .lyrics-status svg {
    animation: none !important;
  }

  .lyrics-reopen {
    animation: none;
  }
}

// 桌面端：歌词也浮在一块轻薄的玻璃上，仅用细描边和顶部高光勾勒轮廓
@media (min-width: 721px) {
  .music-lyrics {
    border-color: var(--glass-border);
    background-color: var(--glass-tint);
    background-image: var(--glass-sheen);
    box-shadow: var(--glass-shadow);
    -webkit-backdrop-filter: var(--glass-filter);
    backdrop-filter: var(--glass-filter);
    transition:
      opacity 0.3s ease,
      background-color 0.3s ease,
      border-color 0.3s ease;

    .lyrics-line {
      opacity: 0.74;
      text-shadow:
        0 1px 2px rgb(0 0 0 / 58%),
        0 1px 8px rgb(0 0 0 / 34%);
    }

    .lyrics-line.is-active {
      text-shadow:
        0 1px 2px rgb(0 0 0 / 70%),
        0 2px 10px rgb(0 0 0 / 42%);
    }

    .lyrics-status {
      color: rgb(255 255 255 / 88%);
      text-shadow: 0 1px 3px rgb(0 0 0 / 68%);
    }
  }
}

@media (max-width: 720px) {
  .music-lyrics {
    position: fixed;
    left: 50%;
    bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height, 56px) +
        var(--mobile-nav-gap, 10px) + 6px
    );
    z-index: 5;
    width: min(calc(100% - 40px), 400px);
    height: 52px;
    border: 1px solid rgb(255 255 255 / 15%);
    border-radius: 999px;
    background: rgb(12 19 27 / 48%);
    box-shadow:
      0 8px 24px rgb(0 0 0 / 22%),
      inset 0 1px 0 rgb(255 255 255 / 12%);
    -webkit-backdrop-filter: blur(18px) saturate(125%);
    backdrop-filter: blur(18px) saturate(125%);
    transform: translateX(-50%);
    transition:
      opacity 0.24s ease,
      transform 0.24s ease;

    &.is-hidden {
      transform: translate(-50%, 8px);
    }
  }

  .lyrics-viewport {
    display: none;
  }

  .lyrics-mobile-line {
    display: block;
    width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0 48px;
    overflow: hidden;
    color: #fff;
    font-size: 0.86rem;
    font-weight: 600;
    line-height: 1.4;
    letter-spacing: 0.02em;
    text-align: center;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-shadow: 0 1px 3px rgb(0 0 0 / 45%);
  }

  .lyrics-status {
    gap: 7px;
    padding: 0 44px 0 18px;
    font-size: 0.82rem;
    color: rgb(255 255 255 / 88%);
    text-shadow: 0 1px 2px rgb(0 0 0 / 35%);

    svg {
      width: 16px;
      height: 16px;
    }
  }

  .lyrics-close {
    position: absolute;
    top: 50%;
    right: 3px;
    z-index: 1;
    width: 44px;
    height: 44px;
    padding: 0;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border: 0;
    border-radius: 50%;
    background: transparent;
    color: rgb(255 255 255 / 78%);
    cursor: pointer;
    transform: translateY(-50%);
    -webkit-tap-highlight-color: transparent;
    transition:
      color 0.2s ease,
      background-color 0.2s ease;

    svg {
      width: 14px;
      height: 14px;
      fill: none;
      stroke: currentcolor;
      stroke-width: 2.2;
      stroke-linecap: round;
    }

    &:hover {
      color: #fff;
      background-color: rgb(255 255 255 / 10%);
    }

    &:active {
      background-color: rgb(255 255 255 / 18%);
    }

    &:focus-visible {
      outline: 2px solid rgb(255 255 255 / 85%);
      outline-offset: -3px;
    }
  }

  .lyrics-reopen {
    position: fixed;
    left: 50%;
    bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height, 56px) +
        var(--mobile-nav-gap, 10px) + 6px
    );
    z-index: 5;
    min-width: 88px;
    height: 46px;
    padding: 0 18px;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 1px solid rgb(255 255 255 / 15%);
    border-radius: 999px;
    color: #fff;
    font: inherit;
    font-size: 0.82rem;
    font-weight: 600;
    letter-spacing: 0.08em;
    background: rgb(12 19 27 / 48%);
    box-shadow:
      0 8px 24px rgb(0 0 0 / 22%),
      inset 0 1px 0 rgb(255 255 255 / 12%);
    -webkit-backdrop-filter: blur(18px) saturate(125%);
    backdrop-filter: blur(18px) saturate(125%);
    cursor: pointer;
    transform: translateX(-50%);
    -webkit-tap-highlight-color: transparent;
    animation: lyrics-reopen-in 0.24s ease;
    transition:
      background-color 0.2s ease,
      border-color 0.2s ease;

    svg {
      width: 17px;
      height: 17px;
      flex: none;
      fill: currentcolor;
    }

    &:hover {
      background-color: rgb(28 42 54 / 62%);
      border-color: rgb(255 255 255 / 24%);
    }

    &:active {
      transform: translateX(-50%) scale(0.96);
    }

    &:focus-visible {
      outline: 2px solid rgb(255 255 255 / 86%);
      outline-offset: 3px;
    }
  }
}

@media (max-width: 720px) and (max-height: 740px) {
  .music-lyrics {
    bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height, 54px) +
        var(--mobile-nav-gap, 8px) + 4px
    );
    height: 48px;
  }

  .lyrics-mobile-line {
    padding: 0 46px;
    font-size: 0.84rem;
  }

  .lyrics-status {
    gap: 6px;
    padding: 0 42px 0 16px;
    font-size: 0.8rem;
  }

  .lyrics-close {
    right: 2px;
  }

  .lyrics-reopen {
    bottom: calc(
      var(--footer-height, 60px) + var(--quote-bar-height, 60px) + var(--mobile-nav-height, 54px) +
        var(--mobile-nav-gap, 8px) + 4px
    );
    height: 44px;
    padding: 0 17px;
  }
}

@media (max-width: 720px) and (max-height: 660px) {
  .music-lyrics {
    height: 46px;
  }

  .lyrics-mobile-line {
    padding: 0 44px;
    font-size: 0.82rem;
  }

  .lyrics-status {
    padding: 0 40px 0 14px;
    font-size: 0.79rem;
  }

  .lyrics-close {
    right: 0;
  }
}

@keyframes lyrics-reopen-in {
  from {
    opacity: 0;
    transform: translate(-50%, 8px);
  }
  to {
    opacity: 1;
    transform: translate(-50%, 0);
  }
}
</style>
