<template>
  <!-- APlayer 只负责音频、歌单与歌词，界面由 Music.vue 渲染 -->
  <div class="player-engine" aria-hidden="true" inert>
    <APlayer
      v-if="playList.length"
      ref="player"
      :audio="playList"
      :autoplay="store.playerAutoplay"
      :theme="theme"
      :autoSwitch="false"
      :loop="store.playerLoop"
      :order="store.playerOrder"
      :volume="volume"
      :showLrc="true"
      :listFolded="true"
      :listMaxHeight="listMaxHeight"
      :noticeSwitch="false"
      @init="onInit"
      @play="onPlay"
      @pause="onPause"
      @playing="onPlaying"
      @canplay="onCanPlay"
      @waiting="onWaiting"
      @timeupdate="onTimeUp"
      @durationchange="onTimeUp"
      @listswitch="onSwitch"
    />
  </div>
</template>

<script setup>
import { onBeforeUnmount, onMounted, ref, watch } from "vue";
import { PlayWrong } from "@icon-park/vue-next";
import { getPlayerList, getTrackPlaybackUrls } from "@/api";
import { musicPlayerConfig } from "@/config/musicConfig";
import { mainStore } from "@/store";
import APlayer from "@worstone/vue-aplayer";

const store = mainStore();
const emit = defineEmits(["ready", "trackchange", "time", "loading", "error"]);

const props = defineProps({
  // 主题色
  theme: {
    type: String,
    default: "#efefef",
  },
  // 默认音量
  volume: {
    type: Number,
    default: musicPlayerConfig.volume ?? 0.7,
    validator: (value) => value >= 0 && value <= 1,
  },
  // 保留原有属性，兼容外部调用
  listFolded: {
    type: Boolean,
    default: false,
  },
  listMaxHeight: {
    type: Number,
    default: 420,
  },
});

const player = ref(null);
const playList = ref([]);
let disposed = false;
let lyricSource = null;
let lyricLines = [];
let lastLyricIndex = -1;
let lastLyricStatus = "";
// 当前歌曲的主音源失败后，记录下一次要尝试的备用音源
const audioRetry = { track: null, nextSource: 1 };

const currentInstance = () => player.value;

// APlayer 负责解析 LRC 与计算当前行，这里把结果同步给独立的歌词面板
const syncLyrics = () => {
  const instance = currentInstance();
  if (!instance) return;
  const raw = instance.aplayer.lyrics[instance.aplayer.index];
  const marker = Array.isArray(raw) && raw.length === 1 ? String(raw[0]?.[1] ?? "").trim() : "";
  let status = "ready";
  let index = -1;
  if (!Array.isArray(raw)) {
    status = "loading";
  } else if (marker === "Not available" || raw.length === 0) {
    status = "unavailable";
  } else if (marker === "Loading") {
    // 尚未播放时保留待机提示，真正开始播放后再显示加载状态
    status = store.playerState ? "loading" : "idle";
  } else {
    if (raw !== lyricSource) {
      lyricSource = raw;
      lyricLines = raw.map(([time, text]) => ({
        time: Number(time) || 0,
        text: String(text ?? "").trim(),
      }));
    }
    index = Math.max(0, Math.min(Number(instance.aplayer.lyricIndex) || 0, lyricLines.length - 1));
  }
  if (status !== "ready") lyricSource = null;
  if (status === lastLyricStatus && index === lastLyricIndex) return;
  lastLyricStatus = status;
  lastLyricIndex = index;
  store.setMusicLyrics({
    lines: status === "ready" ? lyricLines : [],
    index,
    status,
  });
};

const syncTrack = (index) => {
  const instance = currentInstance();
  if (!instance) return;
  const trackIndex = Number.isInteger(index) ? index : instance.aplayer.index;
  emit("trackchange", {
    index: trackIndex,
    track: playList.value[trackIndex] || null,
  });
};

const applyPlaybackSettings = () => {
  const instance = currentInstance();
  if (!instance) return;
  instance.setVolume(props.volume, false);
  instance.setLoop(store.playerLoop);
  instance.setOrder(store.playerOrder);
  instance.aplayer.muted = false;
  instance.audioRef.muted = false;
};

// 歌单请求完成后，APlayer 才会挂载
onMounted(async () => {
  try {
    const songs = await getPlayerList(musicPlayerConfig);
    if (disposed) return;
    if (!Array.isArray(songs) || songs.length === 0) {
      throw new Error("播放列表为空");
    }
    playList.value = songs;
    store.musicIsOk = true;
  } catch (error) {
    if (disposed) return;
    store.musicIsOk = false;
    store.setPlayerState(true);
    emit("loading", false);
    emit("error", error);
    console.error("音乐播放器加载失败：", error);
    ElMessage({
      message: "播放器加载失败",
      grouping: true,
      icon: h(PlayWrong, {
        theme: "filled",
        fill: "#efefef",
      }),
    });
  }
});

const onInit = () => {
  applyPlaybackSettings();
  // 在 APlayer 自身的 error 监听之后处理音源失败：此时它已安排自动切歌，
  // 可以在尝试备用音源时同步取消该计时，避免仍在加载的备用音源被切走。
  currentInstance()?.audioRef?.addEventListener("error", onAudioError);
  emit("loading", false);
  emit("ready", playList.value);
  syncTrack();
  syncLyrics();
};

const onSwitch = (index) => {
  audioRetry.track = playList.value[index] || null;
  audioRetry.nextSource = 1;
  syncTrack(index);
  onTimeUp();
  // listswitch 在 APlayer 切换内部曲目索引前触发，等本轮切换完成再读取新歌词
  queueMicrotask(syncLyrics);
};

