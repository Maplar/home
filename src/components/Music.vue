<template>
  <section
    class="music-widget"
    :class="{
      'is-playing': store.playerState,
      'is-loading': loading,
      'drawer-open': playlistOpen,
    }"
    role="region"
    aria-label="音乐播放器"
  >
    <!-- 基于 APlayer 的播放引擎，歌单与播放选项统一读取 src/config/musicConfig.js -->
    <Player
      ref="playerRef"
      :volume="volumeNum"
      @ready="handleReady"
      @trackchange="handleTrackChange"
      @time="handleTime"
      @loading="setLoading"
      @error="handleError"
    />

    <div class="track-row">
      <div class="cover" :class="{ 'has-cover': coverVisible }">
        <img
          v-if="coverVisible"
          class="cover-img"
          :src="currentTrack.cover"
          :alt="`${displayTitle} 封面`"
          @error="coverError = true"
        />
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6zm-2 15a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"
          />
        </svg>
      </div>

      <div class="track-info">
        <h3 class="track-title" :title="displayTitle">{{ displayTitle }}</h3>
        <p class="track-artist" :title="displayArtist">{{ displayArtist }}</p>

        <div class="track-meta">
          <span class="times" aria-label="播放时间">
            {{ formatTime(displayTime) }} / {{ formatTime(duration) }}
          </span>

          <div class="volume-control">
            <button
              type="button"
              class="volume-button"
              :aria-label="isSilent ? '取消静音' : '静音'"
              :title="isSilent ? '取消静音' : '静音'"
              @click="toggleMute"
            >
              <svg v-if="isSilent" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M16.5 12A4.5 4.5 0 0 0 14 7.97v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51A8.8 8.8 0 0 0 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3 3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06a8.9 8.9 0 0 0 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4 9.91 6.09 12 8.18V4z"
                />
              </svg>
              <svg v-else viewBox="0 0 24 24" aria-hidden="true">
                <path
                  d="M3 9v6h4l5 5V4L7 9H3zm13.5 3A4.5 4.5 0 0 0 14 7.97v8.05a4.5 4.5 0 0 0 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"
                />
              </svg>
            </button>

            <div
              ref="volumeEl"
              class="slider volume-slider"
              :class="{ dragging: dragState.type === 'volume' }"
              role="slider"
              tabindex="0"
              aria-label="音量"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="Math.round(displayVolume * 100)"
              :aria-valuetext="`${Math.round(displayVolume * 100)}%`"
              @pointerdown="startDrag('volume', $event)"
              @pointermove="moveDrag('volume', $event)"
              @pointerup="finishDrag('volume', $event)"
              @pointercancel="finishDrag('volume', $event)"
              @keydown="onSliderKey('volume', $event)"
            >
              <div class="slider-track">
                <div class="slider-fill" :style="{ width: `${volumePercent}%` }"></div>
              </div>
              <div class="slider-thumb" :style="{ left: `${volumePercent}%` }"></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div
      ref="progressEl"
      class="slider progress-slider"
      :class="{ dragging: dragState.type === 'progress' }"
      role="slider"
      :tabindex="duration > 0 ? 0 : -1"
      aria-label="播放进度"
      aria-valuemin="0"
      :aria-valuemax="Math.round(duration)"
      :aria-valuenow="Math.round(displayTime)"
      :aria-valuetext="`${formatTime(displayTime)} / ${formatTime(duration)}`"
      :aria-disabled="duration > 0 ? 'false' : 'true'"
      @pointerdown="startDrag('progress', $event)"
      @pointermove="moveDrag('progress', $event)"
      @pointerup="finishDrag('progress', $event)"
      @pointercancel="finishDrag('progress', $event)"
      @keydown="onSliderKey('progress', $event)"
    >
      <div class="slider-track">
        <div class="slider-fill" :style="{ width: `${progressPercent}%` }"></div>
      </div>
      <div class="slider-thumb" :style="{ left: `${progressPercent}%` }"></div>
    </div>

    <div class="controls">
      <button
        type="button"
        class="control-button mode-button"
        :class="{ active: playMode === 'one' || playMode === 'random' }"
        :disabled="!playlist.length"
        :aria-label="`切换播放模式，当前：${playModeLabel}`"
        :title="playModeLabel"
        @click="cyclePlayMode"
      >
        <svg v-if="playMode === 'random'" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M10.59 9.17 5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z"
          />
        </svg>
        <svg v-else-if="playMode === 'one'" viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z"
          />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z"
          />
        </svg>
      </button>

      <button
        type="button"
        class="control-button"
        :disabled="!playlist.length"
        aria-label="上一首"
        title="上一首"
        @click="previousTrack"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 6h2v12H6zm3.5 6 8.5 6V6z" />
        </svg>
      </button>

      <button
        type="button"
        class="control-button play-button"
        :disabled="!playlist.length"
        :aria-label="store.playerState ? '暂停' : '播放'"
        :title="store.playerState ? '暂停' : '播放'"
        @click="togglePlay"
      >
        <svg v-if="store.playerState" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 19h4V5H6v14zm8-14v14h4V5h-4z" />
        </svg>
        <svg v-else viewBox="0 0 24 24" aria-hidden="true">
          <path d="M8 5v14l11-7z" />
        </svg>
      </button>

      <button
        type="button"
        class="control-button"
        :disabled="!playlist.length"
        aria-label="下一首"
        title="下一首"
        @click="nextTrack"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z" />
        </svg>
      </button>

      <button
        type="button"
        class="control-button playlist-button"
        :class="{ active: playlistOpen }"
        :disabled="!playlist.length"
        aria-controls="music-playlist-drawer"
        :aria-expanded="playlistOpen ? 'true' : 'false'"
        :aria-label="playlistOpen ? '收起播放列表' : '打开播放列表'"
        :title="playlistOpen ? '收起播放列表' : '播放列表'"
        @click="togglePlaylist"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d="M15 6H3v2h12V6zm0 4H3v2h12v-2zM3 16h8v-2H3v2zM17 6v8.18c-.31-.11-.65-.18-1-.18a3 3 0 1 0 3 3V8h3V6h-5z"
          />
        </svg>
      </button>
    </div>

    <!-- 歌单抽屉：悬浮在卡片下方，不改变功能区高度 -->
    <Transition name="music-drawer">
      <div v-if="playlistOpen" id="music-playlist-drawer" class="playlist-drawer">
        <div class="playlist-header">
          <span>播放列表</span>
          <span class="playlist-count">{{ playlist.length }} 首歌曲</span>
        </div>
        <div class="playlist-items">
          <button
            v-for="(song, index) in playlist"
            :key="song.url || `${song.name}-${index}`"
            type="button"
            class="playlist-item"
            :class="{ active: index === currentIndex }"
            :aria-label="`${index === currentIndex && store.playerState ? '暂停' : '播放'}：${song.name} - ${song.artist}`"
            :aria-current="index === currentIndex ? 'true' : undefined"
            @click="selectTrack(index)"
          >
            <span class="playlist-cover">
              <span class="playlist-cover-fallback">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
                </svg>
              </span>
              <img
                v-if="song.cover"
                :src="song.cover"
                alt=""
                loading="lazy"
                @error="hideBrokenCover"
              />
              <span
                v-if="index === currentIndex"
                class="row-equalizer"
                :class="{ playing: store.playerState }"
                aria-hidden="true"
              >
                <i></i><i></i><i></i>
              </span>
            </span>
            <span class="playlist-text">
              <span class="playlist-title">{{ song.name }}</span>
              <span class="playlist-artist">{{ song.artist }}</span>
            </span>
          </button>
        </div>
      </div>
    </Transition>

    <!-- 缓冲 / 加载遮罩 -->
    <Transition name="music-fade">
      <div v-if="loading" class="music-loading" aria-hidden="true">
        <span class="loading-spinner"></span>
      </div>
    </Transition>
  </section>
