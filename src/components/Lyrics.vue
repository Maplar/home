<template>
  <!-- 音乐歌词：复用 Firefly 悬浮歌词的三行居中、渐隐与随播放进度滚动 -->
  <section
    class="music-lyrics"
    :class="[`is-${status}`, { 'is-hidden': !showFloatingLyrics }]"
    role="region"
    aria-label="音乐歌词"
    :aria-hidden="!showFloatingLyrics ? 'true' : undefined"
  >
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
</template>

<script setup>
import { computed } from "vue";
import { musicPlayerConfig } from "@/config/musicConfig";
import { mainStore } from "@/store";

const store = mainStore();
const status = computed(() => store.musicLyricStatus);
const showFloatingLyrics = computed(
  () => musicPlayerConfig.showFloatingLyrics !== false && store.playerLrcShow,
);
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
</style>