const onPlay = () => {
  const instance = currentInstance();
  if (!instance) return;
  const paused = instance.audioRef?.paused ?? false;
  store.setPlayerState(paused);
  const track = playList.value[instance.aplayer.index];
  if (track) {
    store.setPlayerData(track.name, track.artist);
    const lyrics = instance.aplayer.lyrics[instance.aplayer.index];
    if (!lyrics) store.setPlayerLrc("歌词加载中");
  }
  syncTrack();
  syncLyrics();
  emit("loading", false);
};

const onPause = () => {
  const instance = currentInstance();
  if (!instance) return;
  store.setPlayerState(instance.audioRef?.paused ?? true);
  emit("loading", false);
};

const onPlaying = () => {
  emit("loading", false);
};

const onCanPlay = () => {
  emit("loading", false);
};

const onWaiting = () => {
  emit("loading", true);
};

const onTimeUp = () => {
  const instance = currentInstance();
  if (!instance || !instance.audioRef) return;

  const duration = Number(instance.audioRef.duration);
  const currentTime = Number(instance.audioRef.currentTime);
  emit("time", {
    currentTime: Number.isFinite(currentTime) && currentTime > 0 ? currentTime : 0,
    duration: Number.isFinite(duration) && duration > 0 ? duration : 0,
  });

  // 同步逐行歌词与当前高亮行（playerLrc 保留给旧调用方）
  const lyrics = instance.aplayer.lyrics[instance.aplayer.index];
  const lyricIndex = instance.aplayer.lyricIndex;
  syncLyrics();
  if (lyrics && lyrics[lyricIndex]) {
    let lrc = lyrics[lyricIndex][1];
    if (lrc === "Loading") {
      lrc = "歌词加载中";
    } else if (lrc === "Not available") {
      lrc = "歌词加载失败";
    }
    if (lrc && lrc !== store.playerLrc) store.setPlayerLrc(lrc);
  }
};

const onAudioError = () => {
  const instance = currentInstance();
  const index = instance?.aplayer.index ?? 0;
  const track = playList.value[index];

  if (instance && track) {
    if (audioRetry.track !== track) {
      audioRetry.track = track;
      audioRetry.nextSource = 1;
    }
    const urls = getTrackPlaybackUrls(track, musicPlayerConfig);
    if (audioRetry.nextSource < urls.length) {
      const nextUrl = urls[audioRetry.nextSource++];
      const shouldResume = Boolean(instance.audioStatus?.playStatus) || !instance.audioRef.paused;
      clearTimeout(instance.skipForwardTimeout);
      console.warn(`歌曲「${track.name}」音源加载失败，尝试备用音源 ${nextUrl}`);
      instance.setAudio({ ...track, url: nextUrl, type: "normal" });
      if (shouldResume) {
        emit("loading", true);
        instance.play();
      }
      return;
    }
  }

  emit("loading", false);
  const total = playList.value.length;
  const notice = total > 1 ? "播放歌曲出现错误，播放器将在 2s 后进行下一首" : "播放歌曲出现错误";
  ElMessage({
    message: notice,
    grouping: true,
    icon: h(PlayWrong, {
      theme: "filled",
      fill: "#EFEFEF",
      duration: 2000,
    }),
  });
  console.error(`播放歌曲: ${playList.value[index]?.name || "未知歌曲"} 出现错误`);
};

// 设置面板可能随时修改循环、顺序与音量
watch(
  () => [store.playerLoop, store.playerOrder, props.volume],
  ([loop, order, volume]) => {
    const instance = currentInstance();
    if (!instance) return;
    instance.setLoop(loop);
    instance.setOrder(order);
    instance.setVolume(volume, false);
  },
);

const playToggle = () => {
  const instance = currentInstance();
  if (!instance || !playList.value.length) return;
  instance.toggle();
};

const changeSong = (type) => {
  const instance = currentInstance();
  if (!instance || playList.value.length === 0) return;
  if (type === 0) instance.skipBack();
  else instance.skipForward();
  instance.play();
};

const playTrack = (index) => {
  const instance = currentInstance();
  if (!instance || !Number.isInteger(index) || !playList.value[index]) return;
  if (index === instance.aplayer.index) {
    if (instance.audioRef?.paused) instance.play();
    else instance.pause();
    return;
  }
  instance.switchList(index);
  instance.play();
};

const setVolume = (value) => {
  const instance = currentInstance();
  if (!instance || Number.isNaN(Number(value))) return;
  instance.setVolume(Number(value), false);
};

const setMuted = (value) => {
  const instance = currentInstance();
  if (!instance) return;
  const muted = Boolean(value);
  instance.aplayer.muted = muted;
  instance.audioRef.muted = muted;
};

// 歌单请求可能晚于页面返回，卸载后不再更新已失效的播放器状态
onBeforeUnmount(() => {
  disposed = true;
});

const seekTo = (seconds) => {
  const instance = currentInstance();
  if (!instance || !instance.audioRef) return;
  const total = Number(instance.audioRef.duration);
  if (!Number.isFinite(total) || total <= 0) return;
  const target = Math.max(0, Math.min(Number(seconds) || 0, total));
  instance.seek(target);
  emit("time", { currentTime: target, duration: total });
};

// 暴露给新版音乐组件及原有调用方
defineExpose({
  playToggle,
  changeVolume: setVolume,
  changeSong,
  skipPrevious: () => changeSong(0),
  skipNext: () => changeSong(1),
  playTrack,
  setVolume,
  setMuted,
  seekTo,
});
</script>

<style lang="scss" scoped>
.player-engine {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  opacity: 0;
  pointer-events: none;
}
</style>