</template>

<script setup>
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import Player from "@/components/Player.vue";
import { musicPlayerConfig } from "@/config/musicConfig";
import { mainStore } from "@/store";

const store = mainStore();
const playerRef = ref(null);

const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));

// 歌单与当前曲目
const playlist = ref([]);
const currentIndex = ref(0);
const currentTrack = computed(() => playlist.value[currentIndex.value] || null);
const coverError = ref(false);
const coverVisible = computed(() => Boolean(currentTrack.value?.cover) && !coverError.value);
watch(
  () => currentTrack.value?.cover,
  () => {
    coverError.value = false;
  },
);

// 加载与播放进度
const loading = ref(true);
const loadFailed = ref(false);
const currentTime = ref(0);
const duration = ref(0);
const progressPreview = ref(null);

const displayTitle = computed(() => currentTrack.value?.name || "音乐");
const displayArtist = computed(() => {
  if (currentTrack.value?.artist) return currentTrack.value.artist;
  if (loading.value) return "正在加载歌单…";
  if (loadFailed.value) return "歌单加载失败";
  return "未播放音乐";
});

const handleReady = (songs) => {
  playlist.value = Array.isArray(songs) ? songs : [];
  loadFailed.value = false;
  loading.value = false;
};

const handleTrackChange = ({ index, track } = {}) => {
  if (!track) return;
  currentIndex.value = index;
  currentTime.value = 0;
  duration.value = 0;
  progressPreview.value = null;
  if (dragState.type === "progress") dragState.type = null;
};

const handleTime = ({ currentTime: current = 0, duration: total = 0 } = {}) => {
  if (Number.isFinite(total) && total >= 0) duration.value = total;
  if (dragState.type !== "progress" && Number.isFinite(current) && current >= 0) {
    currentTime.value = duration.value > 0 ? Math.min(current, duration.value) : current;
  }
};

const setLoading = (value) => {
  loading.value = Boolean(value);
};

const handleError = () => {
  loading.value = false;
  if (!playlist.value.length) loadFailed.value = true;
};

const formatTime = (value) => {
  if (!Number.isFinite(value) || value < 0) return "00:00";
  const total = Math.floor(value);
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
};

const displayTime = computed(() => {
  if (progressPreview.value !== null && duration.value > 0) {
    return progressPreview.value * duration.value;
  }
  return currentTime.value;
});

const progressPercent = computed(() => {
  if (duration.value <= 0) return 0;
  return clamp(displayTime.value / duration.value) * 100;
});

// 音量：优先使用用户调整后保存的 musicVolume，否则使用音乐配置中的音量
const configuredVolume = Number(musicPlayerConfig.volume);
const fallbackVolume = Number.isFinite(configuredVolume) ? clamp(configuredVolume) : 0.7;
const storedVolume = Number(store.musicVolume);
const volumeNum = ref(
  Number.isFinite(storedVolume) && storedVolume > 0 ? clamp(storedVolume) : fallbackVolume,
);
const muted = ref(false);
const displayVolume = computed(() => (muted.value ? 0 : volumeNum.value));
const volumePercent = computed(() => displayVolume.value * 100);
const isSilent = computed(() => muted.value || volumeNum.value <= 0.001);

const applyVolume = (value) => {
  const next = Math.round(clamp(Number(value)) * 100) / 100;
  volumeNum.value = next;
  store.musicVolume = next;
  playerRef.value?.setVolume(next);
};

const setMutedState = (value) => {
  muted.value = Boolean(value);
  playerRef.value?.setMuted(muted.value);
};

const toggleMute = () => {
  setMutedState(!muted.value);
};

// 播放模式：初始值来自 musicPlayerConfig.playMode，设置面板与按钮可在本次会话内调整
const playMode = computed(() => {
  if (store.playerOrder === "random") return "random";
  if (store.playerLoop === "one") return "one";
  if (store.playerLoop === "none") return "none";
  return "all";
});
const playModeLabel = computed(() => {
  if (playMode.value === "random") return "随机播放";
  if (playMode.value === "one") return "单曲循环";
  if (playMode.value === "none") return "顺序播放";
  return "列表循环";
});

const cyclePlayMode = () => {
  if (playMode.value === "all") {
    store.playerOrder = "list";
    store.playerLoop = "one";
  } else if (playMode.value === "one") {
    store.playerOrder = "random";
    store.playerLoop = "all";
  } else {
    store.playerOrder = "list";
    store.playerLoop = "all";
  }
};

const playlistOpen = ref(false);
watch(
  () => playlist.value.length,
  (length) => {
    if (!length) playlistOpen.value = false;
  },
);
const togglePlaylist = () => {
  if (!playlist.value.length) return;
  playlistOpen.value = !playlistOpen.value;
};

const hideBrokenCover = (event) => {
  event.currentTarget.style.visibility = "hidden";
};

const togglePlay = () => {
  playerRef.value?.playToggle();
};
const previousTrack = () => {
  playerRef.value?.changeSong(0);
};
const nextTrack = () => {
  playerRef.value?.changeSong(1);
};
const selectTrack = (index) => {
  playerRef.value?.playTrack(index);
};

// 进度、音量滑杆（鼠标 / 触摸拖动 + 键盘）
const progressEl = ref(null);
const volumeEl = ref(null);
const dragState = reactive({ type: null, percent: 0 });

const updateDrag = (type, event) => {
  const element = type === "progress" ? progressEl.value : volumeEl.value;
  if (!element) return;
  const rect = element.getBoundingClientRect();
  if (!rect.width) return;
  const percent = clamp((event.clientX - rect.left) / rect.width);
  dragState.percent = percent;
  if (type === "progress") {
    if (duration.value > 0) progressPreview.value = percent;
    return;
  }
  // 调整音量时自动取消静音，与 Firefly 播放器一致
  if (muted.value) setMutedState(false);
  applyVolume(percent);
};

const startDrag = (type, event) => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (type === "progress" && duration.value <= 0) return;
  const element = type === "progress" ? progressEl.value : volumeEl.value;
  if (!element) return;
  event.preventDefault();
  dragState.type = type;
  try {
    element.setPointerCapture(event.pointerId);
  } catch {
    // 某些环境不支持 pointer capture，拖动仍可在滑杆范围内工作
  }
  updateDrag(type, event);
};

const moveDrag = (type, event) => {
  if (dragState.type !== type) return;
  updateDrag(type, event);
};

const finishDrag = (type, event) => {
  if (dragState.type !== type) return;
  updateDrag(type, event);
  dragState.type = null;
  if (type === "progress") {
    const target = dragState.percent * duration.value;
    progressPreview.value = null;
    currentTime.value = target;
    playerRef.value?.seekTo(target);
  }
  const element = type === "progress" ? progressEl.value : volumeEl.value;
  if (element?.hasPointerCapture?.(event.pointerId)) {
    element.releasePointerCapture(event.pointerId);
  }
};

const onSliderKey = (type, event) => {
  const isProgress = type === "progress";
  if (isProgress && duration.value <= 0) return;
  const isForward = event.key === "ArrowRight" || event.key === "ArrowUp";
  const isBackward = event.key === "ArrowLeft" || event.key === "ArrowDown";
  const isHome = event.key === "Home";
  const isEnd = event.key === "End";
  if (!isForward && !isBackward && !isHome && !isEnd) return;
  event.preventDefault();

  if (isProgress) {
    const base = progressPreview.value !== null ? progressPreview.value * duration.value : currentTime.value;
    const target = isHome
      ? 0
      : isEnd
        ? duration.value
        : clamp(base + (isForward ? 5 : -5), 0, duration.value);
    progressPreview.value = null;
    currentTime.value = target;
    playerRef.value?.seekTo(target);
    return;
  }

  const target = isHome
    ? 0
    : isEnd
      ? 1
      : clamp(volumeNum.value + (isForward ? 0.05 : -0.05));
  if (muted.value && target > 0) setMutedState(false);
  applyVolume(target);
};

// 全局快捷键：空格播放/暂停，Esc 收起歌单
const onGlobalKeydown = (event) => {
  if (event.key === "Escape" && playlistOpen.value) {
    playlistOpen.value = false;
    return;
  }
  if (event.code !== "Space" || event.repeat || !store.musicIsOk) return;
  const target = event.target;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      ["INPUT", "TEXTAREA", "SELECT", "BUTTON"].includes(target.tagName))
  ) {
    return;
  }
  event.preventDefault();
  togglePlay();
};

onMounted(() => {
  window.addEventListener("keydown", onGlobalKeydown);
  // 兼容旧版通过控制台打开歌单的方法
  window.$openList = togglePlaylist;
});

onBeforeUnmount(() => {
  window.removeEventListener("keydown", onGlobalKeydown);
  if (window.$openList === togglePlaylist) delete window.$openList;
});
</script>

<style lang="scss" scoped>
.music-widget {
  position: relative;
  z-index: 2;
  width: 100%;
  height: 100%;
  padding: 12px 14px 11px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  color: #efefef;
  background: rgb(0 0 0 / 30%);
  border: 1px solid rgb(255 255 255 / 8%);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  border-radius: 14px;
  box-shadow: 0 10px 28px rgb(0 0 0 / 10%);
  animation: fade 0.5s;
  user-select: none;
  -webkit-user-select: none;
  container-type: inline-size;
  container-name: music-widget;

  &.drawer-open {
    z-index: 20;
  }

  button {
    -webkit-tap-highlight-color: transparent;
  }
}

.track-row {
  display: flex;
  align-items: center;
  gap: 11px;
  min-width: 0;
}

.cover {
  position: relative;
  flex: none;
  width: 48px;
  height: 48px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 50%;
  border: 2px solid rgb(255 255 255 / 24%);
  background: rgb(255 255 255 / 14%);
  box-shadow: 0 2px 10px rgb(0 0 0 / 18%);
  color: rgb(239 239 239 / 82%);

  svg {
    width: 22px;
    height: 22px;
    display: block;
    fill: currentColor;
  }

  &.has-cover {
    border-color: rgb(255 255 255 / 30%);
  }
}

.cover-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  border-radius: 50%;
  animation: music-cover-spin 10s linear infinite;
  animation-play-state: paused;
  will-change: transform;
}

.is-playing .cover-img {
  animation-play-state: running;
}

.track-info {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.track-title {
  margin: 0;
  font-size: 15px;
  font-weight: 600;
  line-height: 1.35;
  color: #f5f5f5;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track-artist {
  margin: 1px 0 0;
  font-size: 12px;
  line-height: 1.4;
  color: rgb(239 239 239 / 72%);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.track-meta {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 5px;
  min-height: 18px;
  margin-top: 1px;
}

.times {
  font-family: "HarmonyOS_Regular", Consolas, "Courier New", monospace;
  font-size: 11px;
  line-height: 18px;
  letter-spacing: 0.01em;
  color: rgb(239 239 239 / 78%);
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}

.volume-control {
  display: flex;
  align-items: center;
  gap: 3px;
  flex: none;
}

.volume-button {
  flex: none;
  width: 20px;
  height: 20px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgb(239 239 239 / 84%);
  cursor: pointer;
  transition:
    color 0.18s ease,
    background-color 0.18s ease;

  svg {
    width: 17px;
    height: 17px;
    display: block;
    fill: currentColor;
  }

  &:hover {
    color: #fff;
    background: rgb(255 255 255 / 12%);
  }

  &:focus-visible {
    outline: 2px solid rgb(255 255 255 / 80%);
    outline-offset: 1px;
  }
}

// 细滑杆：进度与音量共用
.slider {
  position: relative;
  flex: none;
  display: flex;
  align-items: center;
  cursor: pointer;
  touch-action: none;
  outline: none;
  -webkit-tap-highlight-color: transparent;
}

.slider-track {
  position: relative;
  width: 100%;
  height: 3px;
  overflow: hidden;
  border-radius: 999px;
  background: rgb(255 255 255 / 24%);
  pointer-events: none;
}

.slider-fill {
  height: 100%;
  border-radius: inherit;
  background: rgb(239 239 239 / 94%);
  transition: width 0.12s linear;
}

.slider-thumb {
  position: absolute;
  top: 50%;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 4px rgb(0 0 0 / 28%);
  transform: translate(-50%, -50%);
  pointer-events: none;
  transition:
    left 0.12s linear,
    transform 0.16s ease,
    box-shadow 0.16s ease;
}

.slider:hover .slider-thumb,
.slider.dragging .slider-thumb {
  transform: translate(-50%, -50%) scale(1.25);
}

.slider:focus-visible .slider-thumb {
  box-shadow:
    0 0 0 3px rgb(255 255 255 / 30%),
    0 1px 4px rgb(0 0 0 / 28%);
}

.slider.dragging .slider-fill,
.slider.dragging .slider-thumb {
  transition: none;
}

.volume-slider {
  width: 44px;
  height: 18px;
}

.progress-slider {
  width: 100%;
  height: 16px;
  margin-top: 4px;
}

.controls {
  width: 100%;
  margin-top: 2px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.control-button {
  flex: none;
  width: 30px;
  height: 30px;
  padding: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: rgb(239 239 239 / 84%);
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    color 0.18s ease,
    transform 0.16s ease,
    opacity 0.18s ease;

  svg {
    width: 18px;
    height: 18px;
    display: block;
    fill: currentColor;
  }

  &:hover:not(:disabled) {
    color: #fff;
    background: rgb(255 255 255 / 14%);
  }

  &:active:not(:disabled) {
    transform: scale(0.9);
  }

  &:focus-visible {
    outline: 2px solid rgb(255 255 255 / 80%);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: 0.38;
    cursor: default;
  }

  &.active {
    color: #fff;
    background: rgb(255 255 255 / 14%);
  }
}

.play-button {
  width: 40px;
  height: 40px;
  color: #fff;
  background: rgb(255 255 255 / 18%);
  box-shadow: 0 2px 8px rgb(0 0 0 / 12%);

  svg {
    width: 22px;
    height: 22px;
  }

  &:hover:not(:disabled) {
    background: rgb(255 255 255 / 28%);
  }

  &.active {
    background: rgb(255 255 255 / 18%);
  }
}

// 歌单抽屉
.playlist-drawer {
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  right: 0;
  z-index: 30;
  overflow: hidden;
  color: #efefef;
  background: rgb(28 35 38 / 84%);
  -webkit-backdrop-filter: blur(18px);
  backdrop-filter: blur(18px);
  border: 1px solid rgb(255 255 255 / 14%);
  border-radius: 8px;
  box-shadow: 0 14px 36px rgb(0 0 0 / 28%);
  transform-origin: top center;
}

.playlist-header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  padding: 11px 14px 8px;
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.02em;
}

.playlist-count {
  font-size: 11px;
  font-weight: 400;
  color: rgb(239 239 239 / 62%);
}

.playlist-items {
  max-height: 192px;
  padding: 2px 6px 6px;
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: rgb(255 255 255 / 28%) transparent;

  &::-webkit-scrollbar {
    width: 5px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: rgb(255 255 255 / 28%);
  }
}

.playlist-item {
  width: 100%;
  padding: 6px 8px;
  display: flex;
  align-items: center;
  gap: 10px;
  border: 0;
  border-radius: 6px;
  background: transparent;
  color: rgb(239 239 239 / 86%);
  font: inherit;
  text-align: left;
  cursor: pointer;
  transition:
    background-color 0.18s ease,
    color 0.18s ease;

  &:hover {
    background: rgb(255 255 255 / 10%);
    color: #fff;
  }

  &:focus-visible {
    outline: 2px solid rgb(255 255 255 / 72%);
    outline-offset: -2px;
  }

  &.active {
    background: rgb(255 255 255 / 13%);
    color: #fff;
  }
}

.playlist-cover {
  position: relative;
  flex: none;
  width: 32px;
  height: 32px;
  display: grid;
  place-items: center;
  overflow: hidden;
  border-radius: 4px;
  background: rgb(255 255 255 / 12%);
  color: rgb(239 239 239 / 72%);

  img {
    position: relative;
    z-index: 1;
    width: 100%;
    height: 100%;
    display: block;
    object-fit: cover;
  }
}

.playlist-cover-fallback {
  position: absolute;
  inset: 0;
  display: grid;
  place-items: center;

  svg {
    width: 15px;
    height: 15px;
    display: block;
    fill: currentColor;
  }
}

.row-equalizer {
  position: absolute;
  inset: 0;
  z-index: 2;
  padding-bottom: 1px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 2px;
  background: rgb(0 0 0 / 45%);
  pointer-events: none;

  i {
    width: 2px;
    display: block;
    border-radius: 1px;
    background: #fff;
    transform-origin: center;

    &:nth-child(1) {
      height: 7px;
    }

    &:nth-child(2) {
      height: 12px;
    }

    &:nth-child(3) {
      height: 9px;
    }
  }

  &.playing i {
    animation: music-eq-bounce 0.7s ease-in-out infinite alternate;

    &:nth-child(2) {
      animation-delay: -0.24s;
    }

    &:nth-child(3) {
      animation-delay: -0.42s;
    }
  }
}

.playlist-text {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.playlist-title,
.playlist-artist {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.playlist-title {
  font-size: 12px;
  font-weight: 500;
  line-height: 1.35;
}

.playlist-artist {
  font-size: 10px;
  line-height: 1.35;
  color: rgb(239 239 239 / 62%);
}

.music-loading {
  position: absolute;
  inset: 0;
  z-index: 5;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: inherit;
  background: rgb(0 0 0 / 8%);
  pointer-events: none;
}

.loading-spinner {
  width: 24px;
  height: 24px;
  border-radius: 50%;
  border: 2px solid rgb(255 255 255 / 28%);
  border-top-color: #fff;
  animation: music-spin 0.8s linear infinite;
}

.music-drawer-enter-active,
.music-drawer-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.music-drawer-enter-from,
.music-drawer-leave-to {
  opacity: 0;
  transform: translateY(-6px) scale(0.985);
}

.music-fade-enter-active,
.music-fade-leave-active {
  transition: opacity 0.18s ease;
}

.music-fade-enter-from,
.music-fade-leave-to {
  opacity: 0;
}

// 卡片较窄时（910px ~ 1100px 视口），压缩留白并隐藏音量条，保留静音按钮
@container music-widget (max-width: 260px) {
  .track-row {
    gap: 9px;
  }

  .cover {
    width: 44px;
    height: 44px;
  }

  .track-title {
    font-size: 14px;
  }

  .track-artist {
    font-size: 11px;
  }

  .times {
    font-size: 10px;
  }

  .volume-slider {
    width: 34px;
  }

  .progress-slider {
    height: 14px;
  }

  .controls {
    margin-top: 1px;
  }

  .control-button {
    width: 28px;
    height: 28px;
  }

  .play-button {
    width: 36px;
    height: 36px;
  }
}

@container music-widget (max-width: 226px) {
  .track-row {
    gap: 8px;
  }

  .cover {
    width: 40px;
    height: 40px;
  }

  .volume-slider {
    display: none;
  }

  .progress-slider {
    margin-top: 2px;
  }
}

@keyframes music-cover-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes music-spin {
  to {
    transform: rotate(360deg);
  }
}

@keyframes music-eq-bounce {
  from {
    transform: scaleY(0.35);
  }

  to {
    transform: scaleY(1);
  }
}

// 桌面端：通透玻璃卡片，让壁纸色彩透出来，同时保留完整的功能控件
@media (min-width: 721px) {
  .music-widget {
    border-color: var(--glass-border);
    background-color: var(--glass-tint);
    background-image: var(--glass-sheen);
    box-shadow: var(--glass-shadow);
    -webkit-backdrop-filter: var(--glass-filter);
    backdrop-filter: var(--glass-filter);
    transition:
      background-color 0.3s ease,
      border-color 0.3s ease,
      box-shadow 0.3s ease;

    &:hover {
      border-color: var(--glass-border-hover);
      background-color: var(--glass-tint-hover);
      background-image: var(--glass-sheen-hover);
      box-shadow: var(--glass-shadow-hover);
    }

    // 卡片近乎透明后，给文字和控件加一层很轻的暗色轮廓，亮色壁纸上也能看清
    > .track-row,
    > .progress-slider,
    > .controls {
      filter: drop-shadow(0 1px 2px rgb(0 0 0 / 52%))
        drop-shadow(0 1px 5px rgb(0 0 0 / 24%));
    }

    .track-artist,
    .times {
      color: rgb(239 239 239 / 88%);
    }
  }
}

// 手机端：把播放器做成唯一的主视觉。封面、曲名、进度与播放键沿同一条中轴排列，
// 时间与音量作为卡片内的辅助信息；下方只保留日期、时钟和天气的轻量说明。
@media (max-width: 720px) {
  // 歌单展开时让播放器浮到页面切换栏之上，歌单尾部才不会被导航遮住或无法点选
  .music-widget.drawer-open {
    z-index: 20;
  }

  .music-widget {
    width: 100%;
    max-width: 400px;
    height: auto;
    min-height: 0;
    margin-inline: auto;
    padding: 18px 20px 15px;
    align-items: stretch;
    border-color: rgb(255 255 255 / 16%);
    border-radius: 24px;
    background: linear-gradient(155deg, rgb(37 48 61 / 66%), rgb(10 17 24 / 56%));
    box-shadow:
      0 20px 48px rgb(0 0 0 / 24%),
      inset 0 1px 0 rgb(255 255 255 / 15%);
    -webkit-backdrop-filter: blur(24px) saturate(125%);
    backdrop-filter: blur(24px) saturate(125%);

    .track-row {
      width: 100%;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }

    .cover {
      width: 82px;
      height: 82px;
      border-color: rgb(255 255 255 / 32%);
      background: rgb(255 255 255 / 12%);
      box-shadow:
        0 0 0 4px rgb(255 255 255 / 7%),
        0 10px 26px rgb(0 0 0 / 30%);
      color: rgb(255 255 255 / 82%);

      svg {
        width: 34px;
        height: 34px;
      }
    }

    .track-info {
      flex: none;
      width: 100%;
      align-items: center;
    }

    .track-title {
      max-width: 100%;
      font-size: 19px;
      font-weight: 600;
      line-height: 1.4;
      letter-spacing: 0.01em;
      text-align: center;
      text-shadow: 0 1px 8px rgb(0 0 0 / 26%);
    }

    .track-artist {
      max-width: 100%;
      margin-top: 2px;
      font-size: 12.5px;
      line-height: 1.5;
      color: rgb(239 239 239 / 76%);
      text-align: center;
    }

    // 播放时间与音量并成一行辅助信息，位于封面信息与进度条之间
    .track-meta {
      width: 100%;
      min-height: 24px;
      margin-top: 7px;
      gap: 8px;
    }

    .times {
      font-size: 11px;
      line-height: 24px;
      color: rgb(239 239 239 / 74%);
    }

    // 图标保持克制，透明按钮仍提供完整的 44px 触控区域
    .volume-button {
      width: 44px;
      height: 44px;
      margin: -10px -6px -10px 0;
      color: rgb(239 239 239 / 78%);

      svg {
        width: 19px;
        height: 19px;
      }
    }

    .volume-slider {
      width: 56px;
      height: 24px;
    }

    .progress-slider {
      height: 24px;
      margin-top: 0;

      .slider-track {
        height: 4px;
        background: rgb(255 255 255 / 22%);
      }
    }

    .slider-thumb {
      width: 11px;
      height: 11px;
      box-shadow:
        0 0 0 2px rgb(255 255 255 / 16%),
        0 2px 6px rgb(0 0 0 / 30%);
    }

    .controls {
      width: 100%;
      margin-top: 2px;
      padding: 0 2px;
      justify-content: space-between;
    }

    .control-button {
      width: 44px;
      height: 44px;
      color: rgb(255 255 255 / 80%);

      svg {
        width: 21px;
        height: 21px;
      }

      &.active {
        color: #fff;
        background: rgb(255 255 255 / 14%);
      }
    }

    // 唯一的高亮实心按钮：一眼就能找到主要操作
    .play-button {
      width: 58px;
      height: 58px;
      color: #14202b;
      background: rgb(249 251 253 / 96%);
      box-shadow:
        0 9px 24px rgb(0 0 0 / 30%),
        inset 0 1px 0 rgb(255 255 255 / 80%);

      svg {
        width: 27px;
        height: 27px;
        color: inherit;
        fill: currentColor;
      }

      // 图标库给 path 指定了白色填充，主按钮为浅底，需让路径跟随按钮的深色
      svg path {
        color: inherit;
        fill: currentColor;
      }

      &:hover:not(:disabled),
      &.active {
        color: #14202b;
        background: #fff;
      }
    }

    // 手机上歌单悬浮在整页卡片之上，提高底色不透明度，避免透出下方文字造成干扰
    .playlist-drawer {
      color: #f5f7fa;
      background: linear-gradient(160deg, rgb(28 38 50 / 98%), rgb(12 19 27 / 98%));
      border-color: rgb(255 255 255 / 16%);
      border-radius: 16px;
      box-shadow: 0 22px 48px rgb(0 0 0 / 46%);
    }

    .playlist-count {
      color: rgb(245 247 250 / 76%);
    }

    .playlist-item {
      color: rgb(245 247 250 / 92%);
    }
  }
}

// 矮屏手机（375×667 / 360×640）：缩小封面和留白，保持同一中轴与主次关系
@media (max-width: 720px) and (max-height: 740px) {
  .music-widget {
    padding: 9px 18px 8px;
    border-radius: 22px;

    .track-row {
      gap: 4px;
    }

    .cover {
      width: 52px;
      height: 52px;
      box-shadow:
        0 0 0 3px rgb(255 255 255 / 7%),
        0 6px 18px rgb(0 0 0 / 28%);

      svg {
        width: 23px;
        height: 23px;
      }
    }

    .track-title {
      font-size: 16px;
      line-height: 1.3;
    }

    .track-artist {
      margin-top: 1px;
      font-size: 11px;
      line-height: 1.35;
    }

    .track-meta {
      min-height: 20px;
      margin-top: 2px;
    }

    .times {
      font-size: 10px;
      line-height: 20px;
    }

    .volume-button {
      width: 44px;
      height: 44px;
      margin: -12px -4px -12px 0;

      svg {
        width: 18px;
        height: 18px;
      }
    }

    .volume-slider {
      width: 50px;
      height: 20px;
    }

    .progress-slider {
      height: 20px;

      .slider-track {
        height: 3px;
      }
    }

    .slider-thumb {
      width: 9px;
      height: 9px;
    }

    .controls {
      margin-top: 0;
    }

    .control-button {
      width: 44px;
      height: 44px;

      svg {
        width: 19px;
        height: 19px;
      }
    }

    .play-button {
      width: 50px;
      height: 50px;
      box-shadow:
        0 7px 20px rgb(0 0 0 / 28%),
        inset 0 1px 0 rgb(255 255 255 / 80%);

      svg {
        width: 24px;
        height: 24px;
      }
    }
  }
}

// 超矮屏（320×568 等）没有足够高度铺开中轴封面，回到紧凑横排以保证播放器完整可见
@media (max-width: 720px) and (max-height: 600px) {
  .music-widget {
    min-height: 136px;
    padding: 8px 14px 6px;
    border-radius: 18px;

    .track-row {
      flex-direction: row;
      align-items: center;
      gap: 11px;
    }

    .cover {
      width: 40px;
      height: 40px;
      box-shadow: 0 2px 10px rgb(0 0 0 / 18%);

      svg {
        width: 18px;
        height: 18px;
      }
    }

    .track-info {
      flex: 1;
      width: auto;
      align-items: flex-start;
    }

    .track-title {
      font-size: 15px;
      line-height: 1.3;
      text-align: left;
      text-shadow: none;
    }

    .track-artist {
      margin-top: 1px;
      font-size: 11px;
      line-height: 1.35;
      text-align: left;
    }

    .track-meta {
      width: auto;
      min-height: 18px;
      margin-top: 1px;
      gap: 5px;
    }

    .times {
      font-size: 11px;
      line-height: 18px;
    }

    .volume-button {
      width: 44px;
      height: 44px;
      margin: -12px -6px -12px 0;

      svg {
        width: 20px;
        height: 20px;
      }
    }

    .volume-slider {
      width: 46px;
      height: 24px;
    }

    .progress-slider {
      height: 20px;

      .slider-track {
        height: 3px;
      }
    }

    .slider-thumb {
      width: 10px;
      height: 10px;
    }

    .controls {
      margin-top: 0;
      padding: 0;
    }

    .control-button {
      width: 44px;
      height: 44px;
      color: rgb(239 239 239 / 84%);

      svg {
        width: 20px;
        height: 20px;
      }
    }

    .play-button {
      width: 48px;
      height: 48px;
      color: #fff;
      background: rgb(255 255 255 / 20%);
      box-shadow: 0 2px 10px rgb(0 0 0 / 16%);

      svg {
        width: 25px;
        height: 25px;
        color: inherit;
        fill: currentColor;
      }

      svg path {
        color: inherit;
        fill: currentColor;
      }

      &:hover:not(:disabled),
      &.active {
        color: #fff;
        background: rgb(255 255 255 / 28%);
      }
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .music-widget,
  .cover-img,
  .row-equalizer.playing i {
    animation: none;
  }
}
</style>
